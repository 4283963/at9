import { ref, computed } from 'vue'
import type {
  UploadFile,
  FileStatus,
  ChunkUploadStatus,
} from '../../shared/types'
import { CHUNK_SIZE } from '../../shared/types'
import { calculateMd5, createChunks } from '../utils/file'
import { secUpload, checkChunkStatus, uploadChunk, merge } from '../api/file'

export interface DuplicateFileInfo {
  name: string
  size: number
  count: number
}

export function useFileUpload() {
  const files = ref<UploadFile[]>([])
  const concurrency = 3
  const uploadingCount = ref(0)

  const totalProgress = computed(() => {
    if (files.value.length === 0) return 0
    const totalSize = files.value.reduce((sum, f) => sum + f.size, 0)
    const uploadedSize = files.value.reduce((sum, f) => sum + f.size * f.progress, 0)
    return totalSize > 0 ? uploadedSize / totalSize : 0
  })

  const uploadingFiles = computed(() =>
    files.value.filter(
      (f) =>
        f.status === 'uploading' ||
        f.status === 'calculating' ||
        f.status === 'checking' ||
        f.status === 'merging',
    ),
  )

  const completedFiles = computed(() =>
    files.value.filter((f) => f.status === 'success' || f.status === 'sec_upload'),
  )

  function generateId(): string {
    return Math.random().toString(36).substring(2, 15)
  }

  function addFiles(fileList: FileList | File[]): DuplicateFileInfo[] {
    const fileArray = Array.from(fileList)
    const duplicates: Map<string, DuplicateFileInfo> = new Map()
    const fileCounts: Map<string, number> = new Map()
    const uniqueFiles: File[] = []

    fileArray.forEach((file) => {
      const key = `${file.name}-${file.size}`
      const currentCount = fileCounts.get(key) || 0
      fileCounts.set(key, currentCount + 1)

      if (currentCount === 0) {
        uniqueFiles.push(file)
      }
    })

    fileCounts.forEach((count, key) => {
      if (count > 1) {
        const [name, sizeStr] = key.split('-')
        duplicates.set(key, {
          name,
          size: Number(sizeStr),
          count: count - 1,
        })
      }
    })

    uniqueFiles.forEach((file) => {
      const key = `${file.name}-${file.size}`
      const existingInQueue = files.value.find(
        (f) => f.name === file.name && f.size === file.size,
      )

      if (existingInQueue) {
        const dup = duplicates.get(key)
        if (dup) {
          dup.count++
        } else {
          duplicates.set(key, {
            name: file.name,
            size: file.size,
            count: 1,
          })
        }
        return
      }

      const uploadFile: UploadFile = {
        id: generateId(),
        file,
        name: file.name,
        size: file.size,
        md5: null,
        status: 'pending',
        progress: 0,
        currentChunk: 0,
        totalChunks: Math.ceil(file.size / CHUNK_SIZE),
        speed: 0,
        error: null,
        isSecUpload: false,
      }
      files.value.push(uploadFile)
    })

    processNextFile()

    return Array.from(duplicates.values())
  }

  function updateFile(id: string, updates: Partial<UploadFile>): void {
    const index = files.value.findIndex((f) => f.id === id)
    if (index !== -1) {
      files.value[index] = { ...files.value[index], ...updates }
    }
  }

  function removeFile(id: string): void {
    const index = files.value.findIndex((f) => f.id === id)
    if (index !== -1) {
      files.value.splice(index, 1)
    }
  }

  function processNextFile(): void {
    const pendingFile = files.value.find((f) => f.status === 'pending')
    if (pendingFile && uploadingCount.value < concurrency) {
      processFile(pendingFile.id)
    }
  }

  async function processFile(id: string): Promise<void> {
    const file = files.value.find((f) => f.id === id)
    if (!file) return

    uploadingCount.value++
    updateFile(id, { status: 'calculating' })

    try {
      const md5 = await calculateMd5(file.file, (progress) => {
        updateFile(id, { progress: progress * 0.1 })
      })
      updateFile(id, { md5, status: 'checking', progress: 0.1 })

      const secResult = await secUpload({
        fileMd5: md5,
        fileName: file.name,
        fileSize: file.size,
      })

      if (!secResult.success) {
        throw new Error(secResult.message)
      }

      if (secResult.exist) {
        updateFile(id, {
          status: 'sec_upload',
          progress: 1,
          isSecUpload: true,
        })
        uploadingCount.value--
        processNextFile()
        return
      }

      let chunkStatus: ChunkUploadStatus | undefined = secResult.chunkStatus
      if (!chunkStatus) {
        const statusResult = await checkChunkStatus({
          fileMd5: md5,
          totalChunks: file.totalChunks,
        })
        if (statusResult.success && statusResult.status) {
          chunkStatus = statusResult.status
        }
      }

      let initialProgress = 0.15
      let uploadedChunkCount = 0
      let uploadedChunksSet: Set<number> = new Set()

      if (chunkStatus) {
        uploadedChunkCount = chunkStatus.uploadedChunks
        uploadedChunksSet = new Set(chunkStatus.uploadedChunksList)
        if (uploadedChunkCount > 0) {
          initialProgress =
            0.15 + (uploadedChunkCount / file.totalChunks) * 0.8
          updateFile(id, {
            currentChunk: uploadedChunkCount,
          })
        }

        if (chunkStatus.allChunksExist) {
          updateFile(id, { status: 'merging', progress: 0.95 })
          const mergeResult = await merge({
            fileMd5: md5,
            fileName: file.name,
            fileSize: file.size,
            totalChunks: file.totalChunks,
            chunkSize: CHUNK_SIZE,
          })

          if (!mergeResult.success) {
            throw new Error(mergeResult.message)
          }

          updateFile(id, { status: 'success', progress: 1 })
          uploadingCount.value--
          processNextFile()
          return
        }
      }

      updateFile(id, {
        status: 'uploading',
        progress: initialProgress,
      })

      await uploadChunks(id, uploadedChunksSet)

      updateFile(id, { status: 'merging', progress: 0.95 })
      const mergeResult = await merge({
        fileMd5: md5,
        fileName: file.name,
        fileSize: file.size,
        totalChunks: file.totalChunks,
        chunkSize: CHUNK_SIZE,
      })

      if (!mergeResult.success) {
        throw new Error(mergeResult.message)
      }

      updateFile(id, { status: 'success', progress: 1 })
    } catch (error) {
      updateFile(id, {
        status: 'error',
        error: (error as Error).message,
      })
    } finally {
      uploadingCount.value--
      processNextFile()
    }
  }

  async function uploadChunks(
    id: string,
    skipChunks: Set<number> = new Set(),
  ): Promise<void> {
    const file = files.value.find((f) => f.id === id)
    if (!file || !file.md5) return

    const chunks = createChunks(file.file)
    const totalToUpload = chunks.length - skipChunks.size
    let uploadedChunks = skipChunks.size
    let lastTime = Date.now()
    let lastUploaded = skipChunks.size * CHUNK_SIZE

    const activePromises: Promise<void>[] = []
    const maxRetries = 3

    for (let i = 0; i < chunks.length; i++) {
      const chunkIndex = i

      if (skipChunks.has(chunkIndex)) {
        continue
      }

      const uploadTask = (async () => {
        let retries = 0
        while (retries < maxRetries) {
          try {
            const chunk = chunks[chunkIndex]
            const result = await uploadChunk(
              file.md5!,
              chunkIndex,
              file.totalChunks,
              CHUNK_SIZE,
              chunk,
              chunk.size,
            )

            if (!result.success) {
              throw new Error(result.message)
            }

            if (!result.skip) {
              uploadedChunks++
              updateFile(id, {
                currentChunk: Math.max(uploadedChunks, file.currentChunk),
              })

              const now = Date.now()
              const elapsed = (now - lastTime) / 1000
              if (elapsed >= 0.5) {
                const bytesUploaded = uploadedChunks * CHUNK_SIZE
                const speed = (bytesUploaded - lastUploaded) / elapsed
                lastTime = now
                lastUploaded = bytesUploaded
                updateFile(id, {
                  speed,
                  progress: 0.15 + (uploadedChunks / chunks.length) * 0.8,
                })
              } else {
                updateFile(id, {
                  progress: 0.15 + (uploadedChunks / chunks.length) * 0.8,
                })
              }
            } else {
              uploadedChunks++
              updateFile(id, {
                progress: 0.15 + (uploadedChunks / chunks.length) * 0.8,
              })
            }

            return
          } catch (error) {
            retries++
            if (retries >= maxRetries) {
              throw error
            }
            await new Promise((resolve) => setTimeout(resolve, 1000 * retries))
          }
        }
      })()

      activePromises.push(uploadTask)

      if (activePromises.length >= concurrency) {
        await Promise.race(activePromises)
        for (let j = activePromises.length - 1; j >= 0; j--) {
          const promise = activePromises[j]
          const result = await Promise.race([
            promise.then(() => 'done' as const),
            Promise.resolve('pending' as const),
          ])
          if (result === 'done') {
            activePromises.splice(j, 1)
          }
        }
      }
    }

    await Promise.all(activePromises)
  }

  function clearCompleted(): void {
    files.value = files.value.filter(
      (f) =>
        f.status !== 'success' && f.status !== 'sec_upload' && f.status !== 'error',
    )
  }

  async function retryFile(id: string): Promise<void> {
    const file = files.value.find((f) => f.id === id)
    if (!file) return

    if (file.status === 'error' || file.status === 'pending') {
      if (file.md5 && file.status === 'error') {
        updateFile(id, { status: 'checking', error: null })
        try {
          const statusResult = await checkChunkStatus({
            fileMd5: file.md5,
            totalChunks: file.totalChunks,
          })

          let skipChunks: Set<number> = new Set()
          let initialProgress = 0.15

          if (statusResult.success && statusResult.status) {
            skipChunks = new Set(statusResult.status.uploadedChunksList)
            if (statusResult.status.uploadedChunks > 0) {
              initialProgress =
                0.15 +
                (statusResult.status.uploadedChunks / file.totalChunks) * 0.8
              updateFile(id, {
                currentChunk: statusResult.status.uploadedChunks,
              })
            }
          }

          updateFile(id, {
            status: 'uploading',
            progress: initialProgress,
          })

          uploadingCount.value++
          await uploadChunks(id, skipChunks)

          updateFile(id, { status: 'merging', progress: 0.95 })
          const mergeResult = await merge({
            fileMd5: file.md5,
            fileName: file.name,
            fileSize: file.size,
            totalChunks: file.totalChunks,
            chunkSize: CHUNK_SIZE,
          })

          if (!mergeResult.success) {
            throw new Error(mergeResult.message)
          }

          updateFile(id, { status: 'success', progress: 1 })
          uploadingCount.value--
          processNextFile()
          return
        } catch (error) {
          updateFile(id, {
            status: 'error',
            error: (error as Error).message,
          })
          uploadingCount.value--
          processNextFile()
          return
        }
      }

      updateFile(id, {
        status: 'pending',
        progress: 0,
        error: null,
        isSecUpload: false,
      })
      processNextFile()
    }
  }

  return {
    files,
    totalProgress,
    uploadingFiles,
    completedFiles,
    uploadingCount,
    addFiles,
    removeFile,
    clearCompleted,
    retryFile,
  }
}

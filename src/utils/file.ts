import SparkMD5 from 'spark-md5'
import { CHUNK_SIZE } from '../../shared/types'

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function formatSpeed(bytesPerSecond: number): string {
  if (bytesPerSecond === 0) return '0 B/s'
  const k = 1024
  const sizes = ['B/s', 'KB/s', 'MB/s', 'GB/s']
  const i = Math.floor(Math.log(bytesPerSecond) / Math.log(k))
  return parseFloat((bytesPerSecond / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export async function calculateMd5(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const blobSlice =
      File.prototype.slice ||
      (File.prototype as unknown as { mozSlice: (s: number, e: number) => Blob }).mozSlice ||
      (File.prototype as unknown as { webkitSlice: (s: number, e: number) => Blob }).webkitSlice
    const chunkSize = CHUNK_SIZE
    const chunks = Math.ceil(file.size / chunkSize)
    let currentChunk = 0
    const spark = new SparkMD5.ArrayBuffer()
    const fileReader = new FileReader()

    fileReader.onload = (e) => {
      spark.append(e.target?.result as ArrayBuffer)
      currentChunk++
      onProgress?.(currentChunk / chunks)

      if (currentChunk < chunks) {
        loadNext()
      } else {
        const result = spark.end()
        resolve(result)
      }
    }

    fileReader.onerror = () => {
      reject(new Error('MD5计算失败'))
    }

    function loadNext() {
      const start = currentChunk * chunkSize
      const end = start + chunkSize >= file.size ? file.size : start + chunkSize
      fileReader.readAsArrayBuffer(blobSlice.call(file, start, end))
    }

    loadNext()
  })
}

export function createChunks(file: File): Blob[] {
  const chunks: Blob[] = []
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE)

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE
    const end = start + CHUNK_SIZE >= file.size ? file.size : start + CHUNK_SIZE
    chunks.push(file.slice(start, end))
  }

  return chunks
}

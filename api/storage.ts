import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const STORAGE_DIR = path.join(__dirname, '..', 'storage')
const CHUNKS_DIR = path.join(STORAGE_DIR, 'chunks')
const UPLOADS_DIR = path.join(STORAGE_DIR, 'uploads')

export interface ChunkInfo {
  index: number
  size: number
  exists: boolean
}

export interface ChunkUploadStatus {
  totalChunks: number
  uploadedChunks: number
  uploadedSize: number
  uploadedChunksList: number[]
  missingChunks: number[]
  allChunksExist: boolean
}

class StorageService {
  constructor() {
    this.ensureDirs()
  }

  private ensureDirs(): void {
    const dirs = [STORAGE_DIR, CHUNKS_DIR, UPLOADS_DIR]
    dirs.forEach((dir) => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }
    })
  }

  getChunkDir(md5: string): string {
    if (!md5 || md5.trim().length === 0) {
      throw new Error('无效的文件MD5值')
    }
    const chunkDir = path.join(CHUNKS_DIR, md5)
    if (!fs.existsSync(chunkDir)) {
      fs.mkdirSync(chunkDir, { recursive: true })
    }
    return chunkDir
  }

  chunkDirExists(md5: string): boolean {
    if (!md5 || md5.trim().length === 0) {
      return false
    }
    const chunkDir = path.join(CHUNKS_DIR, md5)
    return fs.existsSync(chunkDir)
  }

  saveChunk(md5: string, chunkIndex: number, buffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!md5 || md5.trim().length === 0) {
        reject(new Error('无效的文件MD5值'))
        return
      }
      if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
        reject(new Error(`无效的分片索引: ${chunkIndex}`))
        return
      }
      if (!buffer || buffer.length === 0) {
        reject(new Error('分片数据为空'))
        return
      }

      const chunkDir = this.getChunkDir(md5)
      const chunkPath = path.join(chunkDir, String(chunkIndex))

      const tempPath = `${chunkPath}.tmp`
      fs.writeFile(tempPath, buffer, (err) => {
        if (err) {
          fs.rm(tempPath, { force: true }, () => {})
          reject(err)
        } else {
          fs.rename(tempPath, chunkPath, (renameErr) => {
            if (renameErr) reject(renameErr)
            else resolve(chunkPath)
          })
        }
      })
    })
  }

  hasChunk(md5: string, chunkIndex: number): boolean {
    try {
      if (!md5 || md5.trim().length === 0) return false
      if (!Number.isInteger(chunkIndex) || chunkIndex < 0) return false

      const chunkDir = path.join(CHUNKS_DIR, md5)
      if (!fs.existsSync(chunkDir)) return false

      const chunkPath = path.join(chunkDir, String(chunkIndex))
      if (!fs.existsSync(chunkPath)) return false

      const stats = fs.statSync(chunkPath)
      return stats.isFile() && stats.size > 0
    } catch {
      return false
    }
  }

  scanUploadedChunks(md5: string): ChunkInfo[] {
    const result: ChunkInfo[] = []
    try {
      if (!md5 || md5.trim().length === 0) {
        return result
      }

      const chunkDir = path.join(CHUNKS_DIR, md5)
      if (!fs.existsSync(chunkDir)) {
        return result
      }

      const files = fs.readdirSync(chunkDir)
      for (const file of files) {
        const index = parseInt(file, 10)
        if (Number.isInteger(index) && index >= 0) {
          const chunkPath = path.join(chunkDir, file)
          try {
            const stats = fs.statSync(chunkPath)
            if (stats.isFile() && stats.size > 0) {
              result.push({
                index,
                size: stats.size,
                exists: true,
              })
            }
          } catch {
            continue
          }
        }
      }
      result.sort((a, b) => a.index - b.index)
    } catch (error) {
      console.error('扫描分片目录失败:', error)
    }
    return result
  }

  getMissingChunks(md5: string, totalChunks: number): number[] {
    if (!md5 || md5.trim().length === 0) {
      throw new Error('无效的文件MD5值')
    }
    if (!Number.isInteger(totalChunks) || totalChunks <= 0) {
      throw new Error(`无效的分片总数: ${totalChunks}`)
    }

    const uploadedChunks = this.scanUploadedChunks(md5)
    const uploadedIndices = new Set(uploadedChunks.map((c) => c.index))

    const missing: number[] = []
    for (let i = 0; i < totalChunks; i++) {
      if (!uploadedIndices.has(i)) {
        missing.push(i)
      }
    }
    return missing
  }

  getChunkUploadStatus(md5: string, totalChunks: number): ChunkUploadStatus {
    if (!md5 || md5.trim().length === 0) {
      throw new Error('无效的文件MD5值')
    }
    if (!Number.isInteger(totalChunks) || totalChunks <= 0) {
      throw new Error(`无效的分片总数: ${totalChunks}`)
    }

    const uploadedChunks = this.scanUploadedChunks(md5)
    const uploadedIndices = uploadedChunks.map((c) => c.index)
    const uploadedSize = uploadedChunks.reduce((sum, c) => sum + c.size, 0)

    const missing: number[] = []
    for (let i = 0; i < totalChunks; i++) {
      if (!uploadedIndices.includes(i)) {
        missing.push(i)
      }
    }

    return {
      totalChunks,
      uploadedChunks: uploadedIndices.length,
      uploadedSize,
      uploadedChunksList: uploadedIndices.sort((a, b) => a - b),
      missingChunks: missing,
      allChunksExist: missing.length === 0,
    }
  }

  async mergeChunks(
    md5: string,
    fileName: string,
    totalChunks: number,
    fileSize: number,
  ): Promise<string> {
    if (!md5 || md5.trim().length === 0) {
      throw new Error('无效的文件MD5值')
    }
    if (!fileName || fileName.trim().length === 0) {
      throw new Error('无效的文件名')
    }
    if (!Number.isInteger(totalChunks) || totalChunks <= 0) {
      throw new Error(`无效的分片总数: ${totalChunks}`)
    }

    const chunkDir = path.join(CHUNKS_DIR, md5)
    if (!fs.existsSync(chunkDir)) {
      throw new Error(`分片目录不存在: ${md5}`)
    }

    const status = this.getChunkUploadStatus(md5, totalChunks)
    if (status.missingChunks.length > 0) {
      throw new Error(`缺少分片: ${status.missingChunks.join(', ')}`)
    }

    const ext = path.extname(fileName)
    const outputFileName = `${md5}${ext}`
    const outputPath = path.join(UPLOADS_DIR, outputFileName)
    const tempOutputPath = `${outputPath}.tmp`

    const writeStream = fs.createWriteStream(tempOutputPath)
    let writtenSize = 0

    try {
      for (let i = 0; i < totalChunks; i++) {
        const chunkPath = path.join(chunkDir, String(i))
        if (!fs.existsSync(chunkPath)) {
          throw new Error(`分片 ${i} 不存在`)
        }

        const chunkBuffer = fs.readFileSync(chunkPath)
        if (chunkBuffer.length === 0) {
          throw new Error(`分片 ${i} 数据为空`)
        }

        writeStream.write(chunkBuffer)
        writtenSize += chunkBuffer.length
      }

      if (writtenSize !== fileSize) {
        throw new Error(`文件大小不匹配: 预期 ${fileSize}，实际 ${writtenSize}`)
      }

      return new Promise((resolve, reject) => {
        writeStream.end(() => {
          fs.rename(tempOutputPath, outputPath, (renameErr) => {
            if (renameErr) {
              fs.rm(tempOutputPath, { force: true }, () => {})
              reject(renameErr)
              return
            }

            fs.rm(chunkDir, { recursive: true, force: true }, (err) => {
              if (err) console.warn('清理分片目录失败:', err)
            })

            resolve(outputPath)
          })
        })

        writeStream.on('error', (err) => {
          fs.rm(tempOutputPath, { force: true }, () => {})
          reject(err)
        })
      })
    } catch (error) {
      writeStream.destroy()
      fs.rm(tempOutputPath, { force: true }, () => {})
      throw error
    }
  }
}

export const storage = new StorageService()

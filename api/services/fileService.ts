import { db, type FileRecord } from '../db.js'
import { storage, type ChunkUploadStatus } from '../storage.js'
import crypto from 'crypto'

const CHUNK_SIZE = 5 * 1024 * 1024

export interface SecUploadRequest {
  fileMd5: string
  fileName: string
  fileSize: number
}

export interface SecUploadResponse {
  success: boolean
  exist: boolean
  message: string
  fileId?: string
  chunkStatus?: ChunkUploadStatus
}

export interface CheckChunkStatusRequest {
  fileMd5: string
  totalChunks: number
}

export interface CheckChunkStatusResponse {
  success: boolean
  message: string
  status?: ChunkUploadStatus
}

export interface ChunkUploadResponse {
  success: boolean
  message: string
  received: boolean
  skip?: boolean
}

export interface MergeRequest {
  fileMd5: string
  fileName: string
  fileSize: number
  totalChunks: number
  chunkSize: number
}

export interface MergeResponse {
  success: boolean
  message: string
  fileId?: string
  filePath?: string
}

function validateMd5(md5: string): boolean {
  return /^[a-fA-F0-9]{32}$/.test(md5)
}

export class FileService {
  async secUpload(req: SecUploadRequest): Promise<SecUploadResponse> {
    if (!req.fileMd5 || !validateMd5(req.fileMd5)) {
      return {
        success: false,
        exist: false,
        message: '无效的文件MD5值',
      }
    }
    if (!req.fileName || req.fileName.trim().length === 0) {
      return {
        success: false,
        exist: false,
        message: '无效的文件名',
      }
    }
    if (!Number.isInteger(req.fileSize) || req.fileSize <= 0) {
      return {
        success: false,
        exist: false,
        message: `无效的文件大小: ${req.fileSize}`,
      }
    }

    const existing = db.findByMd5(req.fileMd5)
    if (existing) {
      return {
        success: true,
        exist: true,
        message: '秒传成功，文件已存在',
        fileId: existing.id,
      }
    }

    const totalChunks = Math.ceil(req.fileSize / CHUNK_SIZE)
    const chunkStatus = storage.getChunkUploadStatus(req.fileMd5, totalChunks)

    if (chunkStatus.allChunksExist) {
      return {
        success: true,
        exist: true,
        message: '秒传成功，分片已存在，可直接合并',
        chunkStatus,
      }
    }

    return {
      success: true,
      exist: false,
      message: '文件不存在，请上传缺失的分片',
      chunkStatus,
    }
  }

  async checkChunkStatus(
    req: CheckChunkStatusRequest,
  ): Promise<CheckChunkStatusResponse> {
    if (!req.fileMd5 || !validateMd5(req.fileMd5)) {
      return {
        success: false,
        message: '无效的文件MD5值',
      }
    }
    if (!Number.isInteger(req.totalChunks) || req.totalChunks <= 0) {
      return {
        success: false,
        message: `无效的分片总数: ${req.totalChunks}`,
      }
    }

    try {
      const status = storage.getChunkUploadStatus(req.fileMd5, req.totalChunks)
      return {
        success: true,
        message: '获取分片状态成功',
        status,
      }
    } catch (error) {
      return {
        success: false,
        message: `获取分片状态失败: ${(error as Error).message}`,
      }
    }
  }

  async uploadChunk(
    fileMd5: string,
    chunkIndex: number,
    totalChunks: number,
    chunkSize: number,
    buffer: Buffer,
    expectedSize?: number,
  ): Promise<ChunkUploadResponse> {
    if (!fileMd5 || !validateMd5(fileMd5)) {
      return {
        success: false,
        message: '无效的文件MD5值',
        received: false,
      }
    }
    if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
      return {
        success: false,
        message: `无效的分片索引: ${chunkIndex}`,
        received: false,
      }
    }
    if (!Number.isInteger(totalChunks) || totalChunks <= 0) {
      return {
        success: false,
        message: `无效的分片总数: ${totalChunks}`,
        received: false,
      }
    }
    if (chunkIndex >= totalChunks) {
      return {
        success: false,
        message: `分片索引 ${chunkIndex} 超出范围 (0-${totalChunks - 1})`,
        received: false,
      }
    }
    if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
      return {
        success: false,
        message: `无效的分片大小: ${chunkSize}`,
        received: false,
      }
    }
    if (!buffer || buffer.length === 0) {
      return {
        success: false,
        message: '分片数据为空',
        received: false,
      }
    }
    if (expectedSize !== undefined && buffer.length !== expectedSize) {
      return {
        success: false,
        message: `分片大小不匹配: 预期 ${expectedSize}，实际 ${buffer.length}`,
        received: false,
      }
    }

    const existing = db.findByMd5(fileMd5)
    if (existing) {
      return {
        success: true,
        message: '文件已存在，无需上传',
        received: true,
        skip: true,
      }
    }

    if (storage.hasChunk(fileMd5, chunkIndex)) {
      return {
        success: true,
        message: '分片已存在，跳过上传',
        received: true,
        skip: true,
      }
    }

    try {
      await storage.saveChunk(fileMd5, chunkIndex, buffer)

      const status = storage.getChunkUploadStatus(fileMd5, totalChunks)
      const progress = status.uploadedChunks / totalChunks

      return {
        success: true,
        message: `分片上传成功 (${status.uploadedChunks}/${totalChunks})`,
        received: true,
      }
    } catch (error) {
      return {
        success: false,
        message: `分片上传失败: ${(error as Error).message}`,
        received: false,
      }
    }
  }

  async merge(req: MergeRequest): Promise<MergeResponse> {
    if (!req.fileMd5 || !validateMd5(req.fileMd5)) {
      return {
        success: false,
        message: '无效的文件MD5值',
      }
    }
    if (!req.fileName || req.fileName.trim().length === 0) {
      return {
        success: false,
        message: '无效的文件名',
      }
    }
    if (!Number.isInteger(req.fileSize) || req.fileSize <= 0) {
      return {
        success: false,
        message: `无效的文件大小: ${req.fileSize}`,
      }
    }
    if (!Number.isInteger(req.totalChunks) || req.totalChunks <= 0) {
      return {
        success: false,
        message: `无效的分片总数: ${req.totalChunks}`,
      }
    }
    if (!Number.isInteger(req.chunkSize) || req.chunkSize <= 0) {
      return {
        success: false,
        message: `无效的分片大小: ${req.chunkSize}`,
      }
    }

    const expectedSize = (req.totalChunks - 1) * req.chunkSize + req.chunkSize
    if (req.fileSize > expectedSize) {
      return {
        success: false,
        message: '文件大小与分片参数不匹配',
      }
    }

    const existing = db.findByMd5(req.fileMd5)
    if (existing) {
      return {
        success: true,
        message: '文件已存在',
        fileId: existing.id,
        filePath: existing.path,
      }
    }

    if (!storage.chunkDirExists(req.fileMd5)) {
      return {
        success: false,
        message: `分片目录不存在，请先上传分片`,
      }
    }

    const missingChunks = storage.getMissingChunks(req.fileMd5, req.totalChunks)
    if (missingChunks.length > 0) {
      return {
        success: false,
        message: `缺少分片: ${missingChunks.join(', ')}`,
      }
    }

    try {
      const filePath = await storage.mergeChunks(
        req.fileMd5,
        req.fileName,
        req.totalChunks,
        req.fileSize,
      )

      const record = db.create({
        id: crypto.randomUUID(),
        md5: req.fileMd5,
        name: req.fileName,
        size: req.fileSize,
        path: filePath,
      })

      return {
        success: true,
        message: '文件合并成功',
        fileId: record.id,
        filePath: record.path,
      }
    } catch (error) {
      return {
        success: false,
        message: `合并失败: ${(error as Error).message}`,
      }
    }
  }

  listFiles(): FileRecord[] {
    return db.list()
  }
}

export const fileService = new FileService()

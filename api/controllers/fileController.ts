import type { Request, Response } from 'express'
import {
  fileService,
  type SecUploadRequest,
  type MergeRequest,
  type CheckChunkStatusRequest,
} from '../services/fileService.js'

function validateMd5Format(md5: string): boolean {
  return /^[a-fA-F0-9]{32}$/.test(md5)
}

export const secUpload = async (
  req: Request<unknown, unknown, SecUploadRequest>,
  res: Response,
): Promise<void> => {
  try {
    const { fileMd5, fileName, fileSize } = req.body

    if (!fileMd5) {
      res.status(400).json({
        success: false,
        exist: false,
        message: '缺少 fileMd5 参数',
      })
      return
    }
    if (!validateMd5Format(fileMd5)) {
      res.status(400).json({
        success: false,
        exist: false,
        message: 'fileMd5 格式无效，必须是32位十六进制字符串',
      })
      return
    }
    if (!fileName || fileName.trim().length === 0) {
      res.status(400).json({
        success: false,
        exist: false,
        message: '缺少 fileName 参数',
      })
      return
    }
    if (fileSize === undefined || fileSize === null) {
      res.status(400).json({
        success: false,
        exist: false,
        message: '缺少 fileSize 参数',
      })
      return
    }
    const sizeNum = Number(fileSize)
    if (!Number.isInteger(sizeNum) || sizeNum <= 0) {
      res.status(400).json({
        success: false,
        exist: false,
        message: `fileSize 必须是正整数，当前值: ${fileSize}`,
      })
      return
    }

    const result = await fileService.secUpload({
      fileMd5,
      fileName,
      fileSize: sizeNum,
    })

    if (!result.success) {
      res.status(400).json(result)
      return
    }

    res.json(result)
  } catch (error) {
    res.status(500).json({
      success: false,
      exist: false,
      message: `秒传检查失败: ${(error as Error).message}`,
    })
  }
}

export const checkChunkStatus = async (
  req: Request<unknown, unknown, CheckChunkStatusRequest>,
  res: Response,
): Promise<void> => {
  try {
    const { fileMd5, totalChunks } = req.body

    if (!fileMd5) {
      res.status(400).json({
        success: false,
        message: '缺少 fileMd5 参数',
      })
      return
    }
    if (!validateMd5Format(fileMd5)) {
      res.status(400).json({
        success: false,
        message: 'fileMd5 格式无效，必须是32位十六进制字符串',
      })
      return
    }
    if (totalChunks === undefined || totalChunks === null) {
      res.status(400).json({
        success: false,
        message: '缺少 totalChunks 参数',
      })
      return
    }
    const totalNum = Number(totalChunks)
    if (!Number.isInteger(totalNum) || totalNum <= 0) {
      res.status(400).json({
        success: false,
        message: `totalChunks 必须是正整数，当前值: ${totalChunks}`,
      })
      return
    }

    const result = await fileService.checkChunkStatus({
      fileMd5,
      totalChunks: totalNum,
    })

    if (!result.success) {
      res.status(400).json(result)
      return
    }

    res.json(result)
  } catch (error) {
    res.status(500).json({
      success: false,
      message: `查询分片状态失败: ${(error as Error).message}`,
    })
  }
}

export const uploadChunk = async (req: Request, res: Response): Promise<void> => {
  try {
    const fileMd5 = req.body.fileMd5 as string
    const chunkIndex = Number(req.body.chunkIndex)
    const totalChunks = Number(req.body.totalChunks)
    const chunkSize = Number(req.body.chunkSize)
    const expectedSize =
      req.body.expectedSize !== undefined ? Number(req.body.expectedSize) : undefined

    if (!fileMd5) {
      res.status(400).json({
        success: false,
        message: '缺少 fileMd5 参数',
        received: false,
      })
      return
    }
    if (!validateMd5Format(fileMd5)) {
      res.status(400).json({
        success: false,
        message: 'fileMd5 格式无效，必须是32位十六进制字符串',
        received: false,
      })
      return
    }
    if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
      res.status(400).json({
        success: false,
        message: `chunkIndex 必须是非负整数，当前值: ${req.body.chunkIndex}`,
        received: false,
      })
      return
    }
    if (!Number.isInteger(totalChunks) || totalChunks <= 0) {
      res.status(400).json({
        success: false,
        message: `totalChunks 必须是正整数，当前值: ${req.body.totalChunks}`,
        received: false,
      })
      return
    }
    if (chunkIndex >= totalChunks) {
      res.status(400).json({
        success: false,
        message: `chunkIndex 超出范围: ${chunkIndex} >= ${totalChunks}`,
        received: false,
      })
      return
    }
    if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
      res.status(400).json({
        success: false,
        message: `chunkSize 必须是正整数，当前值: ${req.body.chunkSize}`,
        received: false,
      })
      return
    }
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: '缺少上传的文件数据',
        received: false,
      })
      return
    }
    if (req.file.size === 0) {
      res.status(400).json({
        success: false,
        message: '上传的分片数据为空',
        received: false,
      })
      return
    }

    const result = await fileService.uploadChunk(
      fileMd5,
      chunkIndex,
      totalChunks,
      chunkSize,
      req.file.buffer,
      expectedSize,
    )

    if (!result.success) {
      res.status(400).json(result)
      return
    }

    res.json(result)
  } catch (error) {
    res.status(500).json({
      success: false,
      message: `分片上传失败: ${(error as Error).message}`,
      received: false,
    })
  }
}

export const merge = async (
  req: Request<unknown, unknown, MergeRequest>,
  res: Response,
): Promise<void> => {
  try {
    const { fileMd5, fileName, fileSize, totalChunks, chunkSize } = req.body

    if (!fileMd5) {
      res.status(400).json({
        success: false,
        message: '缺少 fileMd5 参数',
      })
      return
    }
    if (!validateMd5Format(fileMd5)) {
      res.status(400).json({
        success: false,
        message: 'fileMd5 格式无效，必须是32位十六进制字符串',
      })
      return
    }
    if (!fileName || fileName.trim().length === 0) {
      res.status(400).json({
        success: false,
        message: '缺少 fileName 参数',
      })
      return
    }
    const sizeNum = Number(fileSize)
    if (!Number.isInteger(sizeNum) || sizeNum <= 0) {
      res.status(400).json({
        success: false,
        message: `fileSize 必须是正整数，当前值: ${fileSize}`,
      })
      return
    }
    const totalNum = Number(totalChunks)
    if (!Number.isInteger(totalNum) || totalNum <= 0) {
      res.status(400).json({
        success: false,
        message: `totalChunks 必须是正整数，当前值: ${totalChunks}`,
      })
      return
    }
    const chunkSizeNum = Number(chunkSize)
    if (!Number.isInteger(chunkSizeNum) || chunkSizeNum <= 0) {
      res.status(400).json({
        success: false,
        message: `chunkSize 必须是正整数，当前值: ${chunkSize}`,
      })
      return
    }

    const result = await fileService.merge({
      fileMd5,
      fileName,
      fileSize: sizeNum,
      totalChunks: totalNum,
      chunkSize: chunkSizeNum,
    })

    if (!result.success) {
      res.status(400).json(result)
      return
    }

    res.json(result)
  } catch (error) {
    res.status(500).json({
      success: false,
      message: `合并失败: ${(error as Error).message}`,
    })
  }
}

export const listFiles = (_req: Request, res: Response): void => {
  try {
    const files = fileService.listFiles()
    res.json({
      success: true,
      data: files,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: `获取文件列表失败: ${(error as Error).message}`,
    })
  }
}

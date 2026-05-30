export interface ChunkUploadStatus {
  totalChunks: number
  uploadedChunks: number
  uploadedSize: number
  uploadedChunksList: number[]
  missingChunks: number[]
  allChunksExist: boolean
}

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

export type FileStatus =
  | 'pending'
  | 'calculating'
  | 'checking'
  | 'sec_upload'
  | 'uploading'
  | 'merging'
  | 'success'
  | 'error'

export interface UploadFile {
  id: string
  file: File
  name: string
  size: number
  md5: string | null
  status: FileStatus
  progress: number
  currentChunk: number
  totalChunks: number
  speed: number
  error: string | null
  isSecUpload: boolean
}

export const CHUNK_SIZE = 5 * 1024 * 1024

import type {
  SecUploadRequest,
  SecUploadResponse,
  CheckChunkStatusRequest,
  CheckChunkStatusResponse,
  ChunkUploadResponse,
  MergeRequest,
  MergeResponse,
} from '../../shared/types'

const API_BASE = '/api/file'

export async function secUpload(req: SecUploadRequest): Promise<SecUploadResponse> {
  const response = await fetch(`${API_BASE}/sec-upload`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(req),
  })
  return response.json()
}

export async function checkChunkStatus(
  req: CheckChunkStatusRequest,
): Promise<CheckChunkStatusResponse> {
  const response = await fetch(`${API_BASE}/check-chunk-status`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(req),
  })
  return response.json()
}

export async function uploadChunk(
  fileMd5: string,
  chunkIndex: number,
  totalChunks: number,
  chunkSize: number,
  chunk: Blob,
  expectedSize?: number,
): Promise<ChunkUploadResponse> {
  const formData = new FormData()
  formData.append('fileMd5', fileMd5)
  formData.append('chunkIndex', String(chunkIndex))
  formData.append('totalChunks', String(totalChunks))
  formData.append('chunkSize', String(chunkSize))
  if (expectedSize !== undefined) {
    formData.append('expectedSize', String(expectedSize))
  }
  formData.append('chunk', chunk)

  const response = await fetch(`${API_BASE}/upload-chunk`, {
    method: 'POST',
    body: formData,
  })
  return response.json()
}

export async function merge(req: MergeRequest): Promise<MergeResponse> {
  const response = await fetch(`${API_BASE}/merge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(req),
  })
  return response.json()
}

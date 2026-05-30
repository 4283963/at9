import express from 'express'
import multer from 'multer'
import {
  secUpload,
  checkChunkStatus,
  uploadChunk,
  merge,
  listFiles,
} from '../controllers/fileController.js'

const router = express.Router()

const storage = multer.memoryStorage()
const upload = multer({ storage, limits: { fileSize: 6 * 1024 * 1024 } })

router.post('/sec-upload', secUpload)
router.post('/check-chunk-status', checkChunkStatus)
router.post('/upload-chunk', upload.single('chunk'), uploadChunk)
router.post('/merge', merge)
router.get('/list', listFiles)

export default router

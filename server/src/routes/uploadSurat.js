import express from 'express'
import fs from 'fs'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'

import { requireAuth, requireVerified } from '../middleware/auth.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.join(__dirname, '../../uploads/surat')

fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf'])

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    const safe = ALLOWED_EXT.has(ext) ? ext : file.mimetype === 'application/pdf' ? '.pdf' : '.jpg'
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 11)}${safe}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mt = String(file.mimetype || '').toLowerCase()
    const allowed = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ])
    if (allowed.has(mt)) return cb(null, true)
    return cb(new Error('Hanya file JPG/PNG/WebP atau PDF yang diperbolehkan'))
  },
})

const router = express.Router()

router.post(
  '/',
  requireAuth,
  requireVerified,
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ message: 'Ukuran file maksimal 2 MB' })
          }
          return res.status(400).json({ message: err.message || 'Gagal mengunggah' })
        }
        return res.status(400).json({ message: err.message || 'Gagal mengunggah' })
      }
      next()
    })
  },
  (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'Tidak ada file yang diunggah' })
    const url = `/uploads/surat/${req.file.filename}`
    return res.json({ url })
  },
)

export default router


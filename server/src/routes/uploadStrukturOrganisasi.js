import express from 'express'
import fs from 'fs'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'

import { requireAuth, requireAdmin } from '../middleware/auth.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.join(__dirname, '../../uploads/struktur-organisasi')

fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif'])

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    const safe = ALLOWED_EXT.has(ext) ? ext : '.jpg'
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 11)}${safe}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Hanya file gambar yang diperbolehkan'))
    }
  },
})

const router = express.Router()

router.post(
  '/',
  requireAuth,
  requireAdmin,
  (req, res, next) => {
    upload.single('photo')(req, res, (err) => {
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
    if (!req.file) {
      return res.status(400).json({ message: 'Tidak ada file yang diunggah' })
    }
    const url = `/uploads/struktur-organisasi/${req.file.filename}`
    return res.json({ url })
  },
)

export default router

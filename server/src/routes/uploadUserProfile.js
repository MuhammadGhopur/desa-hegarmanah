import express from 'express'
import fs from 'fs'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'

import { requireAuth } from '../middleware/auth.js'
import { pool } from '../db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.join(__dirname, '../../uploads/user-profile')

fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp'])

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
    const mt = String(file.mimetype || '').toLowerCase()
    const allowed = new Set(['image/jpeg', 'image/png', 'image/webp'])
    if (allowed.has(mt)) return cb(null, true)
    return cb(new Error('Hanya file JPG/PNG/WebP yang diperbolehkan'))
  },
})

const router = express.Router()

async function hasFotoProfilColumn() {
  const [rows] = await pool.query("SHOW COLUMNS FROM users LIKE 'foto_profil'")
  return rows.length > 0
}

async function ensureFotoProfilColumn() {
  const exists = await hasFotoProfilColumn()
  if (exists) return true
  await pool.query(
    "ALTER TABLE users ADD COLUMN foto_profil VARCHAR(500) NULL AFTER nama",
  )
  return true
}

router.post('/', requireAuth, (req, res, next) => {
  upload.single('photo')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Ukuran file maksimal 2 MB' })
      }
      return res.status(400).json({ message: err.message || 'Gagal mengunggah' })
    }
    return next()
  })
}, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Tidak ada file yang diunggah' })
  }
  const url = `/uploads/user-profile/${req.file.filename}`
  try {
    const userId = Number(req.user?.sub)
    if (!Number.isFinite(userId)) {
      return res.status(400).json({ message: 'User ID tidak valid' })
    }
    await ensureFotoProfilColumn()
    await pool.query('UPDATE users SET foto_profil = ? WHERE id = ?', [url, userId])
    return res.json({ url, persisted: true })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Gagal menyimpan foto profil' })
  }
})

export default router

import express from 'express'
import { z } from 'zod'

import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'

const router = express.Router()

const pageSchema = z.object({
  title: z.string().trim().min(3).max(200),
  content: z.string().trim().min(1),
})

// GET /api/pages/:slug - publik
router.get('/:slug', async (req, res) => {
  const slug = String(req.params.slug || '').trim()
  if (!slug) {
    return res.status(400).json({ message: 'Slug tidak valid' })
  }

  try {
    const [rows] = await pool.query(
      'SELECT slug, title, content, created_at, updated_at FROM pages WHERE slug = ? LIMIT 1',
      [slug],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Halaman tidak ditemukan' })
    }
    return res.json({ page: rows[0] })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/pages/:slug - hanya admin, upsert konten halaman
router.put('/:slug', requireAuth, requireAdmin, async (req, res) => {
  const slug = String(req.params.slug || '').trim()
  if (!slug) {
    return res.status(400).json({ message: 'Slug tidak valid' })
  }

  const parsed = pageSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const { title, content } = parsed.data

  try {
    await pool.query(
      `INSERT INTO pages (slug, title, content)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title),
         content = VALUES(content)`,
      [slug, title, content],
    )

    const [rows] = await pool.query(
      'SELECT slug, title, content, created_at, updated_at FROM pages WHERE slug = ? LIMIT 1',
      [slug],
    )

    return res.json({
      message: 'Halaman berhasil disimpan',
      page: rows[0],
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router




import express from 'express'
import { z } from 'zod'

import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'

const router = express.Router()

async function ensureTable() {
  try {
    await pool.query('SELECT 1 FROM gallery_items LIMIT 1')
  } catch (err) {
    if (err?.code === 'ER_NO_SUCH_TABLE') {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS gallery_items (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          title VARCHAR(200) NOT NULL,
          category VARCHAR(80) NOT NULL,
          image_url VARCHAR(800) NOT NULL,
          location VARCHAR(120) NULL,
          taken_at DATE NULL,
          is_published TINYINT(1) NOT NULL DEFAULT 1,
          sort_order INT NOT NULL DEFAULT 0,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          KEY idx_gallery_published_sort (is_published, sort_order, taken_at),
          KEY idx_gallery_category (category),
          KEY idx_gallery_taken_at (taken_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      )
    } else {
      throw err
    }
  }
}

const galleryItemSchema = z.object({
  title: z.string().trim().min(3).max(200),
  category: z.string().trim().min(1).max(80),
  image_url: z
    .string()
    .trim()
    .max(800)
    .refine(
      (val) => /^https?:\/\//i.test(val) || val.startsWith('/uploads/'),
      {
        message: 'image_url harus URL http(s) atau path unggahan /uploads/...',
      },
    ),
  location: z.preprocess(
    (v) => {
      if (typeof v === 'string') {
        const trimmed = v.trim()
        return trimmed === '' ? undefined : trimmed
      }
      return v
    },
    z.string().trim().max(120).optional(),
  ),
  taken_at: z.preprocess(
    (v) => {
      if (typeof v === 'string') {
        const trimmed = v.trim()
        if (trimmed === '') return undefined
        // Validasi format YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
        return undefined
      }
      return v
    },
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  ),
  is_published: z.boolean().optional(),
  sort_order: z.number().int().min(-1000000).max(1000000).optional(),
})

function toDbDate(value) {
  const v = String(value || '').trim()
  return v ? v : null
}

function toDbBool(value, fallback) {
  if (typeof value === 'boolean') return value ? 1 : 0
  return fallback
}

// GET /api/gallery - publik (hanya published)
router.get('/', async (req, res) => {
  const query = z
    .object({
      category: z.string().trim().max(80).optional(),
      q: z.string().trim().max(200).optional(),
      page: z.coerce.number().int().min(1).max(1000).optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
    })
    .safeParse(req.query)

  if (!query.success) {
    return res.status(400).json({ message: 'Query tidak valid' })
  }

  const { category, q } = query.data
  const page = query.data.page || 1
  const limit = query.data.limit || 24
  const offset = (page - 1) * limit

  try {
    await ensureTable()

    const where = ['is_published = 1']
    const params = []
    if (category) {
      where.push('category = ?')
      params.push(category)
    }
    if (q) {
      where.push('(title LIKE ? OR location LIKE ?)')
      params.push(`%${q}%`, `%${q}%`)
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

    const [rows] = await pool.query(
      `SELECT id, title, category, image_url, location, taken_at, sort_order, created_at, updated_at
       FROM gallery_items
       ${whereSql}
       ORDER BY sort_order DESC, taken_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    )

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total
       FROM gallery_items
       ${whereSql}`,
      params,
    )

    const [catRows] = await pool.query(
      `SELECT category, COUNT(*) as total
       FROM gallery_items
       WHERE is_published = 1
       GROUP BY category
       ORDER BY total DESC, category ASC`,
    )

    return res.json({
      items: rows,
      pagination: {
        page,
        limit,
        total: Number(countRows?.[0]?.total || 0),
      },
      categories: catRows,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/gallery/admin - admin (lihat semua termasuk unpublished)
router.get('/admin', requireAuth, requireAdmin, async (req, res) => {
  const query = z
    .object({
      category: z.string().trim().max(80).optional(),
      q: z.string().trim().max(200).optional(),
      published: z.enum(['0', '1']).optional(),
      page: z.coerce.number().int().min(1).max(1000).optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
    })
    .safeParse(req.query)

  if (!query.success) {
    return res.status(400).json({ message: 'Query tidak valid' })
  }

  const { category, q, published } = query.data
  const page = query.data.page || 1
  const limit = query.data.limit || 50
  const offset = (page - 1) * limit

  try {
    await ensureTable()

    const where = []
    const params = []
    if (typeof published !== 'undefined') {
      where.push('is_published = ?')
      params.push(Number(published))
    }
    if (category) {
      where.push('category = ?')
      params.push(category)
    }
    if (q) {
      where.push('(title LIKE ? OR location LIKE ?)')
      params.push(`%${q}%`, `%${q}%`)
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

    const [rows] = await pool.query(
      `SELECT id, title, category, image_url, location, taken_at, is_published, sort_order, created_at, updated_at
       FROM gallery_items
       ${whereSql}
       ORDER BY sort_order DESC, taken_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    )

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total
       FROM gallery_items
       ${whereSql}`,
      params,
    )

    const [catRows] = await pool.query(
      `SELECT category, COUNT(*) as total
       FROM gallery_items
       GROUP BY category
       ORDER BY total DESC, category ASC`,
    )

    return res.json({
      items: rows,
      pagination: {
        page,
        limit,
        total: Number(countRows?.[0]?.total || 0),
      },
      categories: catRows,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/gallery - admin create
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = galleryItemSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: 'Validasi gagal', issues: parsed.error.issues })
  }

  const v = parsed.data
  try {
    await ensureTable()
    const [result] = await pool.query(
      `INSERT INTO gallery_items (title, category, image_url, location, taken_at, is_published, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        v.title,
        v.category,
        v.image_url,
        v.location ? v.location : null,
        toDbDate(v.taken_at),
        toDbBool(v.is_published, 1),
        typeof v.sort_order === 'number' ? v.sort_order : 0,
      ],
    )
    return res.status(201).json({ message: 'Item galeri berhasil dibuat', id: result.insertId })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/gallery/:id - admin update
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID tidak valid' })

  const parsed = galleryItemSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: 'Validasi gagal', issues: parsed.error.issues })
  }

  const v = parsed.data
  try {
    await ensureTable()
    const [result] = await pool.query(
      `UPDATE gallery_items
       SET title = ?, category = ?, image_url = ?, location = ?, taken_at = ?, is_published = ?, sort_order = ?
       WHERE id = ?
       LIMIT 1`,
      [
        v.title,
        v.category,
        v.image_url,
        v.location ? v.location : null,
        toDbDate(v.taken_at),
        toDbBool(v.is_published, 1),
        typeof v.sort_order === 'number' ? v.sort_order : 0,
        id,
      ],
    )
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Item tidak ditemukan' })
    return res.json({ message: 'Item galeri berhasil diperbarui' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /api/gallery/:id - admin delete
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID tidak valid' })

  try {
    await ensureTable()
    const [result] = await pool.query('DELETE FROM gallery_items WHERE id = ? LIMIT 1', [id])
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Item tidak ditemukan' })
    return res.json({ message: 'Item galeri berhasil dihapus' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router



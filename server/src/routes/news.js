import express from 'express'
import { z } from 'zod'

import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'

const router = express.Router()

async function ensureTable() {
  try {
    await pool.query('SELECT 1 FROM news_items LIMIT 1')
  } catch (err) {
    if (err?.code === 'ER_NO_SUCH_TABLE') {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS news_items (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          title VARCHAR(200) NOT NULL,
          category VARCHAR(80) NOT NULL,
          summary TEXT NOT NULL,
          image_url VARCHAR(800) NULL,
          published_at DATE NULL,
          is_published TINYINT(1) NOT NULL DEFAULT 1,
          sort_order INT NOT NULL DEFAULT 0,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          KEY idx_news_published_sort (is_published, sort_order, published_at),
          KEY idx_news_category (category),
          KEY idx_news_published_at (published_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      )
    } else {
      throw err
    }
  }
}

const newsImageUrlSchema = z.preprocess(
  (val) => (val === undefined || val === null ? '' : val),
  z
    .string()
    .trim()
    .max(800)
    .refine(
      (v) =>
        v === '' ||
        /^https?:\/\//i.test(v) ||
        /^\/uploads\//.test(v),
      {
        message:
          'Gambar berita harus URL http(s) atau path unggahan /uploads/...',
      },
    )
    .transform((v) => (v === '' ? undefined : v)),
)

const newsItemSchema = z.object({
  title: z.string().trim().min(3).max(200),
  category: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(10),
  image_url: newsImageUrlSchema,
  published_at: z
    .preprocess(
      (v) => {
        if (typeof v === 'string') {
          const trimmed = v.trim()
          if (!trimmed) return undefined
          if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
          return undefined
        }
        return v
      },
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    )
    .optional(),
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

// GET /api/news - publik (hanya published)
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
  const limit = query.data.limit || 12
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
      where.push('(title LIKE ? OR summary LIKE ?)')
      params.push(`%${q}%`, `%${q}%`)
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

    const [rows] = await pool.query(
      `SELECT id, title, category, summary, image_url, published_at, sort_order, created_at, updated_at
       FROM news_items
       ${whereSql}
       ORDER BY sort_order DESC, published_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    )

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total
       FROM news_items
       ${whereSql}`,
      params,
    )

    const [catRows] = await pool.query(
      `SELECT category, COUNT(*) as total
       FROM news_items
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

// GET /api/news/admin - admin (lihat semua termasuk unpublished)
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
      where.push('(title LIKE ? OR summary LIKE ?)')
      params.push(`%${q}%`, `%${q}%`)
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

    const [rows] = await pool.query(
      `SELECT id, title, category, summary, image_url, published_at, is_published, sort_order, created_at, updated_at
       FROM news_items
       ${whereSql}
       ORDER BY sort_order DESC, published_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    )

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total
       FROM news_items
       ${whereSql}`,
      params,
    )

    const [catRows] = await pool.query(
      `SELECT category, COUNT(*) as total
       FROM news_items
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

// GET /api/news/:id - detail publik (hanya berita yang published)
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id) || id < 1) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  try {
    await ensureTable()
    const [rows] = await pool.query(
      `SELECT id, title, category, summary, image_url, published_at, sort_order, created_at, updated_at
       FROM news_items
       WHERE id = ? AND is_published = 1
       LIMIT 1`,
      [id],
    )
    if (!rows?.length) {
      return res.status(404).json({ message: 'Berita tidak ditemukan' })
    }
    return res.json({ item: rows[0] })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/news - admin create
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = newsItemSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: 'Validasi gagal', issues: parsed.error.issues })
  }

  const v = parsed.data
  try {
    await ensureTable()
    const [result] = await pool.query(
      `INSERT INTO news_items (title, category, summary, image_url, published_at, is_published, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        v.title,
        v.category,
        v.summary,
        v.image_url ? v.image_url : null,
        toDbDate(v.published_at),
        toDbBool(v.is_published, 1),
        typeof v.sort_order === 'number' ? v.sort_order : 0,
      ],
    )
    return res
      .status(201)
      .json({ message: 'Berita berhasil dibuat', id: result.insertId })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/news/:id - admin update
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID tidak valid' })

  const parsed = newsItemSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: 'Validasi gagal', issues: parsed.error.issues })
  }

  const v = parsed.data
  try {
    await ensureTable()
    const [result] = await pool.query(
      `UPDATE news_items
       SET title = ?, category = ?, summary = ?, image_url = ?, published_at = ?, is_published = ?, sort_order = ?
       WHERE id = ?
       LIMIT 1`,
      [
        v.title,
        v.category,
        v.summary,
        v.image_url ? v.image_url : null,
        toDbDate(v.published_at),
        toDbBool(v.is_published, 1),
        typeof v.sort_order === 'number' ? v.sort_order : 0,
        id,
      ],
    )
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Berita tidak ditemukan' })
    }
    return res.json({ message: 'Berita berhasil diperbarui' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /api/news/:id - admin delete
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id)) return res.status(400).json({ message: 'ID tidak valid' })

  try {
    await ensureTable()
    const [result] = await pool.query('DELETE FROM news_items WHERE id = ? LIMIT 1', [id])
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Berita tidak ditemukan' })
    }
    return res.json({ message: 'Berita berhasil dihapus' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router




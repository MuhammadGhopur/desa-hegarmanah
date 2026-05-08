import express from 'express'
import { z } from 'zod'

import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'

const router = express.Router()

async function ensureTable() {
  try {
    await pool.query('SELECT 1 FROM agenda_items LIMIT 1')
  } catch (err) {
    if (err?.code === 'ER_NO_SUCH_TABLE') {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS agenda_items (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          title VARCHAR(200) NOT NULL,
          agenda_date DATE NOT NULL,
          location VARCHAR(120) NULL,
          description TEXT NULL,
          is_published TINYINT(1) NOT NULL DEFAULT 1,
          sort_order INT NOT NULL DEFAULT 0,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          KEY idx_agenda_published_sort (is_published, sort_order, agenda_date),
          KEY idx_agenda_date (agenda_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      )
    } else {
      throw err
    }
  }
}

const agendaSchema = z.object({
  title: z.string().trim().min(3).max(200),
  date: z.preprocess(
    (v) => {
      if (typeof v === 'string') {
        const trimmed = v.trim()
        if (!trimmed) return undefined
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
        return undefined
      }
      return v
    },
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ),
  location: z.preprocess(
    (v) => {
      if (typeof v === 'string') {
        const trimmed = v.trim()
        return trimmed ? trimmed : undefined
      }
      return v
    },
    z.string().trim().max(120).optional(),
  ),
  description: z.preprocess(
    (v) => {
      if (typeof v === 'string') {
        const trimmed = v.trim()
        return trimmed ? trimmed : undefined
      }
      return v
    },
    z.string().trim().max(2000).optional(),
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

// GET /api/agenda - publik (hanya published)
router.get('/', async (req, res) => {
  const query = z
    .object({
      q: z.string().trim().max(200).optional(),
      page: z.coerce.number().int().min(1).max(1000).optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
    })
    .safeParse(req.query)

  if (!query.success) {
    return res.status(400).json({ message: 'Query tidak valid' })
  }

  const { q } = query.data
  const page = query.data.page || 1
  const limit = query.data.limit || 12
  const offset = (page - 1) * limit

  try {
    await ensureTable()

    const where = ['is_published = 1']
    const params = []
    if (q) {
      where.push('(title LIKE ? OR location LIKE ? OR description LIKE ?)')
      params.push(`%${q}%`, `%${q}%`, `%${q}%`)
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

    const [rows] = await pool.query(
      `SELECT id, title, agenda_date as date, location, description, sort_order, created_at, updated_at
       FROM agenda_items
       ${whereSql}
       ORDER BY sort_order DESC, agenda_date DESC, id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    )

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total
       FROM agenda_items
       ${whereSql}`,
      params,
    )

    return res.json({
      items: rows,
      pagination: {
        page,
        limit,
        total: Number(countRows?.[0]?.total || 0),
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/agenda/admin - admin (lihat semua termasuk unpublished)
router.get('/admin', requireAuth, requireAdmin, async (req, res) => {
  const query = z
    .object({
      q: z.string().trim().max(200).optional(),
      published: z.enum(['0', '1']).optional(),
      page: z.coerce.number().int().min(1).max(1000).optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
    })
    .safeParse(req.query)

  if (!query.success) {
    return res.status(400).json({ message: 'Query tidak valid' })
  }

  const { q, published } = query.data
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
    if (q) {
      where.push('(title LIKE ? OR location LIKE ? OR description LIKE ?)')
      params.push(`%${q}%`, `%${q}%`, `%${q}%`)
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

    const [rows] = await pool.query(
      `SELECT id, title, agenda_date as date, location, description, is_published, sort_order, created_at, updated_at
       FROM agenda_items
       ${whereSql}
       ORDER BY sort_order DESC, agenda_date DESC, id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    )

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total
       FROM agenda_items
       ${whereSql}`,
      params,
    )

    return res.json({
      items: rows,
      pagination: {
        page,
        limit,
        total: Number(countRows?.[0]?.total || 0),
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/agenda - admin
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = agendaSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const { title, date, location, description, is_published, sort_order } = parsed.data

  try {
    await ensureTable()

    const payload = [
      title,
      toDbDate(date),
      location || null,
      description || null,
      toDbBool(is_published, 1),
      Number.isFinite(sort_order) ? sort_order : 0,
    ]

    const [result] = await pool.query(
      `INSERT INTO agenda_items (title, agenda_date, location, description, is_published, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
      payload,
    )

    const [rows] = await pool.query(
      `SELECT id, title, agenda_date as date, location, description, is_published, sort_order, created_at, updated_at
       FROM agenda_items
       WHERE id = ? LIMIT 1`,
      [result.insertId],
    )

    return res.status(201).json({
      message: 'Agenda berhasil ditambahkan',
      item: rows?.[0] || null,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/agenda/:id - admin
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id) || id <= 0) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  const parsed = agendaSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const { title, date, location, description, is_published, sort_order } = parsed.data

  try {
    await ensureTable()

    const payload = [
      title,
      toDbDate(date),
      location || null,
      description || null,
      toDbBool(is_published, 1),
      Number.isFinite(sort_order) ? sort_order : 0,
      id,
    ]

    const [result] = await pool.query(
      `UPDATE agenda_items
       SET title = ?, agenda_date = ?, location = ?, description = ?, is_published = ?, sort_order = ?
       WHERE id = ?`,
      payload,
    )

    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Agenda tidak ditemukan' })
    }

    const [rows] = await pool.query(
      `SELECT id, title, agenda_date as date, location, description, is_published, sort_order, created_at, updated_at
       FROM agenda_items
       WHERE id = ? LIMIT 1`,
      [id],
    )

    return res.json({
      message: 'Agenda berhasil diperbarui',
      item: rows?.[0] || null,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /api/agenda/:id - admin
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isFinite(id) || id <= 0) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  try {
    await ensureTable()

    const [result] = await pool.query('DELETE FROM agenda_items WHERE id = ?', [id])
    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Agenda tidak ditemukan' })
    }

    return res.json({ message: 'Agenda berhasil dihapus' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router

import express from 'express'
import { z } from 'zod'

import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'

const router = express.Router()

function safeJsonParse(value, fallback) {
  try {
    if (!value) return fallback
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

function getDefaultDataMasjid() {
  return {
    ringkasan: {
      totalMasjid: 0,
      totalMushola: 0,
    },
    distribusi: {
      title: 'Distribusi fasilitas',
    },
    peta: {
      title: 'Peta lokasi',
      imageUrl: '',
      markers: [],
    },
    tabelRingkasan: {
      title: 'Ringkasan fasilitas peribadatan',
    },
    inventaris: {
      title: 'Daftar inventaris tempat peribadatan',
      rows: [],
    },
    importance: {
      title: '',
      text: '',
    },
  }
}

const positiveInt = z.number().int().nonnegative()

const markerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  size: z.enum(['sm', 'md', 'lg']).optional(),
})

const inventarisRowSchema = z.object({
  nama: z.string().trim().min(1).max(200),
  jenis: z.enum(['MASJID', 'MUSHOLA']),
  alamat: z.string().trim().min(1).max(200),
  ketua: z.string().trim().min(1).max(200),
})

const petaImageUrlSchema = z
  .string()
  .trim()
  .max(800)
  .refine(
    (val) =>
      val === '' || /^https?:\/\//i.test(val) || /^\/uploads\//.test(val),
    {
      message: 'Gambar peta harus URL http(s) atau path unggahan /uploads/...',
    },
  )

const dataMasjidSchema = z.object({
  ringkasan: z.object({
    totalMasjid: positiveInt,
    totalMushola: positiveInt,
  }),
  distribusi: z.object({
    title: z.string().trim().min(3).max(120),
  }),
  peta: z.object({
    title: z.string().trim().min(3).max(120),
    imageUrl: petaImageUrlSchema,
    markers: z.array(markerSchema).max(30),
  }),
  tabelRingkasan: z.object({
    title: z.string().trim().min(3).max(200),
  }),
  inventaris: z.object({
    title: z.string().trim().min(3).max(200),
    rows: z.array(inventarisRowSchema).max(200),
  }),
  importance: z.object({
    title: z.string().trim().max(120),
    text: z.string().trim().max(3000),
  }),
})

async function ensureSeedIfMissing() {
  try {
    const [rows] = await pool.query(
      `SELECT id, data_json, updated_at
       FROM data_masjid
       WHERE id = 1
       LIMIT 1`,
    )
    if (rows.length > 0) return rows[0]
  } catch (err) {
    if (err?.code === 'ER_NO_SUCH_TABLE') {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS data_masjid (
          id TINYINT UNSIGNED NOT NULL,
          data_json MEDIUMTEXT NOT NULL,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      )
    } else {
      throw err
    }
  }

  const seeded = getDefaultDataMasjid()
  await pool.query(
    `INSERT INTO data_masjid (id, data_json)
     VALUES (1, ?)`,
    [JSON.stringify(seeded)],
  )

  const [after] = await pool.query(
    `SELECT id, data_json, updated_at
     FROM data_masjid
     WHERE id = 1
     LIMIT 1`,
  )
  return after[0]
}

// GET /api/data-masjid - publik
router.get('/', async (req, res) => {
  try {
    const row = await ensureSeedIfMissing()
    const data = safeJsonParse(row.data_json, null)
    return res.json({
      dataMasjid: data,
      updated_at: row.updated_at,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/data-masjid - admin
router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = dataMasjidSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const data = parsed.data
  try {
    await pool.query(
      `INSERT INTO data_masjid (id, data_json)
       VALUES (1, ?)
       ON DUPLICATE KEY UPDATE
         data_json = VALUES(data_json)`,
      [JSON.stringify(data)],
    )

    const [rows] = await pool.query(
      `SELECT id, data_json, updated_at
       FROM data_masjid
       WHERE id = 1
       LIMIT 1`,
    )

    const row = rows[0]
    return res.json({
      message: 'Data masjid berhasil disimpan',
      dataMasjid: safeJsonParse(row.data_json, null),
      updated_at: row.updated_at,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router



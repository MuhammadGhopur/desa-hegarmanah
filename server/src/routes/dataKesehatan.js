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

function getDefaultDataKesehatan() {
  return {
    narasi: {
      title: '',
      paragraphs: [],
      highlight: '',
      imageUrl: '',
    },
    tenaga: {
      title: '',
      rows: [],
      total: 0,
    },
    kelahiran: {
      title: '',
      rows: [],
    },
    birthTrend: {
      title: '',
      rows: [],
    },
    resourceSummary: {
      title: '',
      total: 0,
      tenagaMedis: 0,
      kader: 0,
    },
    summary: {
      title: '',
      text: '',
    },
  }
}

const positiveInt = z.number().int().nonnegative()

const tenagaRowSchema = z.object({
  category: z.string().trim().min(1).max(80),
  type: z.string().trim().min(1).max(80),
  jumlah: positiveInt,
})

const kelahiranRowSchema = z.object({
  year: z.number().int().min(1900).max(3000),
  lahirHidup: positiveInt,
  kematianBayi: positiveInt,
  status: z.string().trim().max(80),
})

const birthTrendRowSchema = z.object({
  year: z.number().int().min(1900).max(3000),
  value: positiveInt,
})

const narasiImageUrlSchema = z
  .string()
  .trim()
  .max(800)
  .refine(
    (val) =>
      val === '' || /^https?:\/\//i.test(val) || /^\/uploads\//.test(val),
    {
      message: 'Gambar narasi harus URL http(s) atau path unggahan /uploads/...',
    },
  )

const dataKesehatanSchema = z.object({
  narasi: z.object({
    title: z.string().trim().max(120),
    paragraphs: z.array(z.string().trim().max(1000)).max(5),
    highlight: z.string().trim().max(300),
    imageUrl: narasiImageUrlSchema,
  }),
  tenaga: z.object({
    title: z.string().trim().max(200),
    rows: z.array(tenagaRowSchema).max(50),
    total: positiveInt,
  }),
  kelahiran: z.object({
    title: z.string().trim().max(200),
    rows: z.array(kelahiranRowSchema).max(50),
  }),
  birthTrend: z.object({
    title: z.string().trim().max(200),
    rows: z.array(birthTrendRowSchema).max(20),
  }),
  resourceSummary: z.object({
    title: z.string().trim().max(200),
    total: positiveInt,
    tenagaMedis: positiveInt,
    kader: positiveInt,
  }),
  summary: z.object({
    title: z.string().trim().max(120),
    text: z.string().trim().max(2000),
  }),
})

async function ensureSeedIfMissing() {
  try {
    const [rows] = await pool.query(
      `SELECT id, data_json, updated_at
       FROM data_kesehatan
       WHERE id = 1
       LIMIT 1`,
    )
    if (rows.length > 0) return rows[0]
  } catch (err) {
    if (err?.code === 'ER_NO_SUCH_TABLE') {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS data_kesehatan (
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

  const seeded = getDefaultDataKesehatan()
  await pool.query(
    `INSERT INTO data_kesehatan (id, data_json)
     VALUES (1, ?)`,
    [JSON.stringify(seeded)],
  )

  const [after] = await pool.query(
    `SELECT id, data_json, updated_at
     FROM data_kesehatan
     WHERE id = 1
     LIMIT 1`,
  )
  return after[0]
}

// GET /api/data-kesehatan - publik
router.get('/', async (req, res) => {
  try {
    const row = await ensureSeedIfMissing()
    const data = safeJsonParse(row.data_json, null)
    return res.json({
      dataKesehatan: data,
      updated_at: row.updated_at,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/data-kesehatan - admin
router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = dataKesehatanSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const data = parsed.data
  try {
    await pool.query(
      `INSERT INTO data_kesehatan (id, data_json)
       VALUES (1, ?)
       ON DUPLICATE KEY UPDATE
         data_json = VALUES(data_json)`,
      [JSON.stringify(data)],
    )

    const [rows] = await pool.query(
      `SELECT id, data_json, updated_at
       FROM data_kesehatan
       WHERE id = 1
       LIMIT 1`,
    )

    const row = rows[0]
    return res.json({
      message: 'Data kesehatan berhasil disimpan',
      dataKesehatan: safeJsonParse(row.data_json, null),
      updated_at: row.updated_at,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router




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

function getDefaultDataPenduduk() {
  const y = new Date().getFullYear()
  return {
    narasi: {
      title: '',
      text: '',
      highlight: '',
      imageUrl: '',
    },
    ringkasan: {
      year: y,
      total: 0,
      growthPercent: 0,
      growthFromYear: y - 1,
      male: 0,
      female: 0,
      kk: 0,
    },
    perkembangan: {
      title: '',
      rows: [],
    },
    chart: {
      title: '',
      series: [],
    },
    dusun: {
      title: '',
      year: y,
      rows: [],
    },
  }
}

const positiveInt = z.number().int().nonnegative()

const perkembanganRowSchema = z.object({
  year: z.number().int().min(1900).max(3000),
  male: positiveInt,
  female: positiveInt,
  total: positiveInt,
  kk: positiveInt,
})

const chartPointSchema = z.object({
  year: z.number().int().min(1900).max(3000),
  total: positiveInt,
})

const dusunRowSchema = z.object({
  dusun: z.string().trim().min(1).max(80),
  male: positiveInt,
  female: positiveInt,
  total: positiveInt,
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

const dataPendudukSchema = z.object({
  narasi: z.object({
    title: z.string().trim().max(120),
    text: z.string().trim().max(2000),
    highlight: z.string().trim().max(300),
    imageUrl: narasiImageUrlSchema,
  }),
  ringkasan: z.object({
    year: z.number().int().min(1900).max(3000),
    total: positiveInt,
    growthPercent: z.number().min(-100).max(1000),
    growthFromYear: z.number().int().min(1900).max(3000),
    male: positiveInt,
    female: positiveInt,
    kk: positiveInt,
  }),
  perkembangan: z.object({
    title: z.string().trim().max(200),
    rows: z.array(perkembanganRowSchema).max(50),
  }),
  chart: z.object({
    title: z.string().trim().max(200),
    series: z.array(chartPointSchema).max(20),
  }),
  dusun: z.object({
    title: z.string().trim().max(200),
    year: z.number().int().min(1900).max(3000),
    rows: z.array(dusunRowSchema).max(50),
  }),
})

async function ensureSeedIfMissing() {
  try {
    const [rows] = await pool.query(
      `SELECT id, data_json, updated_at
       FROM data_penduduk
       WHERE id = 1
       LIMIT 1`,
    )
    if (rows.length > 0) return rows[0]
  } catch (err) {
    // Jika tabel belum dibuat (schema.sql belum di-import), buat tabel ini saja agar fitur tetap jalan.
    if (err?.code === 'ER_NO_SUCH_TABLE') {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS data_penduduk (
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

  const seeded = getDefaultDataPenduduk()
  await pool.query(
    `INSERT INTO data_penduduk (id, data_json)
     VALUES (1, ?)`,
    [JSON.stringify(seeded)],
  )

  const [after] = await pool.query(
    `SELECT id, data_json, updated_at
     FROM data_penduduk
     WHERE id = 1
     LIMIT 1`,
  )
  return after[0]
}

// GET /api/data-penduduk - publik
router.get('/', async (req, res) => {
  try {
    const row = await ensureSeedIfMissing()
    const data = safeJsonParse(row.data_json, null)
    return res.json({
      dataPenduduk: data,
      updated_at: row.updated_at,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/data-penduduk - admin (upsert singleton id=1)
router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = dataPendudukSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const data = parsed.data
  try {
    await pool.query(
      `INSERT INTO data_penduduk (id, data_json)
       VALUES (1, ?)
       ON DUPLICATE KEY UPDATE
         data_json = VALUES(data_json)`,
      [JSON.stringify(data)],
    )

    const [rows] = await pool.query(
      `SELECT id, data_json, updated_at
       FROM data_penduduk
       WHERE id = 1
       LIMIT 1`,
    )

    const row = rows[0]
    return res.json({
      message: 'Data penduduk berhasil disimpan',
      dataPenduduk: safeJsonParse(row.data_json, null),
      updated_at: row.updated_at,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router



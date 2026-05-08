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

function getDefaultDataPendidikan() {
  return {
    narasi: {
      title: '',
      text: '',
      quote: '',
      imageUrl: '',
    },
    ringkasan: {
      totalGuru: 0,
      totalMurid: 0,
      totalSekolah: 0,
    },
    sekolah: {
      title: '',
      rows: [],
    },
    statistikMurid: {
      title: '',
      rows: [],
    },
    statistikGuru: {
      title: '',
      rows: [],
    },
    summary: {
      title: '',
      text: '',
    },
  }
}

const positiveInt = z.number().int().nonnegative()

const sekolahRowSchema = z.object({
  nama: z.string().trim().min(1).max(200),
  guru: positiveInt,
  murid: positiveInt,
  lokasi: z.string().trim().min(1).max(80),
})

const statistikMuridRowSchema = z.object({
  label: z.string().trim().min(1).max(120),
  murid: positiveInt,
})

const statistikGuruRowSchema = z.object({
  label: z.string().trim().min(1).max(120),
  guru: positiveInt,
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

const dataPendidikanSchema = z.object({
  narasi: z.object({
    title: z.string().trim().max(120),
    text: z.string().trim().max(2000),
    quote: z.string().trim().max(300),
    imageUrl: narasiImageUrlSchema,
  }),
  ringkasan: z.object({
    totalGuru: positiveInt,
    totalMurid: positiveInt,
    totalSekolah: positiveInt,
  }),
  sekolah: z.object({
    title: z.string().trim().max(200),
    rows: z.array(sekolahRowSchema).max(50),
  }),
  statistikMurid: z.object({
    title: z.string().trim().max(200),
    rows: z.array(statistikMuridRowSchema).max(50),
  }),
  statistikGuru: z.object({
    title: z.string().trim().max(200),
    rows: z.array(statistikGuruRowSchema).max(50),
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
       FROM data_pendidikan
       WHERE id = 1
       LIMIT 1`,
    )
    if (rows.length > 0) return rows[0]
  } catch (err) {
    if (err?.code === 'ER_NO_SUCH_TABLE') {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS data_pendidikan (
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

  const seeded = getDefaultDataPendidikan()
  await pool.query(
    `INSERT INTO data_pendidikan (id, data_json)
     VALUES (1, ?)`,
    [JSON.stringify(seeded)],
  )

  const [after] = await pool.query(
    `SELECT id, data_json, updated_at
     FROM data_pendidikan
     WHERE id = 1
     LIMIT 1`,
  )
  return after[0]
}

// GET /api/data-pendidikan - publik
router.get('/', async (req, res) => {
  try {
    const row = await ensureSeedIfMissing()
    const data = safeJsonParse(row.data_json, null)
    return res.json({
      dataPendidikan: data,
      updated_at: row.updated_at,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/data-pendidikan - admin
router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = dataPendidikanSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const data = parsed.data
  try {
    await pool.query(
      `INSERT INTO data_pendidikan (id, data_json)
       VALUES (1, ?)
       ON DUPLICATE KEY UPDATE
         data_json = VALUES(data_json)`,
      [JSON.stringify(data)],
    )

    const [rows] = await pool.query(
      `SELECT id, data_json, updated_at
       FROM data_pendidikan
       WHERE id = 1
       LIMIT 1`,
    )

    const row = rows[0]
    return res.json({
      message: 'Data pendidikan berhasil disimpan',
      dataPendidikan: safeJsonParse(row.data_json, null),
      updated_at: row.updated_at,
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router




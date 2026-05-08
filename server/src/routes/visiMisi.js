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

const misiItemSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    desc: z.string().optional(),
  })
  .transform(({ title }) => ({ title }))

const tujuanItemSchema = z.object({
  text: z.string().trim().min(1).max(300),
})

const sasaranItemSchema = z.object({
  category: z.string().trim().min(1).max(120),
  items: z.array(z.string().trim().min(1).max(200)).min(1).max(20),
})

const visiMisiSchema = z.object({
  visi: z.string().trim().min(1),
  misi: z.array(misiItemSchema).max(50),
  tujuan: z.array(tujuanItemSchema).max(100),
  sasaran: z.array(sasaranItemSchema).max(50),
})

// GET /api/visi-misi - publik
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, visi, misi_json, tujuan_json, sasaran_json, updated_at
       FROM visi_misi
       WHERE id = 1
       LIMIT 1`,
    )

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Visi & misi belum diisi' })
    }

    const row = rows[0]
    return res.json({
      visiMisi: {
        visi: row.visi,
        misi: safeJsonParse(row.misi_json, []),
        tujuan: safeJsonParse(row.tujuan_json, []),
        sasaran: safeJsonParse(row.sasaran_json, []),
        updated_at: row.updated_at,
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/visi-misi - admin (upsert singleton id=1)
router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = visiMisiSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const data = parsed.data

  const misi_json = JSON.stringify(data.misi || [])
  const tujuan_json = JSON.stringify(data.tujuan || [])
  const sasaran_json = JSON.stringify(data.sasaran || [])

  try {
    await pool.query(
      `INSERT INTO visi_misi (
        id,
        visi,
        misi_json,
        tujuan_json,
        sasaran_json
      ) VALUES (1, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        visi = VALUES(visi),
        misi_json = VALUES(misi_json),
        tujuan_json = VALUES(tujuan_json),
        sasaran_json = VALUES(sasaran_json)`,
      [data.visi, misi_json, tujuan_json, sasaran_json],
    )

    const [rows] = await pool.query(
      `SELECT id, visi, misi_json, tujuan_json, sasaran_json, updated_at
       FROM visi_misi
       WHERE id = 1
       LIMIT 1`,
    )

    const row = rows[0]
    return res.json({
      message: 'Visi & misi berhasil disimpan',
      visiMisi: {
        visi: row.visi,
        misi: safeJsonParse(row.misi_json, []),
        tujuan: safeJsonParse(row.tujuan_json, []),
        sasaran: safeJsonParse(row.sasaran_json, []),
        updated_at: row.updated_at,
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router



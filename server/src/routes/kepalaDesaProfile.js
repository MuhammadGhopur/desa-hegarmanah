import express from 'express'
import { z } from 'zod'

import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'
import { sanitizeRichTextHtml } from '../utils/sanitize.js'

const router = express.Router()

function toNullableString(value) {
  if (value === null || value === undefined) return null
  const text = String(value).trim()
  return text || null
}

const kepalaDesaProfileSchema = z.object({
  nama: z.string().trim().min(3).max(120),
  periode: z.string().trim().min(3).max(80),
  sambutan_html: z.string().trim().min(10).max(20000),
  foto_url: z.string().trim().max(800).optional().nullable(),
  tempat_lahir: z.string().trim().max(120).optional().nullable(),
  tanggal_lahir: z.string().trim().max(30).optional().nullable(),
  pendidikan_terakhir: z.string().trim().max(120).optional().nullable(),
  motto: z.string().trim().max(255).optional().nullable(),
})

// GET /api/kepala-desa-profile - publik
router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, nama, periode, sambutan_html, foto_url, tempat_lahir, tanggal_lahir,
              pendidikan_terakhir, motto, updated_at
       FROM kepala_desa_profile
       WHERE id = 1
       LIMIT 1`,
    )

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Profil kepala desa belum diisi' })
    }

    const row = rows[0]
    return res.json({
      profile: {
        ...row,
        sambutan_html: sanitizeRichTextHtml(row.sambutan_html),
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/kepala-desa-profile - admin (upsert singleton id=1)
router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = kepalaDesaProfileSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const data = parsed.data
  const sambutan_html = sanitizeRichTextHtml(data.sambutan_html)

  try {
    await pool.query(
      `INSERT INTO kepala_desa_profile (
        id, nama, periode, sambutan_html, foto_url, tempat_lahir, tanggal_lahir,
        pendidikan_terakhir, motto
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        nama = VALUES(nama),
        periode = VALUES(periode),
        sambutan_html = VALUES(sambutan_html),
        foto_url = VALUES(foto_url),
        tempat_lahir = VALUES(tempat_lahir),
        tanggal_lahir = VALUES(tanggal_lahir),
        pendidikan_terakhir = VALUES(pendidikan_terakhir),
        motto = VALUES(motto)`,
      [
        data.nama,
        data.periode,
        sambutan_html,
        toNullableString(data.foto_url),
        toNullableString(data.tempat_lahir),
        toNullableString(data.tanggal_lahir),
        toNullableString(data.pendidikan_terakhir),
        toNullableString(data.motto),
      ],
    )

    const [rows] = await pool.query(
      `SELECT id, nama, periode, sambutan_html, foto_url, tempat_lahir, tanggal_lahir,
              pendidikan_terakhir, motto, updated_at
       FROM kepala_desa_profile
       WHERE id = 1
       LIMIT 1`,
    )

    return res.json({
      message: 'Profil kepala desa berhasil disimpan',
      profile: {
        ...rows[0],
        sambutan_html: sanitizeRichTextHtml(rows[0].sambutan_html),
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router

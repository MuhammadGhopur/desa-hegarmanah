import express from 'express'
import { z } from 'zod'

import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'
import { sanitizeRichTextHtml } from '../utils/sanitize.js'

const router = express.Router()

function safeJsonParse(value, fallback) {
  try {
    if (!value) return fallback
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

const optionalPhotoRef = z.preprocess(
  (v) => {
    if (v == null) return ''
    return String(v).trim()
  },
  z
    .string()
    .max(800)
    .refine((val) => !val || /^https?:\/\//i.test(val) || val.startsWith('/uploads/'), {
      message: 'Foto harus URL http(s) atau path unggahan (/uploads/...)',
    }),
)

const perangkatItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  period: z.string().trim().max(120).optional().or(z.literal('')),
  photoUrl: optionalPhotoRef,
  active: z.boolean().optional(),
})

const prestasiItemSchema = z.object({
  title: z.string().trim().min(1).max(200),
  year: z.string().trim().max(20).optional().or(z.literal('')),
  category: z.string().trim().max(50).optional().or(z.literal('')),
  desc: z.string().trim().max(500).optional().or(z.literal('')),
  highlight: z.boolean().optional(),
})

const pembangunanItemSchema = z.object({
  year: z.string().trim().min(2).max(10),
  title: z.string().trim().min(1).max(200),
  desc: z.string().trim().max(500).optional().or(z.literal('')),
})

const sosialSchema = z.object({
  updatedLabel: z.string().trim().max(50).optional().or(z.literal('')),
  total: z.number().int().nonnegative(),
  male: z.number().int().nonnegative(),
  female: z.number().int().nonnegative(),
  series: z
    .array(
      z.object({
        year: z.string().trim().min(4).max(10),
        value: z.number().int().nonnegative(),
      }),
    )
    .max(10)
    .optional(),
})

const desaProfileSchema = z.object({
  sejarah_title: z.string().trim().min(1).max(200),
  sejarah_html: z.string().trim().min(1),
  sejarah_quote: z.string().trim().max(255).optional().or(z.literal('')),
  sejarah_quote_meaning: z.string().trim().max(255).optional().or(z.literal('')),
  sejarah_foto_url: optionalPhotoRef,

  perangkat: z.array(perangkatItemSchema).max(50),
  pembangunan: z.array(pembangunanItemSchema).max(50),
  prestasi: z.array(prestasiItemSchema).max(50),
  sosial: sosialSchema,
})

// GET /api/desa-profile - publik
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
         id,
         sejarah_title,
         sejarah_html,
         sejarah_quote,
         sejarah_quote_meaning,
         sejarah_foto_url,
         perangkat_json,
         prestasi_json,
         sosial_json,
         pembangunan_json,
         updated_at
       FROM desa_profile
       WHERE id = 1
       LIMIT 1`,
    )

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Profil desa belum diisi' })
    }

    const row = rows[0]
    const sejarahSafe = sanitizeRichTextHtml(row.sejarah_html)
    return res.json({
      profile: {
        sejarah_title: row.sejarah_title,
        sejarah_html: sejarahSafe,
        sejarah_quote: row.sejarah_quote,
        sejarah_quote_meaning: row.sejarah_quote_meaning,
        sejarah_foto_url: row.sejarah_foto_url,
        perangkat: safeJsonParse(row.perangkat_json, []),
        pembangunan: safeJsonParse(row.pembangunan_json, []),
        prestasi: safeJsonParse(row.prestasi_json, []),
        sosial: safeJsonParse(row.sosial_json, null),
        updated_at: row.updated_at,
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/desa-profile - admin (upsert singleton id=1)
router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = desaProfileSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const data = parsed.data
  const sejarah_html = sanitizeRichTextHtml(data.sejarah_html)

  const perangkat_json = JSON.stringify(data.perangkat || [])
  const pembangunan_json = JSON.stringify(data.pembangunan || [])
  const prestasi_json = JSON.stringify(data.prestasi || [])
  const sosial_json = JSON.stringify(data.sosial || {})

  try {
    await pool.query(
      `INSERT INTO desa_profile (
        id,
        sejarah_title,
        sejarah_html,
        sejarah_quote,
        sejarah_quote_meaning,
        sejarah_foto_url,
        perangkat_json,
        pembangunan_json,
        prestasi_json,
        sosial_json
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        sejarah_title = VALUES(sejarah_title),
        sejarah_html = VALUES(sejarah_html),
        sejarah_quote = VALUES(sejarah_quote),
        sejarah_quote_meaning = VALUES(sejarah_quote_meaning),
        sejarah_foto_url = VALUES(sejarah_foto_url),
        perangkat_json = VALUES(perangkat_json),
        pembangunan_json = VALUES(pembangunan_json),
        prestasi_json = VALUES(prestasi_json),
        sosial_json = VALUES(sosial_json)`,
      [
        data.sejarah_title,
        sejarah_html,
        data.sejarah_quote || null,
        data.sejarah_quote_meaning || null,
        data.sejarah_foto_url || null,
        perangkat_json,
        pembangunan_json,
        prestasi_json,
        sosial_json,
      ],
    )

    const [rows] = await pool.query(
      `SELECT 
         id,
         sejarah_title,
         sejarah_html,
         sejarah_quote,
         sejarah_quote_meaning,
         sejarah_foto_url,
         perangkat_json,
         pembangunan_json,
         prestasi_json,
         sosial_json,
         updated_at
       FROM desa_profile
       WHERE id = 1
       LIMIT 1`,
    )

    const row = rows[0]
    const sejarahSafe = sanitizeRichTextHtml(row.sejarah_html)
    return res.json({
      message: 'Profil desa berhasil disimpan',
      profile: {
        sejarah_title: row.sejarah_title,
        sejarah_html: sejarahSafe,
        sejarah_quote: row.sejarah_quote,
        sejarah_quote_meaning: row.sejarah_quote_meaning,
        sejarah_foto_url: row.sejarah_foto_url,
        perangkat: safeJsonParse(row.perangkat_json, []),
        pembangunan: safeJsonParse(row.pembangunan_json, []),
        prestasi: safeJsonParse(row.prestasi_json, []),
        sosial: safeJsonParse(row.sosial_json, null),
        updated_at: row.updated_at,
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router



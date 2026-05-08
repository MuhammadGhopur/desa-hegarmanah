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

const anggotaSchema = z.object({
  nama: z.string().trim().min(1).max(120),
  jabatan: z.string().trim().min(1).max(120),
})

const lembagaItemSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/),
  nama: z.string().trim().min(3).max(200),
  deskripsi: z.string().trim().min(5).max(500),
  profil: z.string().trim().min(10).max(5000),
  tujuanPeran: z.array(z.string().trim().min(3).max(300)).min(1).max(20),
  strukturKetua: z.string().trim().min(3).max(120),
  strukturAnggota: z.array(anggotaSchema).min(1).max(30),
  tugasFungsi: z.array(z.string().trim().min(3).max(300)).min(1).max(20),
  kegiatan: z.array(z.string().trim().min(3).max(300)).min(1).max(30),
  kontakAlamat: z.string().trim().min(3).max(255),
  kontakWa: z.string().trim().min(6).max(40),
})

const payloadSchema = z.object({
  lembaga: z.array(lembagaItemSchema).min(1).max(20),
})

function rowToResponse(row) {
  return {
    slug: row.slug,
    nama: row.nama,
    deskripsi: row.deskripsi,
    profil: row.profil,
    tujuanPeran: safeJsonParse(row.tujuan_peran_json, []),
    struktur: {
      ketua: row.struktur_ketua,
      anggota: safeJsonParse(row.struktur_anggota_json, []),
    },
    tugasFungsi: safeJsonParse(row.tugas_fungsi_json, []),
    kegiatan: safeJsonParse(row.kegiatan_json, []),
    kontak: {
      alamat: row.kontak_alamat,
      wa: row.kontak_wa,
    },
    updated_at: row.updated_at,
  }
}

// GET /api/lembaga-profiles - publik
router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT slug, nama, deskripsi, profil, tujuan_peran_json, struktur_ketua,
              struktur_anggota_json, tugas_fungsi_json, kegiatan_json, kontak_alamat, kontak_wa, updated_at
       FROM lembaga_profiles
       ORDER BY sort_order ASC, slug ASC`,
    )
    return res.json({ lembaga: rows.map(rowToResponse) })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/lembaga-profiles - admin
router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const parsed = payloadSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const items = parsed.data.lembaga

  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    await conn.query('DELETE FROM lembaga_profiles')

    for (let i = 0; i < items.length; i += 1) {
      const it = items[i]
      await conn.query(
        `INSERT INTO lembaga_profiles (
          slug, nama, deskripsi, profil, tujuan_peran_json, struktur_ketua,
          struktur_anggota_json, tugas_fungsi_json, kegiatan_json, kontak_alamat, kontak_wa, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          it.slug,
          it.nama,
          it.deskripsi,
          it.profil,
          JSON.stringify(it.tujuanPeran || []),
          it.strukturKetua,
          JSON.stringify(it.strukturAnggota || []),
          JSON.stringify(it.tugasFungsi || []),
          JSON.stringify(it.kegiatan || []),
          it.kontakAlamat,
          it.kontakWa,
          i,
        ],
      )
    }

    await conn.commit()

    const [rows] = await conn.query(
      `SELECT slug, nama, deskripsi, profil, tujuan_peran_json, struktur_ketua,
              struktur_anggota_json, tugas_fungsi_json, kegiatan_json, kontak_alamat, kontak_wa, updated_at
       FROM lembaga_profiles
       ORDER BY sort_order ASC, slug ASC`,
    )

    return res.json({
      message: 'Data lembaga berhasil disimpan',
      lembaga: rows.map(rowToResponse),
    })
  } catch (err) {
    await conn.rollback()
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  } finally {
    conn.release()
  }
})

export default router

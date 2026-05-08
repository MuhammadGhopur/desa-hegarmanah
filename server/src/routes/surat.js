import express from 'express'
import fs from 'fs/promises'
import { z } from 'zod'
import PDFDocument from 'pdfkit'
import path from 'path'
import { fileURLToPath } from 'url'
import multer from 'multer'

import { pool } from '../db.js'
import { requireAuth, requireAdmin, requireVerified } from '../middleware/auth.js'
import {
  drawLetterhead,
  drawTitleBlock,
  drawSuratBodyByJenis,
  drawSignatureBlock,
} from '../pdf/suratPdfTemplates.js'

const router = express.Router()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOADS_ROOT = path.join(__dirname, '../../uploads')
const SURAT_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'surat')

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf'])

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, SURAT_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    const safe = ALLOWED_EXT.has(ext)
      ? ext
      : file.mimetype === 'application/pdf'
        ? '.pdf'
        : '.jpg'
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 11)}${safe}`)
  },
})

const uploadSuratDoc = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mt = String(file.mimetype || '').toLowerCase()
    // Whitelist ketat untuk menghindari SVG/tipe lain yang berpotensi berbahaya.
    const allowed = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ])
    if (allowed.has(mt)) return cb(null, true)
    return cb(new Error('Hanya file JPG/PNG/WebP atau PDF yang diperbolehkan'))
  },
})

const JENIS_SKU = 'Surat Keterangan Usaha (SKU)'
const JENIS_LAHIR = 'Surat Keterangan Lahir'
const JENIS_MATI = 'Surat Keterangan Kematian'

function emptyToUndef(v) {
  if (v === undefined || v === null) return undefined
  if (typeof v === 'string' && v.trim() === '') return undefined
  return v
}

const suratSchema = z
  .object({
    jenis_surat: z.string().trim().min(1),
    keperluan: z.string().trim().min(10),
    jenis_usaha: z.preprocess(emptyToUndef, z.string().trim().max(200).optional()),
    lama_usaha: z.preprocess(emptyToUndef, z.string().trim().max(120).optional()),
    lahir_hari: z.preprocess(emptyToUndef, z.string().trim().max(30).optional()),
    lahir_tanggal: z.preprocess(emptyToUndef, z.string().trim().optional()),
    lahir_di: z.preprocess(emptyToUndef, z.string().trim().max(255).optional()),
    lahir_nama_anak: z.preprocess(emptyToUndef, z.string().trim().max(120).optional()),
    lahir_jenis_kelamin_anak: z.preprocess(
      emptyToUndef,
      z.string().trim().max(20).optional(),
    ),
    lahir_nama_ibu: z.preprocess(emptyToUndef, z.string().trim().max(120).optional()),
    lahir_umur_ibu: z.preprocess(emptyToUndef, z.string().trim().max(40).optional()),
    lahir_pekerjaan_ibu: z.preprocess(emptyToUndef, z.string().trim().max(100).optional()),
    lahir_alamat: z.preprocess(emptyToUndef, z.string().trim().max(2000).optional()),
    lahir_nama_ayah: z.preprocess(emptyToUndef, z.string().trim().max(120).optional()),
    lahir_umur_ayah: z.preprocess(emptyToUndef, z.string().trim().max(40).optional()),
    lahir_pekerjaan_ayah: z.preprocess(emptyToUndef, z.string().trim().max(100).optional()),
    mati_nama_jenazah: z.preprocess(emptyToUndef, z.string().trim().max(120).optional()),
    mati_tempat_lahir: z.preprocess(emptyToUndef, z.string().trim().max(120).optional()),
    mati_tanggal_lahir: z.preprocess(emptyToUndef, z.string().trim().optional()),
    mati_jenis_kelamin: z.preprocess(emptyToUndef, z.string().trim().max(20).optional()),
    mati_pekerjaan: z.preprocess(emptyToUndef, z.string().trim().max(100).optional()),
    mati_alamat_jenazah: z.preprocess(emptyToUndef, z.string().trim().max(2000).optional()),
    mati_agama: z.preprocess(emptyToUndef, z.string().trim().max(50).optional()),
    mati_hari_kematian: z.preprocess(emptyToUndef, z.string().trim().max(40).optional()),
    mati_tanggal_kematian: z.preprocess(emptyToUndef, z.string().trim().optional()),
    mati_jam_kematian: z.preprocess(emptyToUndef, z.string().trim().max(40).optional()),
    mati_sebab: z.preprocess(emptyToUndef, z.string().trim().max(255).optional()),
    mati_tempat_kematian: z.preprocess(emptyToUndef, z.string().trim().max(255).optional()),
  })
  .superRefine((data, ctx) => {
    if (data.jenis_surat === JENIS_SKU) {
      const ju = String(data.jenis_usaha || '').trim()
      const lu = String(data.lama_usaha || '').trim()
      if (ju.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Jenis usaha wajib diisi (minimal 2 karakter)',
          path: ['jenis_usaha'],
        })
      }
      if (lu.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Lama usaha wajib diisi',
          path: ['lama_usaha'],
        })
      }
    }
    if (data.jenis_surat === JENIS_LAHIR) {
      const fields = [
        ['lahir_hari', 'Hari kelahiran'],
        ['lahir_tanggal', 'Tanggal kelahiran'],
        ['lahir_di', 'Tempat kelahiran (di)'],
        ['lahir_nama_anak', 'Nama anak'],
        ['lahir_jenis_kelamin_anak', 'Jenis kelamin anak'],
        ['lahir_nama_ibu', 'Nama ibu'],
        ['lahir_umur_ibu', 'Umur ibu'],
        ['lahir_pekerjaan_ibu', 'Pekerjaan ibu'],
        ['lahir_alamat', 'Alamat'],
        ['lahir_nama_ayah', 'Nama ayah (istri dari)'],
        ['lahir_umur_ayah', 'Umur ayah'],
        ['lahir_pekerjaan_ayah', 'Pekerjaan ayah'],
      ]
      for (const [key, label] of fields) {
        const v = String(data[key] || '').trim()
        if (!v) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${label} wajib diisi`,
            path: [key],
          })
        }
      }
      const tgl = String(data.lahir_tanggal || '').trim()
      if (tgl && !/^\d{4}-\d{2}-\d{2}$/.test(tgl)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Tanggal lahir anak tidak valid (gunakan format tanggal)',
          path: ['lahir_tanggal'],
        })
      }
      const jk = String(data.lahir_jenis_kelamin_anak || '').trim()
      if (jk && jk !== 'Laki-laki' && jk !== 'Perempuan') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Jenis kelamin anak harus Laki-laki atau Perempuan',
          path: ['lahir_jenis_kelamin_anak'],
        })
      }
    }
    if (data.jenis_surat === JENIS_MATI) {
      const fields = [
        ['mati_nama_jenazah', 'Nama jenazah'],
        ['mati_tempat_lahir', 'Tempat lahir jenazah'],
        ['mati_tanggal_lahir', 'Tanggal lahir jenazah'],
        ['mati_jenis_kelamin', 'Jenis kelamin jenazah'],
        ['mati_alamat_jenazah', 'Alamat jenazah'],
        ['mati_agama', 'Agama jenazah'],
        ['mati_hari_kematian', 'Hari kematian'],
        ['mati_tanggal_kematian', 'Tanggal kematian'],
        ['mati_jam_kematian', 'Jam kematian'],
        ['mati_sebab', 'Sebab kematian'],
        ['mati_tempat_kematian', 'Tempat kematian'],
      ]
      for (const [key, label] of fields) {
        const v = String(data[key] || '').trim()
        if (!v) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${label} wajib diisi`,
            path: [key],
          })
        }
      }
      const jkJ = String(data.mati_jenis_kelamin || '').trim()
      if (jkJ && jkJ !== 'Laki-laki' && jkJ !== 'Perempuan') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Jenis kelamin jenazah harus Laki-laki atau Perempuan',
          path: ['mati_jenis_kelamin'],
        })
      }
      const tglLahir = String(data.mati_tanggal_lahir || '').trim()
      if (tglLahir && !/^\d{4}-\d{2}-\d{2}$/.test(tglLahir)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Tanggal lahir jenazah tidak valid',
          path: ['mati_tanggal_lahir'],
        })
      }
      const tglMati = String(data.mati_tanggal_kematian || '').trim()
      if (tglMati && !/^\d{4}-\d{2}-\d{2}$/.test(tglMati)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Tanggal kematian tidak valid',
          path: ['mati_tanggal_kematian'],
        })
      }
    }
  })

/** Nilai kolom kelahiran untuk DB: null jika bukan surat lahir */
function lahirColumnsForDb(data, jenis_surat) {
  if (jenis_surat !== JENIS_LAHIR) {
    return {
      lahir_hari: null,
      lahir_tanggal: null,
      lahir_di: null,
      lahir_nama_anak: null,
      lahir_jenis_kelamin_anak: null,
      lahir_nama_ibu: null,
      lahir_umur_ibu: null,
      lahir_pekerjaan_ibu: null,
      lahir_alamat: null,
      lahir_nama_ayah: null,
      lahir_umur_ayah: null,
      lahir_pekerjaan_ayah: null,
    }
  }
  const d = data
  return {
    lahir_hari: String(d.lahir_hari).trim(),
    lahir_tanggal: String(d.lahir_tanggal).trim(),
    lahir_di: String(d.lahir_di).trim(),
    lahir_nama_anak: String(d.lahir_nama_anak).trim(),
    lahir_jenis_kelamin_anak: String(d.lahir_jenis_kelamin_anak).trim(),
    lahir_nama_ibu: String(d.lahir_nama_ibu).trim(),
    lahir_umur_ibu: String(d.lahir_umur_ibu).trim(),
    lahir_pekerjaan_ibu: String(d.lahir_pekerjaan_ibu).trim(),
    lahir_alamat: String(d.lahir_alamat).trim(),
    lahir_nama_ayah: String(d.lahir_nama_ayah).trim(),
    lahir_umur_ayah: String(d.lahir_umur_ayah).trim(),
    lahir_pekerjaan_ayah: String(d.lahir_pekerjaan_ayah).trim(),
  }
}

/** Nilai kolom kematian untuk DB: null jika bukan surat kematian */
function kematianColumnsForDb(data, jenis_surat) {
  if (jenis_surat !== JENIS_MATI) {
    return {
      mati_nama_jenazah: null,
      mati_tempat_lahir: null,
      mati_tanggal_lahir: null,
      mati_jenis_kelamin: null,
      mati_pekerjaan: null,
      mati_alamat_jenazah: null,
      mati_agama: null,
      mati_hari_kematian: null,
      mati_tanggal_kematian: null,
      mati_jam_kematian: null,
      mati_sebab: null,
      mati_tempat_kematian: null,
    }
  }
  const d = data
  const kerja = String(d.mati_pekerjaan ?? '').trim()
  return {
    mati_nama_jenazah: String(d.mati_nama_jenazah ?? '').trim(),
    mati_tempat_lahir: String(d.mati_tempat_lahir ?? '').trim(),
    mati_tanggal_lahir: String(d.mati_tanggal_lahir ?? '').trim(),
    mati_jenis_kelamin: String(d.mati_jenis_kelamin ?? '').trim(),
    mati_pekerjaan: kerja.length ? kerja : '-',
    mati_alamat_jenazah: String(d.mati_alamat_jenazah ?? '').trim(),
    mati_agama: String(d.mati_agama ?? '').trim(),
    mati_hari_kematian: String(d.mati_hari_kematian ?? '').trim(),
    mati_tanggal_kematian: String(d.mati_tanggal_kematian ?? '').trim(),
    mati_jam_kematian: String(d.mati_jam_kematian ?? '').trim(),
    mati_sebab: String(d.mati_sebab ?? '').trim(),
    mati_tempat_kematian: String(d.mati_tempat_kematian ?? '').trim(),
  }
}

async function deleteUploadedSuratDoc(uploadUrl) {
  const u = String(uploadUrl || '').trim()
  if (!u) return
  if (!u.startsWith('/uploads/surat/')) return
  const rel = u.replace(/^\/uploads\//, '')
  if (!rel.startsWith('surat/') || rel.includes('..')) return
  const abs = path.join(UPLOADS_ROOT, rel)
  try {
    await fs.unlink(abs)
  } catch {
    // ignore
  }
}

function getAbsSuratDocPath(uploadUrl) {
  const u = String(uploadUrl || '').trim()
  if (!u.startsWith('/uploads/surat/')) return null
  const rel = u.replace(/^\/uploads\//, '')
  if (!rel.startsWith('surat/') || rel.includes('..')) return null
  return path.join(UPLOADS_ROOT, rel)
}

function buildDownloadName({ suratId, kind, absPath }) {
  const ext = path.extname(String(absPath || '')).toLowerCase() || '.bin'
  const safeKind = kind === 'kk' ? 'kk' : 'ktp'
  const id = Number.isFinite(Number(suratId)) ? String(suratId) : 'unknown'
  return `dokumen-${safeKind}-${id}${ext}`
}

// Generate nomor pengajuan: REG/YYYY/MM/XXX
function generateNomorPengajuan() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  return `REG/${year}/${month}/${random}`
}

// POST /api/surat - User mengajukan surat baru (hanya user verified)
router.post('/', requireAuth, requireVerified, async (req, res, next) => {
  await fs.mkdir(SURAT_UPLOAD_DIR, { recursive: true })
  uploadSuratDoc.single('dokumen')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: 'Ukuran file maksimal 2 MB' })
        }
        return res.status(400).json({ message: err.message || 'Gagal mengunggah dokumen' })
      }
      return res.status(400).json({ message: err.message || 'Gagal mengunggah dokumen' })
    }
    next()
  })
}, async (req, res) => {
  const parsed = suratSchema.safeParse(req.body)
  if (!parsed.success) {
    if (req.file?.filename) {
      await deleteUploadedSuratDoc(`/uploads/surat/${req.file.filename}`)
    }
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  if (!req.file) {
    return res.status(400).json({ message: 'Dokumen (KTP/KK) wajib diunggah' })
  }

  const userId = Number(req.user.sub)
  const { jenis_surat, keperluan, jenis_usaha, lama_usaha } = parsed.data
  const nomor_pengajuan = generateNomorPengajuan()
  const dokUrl = `/uploads/surat/${req.file.filename}`
  const juDb = jenis_surat === JENIS_SKU ? String(jenis_usaha).trim() : null
  const luDb = jenis_surat === JENIS_SKU ? String(lama_usaha).trim() : null
  const L = lahirColumnsForDb(parsed.data, jenis_surat)
  const M = kematianColumnsForDb(parsed.data, jenis_surat)

  try {
    const [result] = await pool.query(
      `INSERT INTO surat_pengajuan 
       (user_id, nomor_pengajuan, jenis_surat, keperluan, jenis_usaha, lama_usaha,
        lahir_hari, lahir_tanggal, lahir_di, lahir_nama_anak, lahir_jenis_kelamin_anak, lahir_nama_ibu,
        lahir_umur_ibu, lahir_pekerjaan_ibu, lahir_alamat, lahir_nama_ayah,
        lahir_umur_ayah, lahir_pekerjaan_ayah,
        mati_nama_jenazah, mati_tempat_lahir, mati_tanggal_lahir, mati_jenis_kelamin, mati_pekerjaan,
        mati_alamat_jenazah, mati_agama, mati_hari_kematian, mati_tanggal_kematian, mati_jam_kematian,
        mati_sebab, mati_tempat_kematian,
        dokumen_ktp, dokumen_kk, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'menunggu_verifikasi')`,
      [
        userId,
        nomor_pengajuan,
        jenis_surat,
        keperluan,
        juDb,
        luDb,
        L.lahir_hari,
        L.lahir_tanggal,
        L.lahir_di,
        L.lahir_nama_anak,
        L.lahir_jenis_kelamin_anak,
        L.lahir_nama_ibu,
        L.lahir_umur_ibu,
        L.lahir_pekerjaan_ibu,
        L.lahir_alamat,
        L.lahir_nama_ayah,
        L.lahir_umur_ayah,
        L.lahir_pekerjaan_ayah,
        M.mati_nama_jenazah,
        M.mati_tempat_lahir,
        M.mati_tanggal_lahir,
        M.mati_jenis_kelamin,
        M.mati_pekerjaan,
        M.mati_alamat_jenazah,
        M.mati_agama,
        M.mati_hari_kematian,
        M.mati_tanggal_kematian,
        M.mati_jam_kematian,
        M.mati_sebab,
        M.mati_tempat_kematian,
        dokUrl,
        dokUrl,
      ],
    )

    const suratId = result.insertId

    // Insert status history
    await pool.query(
      `INSERT INTO surat_status_history (surat_id, status_lama, status_baru, updated_by)
       VALUES (?, NULL, 'menunggu_verifikasi', ?)`,
      [suratId, userId],
    )

    return res.status(201).json({
      message: 'Pengajuan surat berhasil dibuat',
      surat: {
        id: suratId,
        nomor_pengajuan,
        jenis_surat,
        status: 'menunggu_verifikasi',
      },
    })
  } catch (err) {
    console.error(err)
    await deleteUploadedSuratDoc(dokUrl)
    return res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/surat/me - User melihat pengajuan sendiri (hanya user verified)
router.get('/me', requireAuth, requireVerified, async (req, res) => {
  const userId = Number(req.user.sub)
  try {
    const [rows] = await pool.query(
      `SELECT id, nomor_pengajuan, jenis_surat, keperluan, jenis_usaha, lama_usaha,
              lahir_hari,
              DATE_FORMAT(lahir_tanggal, '%Y-%m-%d') AS lahir_tanggal,
              lahir_di, lahir_nama_anak, lahir_jenis_kelamin_anak, lahir_nama_ibu, lahir_umur_ibu, lahir_pekerjaan_ibu,
              lahir_alamat, lahir_nama_ayah, lahir_umur_ayah, lahir_pekerjaan_ayah,
              mati_nama_jenazah, mati_tempat_lahir,
              DATE_FORMAT(mati_tanggal_lahir, '%Y-%m-%d') AS mati_tanggal_lahir,
              mati_jenis_kelamin, mati_pekerjaan, mati_alamat_jenazah, mati_agama,
              mati_hari_kematian,
              DATE_FORMAT(mati_tanggal_kematian, '%Y-%m-%d') AS mati_tanggal_kematian,
              mati_jam_kematian, mati_sebab, mati_tempat_kematian,
              status, catatan_admin, created_at, updated_at
       FROM surat_pengajuan
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId],
    )
    return res.json({ surat: rows })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/surat/:id/revisi - Warga mengirim revisi (hanya jika status = revisi dan pemilik surat)
router.put('/:id/revisi', requireAuth, requireVerified, async (req, res) => {
  const suratId = Number(req.params.id)
  if (!Number.isFinite(suratId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  const parsed = suratSchema.safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const userId = Number(req.user.sub)
  const { jenis_surat, keperluan, jenis_usaha, lama_usaha } = parsed.data
  const juDb = jenis_surat === JENIS_SKU ? String(jenis_usaha).trim() : null
  const luDb = jenis_surat === JENIS_SKU ? String(lama_usaha).trim() : null
  const L = lahirColumnsForDb(parsed.data, jenis_surat)
  const M = kematianColumnsForDb(parsed.data, jenis_surat)

  try {
    const [rows] = await pool.query(
      'SELECT id, user_id, status FROM surat_pengajuan WHERE id = ? LIMIT 1',
      [suratId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Surat tidak ditemukan' })
    }

    const surat = rows[0]
    if (Number(surat.user_id) !== userId) {
      return res.status(403).json({ message: 'Tidak berhak mengubah surat ini' })
    }

    if (surat.status !== 'revisi') {
      return res.status(400).json({ message: 'Surat tidak dalam status Perlu Revisi' })
    }

    await pool.query(
      `UPDATE surat_pengajuan
       SET jenis_surat = ?,
           keperluan = ?,
           jenis_usaha = ?,
           lama_usaha = ?,
           lahir_hari = ?,
           lahir_tanggal = ?,
           lahir_di = ?,
           lahir_nama_anak = ?,
           lahir_jenis_kelamin_anak = ?,
           lahir_nama_ibu = ?,
           lahir_umur_ibu = ?,
           lahir_pekerjaan_ibu = ?,
           lahir_alamat = ?,
           lahir_nama_ayah = ?,
           lahir_umur_ayah = ?,
           lahir_pekerjaan_ayah = ?,
           mati_nama_jenazah = ?,
           mati_tempat_lahir = ?,
           mati_tanggal_lahir = ?,
           mati_jenis_kelamin = ?,
           mati_pekerjaan = ?,
           mati_alamat_jenazah = ?,
           mati_agama = ?,
           mati_hari_kematian = ?,
           mati_tanggal_kematian = ?,
           mati_jam_kematian = ?,
           mati_sebab = ?,
           mati_tempat_kematian = ?,
           status = 'menunggu_verifikasi',
           catatan_admin = NULL
       WHERE id = ?`,
      [
        jenis_surat,
        keperluan,
        juDb,
        luDb,
        L.lahir_hari,
        L.lahir_tanggal,
        L.lahir_di,
        L.lahir_nama_anak,
        L.lahir_jenis_kelamin_anak,
        L.lahir_nama_ibu,
        L.lahir_umur_ibu,
        L.lahir_pekerjaan_ibu,
        L.lahir_alamat,
        L.lahir_nama_ayah,
        L.lahir_umur_ayah,
        L.lahir_pekerjaan_ayah,
        M.mati_nama_jenazah,
        M.mati_tempat_lahir,
        M.mati_tanggal_lahir,
        M.mati_jenis_kelamin,
        M.mati_pekerjaan,
        M.mati_alamat_jenazah,
        M.mati_agama,
        M.mati_hari_kematian,
        M.mati_tanggal_kematian,
        M.mati_jam_kematian,
        M.mati_sebab,
        M.mati_tempat_kematian,
        suratId,
      ],
    )

    await pool.query(
      `INSERT INTO surat_status_history (surat_id, status_lama, status_baru, catatan, updated_by)
       VALUES (?, 'revisi', 'menunggu_verifikasi', 'Revisi dikirim oleh warga', ?)`,
      [suratId, userId],
    )

    return res.json({ message: 'Revisi berhasil dikirim. Menunggu verifikasi admin.' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/surat/admin/pending - Admin melihat surat yang menunggu verifikasi / persetujuan
router.get('/admin/pending', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
         sp.id,
         sp.nomor_pengajuan,
         sp.jenis_surat,
         sp.status,
         sp.created_at,
         u.nik,
         u.nama
       FROM surat_pengajuan sp
       INNER JOIN users u ON sp.user_id = u.id
       WHERE sp.status = 'menunggu_verifikasi'
       ORDER BY sp.created_at ASC`,
    )
    return res.json({ surat: rows })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/surat/admin - Admin melihat semua pengajuan (bisa difilter status)
// Query: ?status=menunggu_verifikasi|revisi|disetujui|ditolak|all&q=nikAtauNama
router.get('/admin', requireAuth, requireAdmin, async (req, res) => {
  const status = String(req.query.status || '').trim()
  const q = String(req.query.q || '').trim()
  const allowed = new Set(['menunggu_verifikasi', 'revisi', 'disetujui', 'ditolak', 'all', ''])
  if (!allowed.has(status)) {
    return res.status(400).json({ message: 'Status filter tidak valid' })
  }

  try {
    const params = []
    const whereParts = []
    if (status && status !== 'all') {
      whereParts.push('sp.status = ?')
      params.push(status)
    }
    if (q) {
      whereParts.push('(u.nik LIKE ? OR u.nama LIKE ?)')
      const like = `%${q}%`
      params.push(like, like)
    }
    const where = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : ''

    const [rows] = await pool.query(
      `SELECT 
         sp.id,
         sp.nomor_pengajuan,
         sp.jenis_surat,
         sp.status,
         sp.created_at,
         u.nik,
         u.nama AS nama_pemohon
       FROM surat_pengajuan sp
       INNER JOIN users u ON sp.user_id = u.id
       ${where}
       ORDER BY sp.created_at DESC`,
      params,
    )

    return res.json({ surat: rows })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/surat/admin/:id - Admin melihat detail pengajuan + history
router.get('/admin/:id', requireAuth, requireAdmin, async (req, res) => {
  const suratId = Number(req.params.id)
  if (!Number.isFinite(suratId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  try {
    const [rows] = await pool.query(
      `SELECT 
         sp.*,
         u.nik,
         u.nama,
         u.email,
         u.no_hp,
         up.kk,
         up.tempat_lahir,
         up.tanggal_lahir,
         up.jenis_kelamin,
         up.agama,
         up.status_perkawinan,
         up.pekerjaan,
         up.alamat,
         up.rt,
         up.rw,
         up.dusun,
         up.hp,
         up.email AS profil_email
       FROM surat_pengajuan sp
       INNER JOIN users u ON sp.user_id = u.id
       LEFT JOIN user_profiles up ON u.id = up.user_id
       WHERE sp.id = ?`,
      [suratId],
    )

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Surat tidak ditemukan' })
    }

    const [history] = await pool.query(
      `SELECT ssh.*, u.nama as updated_by_nama
       FROM surat_status_history ssh
       LEFT JOIN users u ON ssh.updated_by = u.id
       WHERE ssh.surat_id = ?
       ORDER BY ssh.created_at ASC`,
      [suratId],
    )

    return res.json({ surat: rows[0], history })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/surat/:id/dokumen?kind=ktp|kk - Ambil dokumen KTP/KK (admin atau pemilik surat)
router.get('/:id/dokumen', requireAuth, requireVerified, async (req, res) => {
  const suratId = Number(req.params.id)
  if (!Number.isFinite(suratId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  const kind = String(req.query.kind || 'ktp').toLowerCase()
  const allowed = new Set(['ktp', 'kk'])
  if (!allowed.has(kind)) {
    return res.status(400).json({ message: 'Query kind tidak valid (ktp|kk)' })
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, user_id, dokumen_ktp, dokumen_kk FROM surat_pengajuan WHERE id = ? LIMIT 1',
      [suratId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Surat tidak ditemukan' })
    }

    const surat = rows[0]
    const requesterId = Number(req.user.sub)
    const isAdmin = req.user.role === 'admin'
    const isOwner = Number(surat.user_id) === requesterId
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Tidak berhak mengakses dokumen ini' })
    }

    const uploadUrl = kind === 'kk' ? surat.dokumen_kk : surat.dokumen_ktp
    if (!uploadUrl) {
      return res.status(404).json({ message: 'Dokumen tidak tersedia' })
    }

    const abs = getAbsSuratDocPath(uploadUrl)
    if (!abs) {
      return res.status(400).json({ message: 'Path dokumen tidak valid' })
    }

    // Jangan cache dokumen sensitif.
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Pragma', 'no-cache')
    res.setHeader('Expires', '0')
    // Dorong browser untuk download (tidak inline preview) untuk mengurangi risiko leak via viewer/cache.
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${buildDownloadName({ suratId, kind, absPath: abs })}"`,
    )
    return res.sendFile(abs)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/surat/:id/admin-draft - Admin edit draft surat (jenis_surat/keperluan)
router.put('/:id/admin-draft', requireAuth, requireAdmin, async (req, res) => {
  const suratId = Number(req.params.id)
  if (!Number.isFinite(suratId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  const adminDraftSchema = z
    .object({
      jenis_surat: z.string().trim().min(1).optional(),
      keperluan: z.string().trim().min(10).optional(),
      jenis_usaha: z.string().trim().max(200).optional(),
      lama_usaha: z.string().trim().max(120).optional(),
      lahir_hari: z.string().trim().max(30).optional(),
      lahir_tanggal: z.string().trim().optional(),
      lahir_di: z.string().trim().max(255).optional(),
      lahir_nama_anak: z.string().trim().max(120).optional(),
      lahir_jenis_kelamin_anak: z.string().trim().max(20).optional(),
      lahir_nama_ibu: z.string().trim().max(120).optional(),
      lahir_umur_ibu: z.string().trim().max(40).optional(),
      lahir_pekerjaan_ibu: z.string().trim().max(100).optional(),
      lahir_alamat: z.string().trim().max(2000).optional(),
      lahir_nama_ayah: z.string().trim().max(120).optional(),
      lahir_umur_ayah: z.string().trim().max(40).optional(),
      lahir_pekerjaan_ayah: z.string().trim().max(100).optional(),
      mati_nama_jenazah: z.string().trim().max(120).optional(),
      mati_tempat_lahir: z.string().trim().max(120).optional(),
      mati_tanggal_lahir: z.string().trim().optional(),
      mati_jenis_kelamin: z.string().trim().max(20).optional(),
      mati_pekerjaan: z.string().trim().max(100).optional(),
      mati_alamat_jenazah: z.string().trim().max(2000).optional(),
      mati_agama: z.string().trim().max(50).optional(),
      mati_hari_kematian: z.string().trim().max(40).optional(),
      mati_tanggal_kematian: z.string().trim().optional(),
      mati_jam_kematian: z.string().trim().max(40).optional(),
      mati_sebab: z.string().trim().max(255).optional(),
      mati_tempat_kematian: z.string().trim().max(255).optional(),
    })
    .refine(
      (v) =>
        Object.values(v).some((x) => x !== undefined),
      { message: 'Minimal salah satu field harus diisi' },
    )

  const parsed = adminDraftSchema.safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const adminId = Number(req.user.sub)
  const p = parsed.data
  const {
    jenis_surat,
    keperluan,
    jenis_usaha,
    lama_usaha,
  } = p

  try {
    const [rows] = await pool.query(
      `SELECT id, status, jenis_surat, keperluan, jenis_usaha, lama_usaha,
              lahir_hari,
              DATE_FORMAT(lahir_tanggal, '%Y-%m-%d') AS lahir_tanggal,
              lahir_di, lahir_nama_anak, lahir_jenis_kelamin_anak, lahir_nama_ibu, lahir_umur_ibu, lahir_pekerjaan_ibu,
              lahir_alamat, lahir_nama_ayah, lahir_umur_ayah, lahir_pekerjaan_ayah,
              mati_nama_jenazah, mati_tempat_lahir,
              DATE_FORMAT(mati_tanggal_lahir, '%Y-%m-%d') AS mati_tanggal_lahir,
              mati_jenis_kelamin, mati_pekerjaan, mati_alamat_jenazah, mati_agama,
              mati_hari_kematian,
              DATE_FORMAT(mati_tanggal_kematian, '%Y-%m-%d') AS mati_tanggal_kematian,
              mati_jam_kematian, mati_sebab, mati_tempat_kematian
       FROM surat_pengajuan WHERE id = ?`,
      [suratId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Surat tidak ditemukan' })
    }

    const row = rows[0]
    const currentStatus = row.status
    if (!['menunggu_verifikasi', 'revisi'].includes(currentStatus)) {
      return res.status(400).json({
        message: 'Draft hanya bisa diedit saat status Menunggu Verifikasi atau Perlu Revisi',
      })
    }

    const finalJenis = jenis_surat ?? row.jenis_surat
    let finalJu = row.jenis_usaha
    let finalLu = row.lama_usaha

    if (jenis_surat !== undefined) {
      if (jenis_surat !== JENIS_SKU) {
        finalJu = null
        finalLu = null
      }
    }
    if (jenis_usaha !== undefined) finalJu = jenis_usaha.trim() || null
    if (lama_usaha !== undefined) finalLu = lama_usaha.trim() || null

    if (finalJenis === JENIS_SKU) {
      const juOk = String(finalJu || '').trim()
      const luOk = String(finalLu || '').trim()
      if (juOk.length < 2 || luOk.length < 1) {
        return res.status(400).json({
          message:
            'Untuk SKU, jenis usaha (minimal 2 karakter) dan lama usaha wajib terisi',
        })
      }
      finalJu = juOk
      finalLu = luOk
    }

    const mergedLahir = {
      lahir_hari: p.lahir_hari !== undefined ? p.lahir_hari : row.lahir_hari,
      lahir_tanggal: p.lahir_tanggal !== undefined ? p.lahir_tanggal : row.lahir_tanggal,
      lahir_di: p.lahir_di !== undefined ? p.lahir_di : row.lahir_di,
      lahir_nama_anak: p.lahir_nama_anak !== undefined ? p.lahir_nama_anak : row.lahir_nama_anak,
      lahir_jenis_kelamin_anak:
        p.lahir_jenis_kelamin_anak !== undefined
          ? p.lahir_jenis_kelamin_anak
          : row.lahir_jenis_kelamin_anak,
      lahir_nama_ibu: p.lahir_nama_ibu !== undefined ? p.lahir_nama_ibu : row.lahir_nama_ibu,
      lahir_umur_ibu: p.lahir_umur_ibu !== undefined ? p.lahir_umur_ibu : row.lahir_umur_ibu,
      lahir_pekerjaan_ibu:
        p.lahir_pekerjaan_ibu !== undefined ? p.lahir_pekerjaan_ibu : row.lahir_pekerjaan_ibu,
      lahir_alamat: p.lahir_alamat !== undefined ? p.lahir_alamat : row.lahir_alamat,
      lahir_nama_ayah: p.lahir_nama_ayah !== undefined ? p.lahir_nama_ayah : row.lahir_nama_ayah,
      lahir_umur_ayah: p.lahir_umur_ayah !== undefined ? p.lahir_umur_ayah : row.lahir_umur_ayah,
      lahir_pekerjaan_ayah:
        p.lahir_pekerjaan_ayah !== undefined ? p.lahir_pekerjaan_ayah : row.lahir_pekerjaan_ayah,
    }
    let L = lahirColumnsForDb(mergedLahir, finalJenis)
    if (jenis_surat !== undefined && jenis_surat !== JENIS_LAHIR) {
      L = lahirColumnsForDb({}, jenis_surat)
    }

    const mergedMati = {
      mati_nama_jenazah:
        p.mati_nama_jenazah !== undefined ? p.mati_nama_jenazah : row.mati_nama_jenazah,
      mati_tempat_lahir:
        p.mati_tempat_lahir !== undefined ? p.mati_tempat_lahir : row.mati_tempat_lahir,
      mati_tanggal_lahir:
        p.mati_tanggal_lahir !== undefined ? p.mati_tanggal_lahir : row.mati_tanggal_lahir,
      mati_jenis_kelamin:
        p.mati_jenis_kelamin !== undefined ? p.mati_jenis_kelamin : row.mati_jenis_kelamin,
      mati_pekerjaan: p.mati_pekerjaan !== undefined ? p.mati_pekerjaan : row.mati_pekerjaan,
      mati_alamat_jenazah:
        p.mati_alamat_jenazah !== undefined ? p.mati_alamat_jenazah : row.mati_alamat_jenazah,
      mati_agama: p.mati_agama !== undefined ? p.mati_agama : row.mati_agama,
      mati_hari_kematian:
        p.mati_hari_kematian !== undefined ? p.mati_hari_kematian : row.mati_hari_kematian,
      mati_tanggal_kematian:
        p.mati_tanggal_kematian !== undefined ? p.mati_tanggal_kematian : row.mati_tanggal_kematian,
      mati_jam_kematian:
        p.mati_jam_kematian !== undefined ? p.mati_jam_kematian : row.mati_jam_kematian,
      mati_sebab: p.mati_sebab !== undefined ? p.mati_sebab : row.mati_sebab,
      mati_tempat_kematian:
        p.mati_tempat_kematian !== undefined ? p.mati_tempat_kematian : row.mati_tempat_kematian,
    }
    let M = kematianColumnsForDb(mergedMati, finalJenis)
    if (jenis_surat !== undefined && jenis_surat !== JENIS_MATI) {
      M = kematianColumnsForDb({}, jenis_surat)
    }

    if (finalJenis === JENIS_LAHIR) {
      const kolomLahir = lahirColumnsForDb(mergedLahir, JENIS_LAHIR)
      const ok = Object.values(kolomLahir).every((x) => String(x || '').trim().length > 0)
      if (!ok) {
        return res.status(400).json({
          message:
            'Untuk Surat Keterangan Lahir, semua data kelahiran (hari, tanggal, tempat, nama anak, data ibu/ayah, dll.) wajib lengkap',
        })
      }
      const tgl = String(kolomLahir.lahir_tanggal || '')
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl)) {
        return res.status(400).json({ message: 'Tanggal lahir anak tidak valid (YYYY-MM-DD)' })
      }
      const jkAdm = String(kolomLahir.lahir_jenis_kelamin_anak || '').trim()
      if (jkAdm && jkAdm !== 'Laki-laki' && jkAdm !== 'Perempuan') {
        return res.status(400).json({
          message: 'Jenis kelamin anak harus Laki-laki atau Perempuan',
        })
      }
    }

    if (finalJenis === JENIS_MATI) {
      const kolomMati = kematianColumnsForDb(mergedMati, JENIS_MATI)
      const okM = Object.values(kolomMati).every((x) => String(x || '').trim().length > 0)
      if (!okM) {
        return res.status(400).json({
          message:
            'Untuk Surat Keterangan Kematian, semua data jenazah dan keterangan meninggal wajib lengkap',
        })
      }
      const tglL = String(kolomMati.mati_tanggal_lahir || '')
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tglL)) {
        return res.status(400).json({ message: 'Tanggal lahir jenazah tidak valid (YYYY-MM-DD)' })
      }
      const tglM = String(kolomMati.mati_tanggal_kematian || '')
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tglM)) {
        return res.status(400).json({ message: 'Tanggal kematian tidak valid (YYYY-MM-DD)' })
      }
      const jkM = String(kolomMati.mati_jenis_kelamin || '').trim()
      if (jkM && jkM !== 'Laki-laki' && jkM !== 'Perempuan') {
        return res.status(400).json({
          message: 'Jenis kelamin jenazah harus Laki-laki atau Perempuan',
        })
      }
    }

    const fields = []
    const params = []
    if (jenis_surat !== undefined) {
      fields.push('jenis_surat = ?')
      params.push(jenis_surat)
    }
    if (keperluan !== undefined) {
      fields.push('keperluan = ?')
      params.push(keperluan)
    }
    if (
      jenis_surat !== undefined ||
      jenis_usaha !== undefined ||
      lama_usaha !== undefined
    ) {
      fields.push('jenis_usaha = ?', 'lama_usaha = ?')
      params.push(finalJu, finalLu)
    }
    const lahirTouched =
      jenis_surat !== undefined ||
      p.lahir_hari !== undefined ||
      p.lahir_tanggal !== undefined ||
      p.lahir_di !== undefined ||
      p.lahir_nama_anak !== undefined ||
      p.lahir_jenis_kelamin_anak !== undefined ||
      p.lahir_nama_ibu !== undefined ||
      p.lahir_umur_ibu !== undefined ||
      p.lahir_pekerjaan_ibu !== undefined ||
      p.lahir_alamat !== undefined ||
      p.lahir_nama_ayah !== undefined ||
      p.lahir_umur_ayah !== undefined ||
      p.lahir_pekerjaan_ayah !== undefined
    if (lahirTouched) {
      fields.push(
        'lahir_hari = ?',
        'lahir_tanggal = ?',
        'lahir_di = ?',
        'lahir_nama_anak = ?',
        'lahir_jenis_kelamin_anak = ?',
        'lahir_nama_ibu = ?',
        'lahir_umur_ibu = ?',
        'lahir_pekerjaan_ibu = ?',
        'lahir_alamat = ?',
        'lahir_nama_ayah = ?',
        'lahir_umur_ayah = ?',
        'lahir_pekerjaan_ayah = ?',
      )
      params.push(
        L.lahir_hari,
        L.lahir_tanggal,
        L.lahir_di,
        L.lahir_nama_anak,
        L.lahir_jenis_kelamin_anak,
        L.lahir_nama_ibu,
        L.lahir_umur_ibu,
        L.lahir_pekerjaan_ibu,
        L.lahir_alamat,
        L.lahir_nama_ayah,
        L.lahir_umur_ayah,
        L.lahir_pekerjaan_ayah,
      )
    }
    const matiTouched =
      jenis_surat !== undefined ||
      p.mati_nama_jenazah !== undefined ||
      p.mati_tempat_lahir !== undefined ||
      p.mati_tanggal_lahir !== undefined ||
      p.mati_jenis_kelamin !== undefined ||
      p.mati_pekerjaan !== undefined ||
      p.mati_alamat_jenazah !== undefined ||
      p.mati_agama !== undefined ||
      p.mati_hari_kematian !== undefined ||
      p.mati_tanggal_kematian !== undefined ||
      p.mati_jam_kematian !== undefined ||
      p.mati_sebab !== undefined ||
      p.mati_tempat_kematian !== undefined
    if (matiTouched) {
      fields.push(
        'mati_nama_jenazah = ?',
        'mati_tempat_lahir = ?',
        'mati_tanggal_lahir = ?',
        'mati_jenis_kelamin = ?',
        'mati_pekerjaan = ?',
        'mati_alamat_jenazah = ?',
        'mati_agama = ?',
        'mati_hari_kematian = ?',
        'mati_tanggal_kematian = ?',
        'mati_jam_kematian = ?',
        'mati_sebab = ?',
        'mati_tempat_kematian = ?',
      )
      params.push(
        M.mati_nama_jenazah,
        M.mati_tempat_lahir,
        M.mati_tanggal_lahir,
        M.mati_jenis_kelamin,
        M.mati_pekerjaan,
        M.mati_alamat_jenazah,
        M.mati_agama,
        M.mati_hari_kematian,
        M.mati_tanggal_kematian,
        M.mati_jam_kematian,
        M.mati_sebab,
        M.mati_tempat_kematian,
      )
    }
    params.push(suratId)

    if (fields.length === 0) {
      return res.status(400).json({ message: 'Tidak ada perubahan' })
    }

    await pool.query(`UPDATE surat_pengajuan SET ${fields.join(', ')} WHERE id = ?`, params)

    await pool.query(
      `INSERT INTO surat_status_history (surat_id, status_lama, status_baru, catatan, updated_by)
       VALUES (?, ?, 'draft_diedit', 'Draft diperbarui oleh admin', ?)`,
      [suratId, currentStatus, adminId],
    )

    return res.json({ message: 'Draft surat berhasil diperbarui' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/surat/:id/admin-revisi - Admin minta revisi (status -> revisi)
router.put('/:id/admin-revisi', requireAuth, requireAdmin, async (req, res) => {
  const suratId = Number(req.params.id)
  if (!Number.isFinite(suratId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  const parsed = z
    .object({
      catatan: z.string().trim().min(1, 'Catatan revisi wajib diisi'),
    })
    .safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const adminId = Number(req.user.sub)
  const { catatan } = parsed.data

  try {
    const [rows] = await pool.query(
      'SELECT id, status FROM surat_pengajuan WHERE id = ?',
      [suratId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Surat tidak ditemukan' })
    }

    const currentStatus = rows[0].status
    if (currentStatus !== 'menunggu_verifikasi') {
      return res.status(400).json({
        message: 'Revisi hanya bisa diminta saat status Menunggu Verifikasi',
      })
    }

    await pool.query(
      `UPDATE surat_pengajuan 
       SET status = 'revisi',
           catatan_admin = ?,
           tanggal_verifikasi = NOW()
       WHERE id = ?`,
      [catatan, suratId],
    )

    await pool.query(
      `INSERT INTO surat_status_history (surat_id, status_lama, status_baru, catatan, updated_by)
       VALUES (?, ?, 'revisi', ?, ?)`,
      [suratId, currentStatus, catatan, adminId],
    )

    return res.json({ message: 'Permintaan revisi berhasil dikirim ke warga' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/surat/:id/verify - Admin memverifikasi & menyetujui surat
router.put('/:id/verify', requireAuth, requireAdmin, async (req, res) => {
  const suratId = Number(req.params.id)
  if (!Number.isFinite(suratId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  const adminId = Number(req.user.sub)

  try {
    const [rows] = await pool.query(
      'SELECT id, status, dokumen_ktp, dokumen_kk FROM surat_pengajuan WHERE id = ?',
      [suratId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Surat tidak ditemukan' })
    }
    if (!['menunggu_verifikasi', 'revisi'].includes(rows[0].status)) {
      return res
        .status(400)
        .json({ message: 'Surat tidak dalam status menunggu verifikasi/perlu revisi' })
    }

    const oldStatus = rows[0].status
    const ktpUrl = rows[0].dokumen_ktp
    const kkUrl = rows[0].dokumen_kk

    // Admin langsung menyetujui surat
    await pool.query(
      `UPDATE surat_pengajuan 
       SET status = 'disetujui',
           tanggal_verifikasi = NOW(),
           tanggal_approval = NOW(),
           approved_by = ?,
           catatan_admin = NULL,
           dokumen_ktp = NULL,
           dokumen_kk = NULL
       WHERE id = ?`,
      [adminId, suratId],
    )

    await pool.query(
      `INSERT INTO surat_status_history (surat_id, status_lama, status_baru, updated_by)
       VALUES (?, ?, 'disetujui', ?)`,
      [suratId, oldStatus, adminId],
    )

    // Dokumen KTP/KK hanya untuk verifikasi — hapus setelah disetujui (keamanan data)
    await Promise.all([deleteUploadedSuratDoc(ktpUrl), deleteUploadedSuratDoc(kkUrl)])

    return res.json({ message: 'Surat berhasil diverifikasi dan disetujui oleh admin' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// PUT /api/surat/:id/admin-reject - Admin menolak surat
router.put('/:id/admin-reject', requireAuth, requireAdmin, async (req, res) => {
  const suratId = Number(req.params.id)
  if (!Number.isFinite(suratId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  const parsed = z.object({
    catatan: z.string().trim().min(1, 'Catatan penolakan wajib diisi'),
  }).safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const adminId = Number(req.user.sub)
  const { catatan } = parsed.data

  try {
    const [rows] = await pool.query(
      'SELECT id, status, dokumen_ktp, dokumen_kk FROM surat_pengajuan WHERE id = ?',
      [suratId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Surat tidak ditemukan' })
    }
    if (!['menunggu_verifikasi', 'revisi'].includes(rows[0].status)) {
      return res
        .status(400)
        .json({ message: 'Surat tidak dalam status menunggu verifikasi/perlu revisi' })
    }

    const oldStatus = rows[0].status
    const ktpUrl = rows[0].dokumen_ktp
    const kkUrl = rows[0].dokumen_kk

    await pool.query(
      `UPDATE surat_pengajuan 
       SET status = 'ditolak',
           catatan_admin = ?,
           dokumen_ktp = NULL,
           dokumen_kk = NULL
       WHERE id = ?`,
      [catatan, suratId],
    )

    await pool.query(
      `INSERT INTO surat_status_history (surat_id, status_lama, status_baru, catatan, updated_by)
       VALUES (?, ?, 'ditolak', ?, ?)`,
      [suratId, oldStatus, catatan, adminId],
    )

    // Dokumen KTP/KK hanya untuk verifikasi — hapus setelah ditolak (keamanan data)
    await Promise.all([deleteUploadedSuratDoc(ktpUrl), deleteUploadedSuratDoc(kkUrl)])

    return res.json({ message: 'Surat ditolak oleh admin' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// DELETE /api/surat/:id - Admin hapus pengajuan surat (hapus juga dokumen & history)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const suratId = Number(req.params.id)
  if (!Number.isFinite(suratId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, dokumen_ktp, dokumen_kk FROM surat_pengajuan WHERE id = ? LIMIT 1',
      [suratId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Surat tidak ditemukan' })
    }

    const ktpUrl = rows[0].dokumen_ktp
    const kkUrl = rows[0].dokumen_kk

    // Hapus dokumen dari disk (best-effort)
    await Promise.all([deleteUploadedSuratDoc(ktpUrl), deleteUploadedSuratDoc(kkUrl)])

    // Hapus history lalu data utama
    await pool.query('DELETE FROM surat_status_history WHERE surat_id = ?', [suratId])
    await pool.query('DELETE FROM surat_pengajuan WHERE id = ?', [suratId])

    return res.json({ message: 'Pengajuan surat berhasil dihapus' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/surat/:id/pdf - Generate PDF surat (untuk warga pemilik, admin, atau kades)
router.get('/:id/pdf', requireAuth, requireVerified, async (req, res) => {
  const suratId = Number(req.params.id)
  if (!Number.isFinite(suratId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  try {
    const [rows] = await pool.query(
      `SELECT 
         sp.*,
         u.nik,
         u.nama,
         u.email,
         u.no_hp,
         up.alamat,
         up.rt,
         up.rw,
         up.dusun,
         up.tempat_lahir,
         DATE_FORMAT(up.tanggal_lahir, '%Y-%m-%d') AS tanggal_lahir,
         up.jenis_kelamin,
         up.agama,
         up.status_perkawinan,
         up.pekerjaan
       FROM surat_pengajuan sp
       INNER JOIN users u ON sp.user_id = u.id
       LEFT JOIN user_profiles up ON u.id = up.user_id
       WHERE sp.id = ?`,
      [suratId],
    )

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Surat tidak ditemukan' })
    }

    const surat = rows[0]
    const requesterId = Number(req.user.sub)
    const isOwner = surat.user_id === requesterId
    const isAdmin = req.user.role === 'admin'

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Tidak berhak mengakses surat ini' })
    }

    if (surat.status !== 'disetujui') {
      return res
        .status(400)
        .json({ message: 'PDF hanya tersedia untuk surat yang sudah disetujui' })
    }

    const doc = new PDFDocument({ size: 'A4', margin: 50 })

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader(
      'Content-Disposition',
      `inline; filename="surat-${surat.nomor_pengajuan}.pdf"`,
    )

    doc.pipe(res)

    drawLetterhead(doc)
    drawTitleBlock(doc, surat)
    drawSuratBodyByJenis(doc, surat)
    drawSignatureBlock(doc, surat)

    doc.end()
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})


export default router


import express from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs/promises'

import { pool } from '../db.js'
import { signAccessToken } from '../utils/jwt.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'
import { ensureCsrfCookie } from '../middleware/csrf.js'

const router = express.Router()
const ACCESS_COOKIE_NAME = 'desa_access_token'
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOADS_ROOT = path.join(__dirname, '../../uploads')

async function hasFotoProfilColumn() {
  const [rows] = await pool.query("SHOW COLUMNS FROM users LIKE 'foto_profil'")
  return rows.length > 0
}

function buildAccessCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    sameSite: isProduction ? 'none' : 'lax',
    secure: isProduction,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}

const registerSchema = z.object({
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, 'NIK harus 16 digit angka'),
  nama: z.string().trim().min(3, 'Nama minimal 3 karakter').max(120),
  email: z.string().trim().email('Email tidak valid').max(190).optional().or(z.literal('')),
  no_hp: z.string().trim().max(30).optional().or(z.literal('')),
  password: z.string().min(8, 'Password minimal 8 karakter').max(72),
})

const loginSchema = z.object({
  identifier: z.string().trim().min(3), // nik atau email
  password: z.string().min(1),
})

const adminUserSchema = z.object({
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, 'NIK harus 16 digit angka'),
  nama: z.string().trim().min(3, 'Nama minimal 3 karakter').max(120),
  email: z.string().trim().email('Email tidak valid').max(190),
  no_hp: z.string().trim().max(30).optional().or(z.literal('')),
  // Admin dapat membuat user dengan role user atau admin
  role: z.enum(['user', 'admin']),
})

const adminUserUpdateSchema = adminUserSchema
  .partial()
  .extend({
    password: z
      .string()
      .min(8, 'Password minimal 8 karakter')
      .max(72)
      .optional()
      .or(z.literal('')),
    kk: z.string().trim().max(30).optional().or(z.literal('')),
    tempat_lahir: z.string().trim().max(100).optional().or(z.literal('')),
    tanggal_lahir: z.string().trim().max(30).optional().or(z.literal('')),
    jenis_kelamin: z.string().trim().max(30).optional().or(z.literal('')),
    agama: z.string().trim().max(50).optional().or(z.literal('')),
    status_perkawinan: z.string().trim().max(50).optional().or(z.literal('')),
    pekerjaan: z.string().trim().max(100).optional().or(z.literal('')),
    alamat: z.string().trim().max(2000).optional().or(z.literal('')),
    rt: z.string().trim().max(5).optional().or(z.literal('')),
    rw: z.string().trim().max(5).optional().or(z.literal('')),
    dusun: z.string().trim().max(50).optional().or(z.literal('')),
    hp: z.string().trim().max(30).optional().or(z.literal('')),
    profil_email: z.string().trim().email('Email profil tidak valid').max(190).optional().or(z.literal('')),
  })

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const { nik, nama, email, no_hp, password } = parsed.data
  const emailVal = email && String(email).trim() ? String(email).trim() : null

  try {
    const [exists] = await pool.query(
      'SELECT id FROM users WHERE nik = ? LIMIT 1',
      [nik],
    )
    if (exists.length > 0) {
      return res.status(409).json({
        message: 'NIK sudah terdaftar. Satu NIK hanya boleh satu akun.',
      })
    }
    if (emailVal) {
      const [emailExists] = await pool.query(
        'SELECT id FROM users WHERE email = ? LIMIT 1',
        [emailVal],
      )
      if (emailExists.length > 0) {
        return res.status(409).json({
          message: 'Email sudah terdaftar',
        })
      }
    }

    const password_hash = await bcrypt.hash(password, 10)
    const [result] = await pool.query(
      'INSERT INTO users (nik, nama, email, no_hp, password_hash, verification_status) VALUES (?, ?, ?, ?, ?, ?)',
      [nik, nama, emailVal, no_hp || null, password_hash, 'unverified'],
    )

    const userId = result.insertId
    const token = signAccessToken({ sub: String(userId), role: 'user', nama })
    res.cookie(ACCESS_COOKIE_NAME, token, buildAccessCookieOptions())
    ensureCsrfCookie(req, res)

    return res.status(201).json({
      message: 'Pendaftaran berhasil. Silakan lengkapi profil dan upload foto KTP untuk verifikasi.',
      user: {
        id: userId,
        nik,
        nama,
        foto_profil: null,
        email: emailVal,
        no_hp: no_hp || null,
        role: 'user',
        verification_status: 'unverified',
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: 'Validasi gagal' })
  }

  const { identifier, password } = parsed.data

  try {
    const hasFotoProfil = await hasFotoProfilColumn()
    const fotoProfilSelect = hasFotoProfil ? 'foto_profil,' : ''
    const [rows] = await pool.query(
      `SELECT id, nik, nama, email, no_hp, ${fotoProfilSelect} password_hash, role, verification_status, verification_reason FROM users WHERE nik = ? OR email = ? LIMIT 1`,
      [identifier, identifier],
    )
    if (rows.length === 0) {
      return res.status(401).json({ message: 'NIK/Email atau password salah' })
    }

    const user = rows[0]
    const ok = await bcrypt.compare(password, user.password_hash)
    if (!ok) {
      return res.status(401).json({ message: 'NIK/Email atau password salah' })
    }

    const token = signAccessToken({
      sub: String(user.id),
      role: user.role,
      nama: user.nama,
    })
    res.cookie(ACCESS_COOKIE_NAME, token, buildAccessCookieOptions())
    ensureCsrfCookie(req, res)

    return res.json({
      message: 'Login berhasil',
      user: {
        id: user.id,
        nik: user.nik,
        nama: user.nama,
        foto_profil: user.foto_profil || null,
        email: user.email,
        no_hp: user.no_hp,
        role: user.role,
        verification_status: user.verification_status || 'unverified',
        verification_reason: user.verification_reason || null,
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

router.post('/logout', (_req, res) => {
  const opts = buildAccessCookieOptions()
  res.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    sameSite: opts.sameSite,
    secure: opts.secure,
    path: opts.path,
  })
  return res.json({ message: 'Logout berhasil' })
})

// Get CSRF token (untuk bootstrap client)
router.get('/csrf', (req, res) => {
  const token = ensureCsrfCookie(req, res)
  return res.json({ csrfToken: token })
})

router.get('/me', requireAuth, async (req, res) => {
  try {
    const userId = Number(req.user.sub)
    const hasFotoProfil = await hasFotoProfilColumn()
    const fotoProfilSelect = hasFotoProfil ? 'foto_profil,' : ''
    const [rows] = await pool.query(
      `SELECT id, nik, nama, email, no_hp, ${fotoProfilSelect} role, created_at, verification_status, verification_reason FROM users WHERE id = ? LIMIT 1`,
      [userId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }
    const u = rows[0]
    return res.json({
      user: {
        id: u.id,
        nik: u.nik,
        nama: u.nama,
        foto_profil: u.foto_profil || null,
        email: u.email,
        no_hp: u.no_hp,
        role: u.role,
        created_at: u.created_at,
        verification_status: u.verification_status || 'unverified',
        verification_reason: u.verification_reason || null,
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Password saat ini wajib diisi'),
  new_password: z
    .string()
    .min(8, 'Password baru minimal 8 karakter')
    .max(72, 'Password terlalu panjang'),
})

router.post('/change-password', requireAuth, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return res.status(400).json({
      message: first?.message || 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const { current_password, new_password } = parsed.data
  const userId = Number(req.user.sub)

  try {
    const [rows] = await pool.query(
      'SELECT password_hash FROM users WHERE id = ? LIMIT 1',
      [userId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }

    const { password_hash } = rows[0]
    const ok = await bcrypt.compare(current_password, password_hash)
    if (!ok) {
      return res.status(401).json({ message: 'Password saat ini tidak sesuai' })
    }

    const sameAsOld = await bcrypt.compare(new_password, password_hash)
    if (sameAsOld) {
      return res.status(400).json({
        message: 'Password baru harus berbeda dari password saat ini',
      })
    }

    const nextHash = await bcrypt.hash(new_password, 10)
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [
      nextHash,
      userId,
    ])

    return res.json({ message: 'Password berhasil diubah' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// List semua user warga (khusus admin) - role admin disembunyikan dari UI
router.get('/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
        u.id,
        u.nik,
        u.nama,
        u.email,
        u.no_hp,
        u.role,
        u.created_at,
        u.verification_status,
        u.verification_reason,
        CASE
          WHEN p.user_id IS NOT NULL
            AND TRIM(COALESCE(p.kk, '')) <> ''
            AND p.tanggal_lahir IS NOT NULL
            AND TRIM(COALESCE(p.tempat_lahir, '')) <> ''
            AND TRIM(COALESCE(p.jenis_kelamin, '')) <> ''
            AND TRIM(COALESCE(p.agama, '')) <> ''
            AND TRIM(COALESCE(p.status_perkawinan, '')) <> ''
            AND TRIM(COALESCE(p.pekerjaan, '')) <> ''
            AND TRIM(COALESCE(p.alamat, '')) <> ''
            AND TRIM(COALESCE(p.rt, '')) <> ''
            AND TRIM(COALESCE(p.rw, '')) <> ''
            AND TRIM(COALESCE(p.dusun, '')) <> ''
            AND TRIM(COALESCE(p.hp, '')) <> ''
          THEN 1 ELSE 0
        END AS profile_complete
      FROM users u
      LEFT JOIN user_profiles p ON p.user_id = u.id
      WHERE u.role <> 'admin'
      ORDER BY u.created_at DESC`,
    )
    return res.json({ users: rows })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// List user menunggu verifikasi (khusus admin)
router.get('/users/pending', requireAuth, requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.nik, u.nama, u.email, u.no_hp, u.role, u.created_at, u.verification_status, u.verification_reason,
       p.kk, p.tempat_lahir, p.tanggal_lahir, p.jenis_kelamin, p.alamat, p.rt, p.rw, p.dusun, p.foto_ktp
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.role = 'user' AND u.verification_status = 'pending_verification'
       ORDER BY u.created_at ASC`,
    )
    return res.json({ users: rows })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// Detail user untuk verifikasi (admin): profil + foto KTP
router.get('/users/:id/verification', requireAuth, requireAdmin, async (req, res) => {
  const userId = Number(req.params.id)
  if (!Number.isFinite(userId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }
  try {
    const hasFotoProfil = await hasFotoProfilColumn()
    const fotoProfilSelect = hasFotoProfil ? 'u.foto_profil,' : 'NULL AS foto_profil,'
    const [rows] = await pool.query(
      `SELECT u.id, u.nik, u.nama, u.email, u.no_hp, ${fotoProfilSelect} u.role, u.created_at, u.verification_status, u.verification_reason,
       p.kk, p.tempat_lahir, p.tanggal_lahir, p.jenis_kelamin, p.agama, p.status_perkawinan, p.pekerjaan, p.alamat, p.rt, p.rw, p.dusun, p.hp, p.email AS profil_email, p.foto_ktp
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ? LIMIT 1`,
      [userId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }
    const r = rows[0]
    return res.json({
      user: {
        id: r.id,
        nik: r.nik,
        nama: r.nama,
        email: r.email,
        no_hp: r.no_hp,
        foto_profil: r.foto_profil || null,
        role: r.role,
        created_at: r.created_at,
        verification_status: r.verification_status,
        verification_reason: r.verification_reason,
        kk: r.kk,
        tempat_lahir: r.tempat_lahir,
        tanggal_lahir: r.tanggal_lahir,
        jenis_kelamin: r.jenis_kelamin,
        agama: r.agama,
        status_perkawinan: r.status_perkawinan,
        pekerjaan: r.pekerjaan,
        alamat: r.alamat,
        rt: r.rt,
        rw: r.rw,
        dusun: r.dusun,
        hp: r.hp,
        profil_email: r.profil_email,
        foto_ktp: r.foto_ktp,
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

function getAbsPrivateKtpPath(uploadUrl) {
  const u = String(uploadUrl || '').trim()
  if (!u.startsWith('/uploads/user-ktp/')) return null
  const rel = u.replace(/^\/uploads\//, '')
  if (!rel.startsWith('user-ktp/') || rel.includes('..')) return null
  return path.join(UPLOADS_ROOT, rel)
}

async function deletePrivateKtpFile(uploadUrl) {
  const abs = getAbsPrivateKtpPath(uploadUrl)
  if (!abs) return
  try {
    await fs.unlink(abs)
  } catch {
    // ignore
  }
}

// Ambil file foto KTP untuk verifikasi (admin only, private)
router.get('/users/:id/verification-ktp', requireAuth, requireAdmin, async (req, res) => {
  const userId = Number(req.params.id)
  if (!Number.isFinite(userId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }
  try {
    const [rows] = await pool.query(
      'SELECT foto_ktp FROM user_profiles WHERE user_id = ? LIMIT 1',
      [userId],
    )
    const uploadUrl = rows[0]?.foto_ktp || ''
    if (!uploadUrl) {
      return res.status(404).json({ message: 'Foto KTP tidak tersedia' })
    }
    const abs = getAbsPrivateKtpPath(uploadUrl)
    if (!abs) {
      return res.status(400).json({ message: 'Path foto KTP tidak valid' })
    }
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Pragma', 'no-cache')
    res.setHeader('Expires', '0')
    // Admin sebaiknya download file, bukan inline.
    const ext = path.extname(abs).toLowerCase() || '.jpg'
    res.setHeader('Content-Disposition', `attachment; filename="foto-ktp-${userId}${ext}"`)
    return res.sendFile(abs)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// Approve user (admin)
router.put('/users/:id/verify', requireAuth, requireAdmin, async (req, res) => {
  const userId = Number(req.params.id)
  if (!Number.isFinite(userId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }
  try {
    const [rows] = await pool.query(
      'SELECT id, verification_status FROM users WHERE id = ? LIMIT 1',
      [userId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }
    if (rows[0].verification_status !== 'pending_verification') {
      return res.status(400).json({ message: 'User tidak dalam status menunggu verifikasi' })
    }

    const [ktpRows] = await pool.query(
      'SELECT foto_ktp FROM user_profiles WHERE user_id = ? LIMIT 1',
      [userId],
    )
    const ktpUrl = ktpRows[0]?.foto_ktp || null

    await pool.query(
      "UPDATE users SET verification_status = 'verified', verification_reason = NULL WHERE id = ?",
      [userId],
    )
    await pool.query(
      'UPDATE user_profiles SET foto_ktp = NULL WHERE user_id = ?',
      [userId],
    )
    await deletePrivateKtpFile(ktpUrl)
    return res.json({ message: 'Akun berhasil disetujui. User dapat mengajukan surat.' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// Reject user (admin) dengan alasan
router.put('/users/:id/reject', requireAuth, requireAdmin, async (req, res) => {
  const userId = Number(req.params.id)
  if (!Number.isFinite(userId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }
  const alasan = req.body?.alasan ? String(req.body.alasan).trim() : ''
  if (!alasan) {
    return res.status(400).json({ message: 'Alasan penolakan wajib diisi' })
  }
  try {
    const [rows] = await pool.query(
      'SELECT id, verification_status FROM users WHERE id = ? LIMIT 1',
      [userId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }
    if (rows[0].verification_status !== 'pending_verification') {
      return res.status(400).json({ message: 'User tidak dalam status menunggu verifikasi' })
    }
    const [ktpRows] = await pool.query(
      'SELECT foto_ktp FROM user_profiles WHERE user_id = ? LIMIT 1',
      [userId],
    )
    const ktpUrl = ktpRows[0]?.foto_ktp || null
    await pool.query(
      "UPDATE users SET verification_status = 'rejected', verification_reason = ? WHERE id = ?",
      [alasan, userId],
    )
    await pool.query(
      'UPDATE user_profiles SET foto_ktp = NULL WHERE user_id = ?',
      [userId],
    )
    await deletePrivateKtpFile(ktpUrl)
    return res.json({ message: 'Akun ditolak. User akan melihat alasan penolakan.' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// Tambah user baru oleh admin
router.post('/users', requireAuth, requireAdmin, async (req, res) => {
  const parsed = adminUserSchema.extend({
    password: z
      .string()
      .min(8, 'Password minimal 8 karakter')
      .max(72),
  }).safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const { nik, nama, email, no_hp, role, password } = parsed.data

  try {
    const [existsNik] = await pool.query('SELECT id FROM users WHERE nik = ? LIMIT 1', [nik])
    if (existsNik.length > 0) {
      return res.status(409).json({ message: 'NIK sudah terdaftar' })
    }
    if (email) {
      const [existsEmail] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email])
      if (existsEmail.length > 0) {
        return res.status(409).json({ message: 'Email sudah terdaftar' })
      }
    }

    const password_hash = await bcrypt.hash(password, 10)
    const [result] = await pool.query(
      'INSERT INTO users (nik, nama, email, no_hp, password_hash, role, verification_status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [nik, nama, email || null, no_hp || null, password_hash, role, role === 'admin' ? 'verified' : 'verified'],
    )

    const userId = result.insertId
    return res.status(201).json({
      message: 'User berhasil dibuat',
      user: {
        id: userId,
        nik,
        nama,
        email: email || null,
        no_hp: no_hp || null,
        role,
        verification_status: 'verified',
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// Update user oleh admin
router.put('/users/:id', requireAuth, requireAdmin, async (req, res) => {
  const userId = Number(req.params.id)
  if (!Number.isFinite(userId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  const parsed = adminUserUpdateSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const {
    nik, nama, email, no_hp, role, password,
    kk, tempat_lahir, tanggal_lahir, jenis_kelamin, agama, status_perkawinan,
    pekerjaan, alamat, rt, rw, dusun, hp, profil_email,
  } = parsed.data

  const hasProfileFields =
    typeof kk !== 'undefined' ||
    typeof tempat_lahir !== 'undefined' ||
    typeof tanggal_lahir !== 'undefined' ||
    typeof jenis_kelamin !== 'undefined' ||
    typeof agama !== 'undefined' ||
    typeof status_perkawinan !== 'undefined' ||
    typeof pekerjaan !== 'undefined' ||
    typeof alamat !== 'undefined' ||
    typeof rt !== 'undefined' ||
    typeof rw !== 'undefined' ||
    typeof dusun !== 'undefined' ||
    typeof hp !== 'undefined' ||
    typeof profil_email !== 'undefined'

  const hasPasswordUpdate = typeof password === 'string' && password.length > 0

  if (!nik && !nama && !email && !no_hp && !role && !hasProfileFields && !hasPasswordUpdate) {
    return res.status(400).json({ message: 'Tidak ada data yang diubah' })
  }

  try {
    const [rows] = await pool.query(
      'SELECT id FROM users WHERE id = ? LIMIT 1',
      [userId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }

    const fields = []
    const params = []
    if (nik) {
      fields.push('nik = ?')
      params.push(nik)
    }
    if (nama) {
      fields.push('nama = ?')
      params.push(nama)
    }
    if (email) {
      fields.push('email = ?')
      params.push(email)
    }
    if (typeof no_hp !== 'undefined') {
      fields.push('no_hp = ?')
      params.push(no_hp || null)
    }
    if (role) {
      fields.push('role = ?')
      params.push(role)
    }
    if (hasPasswordUpdate) {
      const passwordHash = await bcrypt.hash(password, 10)
      fields.push('password_hash = ?')
      params.push(passwordHash)
    }

    if (fields.length > 0) {
      params.push(userId)
      await pool.query(
        `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
        params,
      )
    }

    if (hasProfileFields) {
      const asNull = (v) => {
        if (typeof v === 'undefined') return undefined
        const s = String(v || '').trim()
        return s ? s : null
      }

      const [profileRows] = await pool.query(
        `SELECT kk, tempat_lahir, tanggal_lahir, jenis_kelamin, agama, status_perkawinan,
                pekerjaan, alamat, rt, rw, dusun, hp, email
         FROM user_profiles
         WHERE user_id = ?
         LIMIT 1`,
        [userId],
      )
      const current = profileRows[0] || {}
      const nextProfile = {
        kk: typeof kk === 'undefined' ? current.kk ?? null : asNull(kk),
        tempat_lahir:
          typeof tempat_lahir === 'undefined' ? current.tempat_lahir ?? null : asNull(tempat_lahir),
        tanggal_lahir:
          typeof tanggal_lahir === 'undefined' ? current.tanggal_lahir ?? null : asNull(tanggal_lahir),
        jenis_kelamin:
          typeof jenis_kelamin === 'undefined' ? current.jenis_kelamin ?? null : asNull(jenis_kelamin),
        agama: typeof agama === 'undefined' ? current.agama ?? null : asNull(agama),
        status_perkawinan:
          typeof status_perkawinan === 'undefined'
            ? current.status_perkawinan ?? null
            : asNull(status_perkawinan),
        pekerjaan:
          typeof pekerjaan === 'undefined' ? current.pekerjaan ?? null : asNull(pekerjaan),
        alamat: typeof alamat === 'undefined' ? current.alamat ?? null : asNull(alamat),
        rt: typeof rt === 'undefined' ? current.rt ?? null : asNull(rt),
        rw: typeof rw === 'undefined' ? current.rw ?? null : asNull(rw),
        dusun: typeof dusun === 'undefined' ? current.dusun ?? null : asNull(dusun),
        hp: typeof hp === 'undefined' ? current.hp ?? null : asNull(hp),
        email:
          typeof profil_email === 'undefined' ? current.email ?? null : asNull(profil_email),
      }

      await pool.query(
        `INSERT INTO user_profiles (
          user_id, kk, tempat_lahir, tanggal_lahir, jenis_kelamin, agama, status_perkawinan,
          pekerjaan, alamat, rt, rw, dusun, hp, email
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          kk = VALUES(kk),
          tempat_lahir = VALUES(tempat_lahir),
          tanggal_lahir = VALUES(tanggal_lahir),
          jenis_kelamin = VALUES(jenis_kelamin),
          agama = VALUES(agama),
          status_perkawinan = VALUES(status_perkawinan),
          pekerjaan = VALUES(pekerjaan),
          alamat = VALUES(alamat),
          rt = VALUES(rt),
          rw = VALUES(rw),
          dusun = VALUES(dusun),
          hp = VALUES(hp),
          email = VALUES(email)`,
        [
          userId,
          nextProfile.kk,
          nextProfile.tempat_lahir,
          nextProfile.tanggal_lahir,
          nextProfile.jenis_kelamin,
          nextProfile.agama,
          nextProfile.status_perkawinan,
          nextProfile.pekerjaan,
          nextProfile.alamat,
          nextProfile.rt,
          nextProfile.rw,
          nextProfile.dusun,
          nextProfile.hp,
          nextProfile.email,
        ],
      )
    }

    const [updatedRows] = await pool.query(
      'SELECT id, nik, nama, email, no_hp, role, created_at FROM users WHERE id = ? LIMIT 1',
      [userId],
    )

    return res.json({
      message: 'User berhasil diperbarui',
      user: updatedRows[0],
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

// Hapus user oleh admin
router.delete('/users/:id', requireAuth, requireAdmin, async (req, res) => {
  const userId = Number(req.params.id)
  if (!Number.isFinite(userId)) {
    return res.status(400).json({ message: 'ID tidak valid' })
  }

  try {
    const [rows] = await pool.query(
      'SELECT id FROM users WHERE id = ? LIMIT 1',
      [userId],
    )
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }

    await pool.query('DELETE FROM users WHERE id = ?', [userId])

    return res.json({ message: 'User berhasil dihapus' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router



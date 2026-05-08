import express from 'express'
import { z } from 'zod'

import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

async function hasFotoProfilColumn() {
  const [rows] = await pool.query("SHOW COLUMNS FROM users LIKE 'foto_profil'")
  return rows.length > 0
}

const profileSchema = z.object({
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, 'NIK harus 16 digit angka'),
  kk: z.string().trim().min(1, 'Nomor KK wajib diisi').max(30),
  nama: z.string().trim().min(3, 'Nama minimal 3 karakter').max(120),
  tempatLahir: z.string().trim().min(1, 'Tempat lahir wajib diisi').max(100),
  tanggalLahir: z.string().trim().min(1, 'Tanggal lahir wajib diisi'),
  jenisKelamin: z.enum(['Laki-laki', 'Perempuan'], {
    required_error: 'Jenis kelamin wajib diisi',
  }),
  agama: z.string().trim().min(1, 'Agama wajib diisi').max(50),
  statusPerkawinan: z
    .string()
    .trim()
    .min(1, 'Status perkawinan wajib diisi')
    .max(50),
  pekerjaan: z.string().trim().min(1, 'Pekerjaan wajib diisi').max(100),
  alamat: z.string().trim().min(1, 'Alamat wajib diisi'),
  rt: z.string().trim().min(1, 'RT wajib diisi').max(5),
  rw: z.string().trim().min(1, 'RW wajib diisi').max(5),
  dusun: z.string().trim().min(1, 'Dusun wajib diisi').max(50),
  hp: z.string().trim().min(6, 'Nomor HP tidak valid').max(30),
  email: z
    .string()
    .trim()
    .email('Email tidak valid')
    .max(190)
    .optional()
    .or(z.literal('')),
})

// Ambil profil lengkap user login
router.get('/me', requireAuth, async (req, res) => {
  try {
    const userId = Number(req.user.sub)
    if (!Number.isFinite(userId)) {
      return res.status(400).json({ message: 'User ID tidak valid' })
    }

    const hasFotoProfil = await hasFotoProfilColumn()
    const fotoProfilSelect = hasFotoProfil ? 'u.foto_profil,' : 'NULL AS foto_profil,'
    const [rows] = await pool.query(
      `SELECT 
        u.id,
        u.nik,
        u.nama,
        u.email,
        u.no_hp,
        ${fotoProfilSelect}
        p.kk,
        p.tempat_lahir AS tempatLahir,
        DATE_FORMAT(p.tanggal_lahir, '%Y-%m-%d') AS tanggalLahir,
        p.jenis_kelamin AS jenisKelamin,
        p.agama,
        p.status_perkawinan AS statusPerkawinan,
        p.pekerjaan,
        p.alamat,
        p.rt,
        p.rw,
        p.dusun,
        p.hp,
        p.email AS profilEmail
      FROM users u
      LEFT JOIN user_profiles p ON p.user_id = u.id
      WHERE u.id = ?
      LIMIT 1`,
      [userId],
    )

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }

    const row = rows[0]

    const profile = {
      nik: row.nik,
      kk: row.kk || '',
      nama: row.nama,
      tempatLahir: row.tempatLahir || '',
      tanggalLahir: row.tanggalLahir || '',
      jenisKelamin: row.jenisKelamin || '',
      agama: row.agama || '',
      statusPerkawinan: row.statusPerkawinan || '',
      pekerjaan: row.pekerjaan || '',
      alamat: row.alamat || '',
      rt: row.rt || '',
      rw: row.rw || '',
      dusun: row.dusun || '',
      hp: row.hp || row.no_hp || '',
      email: row.profilEmail || row.email || '',
      fotoProfil: row.foto_profil || '',
    }

    res.json({ profile })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
})

// Simpan / update profil user login
router.put('/me', requireAuth, async (req, res) => {
  const parsed = profileSchema.safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Validasi gagal',
      issues: parsed.error.issues,
    })
  }

  const data = parsed.data
  const userId = Number(req.user.sub)
  if (!Number.isFinite(userId)) {
    return res.status(400).json({ message: 'User ID tidak valid' })
  }

  try {
    // Pastikan user ada dan nik cocok
    const [userRows] = await pool.query(
      'SELECT id, nik FROM users WHERE id = ? LIMIT 1',
      [userId],
    )
    if (userRows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }

    const currentUser = userRows[0]
    if (currentUser.nik !== data.nik) {
      return res.status(400).json({
        message: 'NIK pada profil tidak sesuai dengan akun yang login',
      })
    }

    // Update beberapa field di tabel users (nama, email, no_hp)
    await pool.query(
      'UPDATE users SET nama = ?, email = ?, no_hp = ? WHERE id = ?',
      [
        data.nama,
        data.email && data.email !== '' ? data.email : null,
        data.hp,
        userId,
      ],
    )

    // Simpan ke tabel user_profiles (upsert)
    await pool.query(
      `INSERT INTO user_profiles (
        user_id,
        kk,
        tempat_lahir,
        tanggal_lahir,
        jenis_kelamin,
        agama,
        status_perkawinan,
        pekerjaan,
        alamat,
        rt,
        rw,
        dusun,
        hp,
        email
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
        email = VALUES(email),
        foto_ktp = NULL`,
      [
        userId,
        data.kk,
        data.tempatLahir,
        data.tanggalLahir,
        data.jenisKelamin,
        data.agama,
        data.statusPerkawinan,
        data.pekerjaan,
        data.alamat,
        data.rt,
        data.rw,
        data.dusun,
        data.hp,
        data.email && data.email !== '' ? data.email : null,
      ],
    )

    // Setelah profil lengkap tersimpan, user non-admin masuk antrean verifikasi admin.
    await pool.query(
      `UPDATE users
       SET verification_status = CASE
         WHEN role = 'admin' THEN verification_status
         WHEN verification_status = 'verified' THEN verification_status
         ELSE 'pending_verification'
       END,
       verification_reason = CASE
         WHEN role = 'admin' THEN verification_reason
         WHEN verification_status = 'verified' THEN verification_reason
         ELSE NULL
       END
       WHERE id = ?`,
      [userId],
    )

    return res.json({
      message: 'Profil berhasil disimpan',
      profile: { ...data, fotoKtp: '' },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
})

export default router



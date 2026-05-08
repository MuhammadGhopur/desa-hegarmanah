import { verifyAccessToken } from '../utils/jwt.js'
import { pool } from '../db.js'

function readTokenFromCookie(req, cookieName = 'desa_access_token') {
  const raw = req.headers.cookie || ''
  if (!raw) return ''
  const parts = raw.split(';')
  for (const entry of parts) {
    const chunk = entry.trim()
    if (!chunk) continue
    const eqIdx = chunk.indexOf('=')
    if (eqIdx <= 0) continue
    const name = chunk.slice(0, eqIdx).trim()
    if (name !== cookieName) continue
    const value = chunk.slice(eqIdx + 1).trim()
    if (!value) return ''
    try {
      return decodeURIComponent(value)
    } catch {
      return value
    }
  }
  return ''
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const [, bearerToken] = header.split(' ')
  const cookieToken = readTokenFromCookie(req)
  const token = bearerToken || cookieToken
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  try {
    const decoded = verifyAccessToken(token)
    req.user = decoded
    return next()
  } catch {
    return res
      .status(401)
      .json({ message: 'Token tidak valid atau kedaluwarsa' })
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Hanya admin yang boleh mengakses' })
  }
  return next()
}

/** User harus verified untuk akses layanan pengajuan surat. Admin bypass. */
export async function requireVerified(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' })
  }
  if (req.user.role === 'admin') {
    return next()
  }
  try {
    const userId = Number(req.user.sub)
    const [rows] = await pool.query(
      'SELECT verification_status, verification_reason FROM users WHERE id = ? LIMIT 1',
      [userId],
    )
    if (rows.length === 0) {
      return res.status(403).json({ message: 'User tidak ditemukan' })
    }
    const status = rows[0].verification_status || 'unverified'
    const reason = rows[0].verification_reason || null
    if (status === 'verified') {
      return next()
    }
    if (status === 'rejected') {
      return res.status(403).json({
        message: 'Akun Anda ditolak. Anda tidak dapat mengajukan surat.',
        code: 'ACCOUNT_REJECTED',
        verification_reason: reason,
      })
    }
    return res.status(403).json({
      message: 'Akun belum diverifikasi. Lengkapi profil, lalu tunggu persetujuan admin.',
      code: 'NOT_VERIFIED',
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ message: 'Server error' })
  }
}
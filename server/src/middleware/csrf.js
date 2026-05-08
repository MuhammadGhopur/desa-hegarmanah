import crypto from 'crypto'

const CSRF_COOKIE_NAME = 'desa_csrf_token'
const CSRF_HEADER_NAME = 'x-csrf-token'

function readCookie(req, name) {
  const raw = req.headers.cookie || ''
  if (!raw) return ''
  for (const entry of raw.split(';')) {
    const chunk = entry.trim()
    if (!chunk) continue
    const eqIdx = chunk.indexOf('=')
    if (eqIdx <= 0) continue
    const n = chunk.slice(0, eqIdx).trim()
    if (n !== name) continue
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

export function buildCsrfCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production'
  return {
    httpOnly: false,
    sameSite: isProduction ? 'none' : 'lax',
    secure: isProduction,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}

export function ensureCsrfCookie(req, res) {
  const existing = readCookie(req, CSRF_COOKIE_NAME)
  if (existing) return existing
  const token = crypto.randomBytes(32).toString('base64url')
  res.cookie(CSRF_COOKIE_NAME, token, buildCsrfCookieOptions())
  return token
}

export function requireCsrf(req, res, next) {
  const method = String(req.method || '').toUpperCase()
  const isMutating = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE'
  if (!isMutating) return next()

  const cookieToken = readCookie(req, CSRF_COOKIE_NAME)
  if (!cookieToken) {
    return res.status(403).json({ message: 'CSRF token tidak ada' })
  }
  const headerToken = String(req.headers[CSRF_HEADER_NAME] || '').trim()
  if (!headerToken) {
    return res.status(403).json({ message: 'CSRF token tidak ada' })
  }
  if (headerToken !== cookieToken) {
    return res.status(403).json({ message: 'CSRF token tidak valid' })
  }
  return next()
}


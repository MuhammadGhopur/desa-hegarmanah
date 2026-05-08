import jwt from 'jsonwebtoken'

const { JWT_SECRET = '', JWT_EXPIRES_IN = '7d' } = process.env

export function signAccessToken(payload) {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET belum di-set')
  }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
}

export function verifyAccessToken(token) {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET belum di-set')
  }
  return jwt.verify(token, JWT_SECRET)
}



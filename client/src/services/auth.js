export function setAuth(token, user) {
  // Tanda sesi login (untuk route guard) tanpa menyimpan token persisten.
  sessionStorage.setItem('auth_session', '1')
  // Jangan simpan access token di storage browser. Auth utama memakai cookie httpOnly dari server.
  sessionStorage.removeItem('auth_token')
  const minimalUser = user
    ? {
        id: user.id,
        nik: user.nik,
        nama: user.nama,
        foto_profil: user.foto_profil,
        role: user.role,
        verification_status: user.verification_status,
        verification_reason: user.verification_reason,
      }
    : null
  sessionStorage.setItem('auth_user', JSON.stringify(minimalUser))
}

export function clearAuth() {
  sessionStorage.removeItem('auth_session')
  sessionStorage.removeItem('auth_token')
  sessionStorage.removeItem('auth_user')
}

export function getToken() {
  return ''
}

export function isAuthenticated() {
  return sessionStorage.getItem('auth_session') === '1'
}

export function getUser() {
  const raw = sessionStorage.getItem('auth_user')
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}



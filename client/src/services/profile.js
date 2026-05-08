import api from './api.js'

let profileCache = null

export function syncProfileCache(profile) {
  profileCache = profile && typeof profile === 'object' ? { ...profile } : null
}

export function getCachedProfile() {
  return profileCache
}

export async function fetchProfile() {
  const res = await api.get('/profile/me')
  const profile = res.data.profile
  syncProfileCache(profile)
  return profile
}

export async function saveProfile(profile) {
  const res = await api.put('/profile/me', profile)
  const saved = res.data.profile
  const message = res.data.message
  syncProfileCache(saved)
  return { ...saved, _message: message }
}

export function isProfileComplete() {
  return isProfileCompleteData(getCachedProfile())
}

export function isProfileCompleteData(profile) {
  if (!profile) return false

  const requiredFields = [
    'nik',
    'kk',
    'nama',
    'tempatLahir',
    'tanggalLahir',
    'jenisKelamin',
    'agama',
    'statusPerkawinan',
    'pekerjaan',
    'alamat',
    'rt',
    'rw',
    'dusun',
    'hp',
  ]

  return requiredFields.every((field) => {
    const value = profile[field]
    return typeof value === 'string' ? value.trim() !== '' : Boolean(value)
  })
}


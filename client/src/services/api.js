import axios from 'axios'

function readCookie(name) {
  const raw = typeof document !== 'undefined' ? document.cookie || '' : ''
  if (!raw) return ''
  const parts = raw.split(';')
  for (const entry of parts) {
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

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 10000,
  withCredentials: true,
})

api.interceptors.request.use((config) => {
  // CSRF untuk auth berbasis cookie (server expects: x-csrf-token == cookie desa_csrf_token)
  const csrf = readCookie('desa_csrf_token')
  if (csrf) {
    config.headers = config.headers || {}
    config.headers['X-CSRF-Token'] = csrf
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API error:', error)
    return Promise.reject(error)
  },
)

export default api



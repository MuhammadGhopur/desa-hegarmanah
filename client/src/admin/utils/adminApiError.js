/** Label generik untuk path validasi Zod (array of string | number). */
export function describeGenericZodPath(path) {
  if (!Array.isArray(path) || path.length === 0) return 'Formulir'
  return path
    .map((segment) => {
      if (typeof segment === 'number') return `indeks ${segment + 1}`
      return String(segment)
    })
    .join(' → ')
}

export function humanizeZodIssue(issue) {
  const { code, message, minimum, maximum, type, received } = issue
  if (code === 'invalid_type' && received === 'undefined') return 'Wajib diisi.'
  if (code === 'too_small') {
    if (type === 'string' && minimum === 1) return 'Wajib diisi dan tidak boleh hanya spasi.'
    if (type === 'string') return `Minimal ${minimum} karakter.`
    if (type === 'array' && minimum === 1) return 'Minimal harus ada 1 item yang valid.'
    if (type === 'array') return `Minimal ${minimum} item.`
  }
  if (code === 'too_big') {
    if (type === 'string') return `Maksimal ${maximum} karakter.`
    if (type === 'array') return `Maksimal ${maximum} item.`
  }
  return typeof message === 'string' && message.trim() ? message : 'Tidak valid.'
}

/**
 * @param {unknown} err
 * @param {string} contextLabel contoh: "Memuat data", "Menyimpan data"
 * @param {(path: (string|number)[]) => string} [describePath] default: describeGenericZodPath
 */
export function formatAdminApiError(err, contextLabel, describePath = describeGenericZodPath) {
  const res = err?.response
  const data = res?.data
  if (!res) {
    const msg = err?.message || ''
    if (/network|failed to fetch|ERR_NETWORK/i.test(msg)) {
      return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
    }
    return `${contextLabel}: terjadi kesalahan. Silakan coba lagi.`
  }
  const status = res.status
  if (status === 401) return `${contextLabel}: sesi habis atau belum masuk. Silakan login ulang.`
  if (status === 403) return `${contextLabel}: Anda tidak memiliki izin akses.`
  const baseRaw = typeof data?.message === 'string' ? data.message.trim() : ''
  const base = baseRaw || `${contextLabel} gagal.`
  const issues = data?.issues
  if (Array.isArray(issues) && issues.length > 0) {
    const details = issues
      .map((issue) => {
        const path = Array.isArray(issue.path) ? issue.path : []
        const loc = describePath(path)
        const msg = humanizeZodIssue(issue)
        return `• ${loc}: ${msg}`
      })
      .join('\n')
    return `${base}\n\nRincian:\n${details}`
  }
  if (status >= 500) {
    return `${base} Jika berulang, hubungi administrator.`
  }
  return base
}

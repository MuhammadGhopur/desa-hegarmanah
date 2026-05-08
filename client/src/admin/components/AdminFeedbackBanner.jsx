/** Template notifikasi admin (selaras dengan Visi & Misi). */
export function AdminErrorBanner({ message }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className="text-sm text-rose-800 bg-rose-50 border border-rose-200 px-4 py-3 rounded-xl shadow-sm"
    >
      <div className="flex gap-3">
        <span className="material-symbols-outlined text-rose-600 shrink-0" aria-hidden>
          error
        </span>
        <div className="min-w-0">
          <p className="font-bold text-rose-900 mb-1">Gagal</p>
          <p className="whitespace-pre-wrap break-words">{message}</p>
        </div>
      </div>
    </div>
  )
}

/**
 * @param {{ message: string, tone?: 'ok' | 'info' }} props
 * tone 'info' = banner abu (informasi), 'ok' = hijau (berhasil)
 */
export function AdminSuccessBanner({ message, tone = 'ok' }) {
  if (!message) return null
  const isInfo = tone === 'info'
  return (
    <div
      role="status"
      className={
        isInfo
          ? 'text-sm text-slate-800 bg-slate-50 border border-slate-200 px-4 py-3 rounded-xl shadow-sm'
          : 'text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 px-4 py-3 rounded-xl shadow-sm'
      }
    >
      <div className="flex gap-3">
        <span
          className={
            isInfo
              ? 'material-symbols-outlined text-slate-600 shrink-0'
              : 'material-symbols-outlined text-emerald-600 shrink-0'
          }
          aria-hidden
        >
          {isInfo ? 'info' : 'check_circle'}
        </span>
        <div className="min-w-0">
          <p
            className={
              isInfo ? 'font-bold text-slate-900 mb-1' : 'font-bold text-emerald-950 mb-1'
            }
          >
            {isInfo ? 'Informasi' : 'Berhasil'}
          </p>
          <p className="whitespace-pre-wrap break-words">{message}</p>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'

import api from '../services/api.js'

function getApiOrigin() {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  const trimmed = base.replace(/\/+$/, '')
  return trimmed.replace(/\/api$/i, '') || trimmed
}

function mediaSrc(stored) {
  const v = String(stored || '').trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  if (v.startsWith('/')) return `${getApiOrigin()}${v}`
  return v
}

function ProfileKepalaDesa() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProfile() {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/kepala-desa-profile')
        setProfile(res.data?.profile || null)
      } catch (err) {
        if (err?.response?.status === 404) {
          setProfile(null)
        } else {
          console.error('Gagal memuat profil kepala desa', err)
          setError('Gagal memuat data profil kepala desa.')
        }
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  const photoUrl = mediaSrc(profile?.foto_url || '')

  return (
    <div className="bg-background-light text-slate-900 font-display">
      <main className="max-w-6xl mx-auto px-6 md:px-10 py-10 md:py-14">
        <div className="text-center mb-10">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-4">
            <span className="text-slate-900">Profil</span>{' '}
            <span className="text-rose-600">Kepala Desa</span>
          </h2>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Informasi singkat mengenai kepala desa dan sambutan untuk masyarakat Desa Hegarmanah.
          </p>
          {loading && <p className="mt-2 text-xs text-slate-400">Memuat data dari server...</p>}
          {error && <p className="mt-2 text-xs text-rose-500">{error}</p>}
        </div>

        {!loading && !profile ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            Data profil kepala desa belum diisi oleh admin.
          </div>
        ) : (
          <section className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid lg:grid-cols-5">
              <div className="lg:col-span-2 bg-slate-50 p-8 flex flex-col items-center text-center border-b lg:border-b-0 lg:border-r border-slate-200">
                <div className="w-48 h-56 rounded-2xl overflow-hidden border border-slate-200 bg-white mb-5">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={profile?.nama || 'Kepala Desa'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <span className="material-symbols-outlined text-6xl">person</span>
                    </div>
                  )}
                </div>
                <h3 className="text-2xl font-black text-slate-900">{profile?.nama || '-'}</h3>
                <p className="text-sm font-semibold text-rose-600 uppercase mt-1">Kepala Desa</p>
                <p className="text-sm text-slate-500 mt-2">{profile?.periode || '-'}</p>
              </div>

              <div className="lg:col-span-3 p-6 sm:p-8 space-y-6">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-bold uppercase text-slate-400 mb-1">Tempat, Tgl Lahir</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {[profile?.tempat_lahir, profile?.tanggal_lahir].filter(Boolean).join(', ') || '-'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-bold uppercase text-slate-400 mb-1">Pendidikan Terakhir</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {profile?.pendidikan_terakhir || '-'}
                    </p>
                  </div>
                </div>

                {profile?.motto ? (
                  <div className="bg-rose-50 border-l-4 border-rose-500 px-4 py-3 rounded-r-xl">
                    <p className="text-xs font-bold uppercase text-rose-600 mb-1">Motto</p>
                    <p className="italic text-slate-700">{`"${profile.motto}"`}</p>
                  </div>
                ) : null}

                <div>
                  <h4 className="text-lg font-bold text-slate-900 mb-3">Sambutan Kepala Desa</h4>
                  {profile?.sambutan_html ? (
                    // eslint-disable-next-line react/no-danger
                    <div
                      className="prose prose-slate max-w-none text-slate-700 [&_p]:mb-3"
                      dangerouslySetInnerHTML={{ __html: profile.sambutan_html }}
                    />
                  ) : (
                    <p className="text-sm text-slate-500">Sambutan belum diisi.</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default ProfileKepalaDesa

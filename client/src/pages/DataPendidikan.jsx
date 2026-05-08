import { useEffect, useMemo, useState } from 'react'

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

const FALLBACK_DATA = {
  narasi: {
    title: '',
    text: '',
    quote: '',
    imageUrl: '',
  },
  ringkasan: {
    totalGuru: 0,
    totalMurid: 0,
    totalSekolah: 0,
  },
  sekolah: {
    title: '',
    rows: [],
  },
  statistikMurid: {
    title: '',
    rows: [],
  },
  statistikGuru: {
    title: '',
    rows: [],
  },
  summary: {
    title: '',
    text: '',
  },
}

function DataPendidikan() {
  const [data, setData] = useState(FALLBACK_DATA)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function run() {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/data-pendidikan')
        const d = res.data?.dataPendidikan
        if (!cancelled) {
          if (d && typeof d === 'object') {
            const merged = { ...FALLBACK_DATA, ...d }
            delete merged.hero
            merged.narasi = { ...FALLBACK_DATA.narasi, ...(d.narasi || {}) }
            merged.summary = { ...FALLBACK_DATA.summary, ...(d.summary || {}) }
            setData(merged)
          } else {
            setData(FALLBACK_DATA)
          }
        }
      } catch (err) {
        console.error('Gagal memuat data pendidikan', err)
        if (!cancelled) {
          setError(
            err?.response?.data?.message || 'Gagal memuat data. Menampilkan data cadangan.',
          )
          setData(FALLBACK_DATA)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [])

  const narasi = data?.narasi || FALLBACK_DATA.narasi
  const narasiImg = mediaSrc(narasi?.imageUrl)
  const nt = String(narasi?.title || '').trim()
  const ntx = String(narasi?.text || '').trim()
  const nq = String(narasi?.quote || '').trim()
  const showNarasi = Boolean(nt || ntx || nq || narasiImg)

  const ringkasan = data?.ringkasan || FALLBACK_DATA.ringkasan
  const sekolah = data?.sekolah || FALLBACK_DATA.sekolah
  const sekolahRows = Array.isArray(sekolah.rows) ? sekolah.rows : []
  const statistikMurid = data?.statistikMurid || FALLBACK_DATA.statistikMurid
  const muridRows = Array.isArray(statistikMurid.rows) ? statistikMurid.rows : []
  const statistikGuru = data?.statistikGuru || FALLBACK_DATA.statistikGuru
  const guruRows = Array.isArray(statistikGuru.rows) ? statistikGuru.rows : []
  const summary = data?.summary || FALLBACK_DATA.summary
  const summaryTitle = String(summary?.title || '').trim()
  const summaryText = String(summary?.text || '').trim()
  const showSummary = Boolean(summaryTitle || summaryText)

  const maxMurid = useMemo(
    () => muridRows.reduce((max, r) => Math.max(max, Number(r?.murid || 0)), 0),
    [muridRows],
  )
  const maxGuru = useMemo(
    () => guruRows.reduce((max, r) => Math.max(max, Number(r?.guru || 0)), 0),
    [guruRows],
  )

  return (
    <div className="max-w-[1200px] mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
          Memuat data pendidikan dari database...
        </div>
      )}
      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          {error}
        </div>
      )}

      {/* Hero tetap (tidak dari database) */}
      <div className="text-center">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black mb-3 tracking-tight text-slate-900 leading-tight">
          Pendidikan Desa{' '}
          <span className="text-rose-600">Hegarmanah</span>
        </h2>
      </div>

      <main className="space-y-12">
        {/* Section 1: Narasi (opsional) */}
        {showNarasi ? (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start min-w-0">
            <div className="lg:col-span-7 space-y-4 min-w-0">
              {nt ? (
                <h2 className="text-xl sm:text-2xl font-bold text-slate-800 break-words">
                  {nt}
                </h2>
              ) : null}
              {ntx ? (
                <p className="text-slate-600 leading-relaxed text-sm sm:text-base md:text-lg break-words">
                  {ntx}
                </p>
              ) : null}
            </div>
            <div className="lg:col-span-5 space-y-4 min-w-0">
              {narasiImg ? (
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={narasiImg}
                    alt=""
                    className="w-full max-h-80 object-cover"
                  />
                </div>
              ) : null}
              {nq ? (
                <div className="bg-primary p-6 sm:p-8 rounded-xl shadow-lg shadow-primary/20 text-white relative overflow-hidden min-w-0">
                  <span className="material-symbols-outlined absolute -right-4 -bottom-4 text-white/10 text-7xl sm:text-9xl">
                    format_quote
                  </span>
                  <p className="relative z-10 font-medium text-base sm:text-lg italic leading-snug break-words">
                    “{nq}”
                  </p>
                  <div className="mt-4 h-1 w-12 bg-white/50 rounded" />
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Section 2: Kartu Ringkasan */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-100 p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-4">
              <span className="material-symbols-outlined text-primary">
                person_4
              </span>
              <h3 className="text-slate-500 font-medium">Total Guru</h3>
            </div>
            <p className="text-5xl font-black text-primary">{ringkasan.totalGuru}</p>
            <p className="text-xs text-slate-400 mt-2 uppercase tracking-tighter">
              Tenaga Pendidik Aktif
            </p>
          </div>

          <div className="bg-white border border-slate-100 p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-4">
              <span className="material-symbols-outlined text-primary">
                groups
              </span>
              <h3 className="text-slate-500 font-medium">Total Murid</h3>
            </div>
            <p className="text-5xl font-black text-primary">{ringkasan.totalMurid}</p>
            <p className="text-xs text-slate-400 mt-2 uppercase tracking-tighter">
              Siswa Terdaftar
            </p>
          </div>

          <div className="bg-white border border-slate-100 p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-4">
              <span className="material-symbols-outlined text-primary">
                apartment
              </span>
              <h3 className="text-slate-500 font-medium">Total Sekolah</h3>
            </div>
            <p className="text-5xl font-black text-primary">{ringkasan.totalSekolah}</p>
            <p className="text-xs text-slate-400 mt-2 uppercase tracking-tighter">
              Institusi Pendidikan
            </p>
          </div>
        </section>

        {/* Section 3: Tabel Data Pendidikan */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-l-4 border-primary pl-4">
            <h2 className="text-lg sm:text-xl font-bold text-slate-800">
              {sekolah.title}
            </h2>
          </div>
          <div className="w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200">
            <table className="w-full min-w-[520px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-600 uppercase text-xs font-bold tracking-wider">
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Nama Sekolah</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                    Jumlah Guru
                  </th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                    Jumlah Murid
                  </th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4">Lokasi (RW)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sekolahRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 sm:px-6 py-3 sm:py-4 font-semibold text-slate-800">
                      {row.nama}
                    </td>
                    <td className="px-4 sm:px-6 py-3 sm:py-4 text-center">
                      {row.guru}
                    </td>
                    <td className="px-4 sm:px-6 py-3 sm:py-4 text-center font-medium text-primary">
                      {row.murid}
                    </td>
                    <td className="px-4 sm:px-6 py-3 sm:py-4 text-slate-500">
                      {row.lokasi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 4: Statistik Visual */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Bar Murid */}
          <div className="bg-slate-50 p-6 sm:p-8 rounded-xl border border-slate-100">
            <h3 className="text-slate-700 font-bold mb-6 sm:mb-8 flex items-center gap-2 text-base sm:text-lg">
              <span className="material-symbols-outlined text-primary text-xl">
                bar_chart
              </span>
              {statistikMurid.title}
            </h3>
            <div className="space-y-6">
              {muridRows.map((row, idx) => {
                const v = Number(row.murid || 0)
                const pct =
                  maxMurid > 0 ? Math.max(5, Math.round((v / maxMurid) * 100)) : 5
                return (
                  <div key={idx} className="space-y-2">
                    <div className="flex justify-between text-xs font-bold text-slate-500 uppercase">
                      <span>{row.label}</span>
                      <span>{v} Murid</span>
                    </div>
                    <div className="w-full bg-slate-200 h-4 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Bar Guru */}
          <div className="bg-slate-50 p-6 sm:p-8 rounded-xl border border-slate-100">
            <h3 className="text-slate-700 font-bold mb-6 sm:mb-8 flex items-center gap-2 text-base sm:text-lg">
              <span className="material-symbols-outlined text-primary text-xl">
                leaderboard
              </span>
              {statistikGuru.title}
            </h3>
            <div className="space-y-6">
              {guruRows.map((row, idx) => {
                const v = Number(row.guru || 0)
                const pct =
                  maxGuru > 0 ? Math.max(5, Math.round((v / maxGuru) * 100)) : 5
                return (
                  <div key={idx} className="space-y-2">
                    <div className="flex justify-between text-xs font-bold text-slate-500 uppercase">
                      <span>{row.label}</span>
                      <span>{v} Guru</span>
                    </div>
                    <div className="w-full bg-slate-200 h-4 rounded-full overflow-hidden">
                      <div
                        className="bg-primary/70 h-full rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Ringkasan (opsional) */}
        {showSummary ? (
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 min-w-0">
            {summaryTitle ? (
              <h3 className="text-lg font-bold text-slate-900 mb-3">{summaryTitle}</h3>
            ) : null}
            {summaryText ? (
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed break-words">
                {summaryText}
              </p>
            ) : null}
          </section>
        ) : null}
      </main>
    </div>
  )
}

export default DataPendidikan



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
  ringkasan: {
    totalMasjid: 0,
    totalMushola: 0,
  },
  distribusi: {
    title: 'Distribusi fasilitas',
  },
  peta: {
    title: 'Peta lokasi',
    imageUrl: '',
    markers: [],
  },
  tabelRingkasan: {
    title: 'Ringkasan fasilitas peribadatan',
  },
  inventaris: {
    title: 'Daftar inventaris tempat peribadatan',
    rows: [],
  },
  importance: {
    title: '',
    text: '',
  },
}

function DataMasjid() {
  const [data, setData] = useState(FALLBACK_DATA)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function run() {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/data-masjid')
        const d = res.data?.dataMasjid
        if (!cancelled) {
          if (d && typeof d === 'object') {
            const merged = { ...FALLBACK_DATA, ...d }
            delete merged.hero
            setData(merged)
          } else {
            setData(FALLBACK_DATA)
          }
        }
      } catch (err) {
        console.error('Gagal memuat data masjid', err)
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

  const ringkasan = data?.ringkasan || FALLBACK_DATA.ringkasan
  const distribusi = data?.distribusi || FALLBACK_DATA.distribusi
  const peta = data?.peta || FALLBACK_DATA.peta
  const markers = Array.isArray(peta?.markers) ? peta.markers : []
  const tabelRingkasan = data?.tabelRingkasan || FALLBACK_DATA.tabelRingkasan
  const inventaris = data?.inventaris || FALLBACK_DATA.inventaris
  const inventarisRows = Array.isArray(inventaris?.rows) ? inventaris.rows : []
  const importance = data?.importance || FALLBACK_DATA.importance
  const importanceTitle = String(importance?.title || '').trim()
  const importanceText = String(importance?.text || '').trim()
  const showImportance = Boolean(importanceTitle || importanceText)
  const petaImageSrc = mediaSrc(peta?.imageUrl)

  const totalMasjid = Number(ringkasan?.totalMasjid || 0)
  const totalMushola = Number(ringkasan?.totalMushola || 0)
  const totalUnit = totalMasjid + totalMushola

  const { masjidPct, musholaPct } = useMemo(() => {
    if (totalUnit <= 0) return { masjidPct: 0, musholaPct: 0 }
    const m = Math.round((totalMasjid / totalUnit) * 100)
    return { masjidPct: m, musholaPct: 100 - m }
  }, [totalMasjid, totalMushola, totalUnit])

  function markerClass(size) {
    if (size === 'lg') return 'text-4xl text-primary'
    if (size === 'md') return 'text-3xl text-primary/80'
    return 'text-2xl text-primary/60'
  }

  return (
    <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
          Memuat data masjid dari database...
        </div>
      )}
      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          {error}
        </div>
      )} 

      {/* Hero tetap (tidak dari database) */}
      <div className="text-center">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight mb-2 text-slate-900 leading-tight">
          Tempat Peribadatan Desa{' '}
          <span className="text-rose-600">Hegarmanah</span>
        </h2>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-slate-500 font-semibold uppercase tracking-wider text-[10px] sm:text-xs mb-1">
              Total Masjid
            </p>
            <p className="text-4xl sm:text-5xl font-black text-primary">{totalMasjid}</p>
          </div>
          <div className="bg-primary/10 p-3 sm:p-4 rounded-full">
            <span className="material-symbols-outlined text-primary text-3xl sm:text-4xl">
              account_balance
            </span>
          </div>
        </div>
        <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-slate-500 font-semibold uppercase tracking-wider text-[10px] sm:text-xs mb-1">
              Total Mushola
            </p>
            <p className="text-4xl sm:text-5xl font-black text-primary">{totalMushola}</p>
          </div>
          <div className="bg-primary/10 p-3 sm:p-4 rounded-full">
            <span className="material-symbols-outlined text-primary text-3xl sm:text-4xl">
              temple_hindu
            </span>
          </div>
        </div>
      </div>

      {/* Visuals Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Distribusi Fasilitas */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base sm:text-lg font-bold mb-4 sm:mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">
              pie_chart
            </span>
            {distribusi.title}
          </h3>
          <div className="aspect-square relative flex items-center justify-center">
            <div
              className="w-36 h-36 sm:w-48 sm:h-48 rounded-full flex items-center justify-center relative"
              style={{
                background: `conic-gradient(var(--color-primary) 0 ${masjidPct}%, rgba(226, 29, 72, 0.25) ${masjidPct}% 100%)`,
              }}
            >
              <div className="absolute inset-[14px] sm:inset-[18px] bg-white rounded-full" />
            </div>
            <div className="absolute flex flex-col items-center">
              <span className="text-2xl font-black">{totalUnit}</span>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">
                Total Unit
              </span>
            </div>
          </div>
          <div className="mt-8 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-primary" />
                <span>Masjid ({masjidPct}%)</span>
              </div>
              <span className="font-bold">{totalMasjid}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-primary/30" />
                <span>Mushola ({musholaPct}%)</span>
              </div>
              <span className="font-bold">{totalMushola}</span>
            </div>
          </div>
        </div>

        {/* Map Section */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <h3 className="text-base sm:text-lg font-bold mb-4 sm:mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">
              distance
            </span>
            {peta.title}
          </h3>
          <div className="flex-1 min-h-[300px] relative rounded-lg bg-slate-100 overflow-hidden">
            {petaImageSrc ? (
              <img
                className="w-full h-full min-h-[300px] object-cover opacity-60 mix-blend-multiply"
                src={petaImageSrc}
                alt="Peta wilayah Desa Hegarmanah"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400 bg-slate-100">
                <span className="material-symbols-outlined text-5xl opacity-70">map</span>
                <span className="text-sm">Belum ada gambar peta</span>
              </div>
            )}
            {markers.map((m, idx) => (
              <div
                key={`${m?.name || 'marker'}-${idx}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{
                  left: `${Number(m?.x ?? 0)}%`,
                  top: `${Number(m?.y ?? 0)}%`,
                }}
              >
                <span
                  className={`material-symbols-outlined drop-shadow-lg ${markerClass(m?.size)}`}
                >
                  location_on
                </span>
                <span className="bg-white/90 px-2 py-1 rounded text-[10px] font-bold shadow-sm mt-1">
                  {m?.name || 'Lokasi'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabel 14: Ringkasan */}
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-4 px-2">
          <h3 className="text-xl font-bold">{tabelRingkasan.title}</h3>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left border-collapse min-w-[360px]">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-6 py-4 text-sm font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                  Kategori Fasilitas
                </th>
                <th className="px-6 py-4 text-sm font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200 text-right">
                  Jumlah Unit
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 text-sm font-medium">Masjid</td>
                <td className="px-6 py-4 text-sm font-bold text-primary text-right">
                  {totalMasjid}
                </td>
              </tr>
              <tr className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 text-sm font-medium">Mushola</td>
                <td className="px-6 py-4 text-sm font-bold text-primary text-right">
                  {totalMushola}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabel 15: Daftar Detail */}
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-4 px-2">
          <h3 className="text-xl font-bold">{inventaris.title}</h3>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  No.
                </th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Nama Tempat
                </th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Jenis
                </th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Alamat / Dusun
                </th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Nama Ketua DKM
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {inventarisRows.map((r, idx) => {
                const jenis = String(r?.jenis || '').toUpperCase()
                const isMasjid = jenis === 'MASJID'
                return (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-6 py-4">{String(idx + 1).padStart(2, '0')}</td>
                    <td className="px-6 py-4 font-bold">{r?.nama || '-'}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 text-[10px] font-bold rounded ${
                          isMasjid
                            ? 'bg-primary/10 text-primary'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isMasjid ? 'MASJID' : 'MUSHOLA'}
                      </span>
                    </td>
                    <td className="px-6 py-4">{r?.alamat || '-'}</td>
                    <td className="px-6 py-4">{r?.ketua || '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Narasi tambahan (opsional) */}
      {showImportance ? (
        <div className="bg-primary/5 border-l-4 border-primary p-6 sm:p-8 rounded-r-xl">
          {importanceTitle ? (
            <h4 className="text-lg sm:text-xl font-bold mb-3 sm:mb-4 text-primary">
              {importanceTitle}
            </h4>
          ) : null}
          {importanceText ? (
            <p className="text-slate-700 leading-relaxed max-w-4xl">
              {importanceText}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export default DataMasjid



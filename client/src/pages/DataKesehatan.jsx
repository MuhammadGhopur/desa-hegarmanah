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

const FALLBACK_DATA = {
  narasi: {
    title: '',
    paragraphs: [],
    highlight: '',
    imageUrl: '',
  },
  tenaga: {
    title: '',
    rows: [],
    total: 0,
  },
  kelahiran: {
    title: '',
    rows: [],
  },
  birthTrend: {
    title: '',
    rows: [],
  },
  resourceSummary: {
    title: '',
    total: 0,
    tenagaMedis: 0,
    kader: 0,
  },
  summary: {
    title: '',
    text: '',
  },
}

function DataKesehatan() {
  const [data, setData] = useState(FALLBACK_DATA)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function run() {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/data-kesehatan')
        const d = res.data?.dataKesehatan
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
        console.error('Gagal memuat data kesehatan', err)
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
  const narasiImageSrc = mediaSrc(narasi?.imageUrl)
  const narasiParagraphs = (narasi.paragraphs || []).filter((p) =>
    String(p || '').trim(),
  )
  const narasiHighlight = String(narasi?.highlight || '').trim()
  const narasiTitle = String(narasi?.title || '').trim()
  const showNarasi =
    narasiTitle || narasiParagraphs.length > 0 || narasiHighlight || narasiImageSrc

  const tenaga = data?.tenaga || FALLBACK_DATA.tenaga
  const tenagaRows = Array.isArray(tenaga.rows) ? tenaga.rows : []
  const kelahiran = data?.kelahiran || FALLBACK_DATA.kelahiran
  const kelahiranRows = Array.isArray(kelahiran.rows) ? kelahiran.rows : []
  const birthTrend = data?.birthTrend || FALLBACK_DATA.birthTrend
  const birthTrendRows = Array.isArray(birthTrend.rows) ? birthTrend.rows : []
  const resourceSummary = data?.resourceSummary || FALLBACK_DATA.resourceSummary
  const summary = data?.summary || FALLBACK_DATA.summary
  const summaryTitle = String(summary?.title || '').trim()
  const summaryText = String(summary?.text || '').trim()
  const showSummary = Boolean(summaryTitle || summaryText)

  // Untuk tinggi bar sederhana: normalisasi terhadap maksimum
  const maxBirth = birthTrendRows.reduce(
    (max, r) => Math.max(max, Number(r?.value || 0)),
    0,
  )

  const computedResource = (() => {
    let tenagaMedis = 0
    let kader = 0
    let total = 0
    for (const r of tenagaRows) {
      const jumlah = Number(r?.jumlah || 0)
      const category = String(r?.category || '').toLowerCase()
      const type = String(r?.type || '').toLowerCase()
      const isKader = category.includes('kader') || type.includes('kader')
      if (isKader) kader += jumlah
      else tenagaMedis += jumlah
      total += jumlah
    }
    return { total, tenagaMedis, kader }
  })()

  return (
    <div className="max-w-[1200px] mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
          Memuat data kesehatan dari database...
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
          Kesehatan Desa{' '}
          <span className="text-rose-600">Hegarmanah</span>
        </h2>
      </div>

      <main className="space-y-12">
        {/* Section 1: Narasi (opsional) */}
        {showNarasi ? (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-w-0">
            <div className="flex flex-col md:flex-row items-stretch">
              <div className="md:w-1/3 min-h-[220px] sm:min-h-[260px] bg-primary/5 flex items-center justify-center relative min-w-0">
                {narasiImageSrc ? (
                  <>
                    <img
                      src={narasiImageSrc}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover opacity-90"
                    />
                    <span className="material-symbols-outlined text-primary text-7xl opacity-30 relative z-10 drop-shadow-sm">
                      medical_services
                    </span>
                  </>
                ) : (
                  <span className="material-symbols-outlined text-primary text-7xl opacity-40">
                    medical_services
                  </span>
                )}
              </div>
              <div className="md:w-2/3 p-6 sm:p-8 md:p-12 flex flex-col justify-center min-w-0">
                {narasiTitle ? (
                  <h2 className="text-xl sm:text-2xl font-bold mb-4 text-slate-900">
                    {narasiTitle}
                  </h2>
                ) : null}
                <div className="space-y-4 text-slate-600 leading-relaxed">
                  {narasiParagraphs.map((p, idx) => (
                    <p key={idx} className="text-sm sm:text-base break-words">
                      {p}
                    </p>
                  ))}
                  {narasiHighlight ? (
                    <div className="bg-rose-50 border-l-4 border-primary p-4 rounded-r-lg">
                      <p className="text-slate-800 text-sm sm:text-base font-medium italic break-words">
                        “{narasiHighlight}”
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* Section 2: Tabel Tenaga Kesehatan */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 pb-2 flex-wrap">
            <span className="material-symbols-outlined text-primary">
              groups
            </span>
            <h3 className="text-xl font-bold text-slate-900">{tenaga.title}</h3>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[480px]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-6 py-4 text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200">
                      Kategori
                    </th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200">
                      Jenis Tenaga
                    </th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 text-right">
                      Jumlah
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tenagaRows.map((row, idx) => (
                    <tr
                      key={idx}
                      className={idx === tenagaRows.length - 1 ? 'bg-slate-50/50' : ''}
                    >
                      <td className="px-6 py-4 text-sm font-semibold text-primary align-top">
                        {row.category}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{row.type}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-900 text-right">
                        {row.jumlah}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-primary/5">
                    <td
                      className="px-6 py-4 text-sm font-black text-slate-900 uppercase tracking-wide"
                      colSpan={2}
                    >
                      Total Keseluruhan
                    </td>
                    <td className="px-6 py-4 text-lg font-black text-primary text-right">
                      {tenaga.total}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </section>

        {/* Section 3: Tabel Kelahiran */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 pb-2 flex-wrap">
            <span className="material-symbols-outlined text-primary">
              child_care
            </span>
            <h3 className="text-xl font-bold text-slate-900">{kelahiran.title}</h3>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-6 py-4 text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200">
                      Tahun
                    </th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 text-center">
                      Lahir Hidup
                    </th>
                    <th className="px-6 py-4 text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 text-center">
                      Kematian Bayi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {kelahiranRows.map((row, idx) => (
                    <tr
                      key={idx}
                      className={idx === kelahiranRows.length - 1 ? 'bg-primary/5' : ''}
                    >
                      <td className="px-6 py-4 text-sm font-medium text-slate-900">
                        {row.year}
                      </td>
                      <td className="px-6 py-4 text-sm text-center font-bold text-slate-600">
                        {row.lahirHidup}
                      </td>
                      <td className="px-6 py-4 text-sm text-center text-slate-600">
                        {row.kematianBayi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 4: Visual Statistics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 min-w-0">
          {/* Bar Chart */}
          <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm">
            <h4 className="text-base sm:text-lg font-bold mb-6 sm:mb-8 text-slate-900 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">
                bar_chart
              </span>
              {birthTrend.title}
            </h4>
            <div className="flex items-end justify-between h-40 sm:h-48 px-2 sm:px-4 gap-3 sm:gap-4">
              {birthTrendRows.map((row, idx) => {
                const v = Number(row.value || 0)
                const h =
                  maxBirth > 0 ? Math.max(10, Math.round((v / maxBirth) * 100)) : 10
                return (
                  <div
                    key={idx}
                    className="flex flex-col items-center justify-end flex-1 h-full"
                  >
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        idx === birthTrendRows.length - 1
                          ? 'bg-primary'
                          : idx === birthTrendRows.length - 2
                          ? 'bg-primary/60'
                          : 'bg-primary/40'
                      }`}
                      style={{ height: `${h}%` }}
                    />
                    <span className="mt-2 text-[11px] sm:text-xs font-bold text-slate-500 text-center">
                      {row.year} ({v})
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Pie Chart */}
          <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm">
            <h4 className="text-base sm:text-lg font-bold mb-6 sm:mb-8 text-slate-900 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">
                pie_chart
              </span>
              {resourceSummary.title}
            </h4>
            <div className="flex items-center justify-center gap-6 sm:gap-8 flex-col sm:flex-row">
              <div
                className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-full border-[14px] sm:border-[16px] border-primary/10 flex items-center justify-center"
                style={{
                  background: (() => {
                    const total = Number(computedResource.total || 0) || 1
                    const medis = Number(computedResource.tenagaMedis || 0)
                    const pctMedis = Math.min(100, Math.max(0, (medis / total) * 100))
                    return `conic-gradient(#e21d48 0% ${pctMedis}%, #fb7185 ${pctMedis}% 100%)`
                  })(),
                }}
              >
                <div className="absolute inset-0 rounded-full border-[14px] sm:border-[16px] border-primary opacity-20" />
                <div className="w-20 h-20 sm:w-24 sm:h-24 bg-white rounded-full flex items-center justify-center shadow-inner">
                  <span className="text-xl sm:text-2xl font-black text-primary">
                    {computedResource.total}
                  </span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-primary" />
                  <span className="text-sm font-medium text-slate-600">
                    Tenaga Medis ({computedResource.tenagaMedis})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-400" />
                  <span className="text-sm font-medium text-slate-600">
                    Kader ({computedResource.kader})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ringkasan narasi (opsional) */}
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

export default DataKesehatan



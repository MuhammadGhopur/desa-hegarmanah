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

const FALLBACK_DATA = (() => {
  const y = new Date().getFullYear()
  return {
    narasi: {
      title: '',
      text: '',
      highlight: '',
      imageUrl: '',
    },
    ringkasan: {
      year: y,
      total: 0,
      growthPercent: 0,
      growthFromYear: y - 1,
      male: 0,
      female: 0,
      kk: 0,
    },
    perkembangan: {
      title: '',
      rows: [],
    },
    chart: {
      title: '',
      series: [],
    },
    dusun: {
      title: '',
      year: y,
      rows: [],
    },
  }
})()

function formatNumber(value) {
  const n = Number(value || 0)
  try {
    return new Intl.NumberFormat('id-ID').format(n)
  } catch {
    return String(n)
  }
}

function clamp(n, min, max) {
  const x = Number(n)
  if (Number.isNaN(x)) return min
  return Math.min(max, Math.max(min, x))
}

function DataPenduduk() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState(FALLBACK_DATA)

  useEffect(() => {
    let cancelled = false
    async function run() {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/data-penduduk')
        const d = res.data?.dataPenduduk
        if (!cancelled) {
          if (d && typeof d === 'object') {
            const merged = { ...FALLBACK_DATA, ...d }
            delete merged.hero
            merged.narasi = { ...FALLBACK_DATA.narasi, ...(d.narasi || {}) }
            setData(merged)
          } else {
            setData(FALLBACK_DATA)
          }
        }
      } catch (err) {
        console.error('Gagal memuat data penduduk', err)
        if (!cancelled) {
          setError(err?.response?.data?.message || 'Gagal memuat data. Menampilkan data cadangan.')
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
  const perkembanganRows = Array.isArray(data?.perkembangan?.rows) ? data.perkembangan.rows : []
  const dusunRows = Array.isArray(data?.dusun?.rows) ? data.dusun.rows : []
  const chartSeries = Array.isArray(data?.chart?.series) ? data.chart.series : []

  const narasi = data?.narasi || FALLBACK_DATA.narasi
  const narasiImg = mediaSrc(narasi?.imageUrl)
  const narasiTitle = String(narasi?.title || '').trim()
  const narasiText = String(narasi?.text || '').trim()
  const narasiHighlight = String(narasi?.highlight || '').trim()
  const showNarasi = Boolean(
    narasiTitle || narasiText || narasiHighlight || narasiImg,
  )

  const male = Number(ringkasan.male || 0)
  const female = Number(ringkasan.female || 0)
  const computedTotal = male + female
  const total = Number(ringkasan.total || computedTotal || 0)
  const denominator = computedTotal || total
  const malePct = denominator > 0 ? (male / denominator) * 100 : 0
  const femalePct = denominator > 0 ? (female / denominator) * 100 : 0
  const ratio = female > 0 ? `${(male / female).toFixed(1)}:1` : '0:1'

  const dusunTotals = useMemo(() => {
    let m = 0
    let f = 0
    let t = 0
    for (const r of dusunRows) {
      const rm = Number(r?.male || 0)
      const rf = Number(r?.female || 0)
      const rt = r?.total != null ? Number(r.total) : rm + rf
      m += rm
      f += rf
      t += rt
    }
    return { male: m, female: f, total: t }
  }, [dusunRows])

  const barMax = useMemo(() => {
    let max = 0
    for (const r of dusunRows) {
      const rm = Number(r?.male || 0)
      const rf = Number(r?.female || 0)
      const rt = r?.total != null ? Number(r.total) : rm + rf
      max = Math.max(max, rt)
    }
    return max || 1
  }, [dusunRows])

  const chartSvg = useMemo(() => {
    const series = chartSeries
      .map((x) => ({ year: Number(x?.year || 0), total: Number(x?.total || 0) }))
      .filter((x) => x.year)
      .sort((a, b) => a.year - b.year)

    const W = 1000
    const minY = 50
    const maxY = 250
    const H = 300

    if (series.length < 2) {
      return { series: [], d: '', points: [], W, H, minY, maxY }
    }

    const values = series.map((s) => s.total)
    const vMin = Math.min(...values)
    const vMax = Math.max(...values)
    const denom = vMax - vMin || 1

    const xStep = W / (series.length - 1)
    const points = series.map((s, idx) => {
      const x = idx * xStep
      const y = maxY - ((s.total - vMin) / denom) * (maxY - minY)
      return { ...s, x, y }
    })

    const d = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
      .join(' ')

    return { series, d, points, W, H, minY, maxY }
  }, [chartSeries])

  return (
    <div className="max-w-[1200px] mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
          Memuat data dari database...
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
          Data Kependudukan Desa{' '}
          <span className="text-rose-600">Hegarmanah</span>
        </h2>
      </div>

      {/* Section 1: Narasi (opsional) */}
      {showNarasi ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm min-w-0">
          <div className="flex flex-col md:flex-row gap-8 items-center min-w-0">
            <div className="w-full md:w-1/2 min-w-0">
              <div className="aspect-video rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
                {narasiImg ? (
                  <img
                    alt=""
                    className="w-full h-full object-cover"
                    src={narasiImg}
                  />
                ) : (
                  <span className="material-symbols-outlined text-slate-300 text-6xl">
                    image
                  </span>
                )}
              </div>
            </div>
            <div className="w-full md:w-1/2 space-y-4 min-w-0">
              {narasiTitle ? (
                <h3 className="text-xl sm:text-2xl font-bold break-words">{narasiTitle}</h3>
              ) : null}
              {narasiText ? (
                <p className="text-slate-600 leading-relaxed text-sm sm:text-base break-words">
                  {narasiText}
                </p>
              ) : null}
              {narasiHighlight ? (
                <div className="bg-primary/5 border-l-4 border-primary p-4 rounded-r-lg">
                  <p className="text-primary font-semibold flex items-start gap-2 text-sm sm:text-base break-words">
                    <span className="material-symbols-outlined text-lg flex-shrink-0">
                      trending_up
                    </span>
                    {narasiHighlight}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Section 2: Ringkasan Angka Utama */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center text-center">
          <span className="text-slate-500 font-medium mb-2 uppercase tracking-widest text-xs">
            Total Penduduk {ringkasan.year || ''}
          </span>
          <span className="text-4xl sm:text-5xl font-black text-primary mb-2">
            {formatNumber(ringkasan.total)}
          </span>
          <div className="flex items-center gap-1 text-emerald-600 text-sm font-bold">
            <span className="material-symbols-outlined text-xs">
              arrow_upward
            </span>
            <span>
              {formatNumber(ringkasan.growthPercent)}% dari {ringkasan.growthFromYear || ''}
            </span>
          </div>
        </div>
        <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center text-center">
          <span className="text-slate-500 font-medium mb-2 uppercase tracking-widest text-xs">
            Laki-laki
          </span>
          <span className="text-4xl sm:text-5xl font-black text-primary mb-2">
            {formatNumber(ringkasan.male)}
          </span>
          <span className="text-slate-400 text-sm">
            {formatNumber(malePct.toFixed(1))}% dari Total
          </span>
        </div>
        <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center text-center">
          <span className="text-slate-500 font-medium mb-2 uppercase tracking-widest text-xs">
            Perempuan
          </span>
          <span className="text-4xl sm:text-5xl font-black text-primary mb-2">
            {formatNumber(ringkasan.female)}
          </span>
          <span className="text-slate-400 text-sm">
            {formatNumber(femalePct.toFixed(1))}% dari Total
          </span>
        </div>
        <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center text-center">
          <span className="text-slate-500 font-medium mb-2 uppercase tracking-widest text-xs">
            Jumlah KK
          </span>
          <span className="text-4xl sm:text-5xl font-black text-primary mb-2">
            {formatNumber(ringkasan.kk)}
          </span>
          <span className="text-slate-400 text-sm">Rumah tangga</span>
        </div>
      </div>

      {/* Section 3: Tabel Perkembangan Penduduk & KK */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-6">
          <span className="material-symbols-outlined text-primary">
            table_chart
          </span>
          <h3 className="text-xl font-bold break-words">
            {data?.perkembangan?.title || 'Perkembangan penduduk'}
          </h3>
        </div>
        <div className="w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain border border-slate-200 rounded-xl">
          <table className="w-full min-w-[520px] text-left border-collapse">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-4 font-bold border-b border-slate-200">
                  Tahun
                </th>
                <th className="p-4 font-bold border-b border-slate-200">
                  Laki-laki
                </th>
                <th className="p-4 font-bold border-b border-slate-200">
                  Perempuan
                </th>
                <th className="p-4 font-bold border-b border-slate-200">
                  Total Penduduk
                </th>
                <th className="p-4 font-bold border-b border-slate-200 text-primary">
                  Jumlah KK
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {perkembanganRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500 text-sm">
                    Belum ada baris data.
                  </td>
                </tr>
              ) : (
                perkembanganRows.map((r, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-medium">{r.year}</td>
                    <td className="p-4 text-slate-600">{formatNumber(r.male)}</td>
                    <td className="p-4 text-slate-600">{formatNumber(r.female)}</td>
                    <td className="p-4 font-semibold">{formatNumber(r.total)}</td>
                    <td className="p-4 font-bold text-primary">{formatNumber(r.kk)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 4: Line Chart (Mockup) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h3 className="text-lg sm:text-xl font-bold mb-6 sm:mb-8 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">
            show_chart
          </span>
          {data?.chart?.title || 'Grafik pertumbuhan'}
        </h3>
        <div className="relative h-[220px] sm:h-[300px] w-full mt-4">
          <svg
            className="w-full h-full overflow-visible"
            viewBox="0 0 1000 300"
          >
            {/* Grid Lines */}
            <line
              className="text-slate-200"
              stroke="currentColor"
              strokeWidth="1"
              x1="0"
              x2="1000"
              y1="250"
              y2="250"
            />
            <line
              className="text-slate-200"
              stroke="currentColor"
              strokeWidth="1"
              x1="0"
              x2="1000"
              y1="200"
              y2="200"
            />
            <line
              className="text-slate-200"
              stroke="currentColor"
              strokeWidth="1"
              x1="0"
              x2="1000"
              y1="150"
              y2="150"
            />
            <line
              className="text-slate-200"
              stroke="currentColor"
              strokeWidth="1"
              x1="0"
              x2="1000"
              y1="100"
              y2="100"
            />
            <line
              className="text-slate-200"
              stroke="currentColor"
              strokeWidth="1"
              x1="0"
              x2="1000"
              y1="50"
              y2="50"
            />

            {/* Line */}
            {chartSvg.d ? (
              <>
                <path
                  d={chartSvg.d}
                  fill="none"
                  stroke="#e21d48"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="4"
                />
                {chartSvg.points.map((p) => (
                  <circle
                    key={p.year}
                    cx={p.x}
                    cy={p.y}
                    r="6"
                    fill="#e21d48"
                  />
                ))}
                {chartSvg.points.map((p) => (
                  <text
                    key={`label-${p.year}`}
                    x={p.x}
                    y="280"
                    fill="currentColor"
                    fontSize="14"
                    textAnchor="middle"
                  >
                    {p.year}
                  </text>
                ))}
              </>
            ) : (
              <text
                x="500"
                y="160"
                fill="currentColor"
                fontSize="14"
                textAnchor="middle"
              >
                Data grafik belum tersedia
              </text>
            )}
          </svg>
        </div>
      </div>

      {/* Section 5: Tabel Penduduk per Dusun */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-6">
          <span className="material-symbols-outlined text-primary">
            home_work
          </span>
          <h3 className="text-xl font-bold break-words">
            {data?.dusun?.title || 'Penduduk per dusun'}
          </h3>
        </div>
        <div className="w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain border border-slate-200 rounded-xl">
          <table className="w-full min-w-[480px] text-left border-collapse">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-4 font-bold border-b border-slate-200">
                  Nama Dusun
                </th>
                <th className="p-4 font-bold border-b border-slate-200">
                  Laki-laki
                </th>
                <th className="p-4 font-bold border-b border-slate-200">
                  Perempuan
                </th>
                <th className="p-4 font-bold border-b border-slate-200">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {dusunRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-slate-500 text-sm">
                    Belum ada data dusun.
                  </td>
                </tr>
              ) : (
                dusunRows.map((r, idx) => {
                  const rm = Number(r?.male || 0)
                  const rf = Number(r?.female || 0)
                  const rt = r?.total != null ? Number(r.total) : rm + rf
                  return (
                    <tr key={idx}>
                      <td className="p-4">{r.dusun}</td>
                      <td className="p-4 text-slate-600">{formatNumber(rm)}</td>
                      <td className="p-4 text-slate-600">{formatNumber(rf)}</td>
                      <td className="p-4 font-medium">{formatNumber(rt)}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
            <tfoot className="bg-primary/5">
              <tr>
                <td className="p-4 font-bold">TOTAL DESA</td>
                <td className="p-4 font-bold">{formatNumber(dusunTotals.male)}</td>
                <td className="p-4 font-bold">{formatNumber(dusunTotals.female)}</td>
                <td className="p-4 font-bold text-primary">{formatNumber(dusunTotals.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Section 6: Visualisasi Tambahan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left: Bar Chart */}
        <div className="bg-white p-6 sm:p-8 border border-slate-200 rounded-xl">
          <h4 className="font-bold text-base sm:text-lg mb-4 sm:mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-sm">
              bar_chart
            </span>
            Populasi per Dusun ({data?.dusun?.year ?? ''})
          </h4>
          <div className="space-y-6">
            {dusunRows.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada data untuk grafik.</p>
            ) : (
              dusunRows.map((r, idx) => {
              const rm = Number(r?.male || 0)
              const rf = Number(r?.female || 0)
              const rt = r?.total != null ? Number(r.total) : rm + rf
              const pct = clamp((rt / barMax) * 100, 0, 100)
              return (
                <div key={idx}>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">{r.dusun}</span>
                    <span className="text-sm font-bold">{formatNumber(rt)}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div className="bg-primary h-3 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })
            )}
          </div>
        </div>

        {/* Right: Pie Chart Simulation */}
        <div className="bg-white p-6 sm:p-8 border border-slate-200 rounded-xl">
          <h4 className="font-bold text-base sm:text-lg mb-4 sm:mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-sm">
              pie_chart
            </span>
            Proporsi Gender ({ringkasan.year || ''})
          </h4>
          <div className="flex items-center justify-center h-40 sm:h-48 relative">
            <div
              className="w-32 h-32 sm:w-40 sm:h-40 rounded-full flex items-center justify-center relative"
              style={{
                background: `conic-gradient(#e21d48 0 ${clamp(malePct, 0, 100)}%, rgba(226, 29, 72, 0.2) ${clamp(
                  malePct,
                  0,
                  100,
                )}% 100%)`,
              }}
            >
              <div className="absolute inset-[14px] sm:inset-[16px] bg-white rounded-full" />
              <div className="text-center">
                <p className="text-xl sm:text-2xl font-black">{ratio}</p>
                <p className="text-[10px] text-slate-400 uppercase">
                  Ratio L:P
                </p>
              </div>
            </div>
          </div>
          <div className="flex justify-center gap-6 sm:gap-8 mt-6 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="size-3 rounded-full bg-primary" />
              <span className="text-sm text-slate-600">
                Laki-laki ({formatNumber(malePct.toFixed(1))}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="size-3 rounded-full bg-primary/30" />
              <span className="text-sm text-slate-600">
                Perempuan ({formatNumber(femalePct.toFixed(1))}%)
              </span>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}

export default DataPenduduk



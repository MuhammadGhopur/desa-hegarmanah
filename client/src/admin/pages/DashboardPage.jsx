import { useEffect, useMemo, useState } from 'react'

import api from '../../services/api.js'

function getMonthLabels(count = 6) {
  const now = new Date()
  const labels = []
  for (let i = count - 1; i >= 0; i -= 1) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1)
    labels.push(
      dt.toLocaleDateString('id-ID', {
        month: 'short',
      }),
    )
  }
  return labels
}

function DashboardPage({ onNavigate }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [totalWarga, setTotalWarga] = useState(0)
  const [suratItems, setSuratItems] = useState([])

  useEffect(() => {
    let active = true
    async function loadData() {
      setLoading(true)
      setError('')
      try {
        const [pendudukRes, suratRes] = await Promise.all([
          api.get('/data-penduduk'),
          api.get('/surat/admin'),
        ])
        const ringkasan = pendudukRes.data?.dataPenduduk?.ringkasan
        if (active) {
          setTotalWarga(Number(ringkasan?.total || 0))
          setSuratItems(Array.isArray(suratRes.data?.surat) ? suratRes.data.surat : [])
        }
      } catch (err) {
        console.error('Gagal memuat dashboard', err)
        if (active) {
          setError(
            err?.response?.data?.message ||
              'Gagal memuat data dashboard. Silakan coba lagi.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadData()
    return () => {
      active = false
    }
  }, [])

  const summary = useMemo(() => {
    const totalPengajuan = suratItems.length
    const masuk = suratItems.filter((it) => it.status === 'menunggu_verifikasi').length
    const diproses = suratItems.filter((it) =>
      ['menunggu_approval', 'revisi'].includes(it.status),
    ).length
    const selesai = suratItems.filter((it) => it.status === 'disetujui').length
    return { totalPengajuan, masuk, diproses, selesai }
  }, [suratItems])

  const chartData = useMemo(() => {
    const labels = getMonthLabels(6)
    const now = new Date()
    const buckets = new Array(6).fill(0)
    suratItems.forEach((item) => {
      const dt = new Date(item.created_at)
      if (Number.isNaN(dt.getTime())) return
      const diff =
        (now.getFullYear() - dt.getFullYear()) * 12 + (now.getMonth() - dt.getMonth())
      if (diff >= 0 && diff < 6) {
        buckets[5 - diff] += 1
      }
    })
    const max = Math.max(1, ...buckets)
    const maxBarPx = 180
    const minBarPx = 14
    const heightsPx = buckets.map((v) =>
      Math.max(minBarPx, Math.round((v / max) * maxBarPx)),
    )
    return { labels, heightsPx, buckets }
  }, [suratItems])

  return (
    <div>
      {error && (
        <div className="mb-6 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center gap-4">
          <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">groups</span>
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Total Warga</p>
            <h3 className="text-2xl font-bold text-slate-900">
              {loading ? '...' : totalWarga.toLocaleString('id-ID')}
            </h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center gap-4">
          <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">inbox</span>
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Pengajuan Masuk</p>
            <h3 className="text-2xl font-bold text-slate-900">
              {loading ? '...' : summary.masuk.toLocaleString('id-ID')}
            </h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center gap-4">
          <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">sync</span>
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Diproses</p>
            <h3 className="text-2xl font-bold text-slate-900">
              {loading ? '...' : summary.diproses.toLocaleString('id-ID')}
            </h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center gap-4">
          <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">task_alt</span>
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Selesai</p>
            <h3 className="text-2xl font-bold text-slate-900">
              {loading ? '...' : summary.selesai.toLocaleString('id-ID')}
            </h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        {/* Analytics Section */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
              <div>
                <h4 className="text-base sm:text-lg font-bold">
                  Statistik Pengajuan Surat Bulanan
                </h4>
                <p className="text-sm text-slate-500">
                  Volume pengajuan 6 bulan terakhir
                </p>
              </div>
              <div className="text-xs text-slate-400">
                Total: {summary.totalPengajuan.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="flex items-end justify-between h-56 sm:h-64 gap-2 mb-4">
              {/* Bar Chart */}
              {chartData.labels.map((label, idx) => {
                const barHeight = chartData.heightsPx[idx]
                return (
                  <div key={label} className="flex-1 flex flex-col items-center justify-end gap-2 h-full">
                    <div
                      className="w-full bg-primary/10 rounded-t-lg relative group cursor-pointer"
                      style={{ height: `${barHeight}px` }}
                    >
                      <div className="absolute bottom-0 w-full bg-primary rounded-t-lg transition-all h-full scale-y-90 group-hover:scale-y-100" />
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        {chartData.buckets[idx]}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-500">{label}</span>
                  </div>
                )
              })}
            </div>
            <div className="pt-6 border-t border-slate-100 flex items-center gap-2">
              <span className="size-3 bg-primary rounded-full" />
              <span className="text-sm text-slate-600 font-medium">
                Volume Pengajuan
              </span>
            </div>
          </div>

        </div>

        {/* Side Panels */}
        <div className="space-y-8">
          {/* Quick Actions */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200">
            <h4 className="text-base sm:text-lg font-bold mb-6">Quick Action</h4>
            <div className="grid grid-cols-1 gap-4">
              <button
                type="button"
                onClick={() => onNavigate?.('requests')}
                className="flex items-center gap-3 p-4 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all group"
              >
                <div className="size-10 rounded-lg bg-white/20 flex items-center justify-center">
                  <span className="material-symbols-outlined">verified_user</span>
                </div>
                <span>Pengajuan Surat</span>
                <span className="material-symbols-outlined ml-auto group-hover:translate-x-1 transition-transform">
                  chevron_right
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('news')}
                className="flex items-center gap-3 p-4 bg-slate-900 text-white rounded-xl font-bold hover:opacity-90 transition-all group"
              >
                <div className="size-10 rounded-lg bg-white/10 flex items-center justify-center">
                  <span className="material-symbols-outlined">add_to_photos</span>
                </div>
                <span>Tambah Berita</span>
                <span className="material-symbols-outlined ml-auto group-hover:translate-x-1 transition-transform">
                  chevron_right
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('agenda')}
                className="flex items-center gap-3 p-4 border-2 border-slate-100 text-slate-900 rounded-xl font-bold hover:bg-slate-50 transition-all group"
              >
                <div className="size-10 rounded-lg bg-slate-100 flex items-center justify-center">
                  <span className="material-symbols-outlined">event</span>
                </div>
                <span>Tambah Agenda</span>
                <span className="material-symbols-outlined ml-auto group-hover:translate-x-1 transition-transform">
                  chevron_right
                </span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

export default DashboardPage



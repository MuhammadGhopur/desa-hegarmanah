import { useEffect, useMemo, useRef, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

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

function stripHeroFromData(obj) {
  if (!obj || typeof obj !== 'object') return {}
  const next = structuredClone(obj)
  delete next.hero
  return next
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

function DataPendudukPage({ isActive }) {
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [form, setForm] = useState(FALLBACK_DATA)
  const [updatedAt, setUpdatedAt] = useState('')
  const [uploadingNarasiImage, setUploadingNarasiImage] = useState(false)
  const [ringkasanDirty, setRingkasanDirty] = useState(false)
  const ringkasanAutoSyncArmedRef = useRef(false)
  const [chartDirty, setChartDirty] = useState(false)
  const chartAutoSyncArmedRef = useRef(false)

  const formattedUpdatedAt = useMemo(() => {
    if (!updatedAt) return ''
    try {
      return new Date(updatedAt).toLocaleString('id-ID')
    } catch {
      return String(updatedAt)
    }
  }, [updatedAt])

  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      window.scrollTo(0, 0)
    }
  }

  async function loadData(options = {}) {
    const { notifyOnSuccess = false } = options
    setLoading(true)
    setError('')
    if (notifyOnSuccess) {
      setSuccess('')
      setSuccessTone('ok')
    }
    try {
      const res = await api.get('/data-penduduk')
      const d = res.data?.dataPenduduk
      const raw = d && typeof d === 'object' ? stripHeroFromData(d) : null
      setForm(
        raw
          ? {
              ...FALLBACK_DATA,
              ...raw,
              narasi: { ...FALLBACK_DATA.narasi, ...(raw.narasi || {}) },
            }
          : FALLBACK_DATA,
      )
      setUpdatedAt(res.data?.updated_at || '')
      setRingkasanDirty(false)
      ringkasanAutoSyncArmedRef.current = true
      setChartDirty(false)
      chartAutoSyncArmedRef.current = true
      if (notifyOnSuccess) {
        setSuccessTone('ok')
        setSuccess('Data penduduk berhasil dimuat dari server.')
      }
    } catch (err) {
      console.error('Gagal memuat data penduduk', err)
      setError(formatAdminApiError(err, 'Memuat data'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isActive) return
    setIsEditing(false)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  function computeRingkasanFromPerkembangan(sourceRows) {
    const rows = Array.isArray(sourceRows) ? sourceRows : []
    const cleaned = rows
      .map((r) => ({
        year: Number(r?.year || 0),
        male: Number(r?.male || 0),
        female: Number(r?.female || 0),
        total: Number(r?.total || 0),
        kk: Number(r?.kk || 0),
      }))
      .filter((r) => r.year >= 1900)
      .sort((a, b) => a.year - b.year)

    if (cleaned.length === 0) return null

    const latest = cleaned[cleaned.length - 1]
    const prev = cleaned.length >= 2 ? cleaned[cleaned.length - 2] : null

    const latestTotal = latest.total || latest.male + latest.female
    const prevTotal = prev ? prev.total || prev.male + prev.female : 0
    const growthFromYear = prev?.year || Math.max(1900, latest.year - 1)
    const growthPercent =
      prev && prevTotal > 0 ? ((latestTotal - prevTotal) / prevTotal) * 100 : 0

    return {
      year: latest.year,
      male: Math.max(0, latest.male),
      female: Math.max(0, latest.female),
      total: Math.max(0, latestTotal),
      kk: Math.max(0, latest.kk),
      growthFromYear,
      growthPercent: Number.isFinite(growthPercent) ? growthPercent : 0,
    }
  }

  function syncRingkasanFromPerkembangan(options = {}) {
    const { force = false } = options
    setForm((prev) => {
      const computed = computeRingkasanFromPerkembangan(prev?.perkembangan?.rows)
      if (!computed) return prev
      if (!force && ringkasanDirty) return prev
      return {
        ...prev,
        ringkasan: {
          ...(prev.ringkasan || {}),
          year: computed.year,
          growthFromYear: computed.growthFromYear,
          growthPercent: computed.growthPercent,
          male: computed.male,
          female: computed.female,
          kk: computed.kk,
        },
      }
    })
    if (force) setRingkasanDirty(false)
  }

  useEffect(() => {
    if (!isEditing) return
    if (ringkasanDirty) return
    if (!ringkasanAutoSyncArmedRef.current) return
    syncRingkasanFromPerkembangan()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, ringkasanDirty, form?.perkembangan?.rows])

  function computeChartSeriesFromPerkembangan(sourceRows) {
    const rows = Array.isArray(sourceRows) ? sourceRows : []
    const cleaned = rows
      .map((r) => {
        const year = Number(r?.year || 0)
        const male = Number(r?.male || 0)
        const female = Number(r?.female || 0)
        const total = Number(r?.total || 0) || male + female
        return { year, total }
      })
      .filter((r) => r.year >= 1900)
      .sort((a, b) => a.year - b.year)

    // Dedup by year: keep the last occurrence (after sort -> last is last for that year)
    const byYear = new Map()
    for (const r of cleaned) byYear.set(r.year, { year: r.year, total: Math.max(0, r.total) })
    return Array.from(byYear.values()).sort((a, b) => a.year - b.year)
  }

  function syncChartSeriesFromPerkembangan(options = {}) {
    const { force = false } = options
    setForm((prev) => {
      const nextSeries = computeChartSeriesFromPerkembangan(prev?.perkembangan?.rows)
      if (!nextSeries.length) return prev
      if (!force && chartDirty) return prev
      return {
        ...prev,
        chart: {
          ...(prev.chart || {}),
          series: nextSeries,
        },
      }
    })
    if (force) setChartDirty(false)
  }

  useEffect(() => {
    if (!isEditing) return
    if (chartDirty) return
    if (!chartAutoSyncArmedRef.current) return
    syncChartSeriesFromPerkembangan()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, chartDirty, form?.perkembangan?.rows])

  async function saveData(e) {
    e?.preventDefault?.()
    setError('')
    setSuccess('')
    setSuccessTone('ok')

    if (!isEditing) return

    const ok = window.confirm('Simpan perubahan Data Penduduk?')
    if (!ok) return

    setLoading(true)

    // Siapkan payload dengan total-total yang dihitung otomatis dari input utama
    const payload = stripHeroFromData(structuredClone(form))

    // Ringkasan: total = laki + perempuan
    const rMale = Number(payload?.ringkasan?.male || 0)
    const rFemale = Number(payload?.ringkasan?.female || 0)
    if (!payload.ringkasan) payload.ringkasan = {}
    payload.ringkasan.total = rMale + rFemale
    payload.ringkasan.kk = Number(payload?.ringkasan?.kk || 0)

    // Perkembangan: total per tahun = laki + perempuan
    if (payload.perkembangan && Array.isArray(payload.perkembangan.rows)) {
      payload.perkembangan.rows = payload.perkembangan.rows
        .filter((row) => Number(row?.year) >= 1900)
        .map((row) => {
          const m = Number(row?.male || 0)
          const f = Number(row?.female || 0)
          return {
            year: Number(row?.year || 0),
            male: m,
            female: f,
            total: m + f,
            kk: Number(row?.kk || 0),
          }
        })
    }

    // Dusun: total per dusun = laki + perempuan
    if (payload.dusun && Array.isArray(payload.dusun.rows)) {
      payload.dusun.rows = payload.dusun.rows
        .filter((row) => String(row?.dusun || '').trim())
        .map((row) => {
          const m = Number(row?.male || 0)
          const f = Number(row?.female || 0)
          return {
            dusun: String(row?.dusun || '').trim(),
            male: m,
            female: f,
            total: m + f,
          }
        })
    }

    payload.narasi = payload.narasi || {}
    payload.narasi.title = String(payload.narasi.title || '').trim()
    payload.narasi.text = String(payload.narasi.text || '').trim()
    payload.narasi.highlight = String(payload.narasi.highlight || '').trim()
    payload.narasi.imageUrl = String(payload.narasi.imageUrl || '').trim()

    try {
      await api.put('/data-penduduk', payload)
      setIsEditing(false)
      scrollToTop()
      await loadData()
      setSuccessTone('ok')
      setSuccess('Data penduduk berhasil disimpan ke server.')
    } catch (err) {
      console.error('Gagal menyimpan data penduduk', err)
      setError(formatAdminApiError(err, 'Menyimpan data'))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  function setDeep(path, value) {
    setForm((prev) => {
      const next = structuredClone(prev)
      let cur = next
      for (let i = 0; i < path.length - 1; i++) {
        cur[path[i]] = cur[path[i]] ?? {}
        cur = cur[path[i]]
      }
      cur[path[path.length - 1]] = value
      return next
    })
  }

  function setRingkasanField(key, value) {
    setRingkasanDirty(true)
    setDeep(['ringkasan', key], value)
  }

  function setChartPointField(idx, key, value) {
    setChartDirty(true)
    setForm((p) => ({
      ...p,
      chart: {
        ...(p.chart || {}),
        series: (p.chart?.series || []).map((x, i) => (i === idx ? { ...x, [key]: value } : x)),
      },
    }))
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 max-w-full overflow-x-hidden box-border">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 min-w-0">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola Data Penduduk</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Data ini dipakai untuk halaman publik Statistik/Kependudukan.
            {formattedUpdatedAt ? ` (Update terakhir: ${formattedUpdatedAt})` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => loadData({ notifyOnSuccess: true })}
            disabled={loading}
            className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60 flex-1 sm:flex-none min-w-0"
          >
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
          {!isEditing ? (
            <button
              type="button"
              onClick={() => {
                setError('')
                setSuccess('')
                setSuccessTone('ok')
                setIsEditing(true)
              }}
              className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 flex items-center justify-center gap-2 flex-1 sm:flex-none min-w-0"
            >
              <span className="material-symbols-outlined text-lg">edit</span>
              Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsEditing(false)
                setError('')
                setSuccess('')
                setSuccessTone('ok')
                loadData()
              }}
              disabled={loading}
              className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-60 flex-1 sm:flex-none min-w-0"
            >
              Batal
            </button>
          )}
        </div>
      </div>

      <AdminErrorBanner message={error} />
      <AdminSuccessBanner message={success} tone={successTone} />

      <form onSubmit={saveData} className="space-y-8 min-w-0 max-w-full">
        <fieldset
          disabled={!isEditing}
          className="space-y-8 min-w-0 max-w-full disabled:opacity-75 disabled:cursor-not-allowed"
        >
        {/* Narasi */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden min-w-0 max-w-full">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white min-w-0">
            <h4 className="font-bold text-slate-900">Narasi</h4>
            <p className="text-xs text-slate-500 break-words">
              Opsional. Gambar diunggah dari perangkat. Jika dikosongkan, blok narasi disembunyikan di halaman publik.
            </p>
          </div>
          <div className="p-3 sm:p-5 space-y-3 min-w-0">
            <input
              value={form?.narasi?.title || ''}
              onChange={(e) => setDeep(['narasi', 'title'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul (opsional)"
            />
            <textarea
              rows={4}
              value={form?.narasi?.text || ''}
              onChange={(e) => setDeep(['narasi', 'text'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm break-words"
              placeholder="Paragraf narasi (opsional)..."
            />
            <input
              value={form?.narasi?.highlight || ''}
              onChange={(e) => setDeep(['narasi', 'highlight'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Highlight (opsional)"
            />
            <div className="space-y-2 min-w-0">
              <label className="text-xs font-semibold text-slate-500">
                Gambar (unggah dari perangkat)
              </label>
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-start min-w-0">
                <div className="w-full max-w-full sm:w-40 sm:max-w-[10rem] sm:flex-shrink-0 aspect-video rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center mx-auto sm:mx-0">
                  {mediaSrc(form?.narasi?.imageUrl) ? (
                    <img
                      src={mediaSrc(form?.narasi?.imageUrl)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-slate-400 text-3xl">image</span>
                  )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={!isEditing || uploadingNarasiImage}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (!file || !isEditing) return
                      if (!file.type.startsWith('image/')) {
                        window.alert('Pilih file gambar (mis. JPG, PNG, atau WebP).')
                        return
                      }
                      setUploadingNarasiImage(true)
                      try {
                        const fd = new FormData()
                        fd.append('photo', file)
                        const res = await api.post('/uploads/data-penduduk', fd, {
                          timeout: 120000,
                        })
                        const url = res.data?.url
                        if (!url) throw new Error('Respon tidak valid')
                        setDeep(['narasi', 'imageUrl'], url)
                      } catch (err) {
                        console.error(err)
                        window.alert(
                          err?.response?.data?.message || 'Gagal mengunggah gambar.',
                        )
                      } finally {
                        setUploadingNarasiImage(false)
                      }
                    }}
                    className="block w-full min-w-0 max-w-full text-xs sm:text-sm text-slate-600 file:mr-2 sm:file:mr-3 file:py-2 file:px-2 sm:file:px-3 file:rounded-lg file:border-0 file:text-xs sm:file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
                  />
                  {isEditing && form?.narasi?.imageUrl ? (
                    <button
                      type="button"
                      disabled={uploadingNarasiImage}
                      onClick={() => setDeep(['narasi', 'imageUrl'], '')}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700 w-fit disabled:opacity-60"
                    >
                      Hapus gambar
                    </button>
                  ) : null}
                  {uploadingNarasiImage ? (
                    <p className="text-xs text-slate-500">Mengunggah...</p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Ringkasan */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">Ringkasan Angka Utama</h4>
            <p className="text-xs text-slate-500">
              Otomatis bisa diisi dari tabel perkembangan, dan tetap bisa diedit manual.
            </p>
          </div>
          <div className="p-3 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <button
                type="button"
                disabled={!isEditing}
                onClick={() => syncRingkasanFromPerkembangan({ force: true })}
                className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 disabled:opacity-60 w-fit"
              >
                Isi dari Perkembangan
              </button>
              <p className="text-xs text-slate-500">
                Tip: setelah klik ini, ubah manual jika perlu.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Tahun</label>
              <input
                type="number"
                value={form?.ringkasan?.year ?? 0}
                onChange={(e) => setRingkasanField('year', Number(e.target.value || 0))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Total Penduduk (otomatis dari L+P)
              </label>
              <input
                type="number"
                value={(form?.ringkasan?.male || 0) + (form?.ringkasan?.female || 0)}
                readOnly
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Pertumbuhan (%)</label>
              <input
                type="number"
                step="0.1"
                value={form?.ringkasan?.growthPercent ?? 0}
                onChange={(e) =>
                  setRingkasanField('growthPercent', Number(e.target.value || 0))
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Dibanding Tahun</label>
              <input
                type="number"
                value={form?.ringkasan?.growthFromYear ?? 0}
                onChange={(e) =>
                  setRingkasanField('growthFromYear', Number(e.target.value || 0))
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Laki-laki</label>
              <input
                type="number"
                value={form?.ringkasan?.male ?? 0}
                onChange={(e) => setRingkasanField('male', Number(e.target.value || 0))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Perempuan</label>
              <input
                type="number"
                value={form?.ringkasan?.female ?? 0}
                onChange={(e) => setRingkasanField('female', Number(e.target.value || 0))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Jumlah KK</label>
              <input
                type="number"
                value={form?.ringkasan?.kk ?? 0}
                onChange={(e) => setRingkasanField('kk', Number(e.target.value || 0))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
          </div>
        </section>

        {/* Perkembangan */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
            <div>
              <h4 className="font-bold text-slate-900">Perkembangan Penduduk & KK</h4>
              <p className="text-xs text-slate-500">Tabel (year, L, P, total, KK).</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  perkembangan: {
                    ...(p.perkembangan || {}),
                    rows: [...(p.perkembangan?.rows || []), { year: 2026, male: 0, female: 0, total: 0, kk: 0 }],
                  },
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90"
            >
              + Tambah Baris
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-3">
            <input
              value={form?.perkembangan?.title || ''}
              onChange={(e) => setDeep(['perkembangan', 'title'], e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul tabel perkembangan"
            />
            {(form?.perkembangan?.rows || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada baris.</p>
            ) : (
              <>
                {/* Mobile: kartu per baris */}
                <div className="space-y-3 md:hidden">
                  {(form.perkembangan?.rows || []).map((r, idx) => {
                    const m = Number(r?.male || 0)
                    const f = Number(r?.female || 0)
                    const total = m + f
                    return (
                      <div
                        key={idx}
                        className="border border-slate-200 rounded-xl p-3 space-y-2 text-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-slate-900">
                            Baris #{idx + 1}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                perkembangan: {
                                  ...(p.perkembangan || {}),
                                  rows: (p.perkembangan?.rows || []).filter(
                                    (_, i) => i !== idx,
                                  ),
                                },
                              }))
                            }
                            className="text-xs font-bold text-rose-600 hover:underline flex-shrink-0"
                          >
                            Hapus
                          </button>
                        </div>
                        <div className="space-y-2">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-500">
                              Tahun
                            </label>
                            <input
                              type="number"
                              value={r?.year ?? 0}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  perkembangan: {
                                    ...(p.perkembangan || {}),
                                    rows: (p.perkembangan?.rows || []).map((x, i) =>
                                      i === idx
                                        ? { ...x, year: Number(e.target.value || 0) }
                                        : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {['male', 'female'].map((k) => (
                              <div key={k} className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-500">
                                  {k === 'male' ? 'Laki-laki' : 'Perempuan'}
                                </label>
                                <input
                                  type="number"
                                  value={r?.[k] ?? 0}
                                  onChange={(e) =>
                                    setForm((p) => ({
                                      ...p,
                                      perkembangan: {
                                        ...(p.perkembangan || {}),
                                        rows: (p.perkembangan?.rows || []).map((x, i) =>
                                          i === idx
                                            ? {
                                                ...x,
                                                [k]: Number(e.target.value || 0),
                                              }
                                            : x,
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                                />
                              </div>
                            ))}
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-500">
                              Total (otomatis)
                            </label>
                            <div className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-700">
                              {total}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-500">
                              KK
                            </label>
                            <input
                              type="number"
                              value={r?.kk ?? 0}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  perkembangan: {
                                    ...(p.perkembangan || {}),
                                    rows: (p.perkembangan?.rows || []).map((x, i) =>
                                      i === idx
                                        ? { ...x, kk: Number(e.target.value || 0) }
                                        : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Desktop: tabel lebar */}
                <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse min-w-[740px]">
                    <thead className="bg-slate-50">
                      <tr>
                        {['Tahun', 'Laki-laki', 'Perempuan', 'Total', 'KK', 'Aksi'].map(
                          (h) => (
                            <th
                              key={h}
                              className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500"
                            >
                              {h}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {(form.perkembangan?.rows || []).map((r, idx) => {
                        const m = Number(r?.male || 0)
                        const f = Number(r?.female || 0)
                        const total = m + f
                        return (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            {/* Tahun */}
                            <td className="p-3">
                              <input
                                type="number"
                                value={r?.year ?? 0}
                                onChange={(e) =>
                                  setForm((p) => ({
                                    ...p,
                                    perkembangan: {
                                      ...(p.perkembangan || {}),
                                      rows: (p.perkembangan?.rows || []).map((x, i) =>
                                        i === idx
                                          ? { ...x, year: Number(e.target.value || 0) }
                                          : x,
                                      ),
                                    },
                                  }))
                                }
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              />
                            </td>
                            {/* Laki-laki & Perempuan */}
                            {['male', 'female'].map((k) => (
                              <td key={k} className="p-3">
                                <input
                                  type="number"
                                  value={r?.[k] ?? 0}
                                  onChange={(e) =>
                                    setForm((p) => ({
                                      ...p,
                                      perkembangan: {
                                        ...(p.perkembangan || {}),
                                        rows: (p.perkembangan?.rows || []).map((x, i) =>
                                          i === idx
                                            ? {
                                                ...x,
                                                [k]: Number(e.target.value || 0),
                                              }
                                            : x,
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                                />
                              </td>
                            ))}
                            {/* Total (otomatis) */}
                            <td className="p-3 text-sm font-semibold text-slate-700">
                              {total}
                            </td>
                            {/* KK */}
                            <td className="p-3">
                              <input
                                type="number"
                                value={r?.kk ?? 0}
                                onChange={(e) =>
                                  setForm((p) => ({
                                    ...p,
                                    perkembangan: {
                                      ...(p.perkembangan || {}),
                                      rows: (p.perkembangan?.rows || []).map((x, i) =>
                                        i === idx
                                          ? { ...x, kk: Number(e.target.value || 0) }
                                          : x,
                                      ),
                                    },
                                  }))
                                }
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              />
                            </td>
                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setForm((p) => ({
                                    ...p,
                                    perkembangan: {
                                      ...(p.perkembangan || {}),
                                      rows: (p.perkembangan?.rows || []).filter(
                                        (_, i) => i !== idx,
                                      ),
                                    },
                                  }))
                                }
                                className="text-xs font-bold text-rose-600 hover:underline"
                              >
                                Hapus
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Chart series */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-slate-900">Series Grafik</h4>
              <p className="text-xs text-slate-500">Dipakai untuk menggambar line chart.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!isEditing}
                onClick={() => syncChartSeriesFromPerkembangan({ force: true })}
                className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 disabled:opacity-60"
              >
                Isi dari Perkembangan
              </button>
              <button
                type="button"
                onClick={() => {
                  setChartDirty(true)
                  setForm((p) => ({
                    ...p,
                    chart: {
                      ...(p.chart || {}),
                      series: [...(p.chart?.series || []), { year: 2026, total: 0 }],
                    },
                  }))
                }}
                className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90"
              >
                + Tambah Titik
              </button>
            </div>
          </div>
          <div className="p-3 sm:p-5 space-y-3">
            <input
              value={form?.chart?.title || ''}
              onChange={(e) => setDeep(['chart', 'title'], e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul grafik"
            />
            <div className="space-y-2">
              {(form?.chart?.series || []).map((pt, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="number"
                    value={pt?.year ?? 0}
                    onChange={(e) => setChartPointField(idx, 'year', Number(e.target.value || 0))}
                    className="sm:col-span-4 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    placeholder="Tahun"
                  />
                  <input
                    type="number"
                    value={pt?.total ?? 0}
                    onChange={(e) => setChartPointField(idx, 'total', Number(e.target.value || 0))}
                    className="sm:col-span-6 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    placeholder="Total"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setChartDirty(true)
                      setForm((p) => ({
                        ...p,
                        chart: {
                          ...(p.chart || {}),
                          series: (p.chart?.series || []).filter((_, i) => i !== idx),
                        },
                      }))
                    }}
                    className="sm:col-span-2 text-xs font-bold text-rose-600 hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dusun */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
            <div>
              <h4 className="font-bold text-slate-900">Penduduk per Dusun</h4>
              <p className="text-xs text-slate-500">Tabel dusun + bar chart.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  dusun: {
                    ...(p.dusun || {}),
                    rows: [...(p.dusun?.rows || []), { dusun: '', male: 0, female: 0, total: 0 }],
                  },
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90"
            >
              + Tambah Dusun
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <input
                  value={form?.dusun?.title || ''}
                  onChange={(e) => setDeep(['dusun', 'title'], e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  placeholder="Judul tabel dusun"
                />
              </div>
              <div>
                <input
                  type="number"
                  value={form?.dusun?.year ?? 0}
                  onChange={(e) => setDeep(['dusun', 'year'], Number(e.target.value || 0))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  placeholder="Tahun"
                />
              </div>
            </div>
            {(form?.dusun?.rows || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada data dusun.</p>
            ) : (
              <>
                {/* Mobile: kartu per dusun */}
                <div className="space-y-3 md:hidden">
                  {(form.dusun.rows || []).map((r, idx) => {
                    const m = Number(r?.male || 0)
                    const f = Number(r?.female || 0)
                    const total = m + f
                    return (
                      <div
                        key={idx}
                        className="border border-slate-200 rounded-xl p-3 space-y-2 text-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-slate-900">
                            Dusun #{idx + 1}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                dusun: {
                                  ...(p.dusun || {}),
                                  rows: (p.dusun?.rows || []).filter(
                                    (_, i) => i !== idx,
                                  ),
                                },
                              }))
                            }
                            className="text-xs font-bold text-rose-600 hover:underline flex-shrink-0"
                          >
                            Hapus
                          </button>
                        </div>
                        <div className="space-y-2">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-500">
                              Nama Dusun
                            </label>
                            <input
                              value={r?.dusun || ''}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  dusun: {
                                    ...(p.dusun || {}),
                                    rows: (p.dusun?.rows || []).map((x, i) =>
                                      i === idx ? { ...x, dusun: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              placeholder="Nama dusun"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {['male', 'female'].map((k) => (
                              <div key={k} className="space-y-1">
                                <label className="text-[11px] font-semibold text-slate-500">
                                  {k === 'male' ? 'Laki-laki' : 'Perempuan'}
                                </label>
                                <input
                                  type="number"
                                  value={r?.[k] ?? 0}
                                  onChange={(e) =>
                                    setForm((p) => ({
                                      ...p,
                                      dusun: {
                                        ...(p.dusun || {}),
                                        rows: (p.dusun?.rows || []).map((x, i) =>
                                          i === idx
                                            ? {
                                                ...x,
                                                [k]: Number(e.target.value || 0),
                                              }
                                            : x,
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                                />
                              </div>
                            ))}
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-500">
                              Total (otomatis)
                            </label>
                            <div className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-700">
                              {total}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Desktop: tabel lebar */}
                <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse min-w-[740px]">
                    <thead className="bg-slate-50">
                      <tr>
                        {[
                          'Dusun',
                          'Laki-laki',
                          'Perempuan',
                          'Total (otomatis)',
                          'Aksi',
                        ].map((h) => (
                          <th
                            key={h}
                            className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {(form.dusun.rows || []).map((r, idx) => {
                        const m = Number(r?.male || 0)
                        const f = Number(r?.female || 0)
                        const total = m + f
                        return (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-3">
                              <input
                                value={r?.dusun || ''}
                                onChange={(e) =>
                                  setForm((p) => ({
                                    ...p,
                                    dusun: {
                                      ...(p.dusun || {}),
                                      rows: (p.dusun?.rows || []).map((x, i) =>
                                        i === idx ? { ...x, dusun: e.target.value } : x,
                                      ),
                                    },
                                  }))
                                }
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                                placeholder="Nama dusun"
                              />
                            </td>
                            {['male', 'female'].map((k) => (
                              <td key={k} className="p-3">
                                <input
                                  type="number"
                                  value={r?.[k] ?? 0}
                                  onChange={(e) =>
                                    setForm((p) => ({
                                      ...p,
                                      dusun: {
                                        ...(p.dusun || {}),
                                        rows: (p.dusun?.rows || []).map((x, i) =>
                                          i === idx
                                            ? {
                                                ...x,
                                                [k]: Number(e.target.value || 0),
                                              }
                                            : x,
                                        ),
                                      },
                                    }))
                                  }
                                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                                />
                              </td>
                            ))}
                            <td className="p-3 text-sm font-semibold text-slate-700">
                              {total}
                            </td>
                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setForm((p) => ({
                                    ...p,
                                    dusun: {
                                      ...(p.dusun || {}),
                                      rows: (p.dusun?.rows || []).filter(
                                        (_, i) => i !== idx,
                                      ),
                                    },
                                  }))
                                }
                                className="text-xs font-bold text-rose-600 hover:underline"
                              >
                                Hapus
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        </fieldset>

        {isEditing && (
          <div className="flex flex-col-reverse sm:flex-row flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setError('')
                setSuccess('')
                setSuccessTone('ok')
                loadData()
              }}
              disabled={loading}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60 w-full sm:w-auto"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60 w-full sm:w-auto"
            >
              {loading ? 'Menyimpan...' : 'Simpan Data Penduduk'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default DataPendudukPage



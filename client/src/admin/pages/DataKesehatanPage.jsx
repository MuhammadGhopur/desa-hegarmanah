import { useEffect, useMemo, useState } from 'react'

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

function computeResourceFromTenagaRows(rows) {
  const src = Array.isArray(rows) ? rows : []
  let tenagaMedis = 0
  let kader = 0
  let total = 0

  for (const r of src) {
    const jumlah = Number(r?.jumlah || 0)
    const category = String(r?.category || '').toLowerCase()
    const type = String(r?.type || '').toLowerCase()
    const isKader = category.includes('kader') || type.includes('kader')

    if (isKader) kader += jumlah
    else tenagaMedis += jumlah
    total += jumlah
  }

  return {
    total: Math.max(0, total),
    tenagaMedis: Math.max(0, tenagaMedis),
    kader: Math.max(0, kader),
  }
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

function DataKesehatanPage({ isActive }) {
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [form, setForm] = useState(FALLBACK_DATA)
  const [updatedAt, setUpdatedAt] = useState('')
  const [uploadingNarasiImage, setUploadingNarasiImage] = useState(false)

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
      const res = await api.get('/data-kesehatan')
      const d = res.data?.dataKesehatan
      const raw = d && typeof d === 'object' ? stripHeroFromData(d) : null
      setForm(
        raw
          ? {
              ...FALLBACK_DATA,
              ...raw,
              narasi: { ...FALLBACK_DATA.narasi, ...(raw.narasi || {}) },
              summary: { ...FALLBACK_DATA.summary, ...(raw.summary || {}) },
            }
          : FALLBACK_DATA,
      )
      setUpdatedAt(res.data?.updated_at || '')
      if (notifyOnSuccess) {
        setSuccessTone('ok')
        setSuccess('Data kesehatan berhasil dimuat dari server.')
      }
    } catch (err) {
      console.error('Gagal memuat data kesehatan', err)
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

  async function saveData(e) {
    e?.preventDefault?.()
    setError('')
    setSuccess('')
    setSuccessTone('ok')

    if (!isEditing) return

    const ok = window.confirm('Simpan perubahan Data Kesehatan?')
    if (!ok) return

    setLoading(true)

    const payload = stripHeroFromData(structuredClone(form))

    // Tenaga: buang baris kosong, hitung total
    if (payload.tenaga && Array.isArray(payload.tenaga.rows)) {
      payload.tenaga.rows = payload.tenaga.rows
        .filter(
          (row) => String(row?.category || '').trim() && String(row?.type || '').trim(),
        )
        .map((row) => ({
          category: String(row?.category || '').trim(),
          type: String(row?.type || '').trim(),
          jumlah: Number(row?.jumlah || 0),
        }))
      payload.tenaga.total = payload.tenaga.rows.reduce((s, r) => s + r.jumlah, 0)
    }

    // Kelahiran: valid year saja
    if (payload.kelahiran && Array.isArray(payload.kelahiran.rows)) {
      payload.kelahiran.rows = payload.kelahiran.rows
        .filter((row) => Number(row?.year) >= 1900)
        .map((row) => ({
          year: Number(row?.year || 0),
          lahirHidup: Number(row?.lahirHidup || 0),
          kematianBayi: Number(row?.kematianBayi || 0),
          status: String(row?.status || '').trim(),
        }))
    }

    // Sinkronkan birthTrend dari kelahiran
    const kelahiranRows = payload.kelahiran?.rows || []
    payload.birthTrend = payload.birthTrend || {}
    payload.birthTrend.title = String(payload.birthTrend.title || '').trim()
    payload.birthTrend.rows = kelahiranRows.map((row) => ({
      year: Number(row.year || 0),
      value: Number(row.lahirHidup || 0),
    }))

    payload.narasi = payload.narasi || {}
    payload.narasi.title = String(payload.narasi.title || '').trim()
    payload.narasi.highlight = String(payload.narasi.highlight || '').trim()
    payload.narasi.imageUrl = String(payload.narasi.imageUrl || '').trim()
    payload.narasi.paragraphs = Array.isArray(payload.narasi.paragraphs)
      ? payload.narasi.paragraphs.map((x) => String(x || ''))
      : []

    payload.summary = payload.summary || {}
    payload.summary.title = String(payload.summary.title || '').trim()
    payload.summary.text = String(payload.summary.text || '').trim()

    // Sinkronkan komposisi SDM otomatis dari tabel tenaga kesehatan
    const computedResource = computeResourceFromTenagaRows(payload.tenaga?.rows || [])
    payload.resourceSummary = payload.resourceSummary || {}
    payload.resourceSummary.title = String(payload.resourceSummary.title || '').trim()
    payload.resourceSummary.total = computedResource.total
    payload.resourceSummary.tenagaMedis = computedResource.tenagaMedis
    payload.resourceSummary.kader = computedResource.kader

    try {
      await api.put('/data-kesehatan', payload)
      setIsEditing(false)
      scrollToTop()
      await loadData()
      setSuccessTone('ok')
      setSuccess('Data kesehatan berhasil disimpan ke server.')
    } catch (err) {
      console.error('Gagal menyimpan data kesehatan', err)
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

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 max-w-full overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 min-w-0">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola Data Kesehatan</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Data ini dipakai untuk halaman publik Statistik &raquo; Kesehatan.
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
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 min-w-0">
            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-slate-900">Narasi</h4>
              <p className="text-xs text-slate-500 break-words">
                Opsional. Gambar diunggah dari perangkat. Paragraf, highlight, dan ringkasan akhir boleh dikosongkan.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  narasi: {
                    ...(p.narasi || {}),
                    paragraphs: [...(p.narasi?.paragraphs || []), ''],
                  },
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90"
            >
              + Tambah Paragraf
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-3 min-w-0">
            <input
              value={form?.narasi?.title || ''}
              onChange={(e) => setDeep(['narasi', 'title'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul narasi (opsional)"
            />
            <div className="space-y-2 min-w-0">
              <label className="text-xs font-semibold text-slate-500">
                Gambar ilustrasi (unggah dari perangkat)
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
                    <span className="material-symbols-outlined text-slate-400 text-3xl">
                      image
                    </span>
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
                        const res = await api.post('/uploads/data-kesehatan', fd, {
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
            <div className="space-y-3">
              {(form?.narasi?.paragraphs || []).map((p, idx) => (
                <div key={idx} className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">
                    Paragraf {idx + 1}
                  </label>
                  <textarea
                    rows={3}
                    value={p}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        narasi: {
                          ...(prev.narasi || {}),
                          paragraphs: (prev.narasi?.paragraphs || []).map((x, i) =>
                            i === idx ? e.target.value : x,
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
              <label className="text-xs font-semibold text-slate-500">Highlight</label>
              <textarea
                rows={2}
                value={form?.narasi?.highlight || ''}
                onChange={(e) => setDeep(['narasi', 'highlight'], e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                placeholder="Ringkasan kutipan penting..."
              />
            </div>
          </div>
        </section>

        {/* Tenaga Kesehatan */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
            <div>
              <h4 className="font-bold text-slate-900">Tenaga Kesehatan & Partisipasi</h4>
              <p className="text-xs text-slate-500">
                Tabel jenis tenaga medis dan kader beserta jumlahnya.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  tenaga: {
                    ...(p.tenaga || {}),
                    rows: [
                      ...(p.tenaga?.rows || []),
                      { category: '', type: '', jumlah: 0 },
                    ],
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
              value={form?.tenaga?.title || ''}
              onChange={(e) => setDeep(['tenaga', 'title'], e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul tabel tenaga kesehatan"
            />
            {(form?.tenaga?.rows || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada baris.</p>
            ) : (
              <>
                {/* Mobile: kartu per baris */}
                <div className="space-y-3 md:hidden">
                  {(form.tenaga.rows || []).map((r, idx) => (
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
                              tenaga: {
                                ...(p.tenaga || {}),
                                rows: (p.tenaga?.rows || []).filter((_, i) => i !== idx),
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
                            Kategori
                          </label>
                          <input
                            value={r?.category || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                tenaga: {
                                  ...(p.tenaga || {}),
                                  rows: (p.tenaga?.rows || []).map((x, i) =>
                                    i === idx ? { ...x, category: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            placeholder="Medis / Partisipasi / dst."
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-500">
                            Jenis Tenaga
                          </label>
                          <input
                            value={r?.type || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                tenaga: {
                                  ...(p.tenaga || {}),
                                  rows: (p.tenaga?.rows || []).map((x, i) =>
                                    i === idx ? { ...x, type: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            placeholder="Perawat / Bidan / Kader Posyandu / dst."
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-500">
                            Jumlah
                          </label>
                          <input
                            type="number"
                            value={r?.jumlah ?? 0}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                tenaga: {
                                  ...(p.tenaga || {}),
                                  rows: (p.tenaga?.rows || []).map((x, i) =>
                                    i === idx
                                      ? { ...x, jumlah: Number(e.target.value || 0) }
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
                  ))}
                </div>

                {/* Desktop: tabel lebar */}
                <div className="hidden md:block w-full max-w-full min-w-0 overflow-x-auto border border-slate-200 rounded-xl overscroll-x-contain">
                  <table className="w-full min-w-[640px] text-left border-collapse">
                    <thead className="bg-slate-50">
                      <tr>
                        {['Kategori', 'Jenis Tenaga', 'Jumlah', 'Aksi'].map((h) => (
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
                      {(form.tenaga.rows || []).map((r, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3">
                            <input
                              value={r?.category || ''}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  tenaga: {
                                    ...(p.tenaga || {}),
                                    rows: (p.tenaga?.rows || []).map((x, i) =>
                                      i === idx ? { ...x, category: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              placeholder="Medis / Partisipasi / dst."
                            />
                          </td>
                          <td className="p-3">
                            <input
                              value={r?.type || ''}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  tenaga: {
                                    ...(p.tenaga || {}),
                                    rows: (p.tenaga?.rows || []).map((x, i) =>
                                      i === idx ? { ...x, type: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              placeholder="Perawat / Bidan / Kader Posyandu / dst."
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              value={r?.jumlah ?? 0}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  tenaga: {
                                    ...(p.tenaga || {}),
                                    rows: (p.tenaga?.rows || []).map((x, i) =>
                                      i === idx
                                        ? { ...x, jumlah: Number(e.target.value || 0) }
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
                                  tenaga: {
                                    ...(p.tenaga || {}),
                                    rows: (p.tenaga?.rows || []).filter((_, i) => i !== idx),
                                  },
                                }))
                              }
                              className="text-xs font-bold text-rose-600 hover:underline"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            <p className="text-xs text-slate-500">
              Total keseluruhan akan dihitung otomatis saat menyimpan.
            </p>
          </div>
        </section>

        {/* Kelahiran & Kematian Bayi */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
            <div>
              <h4 className="font-bold text-slate-900">Kelahiran Hidup & Kematian Bayi</h4>
              <p className="text-xs text-slate-500">
                Tabel tahunan jumlah kelahiran hidup dan kematian bayi.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  kelahiran: {
                    ...(p.kelahiran || {}),
                    rows: [
                      ...(p.kelahiran?.rows || []),
                      { year: new Date().getFullYear(), lahirHidup: 0, kematianBayi: 0 },
                    ],
                  },
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90"
            >
              + Tambah Tahun
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-3">
            <input
              value={form?.kelahiran?.title || ''}
              onChange={(e) => setDeep(['kelahiran', 'title'], e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul tabel kelahiran & kematian bayi"
            />
            {(form?.kelahiran?.rows || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada data tahun.</p>
            ) : (
              <>
                {/* Mobile: kartu per tahun */}
                <div className="space-y-3 md:hidden">
                  {(form.kelahiran.rows || []).map((r, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-3 space-y-2 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-slate-900">
                          Tahun #{idx + 1}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              kelahiran: {
                                ...(p.kelahiran || {}),
                                rows: (p.kelahiran?.rows || []).filter(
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
                                kelahiran: {
                                  ...(p.kelahiran || {}),
                                  rows: (p.kelahiran?.rows || []).map((x, i) =>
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
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-500">
                            Lahir Hidup
                          </label>
                          <input
                            type="number"
                            value={r?.lahirHidup ?? 0}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                kelahiran: {
                                  ...(p.kelahiran || {}),
                                  rows: (p.kelahiran?.rows || []).map((x, i) =>
                                    i === idx
                                      ? { ...x, lahirHidup: Number(e.target.value || 0) }
                                      : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-500">
                            Kematian Bayi
                          </label>
                          <input
                            type="number"
                            value={r?.kematianBayi ?? 0}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                kelahiran: {
                                  ...(p.kelahiran || {}),
                                  rows: (p.kelahiran?.rows || []).map((x, i) =>
                                    i === idx
                                      ? {
                                          ...x,
                                          kematianBayi: Number(e.target.value || 0),
                                        }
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
                  ))}
                </div>

                {/* Desktop: tabel lebar */}
                <div className="hidden md:block w-full max-w-full min-w-0 overflow-x-auto border border-slate-200 rounded-xl overscroll-x-contain">
                  <table className="w-full min-w-[680px] text-left border-collapse">
                    <thead className="bg-slate-50">
                      <tr>
                        {[
                          'Tahun',
                          'Lahir Hidup',
                          'Kematian Bayi',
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
                      {(form.kelahiran.rows || []).map((r, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3">
                            <input
                              type="number"
                              value={r?.year ?? 0}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  kelahiran: {
                                    ...(p.kelahiran || {}),
                                    rows: (p.kelahiran?.rows || []).map((x, i) =>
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
                          {['lahirHidup', 'kematianBayi'].map((k) => (
                            <td key={k} className="p-3">
                              <input
                                type="number"
                                value={r?.[k] ?? 0}
                                onChange={(e) =>
                                  setForm((p) => ({
                                    ...p,
                                    kelahiran: {
                                      ...(p.kelahiran || {}),
                                      rows: (p.kelahiran?.rows || []).map((x, i) =>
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
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  kelahiran: {
                                    ...(p.kelahiran || {}),
                                    rows: (p.kelahiran?.rows || []).filter(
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Visual: Trend & Komposisi SDM */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-slate-900">Visualisasi</h4>
              <p className="text-xs text-slate-500">
                Grafik tren otomatis mengikuti kolom "Lahir Hidup" pada tabel kelahiran;
                komposisi SDM otomatis mengikuti tabel tenaga kesehatan.
              </p>
            </div>
          </div>
          <div className="p-3 sm:p-5 space-y-6">
            <div className="space-y-3">
              <label className="text-xs font-semibold text-slate-500">
                Judul Grafik Tren Bayi Lahir Hidup
              </label>
              <input
                value={form?.birthTrend?.title || ''}
                onChange={(e) => setDeep(['birthTrend', 'title'], e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Titik-titik grafik akan otomatis dibuat dari tiap baris pada tabel
                "Jumlah Kelahiran Hidup dan Kematian Bayi" dengan menggunakan nilai
                <span className="font-semibold"> Lahir Hidup</span> per tahun.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500">
                  Judul Komposisi Sumber Daya Kesehatan
                </label>
                <input
                  value={form?.resourceSummary?.title || ''}
                  onChange={(e) => setDeep(['resourceSummary', 'title'], e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Total SDM</label>
                    <input
                      type="number"
                      readOnly
                      value={computeResourceFromTenagaRows(form?.tenaga?.rows).total}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500">
                      Tenaga Medis
                    </label>
                    <input
                      type="number"
                      readOnly
                      value={computeResourceFromTenagaRows(form?.tenaga?.rows).tenagaMedis}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Kader</label>
                    <input
                      type="number"
                      readOnly
                      value={computeResourceFromTenagaRows(form?.tenaga?.rows).kader}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Otomatis dihitung dari tabel tenaga. Baris dengan kategori/jenis mengandung
                  kata <span className="font-semibold">kader</span> masuk ke Kader; sisanya
                  masuk ke Tenaga Medis.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Ringkasan */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">Ringkasan Narasi</h4>
            <p className="text-xs text-slate-500">
              Paragraf kesimpulan yang tampil di bagian akhir halaman kesehatan.
            </p>
          </div>
          <div className="p-3 sm:p-5 space-y-3">
            <input
              value={form?.summary?.title || ''}
              onChange={(e) => setDeep(['summary', 'title'], e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul ringkasan"
            />
            <textarea
              rows={4}
              value={form?.summary?.text || ''}
              onChange={(e) => setDeep(['summary', 'text'], e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Paragraf ringkasan..."
            />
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
              {loading ? 'Menyimpan...' : 'Simpan Data Kesehatan'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default DataKesehatanPage




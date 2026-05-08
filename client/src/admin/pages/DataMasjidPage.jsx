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

function clamp(n, min, max) {
  const x = Number.isFinite(n) ? n : 0
  return Math.min(max, Math.max(min, x))
}

function DataMasjidPage({ isActive }) {
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [form, setForm] = useState(FALLBACK_DATA)
  const [updatedAt, setUpdatedAt] = useState('')
  const [uploadingPetaMap, setUploadingPetaMap] = useState(false)

  const derivedTotals = useMemo(() => {
    const rows = Array.isArray(form?.inventaris?.rows) ? form.inventaris.rows : []
    let masjid = 0
    let mushola = 0
    for (const r of rows) {
      const jenis = String(r?.jenis || '').toUpperCase()
      if (jenis === 'MASJID') masjid += 1
      else if (jenis === 'MUSHOLA') mushola += 1
    }
    // Jika inventaris belum ada, fallback ke ringkasan yang sudah tersimpan
    if (rows.length === 0) {
      return {
        masjid: Number(form?.ringkasan?.totalMasjid || 0),
        mushola: Number(form?.ringkasan?.totalMushola || 0),
      }
    }
    return { masjid, mushola }
  }, [form?.inventaris?.rows, form?.ringkasan?.totalMasjid, form?.ringkasan?.totalMushola])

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
      const res = await api.get('/data-masjid')
      const d = res.data?.dataMasjid
      setForm(
        d && typeof d === 'object'
          ? { ...FALLBACK_DATA, ...stripHeroFromData(d) }
          : FALLBACK_DATA,
      )
      setUpdatedAt(res.data?.updated_at || '')
      if (notifyOnSuccess) {
        setSuccessTone('ok')
        setSuccess('Data masjid berhasil dimuat dari server.')
      }
    } catch (err) {
      console.error('Gagal memuat data masjid', err)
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

  async function saveData(e) {
    e?.preventDefault?.()
    setError('')
    setSuccess('')
    setSuccessTone('ok')

    if (!isEditing) return

    const ok = window.confirm('Simpan perubahan Data Masjid?')
    if (!ok) return

    setLoading(true)

    const payload = stripHeroFromData(structuredClone(form))

    // Normalisasi markers
    payload.peta = payload.peta || {}
    payload.peta.markers = Array.isArray(payload.peta.markers) ? payload.peta.markers : []
    payload.peta.markers = payload.peta.markers.map((m) => ({
      name: String(m?.name || '').trim(),
      x: clamp(Number(m?.x || 0), 0, 100),
      y: clamp(Number(m?.y || 0), 0, 100),
      size: m?.size === 'lg' || m?.size === 'md' || m?.size === 'sm' ? m.size : 'md',
    }))
    payload.peta.imageUrl = String(payload.peta.imageUrl || '').trim()

    // Normalisasi inventaris rows + hitung total otomatis
    payload.inventaris = payload.inventaris || {}
    payload.inventaris.rows = Array.isArray(payload.inventaris.rows) ? payload.inventaris.rows : []

    let totalMasjid = 0
    let totalMushola = 0
    payload.inventaris.rows = payload.inventaris.rows.map((r) => {
      const jenis = String(r?.jenis || '').toUpperCase()
      if (jenis === 'MASJID') totalMasjid += 1
      if (jenis === 'MUSHOLA') totalMushola += 1
      return {
        nama: String(r?.nama || '').trim(),
        jenis: jenis === 'MASJID' ? 'MASJID' : 'MUSHOLA',
        alamat: String(r?.alamat || '').trim(),
        ketua: String(r?.ketua || '').trim(),
      }
    })

    payload.ringkasan = payload.ringkasan || {}
    payload.ringkasan.totalMasjid = totalMasjid
    payload.ringkasan.totalMushola = totalMushola

    payload.importance = payload.importance || {}
    payload.importance.title = String(payload.importance.title || '').trim()
    payload.importance.text = String(payload.importance.text || '').trim()

    try {
      await api.put('/data-masjid', payload)
      setIsEditing(false)
      scrollToTop()
      await loadData()
      setSuccessTone('ok')
      setSuccess('Data masjid berhasil disimpan ke server.')
    } catch (err) {
      console.error('Gagal menyimpan data masjid', err)
      setError(formatAdminApiError(err, 'Menyimpan data'))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 max-w-full overflow-x-hidden box-border">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 min-w-0">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola Data Masjid</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Data ini dipakai untuk halaman publik Statistik &raquo; Data Masjid.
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
        {/* Distribusi */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden min-w-0 max-w-full">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50 min-w-0">
            <h4 className="font-bold text-slate-900 text-sm sm:text-base">Distribusi</h4>
            <p className="text-xs text-slate-500">
              Judul widget distribusi. Total Masjid/Mushola akan dihitung otomatis dari tabel inventaris saat menyimpan.
            </p>
          </div>
          <div className="p-3 sm:p-5 space-y-3 min-w-0">
            <input
              value={form?.distribusi?.title || ''}
              onChange={(e) => setDeep(['distribusi', 'title'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Distribusi Fasilitas"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500">Total Masjid (otomatis)</label>
                <input
                  readOnly
                  value={derivedTotals.masjid}
                  className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500">Total Mushola (otomatis)</label>
                <input
                  readOnly
                  value={derivedTotals.mushola}
                  className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Peta */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden min-w-0 max-w-full">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 min-w-0">
            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Peta</h4>
              <p className="text-xs text-slate-500 break-words">
                Gambar peta + titik marker (x/y dalam persen 0-100).
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  peta: {
                    ...(p.peta || {}),
                    markers: [...(p.peta?.markers || []), { name: '', x: 50, y: 50, size: 'md' }],
                  },
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 w-full sm:w-auto flex-shrink-0"
            >
              + Tambah Marker
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-4 min-w-0">
            <input
              value={form?.peta?.title || ''}
              onChange={(e) => setDeep(['peta', 'title'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Pemetaan Wilayah Desa"
            />
            <div className="space-y-2 min-w-0">
              <label className="text-xs font-semibold text-slate-500">
                Gambar peta (unggah dari perangkat)
              </label>
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-start min-w-0">
                <div className="w-full max-w-full sm:w-56 sm:max-w-[14rem] sm:flex-shrink-0 aspect-[4/3] rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center mx-auto sm:mx-0">
                  {mediaSrc(form?.peta?.imageUrl) ? (
                    <img
                      src={mediaSrc(form?.peta?.imageUrl)}
                      alt="Pratinjau peta"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-slate-400 text-4xl">map</span>
                  )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={!isEditing || uploadingPetaMap}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (!file || !isEditing) return
                      if (!file.type.startsWith('image/')) {
                        window.alert('Pilih file gambar (mis. JPG, PNG, atau WebP).')
                        return
                      }
                      setUploadingPetaMap(true)
                      try {
                        const fd = new FormData()
                        fd.append('photo', file)
                        const res = await api.post('/uploads/data-masjid', fd, {
                          timeout: 120000,
                        })
                        const url = res.data?.url
                        if (!url) throw new Error('Respon tidak valid')
                        setDeep(['peta', 'imageUrl'], url)
                      } catch (err) {
                        console.error(err)
                        window.alert(
                          err?.response?.data?.message || 'Gagal mengunggah gambar peta.',
                        )
                      } finally {
                        setUploadingPetaMap(false)
                      }
                    }}
                    className="block w-full min-w-0 max-w-full text-xs sm:text-sm text-slate-600 file:mr-2 sm:file:mr-3 file:py-2 file:px-2 sm:file:px-3 file:rounded-lg file:border-0 file:text-xs sm:file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
                  />
                  {isEditing && form?.peta?.imageUrl ? (
                    <button
                      type="button"
                      disabled={uploadingPetaMap}
                      onClick={() => setDeep(['peta', 'imageUrl'], '')}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700 w-fit disabled:opacity-60"
                    >
                      Hapus gambar
                    </button>
                  ) : null}
                  {uploadingPetaMap ? (
                    <p className="text-xs text-slate-500">Mengunggah...</p>
                  ) : null}
                </div>
              </div>
            </div>

            {(form?.peta?.markers || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada marker.</p>
            ) : (
              <>
                {/* Mobile: kartu per marker */}
                <div className="space-y-3 md:hidden min-w-0">
                  {(form.peta.markers || []).map((m, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-3 space-y-2 text-sm min-w-0 max-w-full"
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <p className="font-semibold text-slate-900 min-w-0 truncate">
                          Marker #{idx + 1}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              peta: {
                                ...(p.peta || {}),
                                markers: (p.peta?.markers || []).filter(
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
                            Nama Lokasi
                          </label>
                          <input
                            value={m?.name || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                peta: {
                                  ...(p.peta || {}),
                                  markers: (p.peta?.markers || []).map((x, i) =>
                                    i === idx ? { ...x, name: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            placeholder="Nama lokasi"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2 min-w-0">
                          {['x', 'y'].map((k) => (
                            <div key={k} className="space-y-1">
                              <label className="text-[11px] font-semibold text-slate-500">
                                {k.toUpperCase()} (%)
                              </label>
                              <input
                                type="number"
                                value={m?.[k] ?? 0}
                                onChange={(e) =>
                                  setForm((p) => ({
                                    ...p,
                                    peta: {
                                      ...(p.peta || {}),
                                      markers: (p.peta?.markers || []).map((x, i) =>
                                        i === idx
                                          ? { ...x, [k]: Number(e.target.value || 0) }
                                          : x,
                                      ),
                                    },
                                  }))
                                }
                                className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              />
                            </div>
                          ))}
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-500">
                            Ukuran
                          </label>
                          <select
                            value={m?.size || 'md'}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                peta: {
                                  ...(p.peta || {}),
                                  markers: (p.peta?.markers || []).map((x, i) =>
                                    i === idx ? { ...x, size: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                          >
                            <option value="sm">Kecil</option>
                            <option value="md">Sedang</option>
                            <option value="lg">Besar</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop: tabel */}
                <div className="hidden md:block w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain border border-slate-200 rounded-xl">
                  <table className="w-full min-w-[720px] text-left border-collapse">
                    <thead className="bg-slate-50">
                      <tr>
                        {['Nama', 'X (%)', 'Y (%)', 'Ukuran', 'Aksi'].map((h) => (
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
                      {(form.peta.markers || []).map((m, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3">
                            <input
                              value={m?.name || ''}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  peta: {
                                    ...(p.peta || {}),
                                    markers: (p.peta?.markers || []).map((x, i) =>
                                      i === idx ? { ...x, name: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              placeholder="Nama lokasi"
                            />
                          </td>
                          {['x', 'y'].map((k) => (
                            <td key={k} className="p-3">
                              <input
                                type="number"
                                value={m?.[k] ?? 0}
                                onChange={(e) =>
                                  setForm((p) => ({
                                    ...p,
                                    peta: {
                                      ...(p.peta || {}),
                                      markers: (p.peta?.markers || []).map((x, i) =>
                                        i === idx
                                          ? { ...x, [k]: Number(e.target.value || 0) }
                                          : x,
                                      ),
                                    },
                                  }))
                                }
                                className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              />
                            </td>
                          ))}
                          <td className="p-3">
                            <select
                              value={m?.size || 'md'}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  peta: {
                                    ...(p.peta || {}),
                                    markers: (p.peta?.markers || []).map((x, i) =>
                                      i === idx ? { ...x, size: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            >
                              <option value="sm">Kecil</option>
                              <option value="md">Sedang</option>
                              <option value="lg">Besar</option>
                            </select>
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  peta: {
                                    ...(p.peta || {}),
                                    markers: (p.peta?.markers || []).filter(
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

        {/* Judul Tabel Ringkasan */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden min-w-0 max-w-full">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50 min-w-0">
            <h4 className="font-bold text-slate-900 text-sm sm:text-base">Tabel Ringkasan</h4>
            <p className="text-xs text-slate-500 break-words">
              Judul tabel ringkasan fasilitas. Angka akan otomatis mengikuti isi tabel inventaris.
            </p>
          </div>
          <div className="p-3 sm:p-5 space-y-4 min-w-0">
            <input
              value={form?.tabelRingkasan?.title || ''}
              onChange={(e) => setDeep(['tabelRingkasan', 'title'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Tabel 14: Ringkasan Fasilitas Peribadatan"
            />
            {/* Mobile: kartu ringkasan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden min-w-0">
              <div className="border border-slate-200 rounded-xl p-4 bg-white min-w-0">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Masjid</p>
                <p className="text-xl font-bold text-primary mt-1">{derivedTotals.masjid}</p>
              </div>
              <div className="border border-slate-200 rounded-xl p-4 bg-white min-w-0">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Mushola</p>
                <p className="text-xl font-bold text-primary mt-1">{derivedTotals.mushola}</p>
              </div>
            </div>
            {/* Desktop: tabel */}
            <div className="hidden md:block w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left border-collapse min-w-[260px]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                      Kategori Fasilitas
                    </th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200 text-right">
                      Jumlah Unit
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  <tr className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 sm:px-6 py-3 sm:py-4 font-medium">Masjid</td>
                    <td className="px-4 sm:px-6 py-3 sm:py-4 font-bold text-primary text-right">
                      {derivedTotals.masjid}
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 sm:px-6 py-3 sm:py-4 font-medium">Mushola</td>
                    <td className="px-4 sm:px-6 py-3 sm:py-4 font-bold text-primary text-right">
                      {derivedTotals.mushola}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Inventaris */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden min-w-0 max-w-full">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 min-w-0">
            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Inventaris</h4>
              <p className="text-xs text-slate-500 break-words">Daftar detail tempat peribadatan.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  inventaris: {
                    ...(p.inventaris || {}),
                    rows: [...(p.inventaris?.rows || []), { nama: '', jenis: 'MASJID', alamat: '', ketua: '' }],
                  },
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 w-full sm:w-auto flex-shrink-0"
            >
              + Tambah Baris
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-3 min-w-0">
            <input
              value={form?.inventaris?.title || ''}
              onChange={(e) => setDeep(['inventaris', 'title'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Tabel 15: Daftar Inventaris Tempat Peribadatan"
            />

            {(form?.inventaris?.rows || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada baris.</p>
            ) : (
              <>
                {/* Mobile: kartu per baris */}
                <div className="space-y-3 md:hidden min-w-0">
                  {(form.inventaris.rows || []).map((r, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-3 space-y-2 text-sm min-w-0 max-w-full"
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <p className="font-semibold text-slate-900 min-w-0 truncate">
                          Tempat #{String(idx + 1).padStart(2, '0')}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              inventaris: {
                                ...(p.inventaris || {}),
                                rows: (p.inventaris?.rows || []).filter(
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
                            Nama Tempat
                          </label>
                          <input
                            value={r?.nama || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                inventaris: {
                                  ...(p.inventaris || {}),
                                  rows: (p.inventaris?.rows || []).map((x, i) =>
                                    i === idx ? { ...x, nama: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            placeholder="Nama tempat"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-500">
                            Jenis
                          </label>
                          <select
                            value={r?.jenis || 'MASJID'}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                inventaris: {
                                  ...(p.inventaris || {}),
                                  rows: (p.inventaris?.rows || []).map((x, i) =>
                                    i === idx ? { ...x, jenis: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                          >
                            <option value="MASJID">MASJID</option>
                            <option value="MUSHOLA">MUSHOLA</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-500">
                            Alamat / Dusun
                          </label>
                          <input
                            value={r?.alamat || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                inventaris: {
                                  ...(p.inventaris || {}),
                                  rows: (p.inventaris?.rows || []).map((x, i) =>
                                    i === idx ? { ...x, alamat: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            placeholder="Dusun / RT/RW"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-500">
                            Nama Ketua DKM
                          </label>
                          <input
                            value={r?.ketua || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                inventaris: {
                                  ...(p.inventaris || {}),
                                  rows: (p.inventaris?.rows || []).map((x, i) =>
                                    i === idx ? { ...x, ketua: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            placeholder="Nama ketua"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop: tabel lebar */}
                <div className="hidden md:block w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain border border-slate-200 rounded-xl">
                  <table className="w-full min-w-[800px] text-left border-collapse">
                    <thead className="bg-slate-50">
                      <tr>
                        {[
                          'No',
                          'Nama Tempat',
                          'Jenis',
                          'Alamat / Dusun',
                          'Nama Ketua DKM',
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
                      {(form.inventaris.rows || []).map((r, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-3 text-sm font-semibold text-slate-700">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="p-3">
                            <input
                              value={r?.nama || ''}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  inventaris: {
                                    ...(p.inventaris || {}),
                                    rows: (p.inventaris?.rows || []).map((x, i) =>
                                      i === idx ? { ...x, nama: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              placeholder="Nama tempat"
                            />
                          </td>
                          <td className="p-3">
                            <select
                              value={r?.jenis || 'MASJID'}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  inventaris: {
                                    ...(p.inventaris || {}),
                                    rows: (p.inventaris?.rows || []).map((x, i) =>
                                      i === idx ? { ...x, jenis: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            >
                              <option value="MASJID">MASJID</option>
                              <option value="MUSHOLA">MUSHOLA</option>
                            </select>
                          </td>
                          <td className="p-3">
                            <input
                              value={r?.alamat || ''}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  inventaris: {
                                    ...(p.inventaris || {}),
                                    rows: (p.inventaris?.rows || []).map((x, i) =>
                                      i === idx ? { ...x, alamat: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              placeholder="Dusun / RT/RW"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              value={r?.ketua || ''}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  inventaris: {
                                    ...(p.inventaris || {}),
                                    rows: (p.inventaris?.rows || []).map((x, i) =>
                                      i === idx ? { ...x, ketua: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              placeholder="Nama ketua"
                            />
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  inventaris: {
                                    ...(p.inventaris || {}),
                                    rows: (p.inventaris?.rows || []).filter(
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
            <p className="text-xs text-slate-500">
              Total Masjid/Mushola di kartu ringkasan akan dihitung dari tabel inventaris saat menyimpan.
            </p>
          </div>
        </section>

        {/* Importance */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden min-w-0 max-w-full">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50 min-w-0">
            <h4 className="font-bold text-slate-900 text-sm sm:text-base">Narasi Tambahan</h4>
            <p className="text-xs text-slate-500 break-words">
              Opsional. Jika judul dan isi dikosongkan, blok ini tidak ditampilkan di halaman publik.
            </p>
          </div>
          <div className="p-3 sm:p-5 space-y-3 min-w-0">
            <input
              value={form?.importance?.title || ''}
              onChange={(e) => setDeep(['importance', 'title'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul (opsional)"
            />
            <textarea
              rows={5}
              value={form?.importance?.text || ''}
              onChange={(e) => setDeep(['importance', 'text'], e.target.value)}
              className="w-full min-w-0 max-w-full border border-slate-200 rounded-lg px-3 py-2 text-sm break-words"
              placeholder="Isi narasi (opsional)..."
            />
          </div>
        </section>

        </fieldset>

        {isEditing && (
          <div className="flex flex-col-reverse sm:flex-row flex-wrap justify-end gap-3 min-w-0">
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
              {loading ? 'Menyimpan...' : 'Simpan Data Masjid'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default DataMasjidPage



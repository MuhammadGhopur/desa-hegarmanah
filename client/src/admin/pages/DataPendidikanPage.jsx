import { useEffect, useMemo, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

function stripHeroFromData(obj) {
  if (!obj || typeof obj !== 'object') return {}
  const next = structuredClone(obj)
  delete next.hero
  return next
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

function DataPendidikanPage({ isActive }) {
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [form, setForm] = useState(FALLBACK_DATA)
  const [updatedAt, setUpdatedAt] = useState('')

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
      const res = await api.get('/data-pendidikan')
      const d = res.data?.dataPendidikan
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
        setSuccess('Data pendidikan berhasil dimuat dari server.')
      }
    } catch (err) {
      console.error('Gagal memuat data pendidikan', err)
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

    const ok = window.confirm('Simpan perubahan Data Pendidikan?')
    if (!ok) return

    setLoading(true)

    const payload = stripHeroFromData(structuredClone(form))

    // Normalisasi tabel sekolah (buang baris tanpa nama & lokasi)
    if (payload.sekolah && Array.isArray(payload.sekolah.rows)) {
      payload.sekolah.rows = payload.sekolah.rows
        .filter(
          (row) => String(row?.nama || '').trim() && String(row?.lokasi || '').trim(),
        )
        .map((row) => ({
          nama: String(row?.nama || '').trim(),
          lokasi: String(row?.lokasi || '').trim(),
          guru: Number(row?.guru || 0),
          murid: Number(row?.murid || 0),
        }))
    }

    const sekolahRows = payload.sekolah?.rows || []

    // Hitung ringkasan otomatis dari tabel sekolah
    if (!payload.ringkasan) payload.ringkasan = {}
    payload.ringkasan.totalSekolah = sekolahRows.length
    payload.ringkasan.totalGuru = sekolahRows.reduce(
      (sum, r) => sum + Number(r.guru || 0),
      0,
    )
    payload.ringkasan.totalMurid = sekolahRows.reduce(
      (sum, r) => sum + Number(r.murid || 0),
      0,
    )

    // Selalu sinkronkan data grafik dari tabel sekolah
    payload.statistikMurid = {
      ...(payload.statistikMurid || {}),
      title: String(payload.statistikMurid?.title || '').trim(),
      rows: sekolahRows.map((r) => ({
        label: r.nama,
        murid: Number(r.murid || 0),
      })),
    }

    payload.statistikGuru = {
      ...(payload.statistikGuru || {}),
      title: String(payload.statistikGuru?.title || '').trim(),
      rows: sekolahRows.map((r) => ({
        label: r.nama,
        guru: Number(r.guru || 0),
      })),
    }

    payload.narasi = payload.narasi || {}
    payload.narasi.title = String(payload.narasi.title || '').trim()
    payload.narasi.text = String(payload.narasi.text || '').trim()
    payload.narasi.quote = String(payload.narasi.quote || '').trim()
    payload.narasi.imageUrl = String(payload.narasi.imageUrl || '').trim()
    payload.summary = payload.summary || {}
    payload.summary.title = String(payload.summary.title || '').trim()
    payload.summary.text = String(payload.summary.text || '').trim()

    try {
      await api.put('/data-pendidikan', payload)
      setIsEditing(false)
      scrollToTop()
      await loadData()
      setSuccessTone('ok')
      setSuccess('Data pendidikan berhasil disimpan ke server.')
    } catch (err) {
      console.error('Gagal menyimpan data pendidikan', err)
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
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 max-w-full overflow-x-hidden box-border">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4 min-w-0">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola Data Pendidikan</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Data ini dipakai untuk halaman publik Statistik &raquo; Pendidikan.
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
              Opsional. Judul, teks, kutipan, dan ringkasan boleh dikosongkan.
            </p>
          </div>
          <div className="p-3 sm:p-5 space-y-3 min-w-0">
            <input
              value={form?.narasi?.title || ''}
              onChange={(e) => setDeep(['narasi', 'title'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul narasi (opsional)"
            />
            <textarea
              rows={4}
              value={form?.narasi?.text || ''}
              onChange={(e) => setDeep(['narasi', 'text'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm break-words"
              placeholder="Paragraf narasi (opsional)..."
            />
            <textarea
              rows={3}
              value={form?.narasi?.quote || ''}
              onChange={(e) => setDeep(['narasi', 'quote'], e.target.value)}
              className="w-full min-w-0 border border-slate-200 rounded-lg px-3 py-2 text-sm break-words"
              placeholder="Kutipan (opsional)..."
            />
          </div>
        </section>

        {/* Ringkasan Angka Utama */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">Ringkasan Angka Utama</h4>
            <p className="text-xs text-slate-500">
              Total guru, murid, dan sekolah dihitung otomatis dari tabel Data Sekolah.
            </p>
          </div>
          <div className="p-3 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Total Guru</label>
              <input
                type="number"
                value={form?.ringkasan?.totalGuru ?? 0}
                readOnly
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Total Murid</label>
              <input
                type="number"
                value={form?.ringkasan?.totalMurid ?? 0}
                readOnly
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500">Total Sekolah</label>
              <input
                type="number"
                value={form?.ringkasan?.totalSekolah ?? 0}
                readOnly
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500"
              />
            </div>
          </div>
        </section>

        {/* Tabel Sekolah */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
            <div>
              <h4 className="font-bold text-slate-900">Data Sekolah</h4>
              <p className="text-xs text-slate-500">
                Daftar sekolah, jumlah guru, murid, dan lokasi yang akan tampil di tabel
                utama.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  sekolah: {
                    ...(p.sekolah || {}),
                    rows: [
                      ...(p.sekolah?.rows || []),
                      { nama: '', guru: 0, murid: 0, lokasi: '' },
                    ],
                  },
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90"
            >
              + Tambah Sekolah
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-3">
            <input
              value={form?.sekolah?.title || ''}
              onChange={(e) => setDeep(['sekolah', 'title'], e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul tabel data pendidikan"
            />
            {(form?.sekolah?.rows || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada data sekolah.</p>
            ) : (
              <>
                {/* Mobile: kartu per sekolah */}
                <div className="space-y-3 md:hidden">
                  {(form.sekolah.rows || []).map((row, idx) => (
                    <div
                      key={idx}
                      className="border border-slate-200 rounded-xl p-3 space-y-2 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-slate-900">
                          Sekolah #{idx + 1}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              sekolah: {
                                ...(p.sekolah || {}),
                                rows: (p.sekolah?.rows || []).filter(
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
                            Nama Sekolah
                          </label>
                          <input
                            value={row?.nama || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                sekolah: {
                                  ...(p.sekolah || {}),
                                  rows: (p.sekolah?.rows || []).map((x, i) =>
                                    i === idx ? { ...x, nama: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            placeholder="Nama sekolah"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {['guru', 'murid'].map((k) => (
                            <div key={k} className="space-y-1">
                              <label className="text-[11px] font-semibold text-slate-500">
                                {k === 'guru' ? 'Guru' : 'Murid'}
                              </label>
                              <input
                                type="number"
                                value={row?.[k] ?? 0}
                                onChange={(e) =>
                                  setForm((p) => ({
                                    ...p,
                                    sekolah: {
                                      ...(p.sekolah || {}),
                                      rows: (p.sekolah?.rows || []).map((x, i) =>
                                        i === idx
                                          ? { ...x, [k]: Number(e.target.value || 0) }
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
                            Lokasi (RW)
                          </label>
                          <input
                            value={row?.lokasi || ''}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                sekolah: {
                                  ...(p.sekolah || {}),
                                  rows: (p.sekolah?.rows || []).map((x, i) =>
                                    i === idx ? { ...x, lokasi: e.target.value } : x,
                                  ),
                                },
                              }))
                            }
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                            placeholder="RW 01 / RW 02 / dst."
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop: tabel */}
                <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead>
                      <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                        {['Nama Sekolah', 'Guru', 'Murid', 'Lokasi (RW)', 'Aksi'].map(
                          (h) => (
                            <th
                              key={h}
                              className="px-4 py-3 border-b border-slate-200 font-bold"
                            >
                              {h}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {(form.sekolah.rows || []).map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3">
                            <input
                              value={row?.nama || ''}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  sekolah: {
                                    ...(p.sekolah || {}),
                                    rows: (p.sekolah?.rows || []).map((x, i) =>
                                      i === idx ? { ...x, nama: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              placeholder="Nama sekolah"
                            />
                          </td>
                          {['guru', 'murid'].map((k) => (
                            <td key={k} className="px-4 py-3">
                              <input
                                type="number"
                                value={row?.[k] ?? 0}
                                onChange={(e) =>
                                  setForm((p) => ({
                                    ...p,
                                    sekolah: {
                                      ...(p.sekolah || {}),
                                      rows: (p.sekolah?.rows || []).map((x, i) =>
                                        i === idx
                                          ? { ...x, [k]: Number(e.target.value || 0) }
                                          : x,
                                      ),
                                    },
                                  }))
                                }
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              />
                            </td>
                          ))}
                          <td className="px-4 py-3">
                            <input
                              value={row?.lokasi || ''}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  sekolah: {
                                    ...(p.sekolah || {}),
                                    rows: (p.sekolah?.rows || []).map((x, i) =>
                                      i === idx ? { ...x, lokasi: e.target.value } : x,
                                    ),
                                  },
                                }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                              placeholder="RW 01 / RW 02 / dst."
                            />
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                setForm((p) => ({
                                  ...p,
                                  sekolah: {
                                    ...(p.sekolah || {}),
                                    rows: (p.sekolah?.rows || []).filter(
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

        {/* Ringkasan */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">Ringkasan Narasi</h4>
            <p className="text-xs text-slate-500">
              Paragraf kesimpulan yang tampil di bagian akhir halaman pendidikan.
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
              {loading ? 'Menyimpan...' : 'Simpan Data Pendidikan'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default DataPendidikanPage




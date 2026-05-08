import { useEffect, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

/** Label lokasi field untuk error validasi API (Zod path) — Visi & Misi. */
function describeVisiMisiZodPath(path) {
  if (!Array.isArray(path) || path.length === 0) return 'Formulir'
  const [root, a, b, c] = path
  if (root === 'visi') return 'Visi desa'
  if (root === 'misi') {
    const n = typeof a === 'number' ? a + 1 : '?'
    if (b === 'title') return `Misi ke-${n} (judul)`
    return `Misi ke-${n}`
  }
  if (root === 'tujuan') {
    const n = typeof a === 'number' ? a + 1 : '?'
    if (b === 'text') return `Tujuan & kebijakan ke-${n}`
    return `Tujuan ke-${n}`
  }
  if (root === 'sasaran') {
    const n = typeof a === 'number' ? a + 1 : '?'
    if (b === 'category') return `Sasaran — kategori ke-${n} (nama)`
    if (b === 'items' && typeof c === 'number') return `Sasaran — kategori ke-${n}, item ke-${c + 1}`
    if (b === 'items') return `Sasaran — kategori ke-${n} (daftar item)`
    return `Sasaran — kategori ke-${n}`
  }
  return path.join(' → ')
}

function VisiMisiPage({ isActive }) {
  const [isEditing, setIsEditing] = useState(false)
  const [visiLoading, setVisiLoading] = useState(false)
  const [visiError, setVisiError] = useState('')
  const [visiSuccess, setVisiSuccess] = useState('')
  /** 'ok' = aksi berhasil; 'info' = kondisi netral (mis. belum ada data di server). */
  const [visiSuccessTone, setVisiSuccessTone] = useState('ok')
  const [visiForm, setVisiForm] = useState({
    visi: '',
    misi: [],
    tujuan: [],
    sasaran: [],
  })

  async function loadVisiMisi(options = {}) {
    const { notifyOnSuccess = false } = options
    setVisiLoading(true)
    setVisiError('')
    if (notifyOnSuccess) {
      setVisiSuccess('')
      setVisiSuccessTone('ok')
    }
    try {
      const res = await api.get('/visi-misi')
      const v = res.data?.visiMisi || {}
      setVisiForm({
        visi: v.visi || '',
        misi: Array.isArray(v.misi)
          ? v.misi.map((m) => ({ title: m?.title || '' }))
          : [],
        tujuan: Array.isArray(v.tujuan) ? v.tujuan : [],
        sasaran: Array.isArray(v.sasaran) ? v.sasaran : [],
      })
      if (notifyOnSuccess) {
        setVisiSuccessTone('ok')
        setVisiSuccess('Data visi & misi berhasil dimuat dari server.')
      }
    } catch (err) {
      if (err?.response?.status === 404) {
        setVisiForm({
          visi: '',
          misi: [],
          tujuan: [],
          sasaran: [],
        })
        if (notifyOnSuccess) {
          setVisiSuccessTone('info')
          setVisiSuccess(
            'Belum ada data visi & misi di server. Formulir dikosongkan — isi lalu simpan untuk membuat data pertama.',
          )
        }
      } else {
        console.error('Gagal memuat data visi & misi', err)
        setVisiError(formatAdminApiError(err, 'Memuat data', describeVisiMisiZodPath))
      }
    } finally {
      setVisiLoading(false)
    }
  }

  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      window.scrollTo(0, 0)
    }
  }

  useEffect(() => {
    if (!isActive) return
    setIsEditing(false)
    setVisiError('')
    setVisiSuccess('')
    setVisiSuccessTone('ok')
    loadVisiMisi()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  async function saveVisiMisi(e) {
    e?.preventDefault?.()
    setVisiError('')
    setVisiSuccess('')
    setVisiSuccessTone('ok')

    if (!isEditing) return

    if (!visiForm.visi.trim()) {
      setVisiError('Teks visi wajib diisi.')
      scrollToTop()
      return
    }

    const ok = window.confirm('Simpan perubahan Visi & Misi?')
    if (!ok) return

    setVisiLoading(true)
    try {
      await api.put('/visi-misi', visiForm)
      setIsEditing(false)
      scrollToTop()
      await loadVisiMisi()
      setVisiSuccessTone('ok')
      setVisiSuccess('Visi & misi berhasil disimpan ke server.')
    } catch (err) {
      console.error('Gagal menyimpan visi & misi', err)
      setVisiError(formatAdminApiError(err, 'Menyimpan data', describeVisiMisiZodPath))
      scrollToTop()
    } finally {
      setVisiLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola Visi &amp; Misi</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Ubah teks visi, daftar judul misi, tujuan &amp; arah kebijakan, serta sasaran pembangunan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => loadVisiMisi({ notifyOnSuccess: true })}
            disabled={visiLoading}
            className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60 flex-1 sm:flex-none min-w-0"
          >
            {visiLoading ? 'Memuat...' : 'Muat Ulang'}
          </button>
          {!isEditing ? (
            <button
              type="button"
              onClick={() => {
                setVisiError('')
                setVisiSuccess('')
                setVisiSuccessTone('ok')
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
                setVisiError('')
                setVisiSuccess('')
                setVisiSuccessTone('ok')
                loadVisiMisi()
              }}
              disabled={visiLoading}
              className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-60 flex-1 sm:flex-none min-w-0"
            >
              Batal
            </button>
          )}
        </div>
      </div>

      <AdminErrorBanner message={visiError} />
      <AdminSuccessBanner message={visiSuccess} tone={visiSuccessTone} />

      <form onSubmit={saveVisiMisi} className="space-y-8">
        {/* Visi */}
        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">Visi Desa</h4>
            <p className="text-xs text-slate-500">
              Visi utama desa, akan tampil di halaman Visi &amp; Misi.
            </p>
          </div>
          <div className="p-5 space-y-3">
            <textarea
              rows={4}
              value={visiForm.visi}
              onChange={(e) => setVisiForm((p) => ({ ...p, visi: e.target.value }))}
              disabled={!isEditing}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
              placeholder='"MEWUJUDKAN TATA KELOLA PEMERINTAHAN..."'
            />
          </div>
        </section>

        {/* Misi */}
        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h4 className="font-bold text-slate-900">Misi Pembangunan</h4>
              <p className="text-xs text-slate-500">
                Daftar poin misi (hanya judul).
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setVisiForm((p) => ({
                  ...p,
                  misi: [...(p.misi || []), { title: '' }],
                }))
              }
              disabled={!isEditing}
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 disabled:opacity-60"
            >
              + Tambah Misi
            </button>
          </div>
          <div className="p-5 space-y-4">
            {(visiForm.misi || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada misi. Tambahkan minimal satu misi.</p>
            ) : (
              visiForm.misi.map((it, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <p className="text-sm font-bold text-slate-900">Misi #{idx + 1}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setVisiForm((p) => ({
                          ...p,
                          misi: p.misi.filter((_, i) => i !== idx),
                        }))
                      }
                      disabled={!isEditing}
                      className="text-xs font-bold text-rose-600 hover:underline disabled:opacity-60"
                    >
                      Hapus
                    </button>
                  </div>
                  <input
                    value={it.title || ''}
                    onChange={(e) =>
                      setVisiForm((p) => ({
                        ...p,
                        misi: p.misi.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                      }))
                    }
                    disabled={!isEditing}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                    placeholder="Judul misi"
                  />
                </div>
              ))
            )}
          </div>
        </section>

        {/* Tujuan */}
        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h4 className="font-bold text-slate-900">Tujuan &amp; Arah Kebijakan</h4>
              <p className="text-xs text-slate-500">
                Daftar poin tujuan/kebijakan singkat.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setVisiForm((p) => ({ ...p, tujuan: [...(p.tujuan || []), { text: '' }] }))}
              disabled={!isEditing}
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 disabled:opacity-60"
            >
              + Tambah Tujuan
            </button>
          </div>
          <div className="p-5 space-y-3">
            {(visiForm.tujuan || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada tujuan. Tambahkan beberapa poin tujuan.</p>
            ) : (
              visiForm.tujuan.map((it, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="mt-2 text-slate-400 text-xs font-bold">{idx + 1}.</span>
                  <div className="flex-1 space-y-1">
                    <textarea
                      rows={2}
                      value={it.text || ''}
                      onChange={(e) =>
                        setVisiForm((p) => ({
                          ...p,
                          tujuan: p.tujuan.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)),
                        }))
                      }
                      disabled={!isEditing}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                      placeholder="Teks tujuan / kebijakan"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setVisiForm((p) => ({
                          ...p,
                          tujuan: p.tujuan.filter((_, i) => i !== idx),
                        }))
                      }
                      disabled={!isEditing}
                      className="text-[11px] font-bold text-rose-600 hover:underline disabled:opacity-60"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Sasaran */}
        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h4 className="font-bold text-slate-900">Sasaran Pembangunan</h4>
              <p className="text-xs text-slate-500">
                Kelompok sasaran berdasarkan kategori (mis. Infrastruktur, Pendidikan, dll).
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setVisiForm((p) => ({
                  ...p,
                  sasaran: [...(p.sasaran || []), { category: '', items: [''] }],
                }))
              }
              disabled={!isEditing}
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 disabled:opacity-60"
            >
              + Tambah Kategori
            </button>
          </div>
          <div className="p-5 space-y-4">
            {(visiForm.sasaran || []).length === 0 ? (
              <p className="text-sm text-slate-500">
                Belum ada sasaran. Tambahkan kategori dan beberapa item sasaran.
              </p>
            ) : (
              visiForm.sasaran.map((cat, catIdx) => (
                <div key={catIdx} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <p className="text-sm font-bold text-slate-900">Kategori #{catIdx + 1}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setVisiForm((p) => ({
                          ...p,
                          sasaran: p.sasaran.filter((_, i) => i !== catIdx),
                        }))
                      }
                      disabled={!isEditing}
                      className="text-xs font-bold text-rose-600 hover:underline disabled:opacity-60"
                    >
                      Hapus Kategori
                    </button>
                  </div>
                  <input
                    value={cat.category || ''}
                    onChange={(e) =>
                      setVisiForm((p) => ({
                        ...p,
                        sasaran: p.sasaran.map((x, i) => (i === catIdx ? { ...x, category: e.target.value } : x)),
                      }))
                    }
                    disabled={!isEditing}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                    placeholder="Nama kategori (mis. Infrastruktur, Pendidikan)"
                  />
                  <div className="space-y-2">
                    {(cat.items || []).map((item, itemIdx) => (
                      <div key={itemIdx} className="flex items-center gap-2">
                        <input
                          value={item || ''}
                          onChange={(e) =>
                            setVisiForm((p) => ({
                              ...p,
                              sasaran: p.sasaran.map((x, i) =>
                                i === catIdx
                                  ? {
                                      ...x,
                                      items: x.items.map((y, j) => (j === itemIdx ? e.target.value : y)),
                                    }
                                  : x,
                              ),
                            }))
                          }
                          disabled={!isEditing}
                          className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                          placeholder="Teks sasaran"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setVisiForm((p) => ({
                              ...p,
                              sasaran: p.sasaran.map((x, i) =>
                                i === catIdx
                                  ? { ...x, items: x.items.filter((_, j) => j !== itemIdx) }
                                  : x,
                              ),
                            }))
                          }
                          disabled={!isEditing}
                          className="text-[11px] font-bold text-rose-600 hover:underline disabled:opacity-60"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setVisiForm((p) => ({
                          ...p,
                          sasaran: p.sasaran.map((x, i) =>
                            i === catIdx ? { ...x, items: [...(x.items || []), ''] } : x,
                          ),
                        }))
                      }
                      disabled={!isEditing}
                      className="mt-1 text-[11px] font-bold text-slate-600 hover:underline disabled:opacity-60"
                    >
                      + Tambah Item
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {isEditing && (
          <div className="flex flex-col sm:flex-row justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setVisiError('')
              setVisiSuccess('')
              setVisiSuccessTone('ok')
              loadVisiMisi()
            }}
            disabled={visiLoading}
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={visiLoading}
            className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
          >
            {visiLoading ? 'Menyimpan...' : 'Simpan Visi & Misi'}
          </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default VisiMisiPage



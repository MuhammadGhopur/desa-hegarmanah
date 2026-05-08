import { useEffect, useMemo, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

const PAGE_SLUG = 'kebudayaan-pariwisata'

const DEFAULT_DATA = {
  budayaTitle: 'Warisan Budaya & Pondasi Pembangunan',
  budayaText:
    'Kebudayaan merupakan fondasi utama dalam pembangunan karakter dan identitas masyarakat Desa Hegarmanah. Kami berkomitmen untuk melestarikan tradisi leluhur sebagai identitas kolektif yang mempersatukan warga dan menjadi daya tarik utama bagi pengunjung.',
  budayaQuote:
    '"Kebudayaan adalah akar yang kuat untuk menopang dahan pembangunan yang rindang."',

  kelompokBudaya: [
    { name: 'Lingkung Seni Calung Kawungriung', count: 24, status: 'Aktif' },
    { name: 'Sanggar Tari Hegar Asih', count: 18, status: 'Aktif' },
    { name: 'Paguyuban Pencak Silat Mandiri', count: 45, status: 'Aktif' },
  ],

  wisataItems: [
    {
      title: 'Puncak Batu Nanceub',
      img: '',
      location: 'Dusun Citengah, RT 02/RW 04, Desa Hegarmanah',
    },
    {
      title: 'Puncak Gunung Hanjuang',
      img: '',
      location: 'Dusun Hanjuang, Perbatasan Desa Utara',
    },
  ],

  visiTitle: 'Visi Pelestarian Budaya',
  visiQuote:
    '"Mewujudkan Desa Hegarmanah sebagai pusat edukasi budaya dan destinasi ekowisata mandiri yang tetap memegang teguh nilai kearifan lokal demi kesejahteraan generasi mendatang."',
}

function safeParseJson(value) {
  try {
    if (!value) return null
    return JSON.parse(value)
  } catch {
    return null
  }
}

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

function WisataImageField({ index, item, isEditing, setForm, uploadingIndex, setUploadingIndex }) {
  const src = mediaSrc(item?.img || '')
  const busy = uploadingIndex === index

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !isEditing) return
    if (!String(file.type || '').startsWith('image/')) {
      window.alert('Pilih file gambar (mis. JPG/PNG/WebP/GIF).')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      window.alert('Ukuran file maksimal 2 MB.')
      return
    }
    setUploadingIndex(index)
    try {
      const fd = new FormData()
      fd.append('photo', file)
      const res = await api.post('/uploads/gallery', fd, { timeout: 120000 })
      const url = res.data?.url || ''
      if (!url) throw new Error('Respon tidak valid')
      setForm((p) => ({
        ...p,
        wisataItems: (p.wisataItems || []).map((x, i) => (i === index ? { ...x, img: url } : x)),
      }))
    } catch (err) {
      console.error(err)
      window.alert(err?.response?.data?.message || 'Gagal mengunggah foto.')
    } finally {
      setUploadingIndex(null)
    }
  }

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold text-slate-500">Gambar wisata (opsional)</label>
      <div className="flex flex-col sm:flex-row items-start gap-3">
        <div className="w-28 h-20 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
          {src ? <img src={src} alt="" className="w-full h-full object-cover" /> : null}
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <input
            type="file"
            accept="image/*"
            disabled={!isEditing || busy}
            onChange={onFile}
            className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
          />
          {isEditing && item?.img ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  wisataItems: (p.wisataItems || []).map((x, i) => (i === index ? { ...x, img: '' } : x)),
                }))
              }
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 w-fit disabled:opacity-60"
            >
              Hapus gambar
            </button>
          ) : null}
          {busy ? <p className="text-xs text-slate-500">Mengunggah...</p> : null}
        </div>
      </div>
    </div>
  )
}

function KebudayaanPariwisataPage({ isActive }) {
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [uploadingIndex, setUploadingIndex] = useState(null)
  const [form, setForm] = useState(DEFAULT_DATA)

  const pageTitle = useMemo(() => 'Kebudayaan & Pariwisata', [])

  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      window.scrollTo(0, 0)
    }
  }

  async function load(options = {}) {
    const { notifyOnSuccess = false } = options
    setLoading(true)
    setError('')
    if (notifyOnSuccess) {
      setSuccess('')
      setSuccessTone('ok')
    }
    try {
      const res = await api.get(`/pages/${PAGE_SLUG}`)
      const page = res.data?.page
      const parsed = safeParseJson(page?.content)
      if (parsed && typeof parsed === 'object') {
        setForm({ ...DEFAULT_DATA, ...parsed })
      } else {
        setForm(DEFAULT_DATA)
      }
      if (notifyOnSuccess) {
        setSuccessTone('ok')
        setSuccess('Konten Kebudayaan & Pariwisata berhasil dimuat dari server.')
      }
    } catch (err) {
      if (err?.response?.status === 404) {
        setForm(DEFAULT_DATA)
        if (notifyOnSuccess) {
          setSuccessTone('info')
          setSuccess('Belum ada konten tersimpan di server. Formulir memakai template default — isi lalu simpan.')
        }
      } else {
        console.error('Gagal memuat kebudayaan & pariwisata', err)
        setError(formatAdminApiError(err, 'Memuat data'))
      }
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
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  async function save(e) {
    e?.preventDefault?.()
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    if (!isEditing) return

    const wisataValid = (form.wisataItems || []).some((x) => String(x?.title || '').trim())
    if (!String(form.budayaText || '').trim()) {
      setError('Teks kebudayaan wajib diisi.')
      scrollToTop()
      return
    }
    if (!wisataValid) {
      setError('Minimal isi 1 item wisata (judul).')
      scrollToTop()
      return
    }

    const ok = window.confirm('Simpan perubahan Kebudayaan & Pariwisata?')
    if (!ok) return

    setLoading(true)
    try {
      await api.put(`/pages/${PAGE_SLUG}`, {
        title: pageTitle,
        content: JSON.stringify(form, null, 2),
      })
      setIsEditing(false)
      scrollToTop()
      await load()
      setSuccessTone('ok')
      setSuccess('Konten Kebudayaan & Pariwisata berhasil disimpan ke server.')
    } catch (err) {
      console.error('Gagal menyimpan kebudayaan & pariwisata', err)
      setError(formatAdminApiError(err, 'Menyimpan data'))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            Kelola Kebudayaan &amp; Wisata
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Kelola konten yang tampil di halaman publik Kebudayaan dan Pariwisata.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => load({ notifyOnSuccess: true })}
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
                load()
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

      <form onSubmit={save} className="space-y-8">
        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">Kebudayaan</h4>
          </div>
          <div className="p-5 space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Judul</label>
              <input
                value={form.budayaTitle}
                onChange={(e) => setForm((p) => ({ ...p, budayaTitle: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Deskripsi</label>
              <textarea
                rows={5}
                value={form.budayaText}
                onChange={(e) => setForm((p) => ({ ...p, budayaText: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Kutipan</label>
              <textarea
                rows={3}
                value={form.budayaQuote}
                onChange={(e) => setForm((p) => ({ ...p, budayaQuote: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>
        </section>

        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h4 className="font-bold text-slate-900">Kelompok Budaya</h4>
              <p className="text-xs text-slate-500">Daftar kelompok budaya yang tampil di tabel.</p>
            </div>
            <button
              type="button"
              disabled={!isEditing}
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  kelompokBudaya: [...(p.kelompokBudaya || []), { name: '', count: 0, status: 'Aktif' }],
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 disabled:opacity-60"
            >
              + Tambah
            </button>
          </div>
          <div className="p-5 space-y-4">
            {(form.kelompokBudaya || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada data kelompok budaya.</p>
            ) : (
              (form.kelompokBudaya || []).map((row, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold text-slate-900">Item #{idx + 1}</p>
                    <button
                      type="button"
                      disabled={!isEditing}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          kelompokBudaya: (p.kelompokBudaya || []).filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs font-bold text-rose-600 hover:underline disabled:opacity-60"
                    >
                      Hapus
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-xs font-semibold text-slate-500">Nama kelompok</label>
                      <input
                        value={row?.name || ''}
                        disabled={!isEditing}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            kelompokBudaya: (p.kelompokBudaya || []).map((x, i) =>
                              i === idx ? { ...x, name: e.target.value } : x,
                            ),
                          }))
                        }
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500">Jumlah anggota</label>
                      <input
                        type="number"
                        min={0}
                        value={Number.isFinite(Number(row?.count)) ? Number(row.count) : 0}
                        disabled={!isEditing}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            kelompokBudaya: (p.kelompokBudaya || []).map((x, i) =>
                              i === idx ? { ...x, count: Number(e.target.value || 0) } : x,
                            ),
                          }))
                        }
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Status</label>
                    <input
                      value={row?.status || 'Aktif'}
                      disabled={!isEditing}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          kelompokBudaya: (p.kelompokBudaya || []).map((x, i) =>
                            i === idx ? { ...x, status: e.target.value } : x,
                          ),
                        }))
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                      placeholder="Aktif"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h4 className="font-bold text-slate-900">Wisata</h4>
              <p className="text-xs text-slate-500">Daftar potensi wisata yang tampil di kartu.</p>
            </div>
            <button
              type="button"
              disabled={!isEditing}
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  wisataItems: [...(p.wisataItems || []), { title: '', img: '', location: '' }],
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 disabled:opacity-60"
            >
              + Tambah
            </button>
          </div>
          <div className="p-5 space-y-4">
            {(form.wisataItems || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada data wisata.</p>
            ) : (
              (form.wisataItems || []).map((item, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold text-slate-900">Wisata #{idx + 1}</p>
                    <button
                      type="button"
                      disabled={!isEditing}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          wisataItems: (p.wisataItems || []).filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs font-bold text-rose-600 hover:underline disabled:opacity-60"
                    >
                      Hapus
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500">Judul</label>
                      <input
                        value={item?.title || ''}
                        disabled={!isEditing}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            wisataItems: (p.wisataItems || []).map((x, i) =>
                              i === idx ? { ...x, title: e.target.value } : x,
                            ),
                          }))
                        }
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                        placeholder="Nama wisata"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500">Lokasi</label>
                      <input
                        value={item?.location || ''}
                        disabled={!isEditing}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            wisataItems: (p.wisataItems || []).map((x, i) =>
                              i === idx ? { ...x, location: e.target.value } : x,
                            ),
                          }))
                        }
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                        placeholder="Alamat singkat"
                      />
                    </div>
                  </div>

                  <WisataImageField
                    index={idx}
                    item={item}
                    isEditing={isEditing}
                    setForm={setForm}
                    uploadingIndex={uploadingIndex}
                    setUploadingIndex={setUploadingIndex}
                  />

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500">
                      URL gambar (opsional, bisa tempel URL langsung)
                    </label>
                    <input
                      value={item?.img || ''}
                      disabled={!isEditing}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          wisataItems: (p.wisataItems || []).map((x, i) =>
                            i === idx ? { ...x, img: e.target.value } : x,
                          ),
                        }))
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                      placeholder="https://... atau /uploads/..."
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">Visi Pelestarian</h4>
          </div>
          <div className="p-5 space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Judul</label>
              <input
                value={form.visiTitle}
                onChange={(e) => setForm((p) => ({ ...p, visiTitle: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Kutipan</label>
              <textarea
                rows={4}
                value={form.visiQuote}
                onChange={(e) => setForm((p) => ({ ...p, visiQuote: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>
        </section>

        {isEditing ? (
          <div className="flex flex-col-reverse sm:flex-row flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setError('')
                setSuccess('')
                setSuccessTone('ok')
                load()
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
              {loading ? 'Menyimpan...' : 'Simpan Konten'}
            </button>
          </div>
        ) : null}
      </form>
    </div>
  )
}

export default KebudayaanPariwisataPage


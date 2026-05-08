import { useEffect, useMemo, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

const PAGE_SLUG = 'struktur-organisasi'

const DEFAULT_DATA = {
  bpdName: 'BPD',
  kadesName: 'Pendi Effendi',
  sekdesName: 'Imat Ruhimat',

  // URL foto pimpinan (opsional)
  bpdPhotoUrl: '',
  kadesPhotoUrl: '',
  sekdesPhotoUrl: '',

  kaurPerencanaanName: 'Staf Kaur',
  kaurKeuanganName: 'Staf Keuangan',
  kaurTuUmumName: 'Staf Umum',

  // URL foto KAUR (opsional)
  kaurPerencanaanPhotoUrl: '',
  kaurKeuanganPhotoUrl: '',
  kaurTuUmumPhotoUrl: '',

  kasiPemerintahanName: 'Staf Pem.',
  kasiKesejahteraanName: 'Staf Kesra',
  kasiPelayananName: 'Staf Yan',

  // URL foto KASI (opsional)
  kasiPemerintahanPhotoUrl: '',
  kasiKesejahteraanPhotoUrl: '',
  kasiPelayananPhotoUrl: '',

  kadus1Name: 'Dusun I',
  kadus2Name: 'Dusun II',
  kadus3Name: 'Dusun III',

  // URL foto kepala dusun (opsional)
  kadus1PhotoUrl: '',
  kadus2PhotoUrl: '',
  kadus3PhotoUrl: '',
}

function safeParseJson(value) {
  try {
    if (!value) return null
    return JSON.parse(value)
  } catch {
    return null
  }
}

/** Hilangkan field hero lama dari JSON tersimpan agar tidak ikut tersimpan lagi. */
function withoutHeroFields(obj) {
  if (!obj || typeof obj !== 'object') return {}
  const rest = { ...obj }
  delete rest.heroLine1
  delete rest.heroLine2
  delete rest.heroSubtitle
  return rest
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

function PhotoPickField({
  label,
  field,
  form,
  setForm,
  isEditing,
  uploadingField,
  setUploadingField,
}) {
  const src = mediaSrc(form[field])
  const busy = uploadingField === field

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !isEditing) return
    if (!file.type.startsWith('image/')) {
      window.alert('Pilih file gambar (mis. JPG, PNG, atau WebP).')
      return
    }
    setUploadingField(field)
    try {
      const fd = new FormData()
      fd.append('photo', file)
      const res = await api.post('/uploads/struktur-organisasi', fd, { timeout: 120000 })
      const url = res.data?.url
      if (!url) throw new Error('Respon tidak valid')
      setForm((p) => ({ ...p, [field]: url }))
    } catch (err) {
      console.error(err)
      window.alert(err?.response?.data?.message || 'Gagal mengunggah foto.')
    } finally {
      setUploadingField(null)
    }
  }

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold text-slate-500">{label}</label>
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-20 h-20 rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
          {src ? (
            <img src={src} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="material-symbols-outlined text-slate-400 text-3xl">person</span>
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <input
            type="file"
            accept="image/*"
            disabled={!isEditing || busy}
            onChange={onFile}
            className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
          />
          {isEditing && form[field] ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setForm((p) => ({ ...p, [field]: '' }))}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 w-fit disabled:opacity-60"
            >
              Hapus foto
            </button>
          ) : null}
          {busy ? <p className="text-xs text-slate-500">Mengunggah...</p> : null}
        </div>
      </div>
    </div>
  )
}

function StrukturOrganisasiPage({ isActive }) {
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [uploadingField, setUploadingField] = useState(null)
  const [form, setForm] = useState(DEFAULT_DATA)

  const pageTitle = useMemo(() => 'Struktur Organisasi', [])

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
        setForm({ ...DEFAULT_DATA, ...withoutHeroFields(parsed) })
      } else {
        // Jika konten bukan JSON (mis. HTML), tetap gunakan default agar admin bisa mulai dari template.
        setForm(DEFAULT_DATA)
      }
      if (notifyOnSuccess) {
        setSuccessTone('ok')
        setSuccess('Struktur organisasi berhasil dimuat dari server.')
      }
    } catch (err) {
      if (err?.response?.status === 404) {
        setForm(DEFAULT_DATA)
        if (notifyOnSuccess) {
          setSuccessTone('info')
          setSuccess(
            'Belum ada halaman tersimpan di server. Formulir memakai template default — isi lalu simpan.',
          )
        }
      } else {
        console.error('Gagal memuat struktur organisasi', err)
        setError(formatAdminApiError(err, 'Memuat data'))
      }
    } finally {
      setLoading(false)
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

    if (!String(form.kadesName || '').trim()) {
      setError('Nama Kepala Desa wajib diisi.')
      scrollToTop()
      return
    }
    if (!String(form.sekdesName || '').trim()) {
      setError('Nama Sekretaris Desa wajib diisi.')
      scrollToTop()
      return
    }

    const ok = window.confirm('Simpan perubahan Struktur Organisasi?')
    if (!ok) return

    setLoading(true)
    try {
      await api.put(`/pages/${PAGE_SLUG}`, {
        title: pageTitle,
        content: JSON.stringify(withoutHeroFields(form), null, 2),
      })
      setIsEditing(false)
      scrollToTop()
      await load()
      setSuccessTone('ok')
      setSuccess('Struktur organisasi berhasil disimpan ke server.')
    } catch (err) {
      console.error('Gagal menyimpan struktur organisasi', err)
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
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola Struktur Organisasi</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Ubah nama jabatan/pejabat pada halaman publik Struktur Organisasi.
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
            <h4 className="font-bold text-slate-900">Pimpinan</h4>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">BPD</label>
                <input
                  value={form.bpdName}
                  onChange={(e) => setForm((p) => ({ ...p, bpdName: e.target.value }))}
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="BPD"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kepala Desa</label>
                <input
                  value={form.kadesName}
                  onChange={(e) => setForm((p) => ({ ...p, kadesName: e.target.value }))}
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama Kepala Desa"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Sekretaris Desa</label>
                <input
                  value={form.sekdesName}
                  onChange={(e) => setForm((p) => ({ ...p, sekdesName: e.target.value }))}
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama Sekretaris Desa"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <PhotoPickField
                label="Foto BPD (opsional)"
                field="bpdPhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
              <PhotoPickField
                label="Foto Kepala Desa (opsional)"
                field="kadesPhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
              <PhotoPickField
                label="Foto Sekretaris Desa (opsional)"
                field="sekdesPhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
            </div>
          </div>
        </section>

        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">KAUR</h4>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kaur Perencanaan</label>
                <input
                  value={form.kaurPerencanaanName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, kaurPerencanaanName: e.target.value }))
                  }
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kaur Keuangan</label>
                <input
                  value={form.kaurKeuanganName}
                  onChange={(e) => setForm((p) => ({ ...p, kaurKeuanganName: e.target.value }))}
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kaur TU &amp; Umum</label>
                <input
                  value={form.kaurTuUmumName}
                  onChange={(e) => setForm((p) => ({ ...p, kaurTuUmumName: e.target.value }))}
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <PhotoPickField
                label="Foto Kaur Perencanaan (opsional)"
                field="kaurPerencanaanPhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
              <PhotoPickField
                label="Foto Kaur Keuangan (opsional)"
                field="kaurKeuanganPhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
              <PhotoPickField
                label="Foto Kaur TU & Umum (opsional)"
                field="kaurTuUmumPhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
            </div>
          </div>
        </section>

        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">KASI</h4>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kasi Pemerintahan</label>
                <input
                  value={form.kasiPemerintahanName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, kasiPemerintahanName: e.target.value }))
                  }
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kasi Kesejahteraan</label>
                <input
                  value={form.kasiKesejahteraanName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, kasiKesejahteraanName: e.target.value }))
                  }
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kasi Pelayanan</label>
                <input
                  value={form.kasiPelayananName}
                  onChange={(e) => setForm((p) => ({ ...p, kasiPelayananName: e.target.value }))}
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <PhotoPickField
                label="Foto Kasi Pemerintahan (opsional)"
                field="kasiPemerintahanPhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
              <PhotoPickField
                label="Foto Kasi Kesejahteraan (opsional)"
                field="kasiKesejahteraanPhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
              <PhotoPickField
                label="Foto Kasi Pelayanan (opsional)"
                field="kasiPelayananPhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
            </div>
          </div>
        </section>

        <section className="border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900">Kepala Dusun</h4>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kepala Dusun I</label>
                <input
                  value={form.kadus1Name}
                  onChange={(e) => setForm((p) => ({ ...p, kadus1Name: e.target.value }))}
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama / Dusun"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kepala Dusun II</label>
                <input
                  value={form.kadus2Name}
                  onChange={(e) => setForm((p) => ({ ...p, kadus2Name: e.target.value }))}
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama / Dusun"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Kepala Dusun III</label>
                <input
                  value={form.kadus3Name}
                  onChange={(e) => setForm((p) => ({ ...p, kadus3Name: e.target.value }))}
                  disabled={!isEditing}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Nama / Dusun"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <PhotoPickField
                label="Foto Kadus I (opsional)"
                field="kadus1PhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
              <PhotoPickField
                label="Foto Kadus II (opsional)"
                field="kadus2PhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
              <PhotoPickField
                label="Foto Kadus III (opsional)"
                field="kadus3PhotoUrl"
                form={form}
                setForm={setForm}
                isEditing={isEditing}
                uploadingField={uploadingField}
                setUploadingField={setUploadingField}
              />
            </div>
          </div>
        </section>

        {isEditing && (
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
              {loading ? 'Menyimpan...' : 'Simpan Struktur'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default StrukturOrganisasiPage



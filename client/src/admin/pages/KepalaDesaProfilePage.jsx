import { useEffect, useState } from 'react'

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

async function uploadPhoto(file) {
  const fd = new FormData()
  fd.append('photo', file)
  const res = await api.post('/uploads/desa-profile', fd, { timeout: 120000 })
  const url = res.data?.url
  if (!url) throw new Error('URL foto tidak tersedia')
  return url
}

function KepalaDesaProfilePage({ isActive }) {
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({
    nama: '',
    periode: '',
    sambutan_html: '',
    foto_url: '',
    tempat_lahir: '',
    tanggal_lahir: '',
    pendidikan_terakhir: '',
    motto: '',
  })

  async function loadData(notifyOnSuccess = false) {
    setLoading(true)
    setError('')
    if (notifyOnSuccess) setSuccess('')
    try {
      const res = await api.get('/kepala-desa-profile')
      const p = res.data?.profile || {}
      setForm({
        nama: p.nama || '',
        periode: p.periode || '',
        sambutan_html: p.sambutan_html || '',
        foto_url: p.foto_url || '',
        tempat_lahir: p.tempat_lahir || '',
        tanggal_lahir: p.tanggal_lahir || '',
        pendidikan_terakhir: p.pendidikan_terakhir || '',
        motto: p.motto || '',
      })
      if (notifyOnSuccess) setSuccess('Data profil kepala desa berhasil dimuat.')
    } catch (err) {
      if (err?.response?.status === 404) {
        setForm({
          nama: '',
          periode: '',
          sambutan_html: '',
          foto_url: '',
          tempat_lahir: '',
          tanggal_lahir: '',
          pendidikan_terakhir: '',
          motto: '',
        })
        if (notifyOnSuccess) setSuccess('Belum ada data di server. Silakan isi lalu simpan.')
      } else {
        setError(formatAdminApiError(err, 'Memuat data profil kepala desa'))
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
    loadData(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  async function handleUpload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('File foto harus berupa gambar.')
      return
    }
    setUploading(true)
    setError('')
    setSuccess('')
    try {
      const url = await uploadPhoto(file)
      setForm((p) => ({ ...p, foto_url: url }))
      setSuccess('Foto kepala desa berhasil diunggah.')
    } catch (err) {
      setError(err?.response?.data?.message || 'Gagal upload foto kepala desa.')
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!isEditing) return
    if (!form.nama.trim() || !form.periode.trim() || !form.sambutan_html.trim()) {
      setError('Nama, periode, dan sambutan wajib diisi.')
      return
    }
    setLoading(true)
    try {
      await api.put('/kepala-desa-profile', form)
      setIsEditing(false)
      await loadData(false)
      setSuccess('Profil kepala desa berhasil disimpan.')
    } catch (err) {
      setError(formatAdminApiError(err, 'Menyimpan profil kepala desa'))
    } finally {
      setLoading(false)
    }
  }

  const imagePreview = mediaSrc(form.foto_url)

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola Profil Kepala Desa</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Data ini tampil pada menu publik profil kepala desa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={loading}
            className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60 flex-1 sm:flex-none"
          >
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
          {!isEditing ? (
            <button
              type="button"
              onClick={() => {
                setError('')
                setSuccess('')
                setIsEditing(true)
              }}
              className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 flex-1 sm:flex-none"
            >
              Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsEditing(false)
                setError('')
                setSuccess('')
                loadData(false)
              }}
              className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 flex-1 sm:flex-none"
            >
              Batal
            </button>
          )}
        </div>
      </div>

      <AdminErrorBanner message={error} />
      <AdminSuccessBanner message={success} />

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Nama Kepala Desa</label>
              <input
                value={form.nama}
                onChange={(e) => setForm((p) => ({ ...p, nama: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50"
                placeholder="Nama lengkap"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Periode Jabatan</label>
              <input
                value={form.periode}
                onChange={(e) => setForm((p) => ({ ...p, periode: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50"
                placeholder="Contoh: 2020 - 2026"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Tempat Lahir</label>
              <input
                value={form.tempat_lahir}
                onChange={(e) => setForm((p) => ({ ...p, tempat_lahir: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Tanggal Lahir</label>
              <input
                value={form.tanggal_lahir}
                onChange={(e) => setForm((p) => ({ ...p, tanggal_lahir: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50"
                placeholder="Contoh: 12 Mei 1980"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Pendidikan Terakhir</label>
              <input
                value={form.pendidikan_terakhir}
                onChange={(e) => setForm((p) => ({ ...p, pendidikan_terakhir: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Motto</label>
              <input
                value={form.motto}
                onChange={(e) => setForm((p) => ({ ...p, motto: e.target.value }))}
                disabled={!isEditing}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
          </div>
        </section>

        <section className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
          <label className="text-sm font-semibold text-slate-700">Sambutan (HTML sederhana)</label>
          <textarea
            rows={8}
            value={form.sambutan_html}
            onChange={(e) => setForm((p) => ({ ...p, sambutan_html: e.target.value }))}
            disabled={!isEditing}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono disabled:bg-slate-50"
            placeholder="<p>Assalamu'alaikum...</p>"
          />
        </section>

        <section className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
          <label className="text-sm font-semibold text-slate-700">Foto Kepala Desa (opsional)</label>
          <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
            <div className="w-28 h-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center">
              {imagePreview ? (
                <img src={imagePreview} alt="Preview kepala desa" className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-slate-400 text-4xl">image</span>
              )}
            </div>
            <div className="space-y-2">
              <input
                type="file"
                accept="image/*"
                onChange={handleUpload}
                disabled={!isEditing || uploading}
                className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
              />
              {form.foto_url ? (
                <button
                  type="button"
                  disabled={!isEditing}
                  onClick={() => setForm((p) => ({ ...p, foto_url: '' }))}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-60"
                >
                  Hapus foto
                </button>
              ) : null}
              {uploading ? <p className="text-xs text-slate-500">Mengunggah foto...</p> : null}
            </div>
          </div>
        </section>

        {isEditing ? (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
            >
              {loading ? 'Menyimpan...' : 'Simpan Profil Kepala Desa'}
            </button>
          </div>
        ) : null}
      </form>
    </div>
  )
}

export default KepalaDesaProfilePage

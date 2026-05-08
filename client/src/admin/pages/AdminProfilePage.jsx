import { useEffect, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { getUser, setAuth } from '../../services/auth.js'
import { fetchProfile, saveProfile } from '../../services/profile.js'
import api from '../../services/api.js'

function toAbsoluteUploadUrl(url) {
  const raw = String(url || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  if (!raw.startsWith('/')) return raw
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  const origin = base.replace(/\/api\/?$/, '')
  return `${origin}${raw}`
}

function firstValidationMessage(err) {
  const issues = err?.response?.data?.issues
  if (!Array.isArray(issues) || issues.length === 0) return ''
  const first = issues[0]
  const path = Array.isArray(first?.path) ? first.path.join('.') : ''
  const message = first?.message || ''
  return path ? `${path}: ${message}` : message
}

function AdminProfilePage() {
  const user = getUser()

  const [form, setForm] = useState({
    nik: user?.nik || '',
    kk: '',
    nama: user?.nama || '',
    tempatLahir: '',
    tanggalLahir: '',
    jenisKelamin: '',
    agama: '',
    statusPerkawinan: '',
    pekerjaan: '',
    alamat: '',
    rt: '',
    rw: '',
    dusun: '',
    hp: '',
    email: '',
    fotoProfil: user?.foto_profil || '',
  })
  const [initialForm, setInitialForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formErrors, setFormErrors] = useState({})

  useEffect(() => {
    async function loadProfile() {
      try {
        const profileRes = await fetchProfile().catch(() => ({}))
        const profile = profileRes && typeof profileRes === 'object' ? profileRes : {}
        const currentUser = getUser()
        const nextForm = {
          nik: currentUser?.nik || user?.nik || '',
          kk: profile.kk || '',
          nama: profile.nama || currentUser?.nama || user?.nama || '',
          tempatLahir: profile.tempatLahir || '',
          tanggalLahir: profile.tanggalLahir || '',
          jenisKelamin: profile.jenisKelamin || '',
          agama: profile.agama || '',
          statusPerkawinan: profile.statusPerkawinan || '',
          pekerjaan: profile.pekerjaan || '',
          alamat: profile.alamat || '',
          rt: profile.rt || '',
          rw: profile.rw || '',
          dusun: profile.dusun || '',
          hp: profile.hp || '',
          email: profile.email || '',
          fotoProfil: profile.fotoProfil || currentUser?.foto_profil || '',
        }
        setForm(nextForm)
        setInitialForm(nextForm)
        setAuth(null, { ...(currentUser || {}), foto_profil: currentUser?.foto_profil || '' })
      } catch (err) {
        console.error('Gagal memuat profil admin', err)
        setError('Gagal memuat profil admin.')
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  useEffect(() => {
    if (!error) return undefined
    const t = window.setTimeout(() => setError(''), 3000)
    return () => window.clearTimeout(t)
  }, [error])

  useEffect(() => {
    if (!success) return undefined
    const t = window.setTimeout(() => setSuccess(''), 3000)
    return () => window.clearTimeout(t)
  }, [success])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFormErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const validateForm = () => {
    const nextErrors = {}
    const required = [
      'kk',
      'tempatLahir',
      'tanggalLahir',
      'jenisKelamin',
      'agama',
      'statusPerkawinan',
      'pekerjaan',
      'alamat',
      'rt',
      'rw',
      'dusun',
    ]
    required.forEach((key) => {
      if (!String(form[key] || '').trim()) nextErrors[key] = 'Wajib diisi.'
    })
    if (!form.nama || form.nama.trim().length < 3) {
      nextErrors.nama = 'Nama minimal 3 karakter.'
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Format email tidak valid.'
    }
    if (form.hp && !/^\d{10,15}$/.test(String(form.hp).replace(/\D/g, ''))) {
      nextErrors.hp = 'Nomor HP harus 10-15 digit angka.'
    }
    setFormErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isEditing) return
    setError('')
    setSuccess('')
    if (!validateForm()) return
    try {
      const data = await saveProfile(form)
      const msg = data?._message || ''
      const nextAfterSave = { ...form, ...data }
      setForm(nextAfterSave)
      setInitialForm(nextAfterSave)
      setIsEditing(false)
      setSuccess(msg || 'Profil admin berhasil disimpan.')

      try {
        const fresh = await fetchProfile()
        const nextFresh = { ...nextAfterSave, ...fresh }
        setForm(nextFresh)
        setInitialForm(nextFresh)
      } catch {
        setSuccess((prev) =>
          prev ? `${prev}\nData terbaru belum tersinkron otomatis, silakan muat ulang nanti.` : prev,
        )
      }
    } catch (err) {
      console.error('Gagal menyimpan profil admin', err)
      const issueMsg = firstValidationMessage(err)
      setError(issueMsg || err?.response?.data?.message || 'Terjadi kesalahan saat menyimpan profil admin.')
    }
  }

  const handleUploadFotoProfil = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!(file.type || '').startsWith('image/')) {
      setError('File harus berupa gambar (JPG/PNG/WebP).')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran file maksimal 2 MB.')
      return
    }
    setError('')
    setSuccess('')
    setUploadingPhoto(true)
    try {
      const fd = new FormData()
      fd.append('photo', file)
      const res = await api.post('/uploads/user-profile', fd)
      const url = res?.data?.url || ''
      if (!url) throw new Error('URL foto tidak tersedia')
      setForm((prev) => ({ ...prev, fotoProfil: url }))
      setInitialForm((prev) => (prev ? { ...prev, fotoProfil: url } : prev))
      setAuth(null, { ...(getUser() || {}), foto_profil: url })
      setSuccess('Foto profil admin berhasil diunggah.')
    } catch (err) {
      setError(err?.response?.data?.message || 'Gagal upload foto profil admin. Coba lagi nanti.')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const cancelEdit = () => {
    if (initialForm) setForm(initialForm)
    setIsEditing(false)
    setFormErrors({})
    setError('')
  }

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">Profil Admin</h2>
          <p className="text-sm text-slate-500">
            Kelola data identitas admin untuk kebutuhan dashboard dan akun.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsEditing((prev) => !prev)}
          className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap ${
            isEditing
              ? 'bg-amber-200 text-amber-900 hover:bg-amber-300'
              : 'bg-amber-400 text-amber-950 hover:bg-amber-500'
          }`}
          disabled={loading}
        >
          {isEditing ? 'Selesai Edit' : 'Edit Profil'}
        </button>
      </div>
      <div className="mb-4 space-y-3">
        <AdminErrorBanner message={error} />
        <AdminSuccessBanner message={success} />
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500">
          Memuat data profil admin...
        </div>
      ) : (
        <>
          <div className="mb-6 p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-4">
            <div className="w-20 h-20 rounded-full overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
              {form.fotoProfil ? (
                <img
                  src={toAbsoluteUploadUrl(form.fotoProfil)}
                  alt="Foto profil admin"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="material-symbols-outlined text-slate-400 text-3xl">person</span>
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-800">Foto Profil Admin</p>
              <p className="text-xs text-slate-500 mt-1">Format JPG/PNG/WebP, maksimal 2MB.</p>
            </div>
            <label
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                isEditing
                  ? 'bg-primary text-white cursor-pointer hover:bg-primary/90'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              {uploadingPhoto ? 'Mengunggah...' : 'Upload Foto'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadFotoProfil}
                disabled={!isEditing || uploadingPhoto}
              />
            </label>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">NIK</label>
                <input
                  type="text"
                  name="nik"
                  value={form.nik}
                  readOnly
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-500 cursor-not-allowed"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Nama Lengkap</label>
                <input
                  type="text"
                  name="nama"
                  value={form.nama}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                />
                {formErrors.nama ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.nama}</p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Nomor KK</label>
                <input
                  type="text"
                  name="kk"
                  value={form.kk}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                />
                {formErrors.kk ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.kk}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Nomor HP</label>
                <input
                  type="tel"
                  name="hp"
                  value={form.hp}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                />
                {formErrors.hp ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.hp}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                />
                {formErrors.email ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.email}</p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Tempat Lahir</label>
                <input
                  type="text"
                  name="tempatLahir"
                  value={form.tempatLahir}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                />
                {formErrors.tempatLahir ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.tempatLahir}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Tanggal Lahir</label>
                <input
                  type="date"
                  name="tanggalLahir"
                  value={form.tanggalLahir}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                />
                {formErrors.tanggalLahir ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.tanggalLahir}</p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Jenis Kelamin</label>
                <select
                  name="jenisKelamin"
                  value={form.jenisKelamin}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary bg-white'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <option value="">Pilih jenis kelamin</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
                {formErrors.jenisKelamin ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.jenisKelamin}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Agama</label>
                <select
                  name="agama"
                  value={form.agama}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary bg-white'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <option value="">Pilih agama</option>
                  <option value="Islam">Islam</option>
                  <option value="Kristen">Kristen</option>
                  <option value="Katolik">Katolik</option>
                  <option value="Hindu">Hindu</option>
                  <option value="Buddha">Buddha</option>
                  <option value="Konghucu">Konghucu</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
                {formErrors.agama ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.agama}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Status Perkawinan</label>
              <select
                name="statusPerkawinan"
                value={form.statusPerkawinan}
                onChange={handleChange}
                disabled={!isEditing}
                className={`w-full border rounded-lg px-3 py-2 text-sm ${
                  isEditing
                    ? 'border-slate-200 focus:ring-primary focus:border-primary bg-white'
                    : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                }`}
              >
                <option value="">Pilih status perkawinan</option>
                <option value="Belum Kawin">Belum Kawin</option>
                <option value="Kawin">Kawin</option>
                <option value="Cerai Hidup">Cerai Hidup</option>
                <option value="Cerai Mati">Cerai Mati</option>
              </select>
              {formErrors.statusPerkawinan ? (
                <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.statusPerkawinan}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Pekerjaan</label>
              <input
                type="text"
                name="pekerjaan"
                value={form.pekerjaan}
                onChange={handleChange}
                disabled={!isEditing}
                className={`w-full border rounded-lg px-3 py-2 text-sm ${
                  isEditing
                    ? 'border-slate-200 focus:ring-primary focus:border-primary'
                    : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                }`}
              />
              {formErrors.pekerjaan ? (
                <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.pekerjaan}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Alamat Lengkap</label>
              <textarea
                name="alamat"
                rows={3}
                value={form.alamat}
                onChange={handleChange}
                disabled={!isEditing}
                className={`w-full border rounded-lg px-3 py-2 text-sm ${
                  isEditing
                    ? 'border-slate-200 focus:ring-primary focus:border-primary'
                    : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                }`}
              />
              {formErrors.alamat ? (
                <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.alamat}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">RT</label>
                <input
                  type="text"
                  name="rt"
                  value={form.rt}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                />
                {formErrors.rt ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.rt}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">RW</label>
                <input
                  type="text"
                  name="rw"
                  value={form.rw}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                />
                {formErrors.rw ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.rw}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Dusun</label>
                <input
                  type="text"
                  name="dusun"
                  value={form.dusun}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${
                    isEditing
                      ? 'border-slate-200 focus:ring-primary focus:border-primary'
                      : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'
                  }`}
                />
                {formErrors.dusun ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.dusun}</p>
                ) : null}
              </div>
            </div>

            {isEditing && (
              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal Edit
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 shadow-md shadow-primary/20 transition-all"
                >
                  Simpan Profil
                </button>
              </div>
            )}
          </form>
        </>
      )}
    </section>
  )
}

export default AdminProfilePage

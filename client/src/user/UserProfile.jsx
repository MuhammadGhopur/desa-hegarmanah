import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getUser, setAuth } from '../services/auth.js'
import { fetchProfile, saveProfile } from '../services/profile.js'
import api from '../services/api.js'

function toAbsoluteUploadUrl(url) {
  const raw = String(url || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  if (!raw.startsWith('/')) return raw
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  const origin = base.replace(/\/api\/?$/, '')
  return `${origin}${raw}`
}

function UserProfile() {
  const user = getUser()
  const navigate = useNavigate()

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

  const [pwd, setPwd] = useState({
    current: '',
    next: '',
    confirm: '',
  })
  const [pwdVisible, setPwdVisible] = useState({
    current: false,
    next: false,
    confirm: false,
  })
  const [pwdSubmitting, setPwdSubmitting] = useState(false)
  const [pwdSuccess, setPwdSuccess] = useState('')
  const [pwdError, setPwdError] = useState('')
  const [pwdModalOpen, setPwdModalOpen] = useState(false)

  function openPwdModal() {
    setPwdModalOpen(true)
    setPwdError('')
    setPwdSuccess('')
  }

  function closePwdModal() {
    setPwdModalOpen(false)
    setPwd({ current: '', next: '', confirm: '' })
    setPwdVisible({ current: false, next: false, confirm: false })
    setPwdError('')
    setPwdSuccess('')
  }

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
        console.error('Gagal memuat profil', err)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!isEditing) return
    saveProfile(form)
      .then((data) => {
        const msg = data?._message || ''
        alert(msg || 'Profil berhasil disimpan.')
        setIsEditing(false)
        return fetchProfile()
      })
      .then((p) => {
        const next = { ...form, ...p }
        setForm(next)
        setInitialForm(next)
        sessionStorage.setItem('profile_complete_notice', '1')
        navigate('/pengajuan-surat', { replace: true })
      })
      .catch((err) => {
        console.error('Gagal menyimpan profil', err)
        alert(err?.response?.data?.message || 'Terjadi kesalahan saat menyimpan profil. Coba lagi nanti.')
      })
  }

  const handleUploadFotoProfil = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!(file.type || '').startsWith('image/')) {
      alert('File harus berupa gambar (JPG/PNG/WebP).')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran file maksimal 2 MB.')
      return
    }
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
      alert('Foto profil berhasil diunggah.')
    } catch (err) {
      alert(
        err?.response?.data?.message ||
        'Gagal upload foto profil. Pastikan server backend berjalan lalu coba lagi.',
      )
    } finally {
      setUploadingPhoto(false)
    }
  }

  const cancelEdit = () => {
    if (initialForm) setForm(initialForm)
    setIsEditing(false)
  }

  const handlePwdChange = (e) => {
    const { name, value } = e.target
    setPwd((p) => ({ ...p, [name]: value }))
    setPwdSuccess('')
    setPwdError('')
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    setPwdSuccess('')
    setPwdError('')

    const cur = pwd.current.trim()
    const nxt = pwd.next.trim()
    const cfm = pwd.confirm.trim()

    if (!cur) {
      setPwdError('Password saat ini wajib diisi.')
      return
    }
    if (nxt.length < 8) {
      setPwdError('Password baru minimal 8 karakter.')
      return
    }
    if (nxt !== cfm) {
      setPwdError('Konfirmasi password baru tidak sama.')
      return
    }

    setPwdSubmitting(true)
    try {
      await api.post('/auth/change-password', {
        current_password: cur,
        new_password: nxt,
      })
      setPwd({ current: '', next: '', confirm: '' })
      setPwdSuccess('Password berhasil diubah. Gunakan password baru saat login berikutnya.')
      setPwdVisible({ current: false, next: false, confirm: false })
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        'Gagal mengubah password. Silakan coba lagi.'
      setPwdError(msg)
    } finally {
      setPwdSubmitting(false)
    }
  }

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Header sederhana seperti halaman pengajuan surat */}
      <header className="sticky top-0 z-10 w-full bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 mr-1"
              >
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
              <div className="p-2 bg-primary rounded-lg text-white">
                <span className="material-symbols-outlined block text-2xl">
                  person
                </span>
              </div>
              <div>
                <h1 className="text-lg font-bold leading-tight tracking-tight">
                  Profil Saya
                </h1>
                <p className="text-xs text-slate-500 font-medium">
                  Lengkapi dan perbarui data kependudukan Anda.
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 text-sm text-slate-500">
            Memuat data profil...
          </div>
        ) : (
        <>
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">
                Data Identitas Warga
              </h2>
              <p className="text-sm text-slate-500">
                Data ini akan digunakan untuk proses pengajuan surat dan layanan
                administrasi lainnya.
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
            >
              {isEditing ? 'Selesai Edit' : 'Edit Profil'}
            </button>
          </div>

          <div className="mb-6 p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-4">
            <div className="w-20 h-20 rounded-full overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
              {form.fotoProfil ? (
                <img src={toAbsoluteUploadUrl(form.fotoProfil)} alt="Foto profil" className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-slate-400 text-3xl">person</span>
              )}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-800">Foto Profil</p>
              <p className="text-xs text-slate-500 mt-1">Format JPG/PNG/WebP, maksimal 2MB.</p>
            </div>
            <label className={`px-4 py-2 rounded-lg text-sm font-semibold ${isEditing ? 'bg-primary text-white cursor-pointer hover:bg-primary/90' : 'bg-slate-200 text-slate-500 cursor-not-allowed'}`}>
              {uploadingPhoto ? 'Mengunggah...' : 'Upload Foto'}
              <input type="file" accept="image/*" className="hidden" onChange={handleUploadFotoProfil} disabled={!isEditing || uploadingPhoto} />
            </label>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* NIK & KK */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  NIK (Nomor Induk Kependudukan)
                </label>
                <input
                  type="text"
                  name="nik"
                  value={form.nik}
                  readOnly
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-500 cursor-not-allowed"
                />
                <p className="text-[11px] text-slate-400">
                  NIK diambil dari data akun dan tidak dapat diubah.
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Nomor KK
                </label>
                <input
                  type="text"
                  name="kk"
                  value={form.kk}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Masukkan nomor Kartu Keluarga"
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                />
              </div>
            </div>

            {/* Nama & Lahir */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  name="nama"
                  value={form.nama}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Masukkan nama lengkap sesuai KTP"
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Tempat Lahir
                </label>
                <input
                  type="text"
                  name="tempatLahir"
                  value={form.tempatLahir}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Contoh: Bandung"
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  name="tanggalLahir"
                  value={form.tanggalLahir}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Jenis Kelamin
                </label>
                <select
                  name="jenisKelamin"
                  value={form.jenisKelamin}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary bg-white' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                >
                  <option value="">Pilih jenis kelamin</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
            </div>

            {/* Agama & Status Perkawinan */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Agama
                </label>
                <select
                  name="agama"
                  value={form.agama}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary bg-white' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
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
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Status Perkawinan
                </label>
                <select
                  name="statusPerkawinan"
                  value={form.statusPerkawinan}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary bg-white' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                >
                  <option value="">Pilih status perkawinan</option>
                  <option value="Belum Kawin">Belum Kawin</option>
                  <option value="Kawin">Kawin</option>
                  <option value="Cerai Hidup">Cerai Hidup</option>
                  <option value="Cerai Mati">Cerai Mati</option>
                </select>
              </div>
            </div>

            {/* Pekerjaan */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Pekerjaan
              </label>
              <input
                type="text"
                name="pekerjaan"
                value={form.pekerjaan}
                onChange={handleChange}
                disabled={!isEditing}
                placeholder="Contoh: Karyawan Swasta, Pelajar, Wiraswasta"
                className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
              />
            </div>

            {/* Alamat */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Alamat Lengkap
              </label>
              <textarea
                name="alamat"
                rows={3}
                value={form.alamat}
                onChange={handleChange}
                disabled={!isEditing}
                placeholder="Contoh: Jl. Raya Hegarmanah No. 12"
                className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
              />
            </div>

            {/* RT/RW & Dusun */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  RT
                </label>
                <input
                  type="text"
                  name="rt"
                  value={form.rt}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Contoh: 01"
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  RW
                </label>
                <input
                  type="text"
                  name="rw"
                  value={form.rw}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Contoh: 05"
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Dusun
                </label>
                <input
                  type="text"
                  name="dusun"
                  value={form.dusun}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Contoh: Dusun I"
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                />
              </div>
            </div>

            {/* Kontak */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Nomor HP Aktif
                </label>
                <input
                  type="tel"
                  name="hp"
                  value={form.hp}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Contoh: 0812xxxxxxx"
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Email (opsional)
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="Contoh: nama@email.com"
                  className={`w-full border rounded-lg px-3 py-2 text-sm ${isEditing ? 'border-slate-200 focus:ring-primary focus:border-primary' : 'border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed'}`}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Kembali
              </button>
              {isEditing && (
                <>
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
                </>
              )}
            </div>
          </form>
        </section>

        <section className="mt-8 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4 min-w-0">
              <div className="p-2.5 bg-primary/10 rounded-xl text-primary shrink-0">
                <span className="material-symbols-outlined text-2xl">lock_reset</span>
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-slate-900">Keamanan akun</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Ganti password login portal Anda kapan saja (minimal 8 karakter).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openPwdModal}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border-2 border-primary text-primary text-sm font-bold hover:bg-primary/5 transition-colors"
            >
              <span className="material-symbols-outlined text-xl">key</span>
              Ubah password
            </button>
          </div>

          <div className="mt-5 p-4 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-800 flex items-center gap-2">
              <span className="material-symbols-outlined text-lg text-amber-600">help</span>
              Lupa password?
            </p>
            <p className="mt-2">
              Reset password secara mandiri tidak tersedia. Silakan{' '}
              <span className="font-semibold text-slate-800">hubungi admin desa</span> untuk
              bantuan pengaturan ulang kata sandi.
            </p>
          </div>
        </section>
        </>
        )}
      </main>

      {pwdModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => !pwdSubmitting && closePwdModal()}
            aria-hidden="true"
          />
          <div className="relative bg-white w-full max-w-[480px] rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[min(92vh,640px)] flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">
                  Keamanan akun
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  Ubah password
                </h3>
              </div>
              <button
                type="button"
                disabled={pwdSubmitting}
                onClick={closePwdModal}
                className="p-2 rounded-xl hover:bg-slate-50 text-slate-500 disabled:opacity-50"
                aria-label="Tutup"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form
              className="p-6 space-y-4 overflow-y-auto flex-1 min-h-0"
              onSubmit={handleChangePassword}
            >
              <div className="p-3 rounded-xl border border-amber-100 bg-amber-50/70 text-xs text-amber-900 leading-relaxed">
                <span className="font-semibold">Lupa password?</span> Hubungi admin desa — reset
                tidak bisa dilakukan dari sini.
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Password saat ini
                </label>
                <div className="relative">
                  <input
                    type={pwdVisible.current ? 'text' : 'password'}
                    name="current"
                    autoComplete="current-password"
                    value={pwd.current}
                    onChange={handlePwdChange}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 pr-11 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Password yang dipakai sekarang"
                  />
                  <button
                    type="button"
                    aria-label={
                      pwdVisible.current ? 'Sembunyikan password' : 'Tampilkan password'
                    }
                    onClick={() =>
                      setPwdVisible((v) => ({ ...v, current: !v.current }))
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-slate-100"
                  >
                    <span className="material-symbols-outlined text-xl">
                      {pwdVisible.current ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Password baru
                </label>
                <div className="relative">
                  <input
                    type={pwdVisible.next ? 'text' : 'password'}
                    name="next"
                    autoComplete="new-password"
                    value={pwd.next}
                    onChange={handlePwdChange}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 pr-11 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Minimal 8 karakter"
                  />
                  <button
                    type="button"
                    aria-label={pwdVisible.next ? 'Sembunyikan password' : 'Tampilkan password'}
                    onClick={() =>
                      setPwdVisible((v) => ({ ...v, next: !v.next }))
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-slate-100"
                  >
                    <span className="material-symbols-outlined text-xl">
                      {pwdVisible.next ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Konfirmasi password baru
                </label>
                <div className="relative">
                  <input
                    type={pwdVisible.confirm ? 'text' : 'password'}
                    name="confirm"
                    autoComplete="new-password"
                    value={pwd.confirm}
                    onChange={handlePwdChange}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 pr-11 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Ulangi password baru"
                  />
                  <button
                    type="button"
                    aria-label={
                      pwdVisible.confirm ? 'Sembunyikan password' : 'Tampilkan password'
                    }
                    onClick={() =>
                      setPwdVisible((v) => ({ ...v, confirm: !v.confirm }))
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-slate-100"
                  >
                    <span className="material-symbols-outlined text-xl">
                      {pwdVisible.confirm ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {pwdError ? (
                <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 px-4 py-3 rounded-xl">
                  {pwdError}
                </div>
              ) : null}
              {pwdSuccess ? (
                <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 px-4 py-3 rounded-xl">
                  {pwdSuccess}
                </div>
              ) : null}

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={pwdSubmitting}
                  onClick={closePwdModal}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                >
                  {pwdSuccess ? 'Tutup' : 'Batal'}
                </button>
                {!pwdSuccess ? (
                  <button
                    type="submit"
                    disabled={pwdSubmitting}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 shadow-md shadow-primary/20 disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-lg">save</span>
                    {pwdSubmitting ? 'Menyimpan...' : 'Simpan password baru'}
                  </button>
                ) : null}
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default UserProfile



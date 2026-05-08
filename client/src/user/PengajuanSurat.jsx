import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { clearAuth, getUser } from '../services/auth.js'
import { fetchProfile, isProfileCompleteData } from '../services/profile.js'
import api from '../services/api.js'

/** Peta tertanam — Kantor Desa Hegarmanah (sama dengan beranda) */
const KANTOR_DESA_MAP_EMBED =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3958.5!2d107.5967764!3d-7.4699662!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e662121c64373fb%3A0x8fa8ca0a9ed374d2!2sKantor%20Desa%20Hegarmanah!5e0!3m2!1sid!2sid!4v1!5m2!1sid!2sid'

const JENIS_SKU = 'Surat Keterangan Usaha (SKU)'
const JENIS_LAHIR = 'Surat Keterangan Lahir'
const JENIS_MATI = 'Surat Keterangan Kematian'

const EMPTY_LAHIR = {
  lahir_hari: '',
  lahir_tanggal: '',
  lahir_di: '',
  lahir_nama_anak: '',
  lahir_jenis_kelamin_anak: '',
  lahir_nama_ibu: '',
  lahir_umur_ibu: '',
  lahir_pekerjaan_ibu: '',
  lahir_alamat: '',
  lahir_nama_ayah: '',
  lahir_umur_ayah: '',
  lahir_pekerjaan_ayah: '',
}

const EMPTY_MATI = {
  mati_nama_jenazah: '',
  mati_tempat_lahir: '',
  mati_tanggal_lahir: '',
  mati_jenis_kelamin: '',
  mati_pekerjaan: '',
  mati_alamat_jenazah: '',
  mati_agama: '',
  mati_hari_kematian: '',
  mati_tanggal_kematian: '',
  mati_jam_kematian: '',
  mati_sebab: '',
  mati_tempat_kematian: '',
}

function toAbsoluteUploadUrl(url) {
  const raw = String(url || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  if (!raw.startsWith('/')) return raw
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  const origin = base.replace(/\/api\/?$/, '')
  return `${origin}${raw}`
}

function PengajuanSurat() {
  const user = getUser()
  const nama = user?.nama || 'Warga'
  const nik = user?.nik || '-'
  const fotoProfilUrl = toAbsoluteUploadUrl(user?.foto_profil || '')
  const navigate = useNavigate()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const profileMenuRef = useRef(null)
  const [profileCompleted, setProfileCompleted] = useState(false)
  const [showProfileCompleteNotice, setShowProfileCompleteNotice] = useState(false)
  const [verificationStatus, setVerificationStatus] = useState(
    user?.verification_status || 'unverified',
  )
  const [verificationReason, setVerificationReason] = useState(
    user?.verification_reason || '',
  )
  const [form, setForm] = useState({
    jenis_surat: '',
    keperluan: '',
    jenis_usaha: '',
    lama_usaha: '',
    ...EMPTY_LAHIR,
    ...EMPTY_MATI,
  })
  const [dokumenFile, setDokumenFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [riwayat, setRiwayat] = useState([])
  const [riwayatPage, setRiwayatPage] = useState(1)
  const [revisiOpen, setRevisiOpen] = useState(false)
  const [revisiItem, setRevisiItem] = useState(null)
  const [revisiForm, setRevisiForm] = useState({
    jenis_surat: '',
    keperluan: '',
    jenis_usaha: '',
    lama_usaha: '',
    ...EMPTY_LAHIR,
    ...EMPTY_MATI,
  })
  const [revisiSubmitting, setRevisiSubmitting] = useState(false)
  const [revisiError, setRevisiError] = useState('')

  useEffect(() => {
    fetchProfile()
      .then((profile) => {
        const completed = isProfileCompleteData(profile)
        setProfileCompleted(completed)
        if (completed && sessionStorage.getItem('profile_complete_notice') === '1') {
          setShowProfileCompleteNotice(true)
          sessionStorage.removeItem('profile_complete_notice')
          window.setTimeout(() => {
            setShowProfileCompleteNotice(false)
          }, 6000)
        }
      })
      .catch(() => {
        setProfileCompleted(false)
      })
    api
      .get('/auth/me')
      .then((res) => {
        const st = res?.data?.user?.verification_status || 'unverified'
        const rs = res?.data?.user?.verification_reason || ''
        setVerificationStatus(st)
        setVerificationReason(rs)
      })
      .catch(() => {})
    loadRiwayat()
  }, [])

  async function loadRiwayat() {
    try {
      const res = await api.get('/surat/me')
      setRiwayat(res.data.surat || [])
    } catch (err) {
      console.error('Gagal memuat riwayat surat', err)
    }
  }

  const RIWAYAT_PAGE_SIZE = 10
  const riwayatTotalPages = useMemo(() => {
    const n = Array.isArray(riwayat) ? riwayat.length : 0
    return Math.max(1, Math.ceil(n / RIWAYAT_PAGE_SIZE) || 1)
  }, [riwayat])

  useEffect(() => {
    if (riwayatPage > riwayatTotalPages) setRiwayatPage(riwayatTotalPages)
  }, [riwayatPage, riwayatTotalPages])

  const riwayatPageItems = useMemo(() => {
    const list = Array.isArray(riwayat) ? riwayat : []
    const page = Math.min(Math.max(1, riwayatPage), riwayatTotalPages)
    const start = (page - 1) * RIWAYAT_PAGE_SIZE
    return list.slice(start, start + RIWAYAT_PAGE_SIZE)
  }, [riwayat, riwayatPage, riwayatTotalPages])

  function validateDokumenFile(file) {
    if (!file) return
    if (!(file.type || '').startsWith('image/') && file.type !== 'application/pdf') {
      throw new Error('File harus berupa gambar atau PDF.')
    }
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('Ukuran file maksimal 2 MB.')
    }
  }

  function openRevisiModal(item) {
    setRevisiError('')
    setRevisiItem(item)
    setRevisiForm({
      jenis_surat: item?.jenis_surat || '',
      keperluan: item?.keperluan || '',
      jenis_usaha: item?.jenis_usaha || '',
      lama_usaha: item?.lama_usaha || '',
      lahir_hari: item?.lahir_hari || '',
      lahir_tanggal: item?.lahir_tanggal
        ? String(item.lahir_tanggal).slice(0, 10)
        : '',
      lahir_di: item?.lahir_di || '',
      lahir_nama_anak: item?.lahir_nama_anak || '',
      lahir_jenis_kelamin_anak: item?.lahir_jenis_kelamin_anak || '',
      lahir_nama_ibu: item?.lahir_nama_ibu || '',
      lahir_umur_ibu: item?.lahir_umur_ibu || '',
      lahir_pekerjaan_ibu: item?.lahir_pekerjaan_ibu || '',
      lahir_alamat: item?.lahir_alamat || '',
      lahir_nama_ayah: item?.lahir_nama_ayah || '',
      lahir_umur_ayah: item?.lahir_umur_ayah || '',
      lahir_pekerjaan_ayah: item?.lahir_pekerjaan_ayah || '',
      mati_nama_jenazah: item?.mati_nama_jenazah || '',
      mati_tempat_lahir: item?.mati_tempat_lahir || '',
      mati_tanggal_lahir: item?.mati_tanggal_lahir
        ? String(item.mati_tanggal_lahir).slice(0, 10)
        : '',
      mati_jenis_kelamin: item?.mati_jenis_kelamin || '',
      mati_pekerjaan: item?.mati_pekerjaan || '',
      mati_alamat_jenazah: item?.mati_alamat_jenazah || '',
      mati_agama: item?.mati_agama || '',
      mati_hari_kematian: item?.mati_hari_kematian || '',
      mati_tanggal_kematian: item?.mati_tanggal_kematian
        ? String(item.mati_tanggal_kematian).slice(0, 10)
        : '',
      mati_jam_kematian: item?.mati_jam_kematian || '',
      mati_sebab: item?.mati_sebab || '',
      mati_tempat_kematian: item?.mati_tempat_kematian || '',
    })
    setRevisiOpen(true)
  }

  async function submitRevisi() {
    if (!revisiItem?.id) return
    setRevisiError('')

    if (!revisiForm.jenis_surat || !revisiForm.keperluan.trim()) {
      setRevisiError('Jenis surat dan keperluan wajib diisi.')
      return
    }
    if (revisiForm.jenis_surat === JENIS_SKU) {
      if (revisiForm.jenis_usaha.trim().length < 2) {
        setRevisiError('Jenis usaha wajib diisi (minimal 2 karakter).')
        return
      }
      if (!revisiForm.lama_usaha.trim()) {
        setRevisiError('Lama usaha wajib diisi.')
        return
      }
    }
    if (revisiForm.jenis_surat === JENIS_LAHIR) {
      const req = [
        ['lahir_hari', 'Hari'],
        ['lahir_tanggal', 'Tanggal lahir anak'],
        ['lahir_di', 'Tempat lahir (di)'],
        ['lahir_nama_anak', 'Nama anak'],
        ['lahir_jenis_kelamin_anak', 'Jenis kelamin anak'],
        ['lahir_nama_ibu', 'Nama ibu'],
        ['lahir_umur_ibu', 'Umur ibu'],
        ['lahir_pekerjaan_ibu', 'Pekerjaan ibu'],
        ['lahir_alamat', 'Alamat'],
        ['lahir_nama_ayah', 'Nama ayah'],
        ['lahir_umur_ayah', 'Umur ayah'],
        ['lahir_pekerjaan_ayah', 'Pekerjaan ayah'],
      ]
      for (const [k, label] of req) {
        if (!String(revisiForm[k] || '').trim()) {
          setRevisiError(`${label} wajib diisi.`)
          return
        }
      }
      const jkRev = String(revisiForm.lahir_jenis_kelamin_anak || '').trim()
      if (jkRev !== 'Laki-laki' && jkRev !== 'Perempuan') {
        setRevisiError('Jenis kelamin anak harus Laki-laki atau Perempuan.')
        return
      }
    }
    if (revisiForm.jenis_surat === JENIS_MATI) {
      const reqM = [
        ['mati_nama_jenazah', 'Nama jenazah'],
        ['mati_tempat_lahir', 'Tempat lahir jenazah'],
        ['mati_tanggal_lahir', 'Tanggal lahir jenazah'],
        ['mati_jenis_kelamin', 'Jenis kelamin jenazah'],
        ['mati_alamat_jenazah', 'Alamat jenazah'],
        ['mati_agama', 'Agama jenazah'],
        ['mati_hari_kematian', 'Hari kematian'],
        ['mati_tanggal_kematian', 'Tanggal kematian'],
        ['mati_jam_kematian', 'Jam kematian'],
        ['mati_sebab', 'Sebab kematian'],
        ['mati_tempat_kematian', 'Tempat kematian'],
      ]
      for (const [k, label] of reqM) {
        if (!String(revisiForm[k] || '').trim()) {
          setRevisiError(`${label} wajib diisi.`)
          return
        }
      }
      const jkJ = String(revisiForm.mati_jenis_kelamin || '').trim()
      if (jkJ !== 'Laki-laki' && jkJ !== 'Perempuan') {
        setRevisiError('Jenis kelamin jenazah harus Laki-laki atau Perempuan.')
        return
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(revisiForm.mati_tanggal_lahir)) {
        setRevisiError('Tanggal lahir jenazah tidak valid.')
        return
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(revisiForm.mati_tanggal_kematian)) {
        setRevisiError('Tanggal kematian tidak valid.')
        return
      }
    }

    setRevisiSubmitting(true)
    try {
      await api.put(`/surat/${revisiItem.id}/revisi`, {
        jenis_surat: revisiForm.jenis_surat,
        keperluan: revisiForm.keperluan,
        ...(revisiForm.jenis_surat === JENIS_SKU
          ? {
              jenis_usaha: revisiForm.jenis_usaha.trim(),
              lama_usaha: revisiForm.lama_usaha.trim(),
            }
          : {}),
        ...(revisiForm.jenis_surat === JENIS_LAHIR
          ? {
              lahir_hari: revisiForm.lahir_hari.trim(),
              lahir_tanggal: revisiForm.lahir_tanggal,
              lahir_di: revisiForm.lahir_di.trim(),
              lahir_nama_anak: revisiForm.lahir_nama_anak.trim(),
              lahir_jenis_kelamin_anak: revisiForm.lahir_jenis_kelamin_anak.trim(),
              lahir_nama_ibu: revisiForm.lahir_nama_ibu.trim(),
              lahir_umur_ibu: revisiForm.lahir_umur_ibu.trim(),
              lahir_pekerjaan_ibu: revisiForm.lahir_pekerjaan_ibu.trim(),
              lahir_alamat: revisiForm.lahir_alamat.trim(),
              lahir_nama_ayah: revisiForm.lahir_nama_ayah.trim(),
              lahir_umur_ayah: revisiForm.lahir_umur_ayah.trim(),
              lahir_pekerjaan_ayah: revisiForm.lahir_pekerjaan_ayah.trim(),
            }
          : {}),
        ...(revisiForm.jenis_surat === JENIS_MATI
          ? {
              mati_nama_jenazah: revisiForm.mati_nama_jenazah.trim(),
              mati_tempat_lahir: revisiForm.mati_tempat_lahir.trim(),
              mati_tanggal_lahir: revisiForm.mati_tanggal_lahir,
              mati_jenis_kelamin: revisiForm.mati_jenis_kelamin.trim(),
              mati_pekerjaan: revisiForm.mati_pekerjaan.trim(),
              mati_alamat_jenazah: revisiForm.mati_alamat_jenazah.trim(),
              mati_agama: revisiForm.mati_agama.trim(),
              mati_hari_kematian: revisiForm.mati_hari_kematian.trim(),
              mati_tanggal_kematian: revisiForm.mati_tanggal_kematian,
              mati_jam_kematian: revisiForm.mati_jam_kematian.trim(),
              mati_sebab: revisiForm.mati_sebab.trim(),
              mati_tempat_kematian: revisiForm.mati_tempat_kematian.trim(),
            }
          : {}),
      })
      setRevisiOpen(false)
      setRevisiItem(null)
      await loadRiwayat()
      setRiwayatPage(1)
      setSuccess('Revisi berhasil dikirim. Menunggu verifikasi admin.')
    } catch (err) {
      console.error('Gagal mengirim revisi', err)
      setRevisiError(
        err?.response?.data?.message || 'Gagal mengirim revisi. Silakan coba lagi.',
      )
    } finally {
      setRevisiSubmitting(false)
    }
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => {
      const next = { ...prev, [name]: value }
      if (name === 'jenis_surat') {
        if (value !== JENIS_SKU) {
          next.jenis_usaha = ''
          next.lama_usaha = ''
        }
        if (value !== JENIS_LAHIR) {
          Object.assign(next, EMPTY_LAHIR)
        }
        if (value !== JENIS_MATI) {
          Object.assign(next, EMPTY_MATI)
        }
      }
      return next
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!profileCompleted) return
    setError('')
    setSuccess('')

    if (!form.jenis_surat || !form.keperluan.trim()) {
      setError('Jenis surat dan keperluan wajib diisi.')
      return
    }
    if (form.keperluan.trim().length < 10) {
      setError('Keperluan minimal 10 karakter.')
      return
    }
    if (form.jenis_surat === JENIS_SKU) {
      if (form.jenis_usaha.trim().length < 2) {
        setError('Jenis usaha wajib diisi (minimal 2 karakter).')
        return
      }
      if (!form.lama_usaha.trim()) {
        setError('Lama usaha wajib diisi.')
        return
      }
    }
    if (form.jenis_surat === JENIS_LAHIR) {
      const req = [
        ['lahir_hari', 'Hari kelahiran'],
        ['lahir_tanggal', 'Tanggal lahir anak'],
        ['lahir_di', 'Tempat lahir (di)'],
        ['lahir_nama_anak', 'Nama anak'],
        ['lahir_jenis_kelamin_anak', 'Jenis kelamin anak'],
        ['lahir_nama_ibu', 'Nama ibu'],
        ['lahir_umur_ibu', 'Umur ibu'],
        ['lahir_pekerjaan_ibu', 'Pekerjaan ibu'],
        ['lahir_alamat', 'Alamat'],
        ['lahir_nama_ayah', 'Nama ayah (istri dari)'],
        ['lahir_umur_ayah', 'Umur ayah'],
        ['lahir_pekerjaan_ayah', 'Pekerjaan ayah'],
      ]
      for (const [k, label] of req) {
        if (!String(form[k] || '').trim()) {
          setError(`${label} wajib diisi.`)
          return
        }
      }
      const jk = String(form.lahir_jenis_kelamin_anak || '').trim()
      if (jk !== 'Laki-laki' && jk !== 'Perempuan') {
        setError('Jenis kelamin anak harus Laki-laki atau Perempuan.')
        return
      }
    }
    if (form.jenis_surat === JENIS_MATI) {
      const reqM = [
        ['mati_nama_jenazah', 'Nama jenazah'],
        ['mati_tempat_lahir', 'Tempat lahir jenazah'],
        ['mati_tanggal_lahir', 'Tanggal lahir jenazah'],
        ['mati_jenis_kelamin', 'Jenis kelamin jenazah'],
        ['mati_alamat_jenazah', 'Alamat jenazah'],
        ['mati_agama', 'Agama jenazah'],
        ['mati_hari_kematian', 'Hari kematian'],
        ['mati_tanggal_kematian', 'Tanggal kematian'],
        ['mati_jam_kematian', 'Jam kematian'],
        ['mati_sebab', 'Sebab kematian'],
        ['mati_tempat_kematian', 'Tempat kematian'],
      ]
      for (const [k, label] of reqM) {
        if (!String(form[k] || '').trim()) {
          setError(`${label} wajib diisi.`)
          return
        }
      }
      const jkJ = String(form.mati_jenis_kelamin || '').trim()
      if (jkJ !== 'Laki-laki' && jkJ !== 'Perempuan') {
        setError('Jenis kelamin jenazah harus Laki-laki atau Perempuan.')
        return
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.mati_tanggal_lahir)) {
        setError('Tanggal lahir jenazah tidak valid.')
        return
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.mati_tanggal_kematian)) {
        setError('Tanggal kematian tidak valid.')
        return
      }
    }
    if (!dokumenFile) {
      setError('Dokumen (KTP atau KK) wajib dipilih untuk verifikasi pengajuan.')
      return
    }

    setSubmitting(true)
    try {
      validateDokumenFile(dokumenFile)
      const fd = new FormData()
      fd.append('jenis_surat', form.jenis_surat)
      fd.append('keperluan', form.keperluan)
      if (form.jenis_surat === JENIS_SKU) {
        fd.append('jenis_usaha', form.jenis_usaha.trim())
        fd.append('lama_usaha', form.lama_usaha.trim())
      }
      if (form.jenis_surat === JENIS_LAHIR) {
        fd.append('lahir_hari', form.lahir_hari.trim())
        fd.append('lahir_tanggal', form.lahir_tanggal)
        fd.append('lahir_di', form.lahir_di.trim())
        fd.append('lahir_nama_anak', form.lahir_nama_anak.trim())
        fd.append('lahir_jenis_kelamin_anak', form.lahir_jenis_kelamin_anak.trim())
        fd.append('lahir_nama_ibu', form.lahir_nama_ibu.trim())
        fd.append('lahir_umur_ibu', form.lahir_umur_ibu.trim())
        fd.append('lahir_pekerjaan_ibu', form.lahir_pekerjaan_ibu.trim())
        fd.append('lahir_alamat', form.lahir_alamat.trim())
        fd.append('lahir_nama_ayah', form.lahir_nama_ayah.trim())
        fd.append('lahir_umur_ayah', form.lahir_umur_ayah.trim())
        fd.append('lahir_pekerjaan_ayah', form.lahir_pekerjaan_ayah.trim())
      }
      if (form.jenis_surat === JENIS_MATI) {
        fd.append('mati_nama_jenazah', form.mati_nama_jenazah.trim())
        fd.append('mati_tempat_lahir', form.mati_tempat_lahir.trim())
        fd.append('mati_tanggal_lahir', form.mati_tanggal_lahir)
        fd.append('mati_jenis_kelamin', form.mati_jenis_kelamin.trim())
        fd.append('mati_pekerjaan', form.mati_pekerjaan.trim())
        fd.append('mati_alamat_jenazah', form.mati_alamat_jenazah.trim())
        fd.append('mati_agama', form.mati_agama.trim())
        fd.append('mati_hari_kematian', form.mati_hari_kematian.trim())
        fd.append('mati_tanggal_kematian', form.mati_tanggal_kematian)
        fd.append('mati_jam_kematian', form.mati_jam_kematian.trim())
        fd.append('mati_sebab', form.mati_sebab.trim())
        fd.append('mati_tempat_kematian', form.mati_tempat_kematian.trim())
      }
      fd.append('dokumen', dokumenFile)
      await api.post('/surat', fd, { timeout: 120000 })
      setSuccess('Pengajuan surat berhasil dikirim.')
      setForm({
        jenis_surat: '',
        keperluan: '',
        jenis_usaha: '',
        lama_usaha: '',
        ...EMPTY_LAHIR,
        ...EMPTY_MATI,
      })
      setDokumenFile(null)
      await loadRiwayat()
      setRiwayatPage(1)
    } catch (err) {
      console.error('Gagal mengajukan surat', err)
      setError(
        err?.response?.data?.message ||
          'Gagal mengajukan surat. Silakan coba lagi.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setIsMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handleLogout = () => {
    api.post('/auth/logout').catch(() => {})
      .finally(() => {
        clearAuth()
        setIsMenuOpen(false)
        navigate('/login')
      })
  }

  const goToProfile = () => {
    setIsMenuOpen(false)
    navigate('/user/profile')
  }

  /** Diproses: masih dalam alur (belum disetujui/ditolak). Selesai: disetujui & terbit. */
  const statsPengajuan = useMemo(() => {
    const list = Array.isArray(riwayat) ? riwayat : []
    const diprosesStatuses = new Set([
      'menunggu_verifikasi',
      'menunggu_approval',
      'revisi',
    ])
    let diproses = 0
    let selesai = 0
    for (const row of list) {
      const st = row?.status
      if (st === 'disetujui') selesai += 1
      else if (diprosesStatuses.has(st)) diproses += 1
    }
    return {
      total: list.length,
      diproses,
      selesai,
    }
  }, [riwayat])

  return (
    <div className="bg-slate-50 text-slate-900 min-h-screen">
      {/* Dashboard Header (khusus area user) */}
      <header className="sticky top-0 z-10 w-full bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary rounded-lg text-white">
                <span className="material-symbols-outlined block text-2xl">
                  account_balance
                </span>
              </div>
              <div>
                <h1 className="text-lg font-bold leading-tight tracking-tight">
                  Portal Layanan Desa
                </h1>
                <p className="text-xs text-slate-500 font-medium">
                  Hegarmanah Online
                </p>
              </div>
            </div>

            

            <div className="flex items-center gap-4">
              <button
                type="button"
                className="p-2 text-slate-400 hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined">notifications</span>
              </button>
              <div className="h-8 w-px bg-slate-200" />
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen((prev) => !prev)}
                  className="flex items-center gap-3 pl-2 rounded-full hover:bg-slate-50 px-2 py-1 transition-colors"
                >
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-bold">{nama}</p>
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary uppercase">
                      Warga
                    </span>
                  </div>
                  <div className="h-10 w-10 rounded-full border-2 border-primary/20 overflow-hidden bg-slate-200">
                    {fotoProfilUrl ? (
                      <img src={fotoProfilUrl} alt="Foto profil" className="w-full h-full object-cover" />
                    ) : null}
                  </div>
                  <span className="material-symbols-outlined text-slate-400">
                    expand_more
                  </span>
                </button>

                {isMenuOpen && (
                  <div className="absolute right-0 mt-3 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-20">
                    <button
                      type="button"
                      onClick={goToProfile}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base text-slate-500">
                        account_circle
                      </span>
                      <span>Profil Saya</span>
                    </button>
                    <div className="my-1 h-px bg-slate-100" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base">
                        logout
                      </span>
                      <span>Keluar</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Alert lengkapi profil jika belum lengkap */}
          {verificationStatus !== 'verified' && (
            <div className="lg:col-span-3">
              <div
                className={`mb-4 rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center gap-3 ${
                  verificationStatus === 'rejected'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-xl">
                    {verificationStatus === 'rejected' ? 'block' : 'warning'}
                  </span>
                  <p className="text-sm font-semibold">
                    {verificationStatus === 'pending_verification'
                      ? 'Akun Anda sedang menunggu verifikasi admin.'
                      : verificationStatus === 'rejected'
                        ? 'Akun Anda ditolak verifikasi.'
                        : 'Akun Anda belum diverifikasi.'}
                  </p>
                </div>
                <p className="text-xs sm:ml-1 flex-1">
                  {verificationStatus === 'pending_verification'
                    ? 'Silakan tunggu persetujuan admin desa. Anda belum dapat memproses pengajuan surat sebelum akun terverifikasi.'
                    : verificationStatus === 'rejected'
                      ? `Silakan perbarui data profil Anda lalu hubungi admin desa. ${
                          verificationReason ? `Alasan: ${verificationReason}` : ''
                        }`
                      : 'Lengkapi data profil Anda, lalu tunggu verifikasi admin desa sebelum mengajukan surat.'}
                </p>
              </div>
            </div>
          )}

          {!profileCompleted && (
            <div className="lg:col-span-3">
              <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-xl text-amber-500">
                    warning
                  </span>
                  <p className="text-sm font-semibold">
                    Data profil Anda belum lengkap.
                  </p>
                </div>
                <p className="text-xs text-amber-800 sm:ml-1 flex-1">
                  Mohon lengkapi data profil terlebih dahulu sebelum mengajukan
                  surat. Data yang lengkap memudahkan proses verifikasi dan
                  pencetakan dokumen.
                </p>
                <button
                  type="button"
                  onClick={goToProfile}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition-colors"
                >
                  Lengkapi Profil
                </button>
              </div>
            </div>
          )}
          {profileCompleted && showProfileCompleteNotice && (
            <div className="lg:col-span-3">
              <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-xl text-emerald-600">
                    check_circle
                  </span>
                  <p className="text-sm font-semibold">
                    Data profil Anda sudah lengkap.
                  </p>
                </div>
                <p className="text-xs text-emerald-800 sm:ml-1 flex-1">
                  Anda bisa mengajukan surat sekarang. Foto profil bersifat opsional
                  dan tidak mempengaruhi kelengkapan profil.
                </p>
              </div>
            </div>
          )}

          {/* Welcome + Summary */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Selamat Datang, {nama}! 👋
                </h2>
                <p className="text-slate-500 mt-1">
                  Kelola permohonan surat administrasi kependudukan Anda dengan
                  mudah.
                </p>
              </div>
              <div className="flex flex-wrap gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 min-w-[140px]">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Total Pengajuan
                  </p>
                  <p className="text-3xl font-bold text-primary mt-1 tabular-nums">
                    {statsPengajuan.total}
                  </p>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 min-w-[140px]">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Diproses
                  </p>
                  <p className="text-3xl font-bold text-primary mt-1 tabular-nums">
                    {statsPengajuan.diproses}
                  </p>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 min-w-[140px]">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Selesai
                  </p>
                  <p className="text-3xl font-bold text-primary mt-1 tabular-nums">
                    {statsPengajuan.selesai}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Left: Form + History */}
          <div className="lg:col-span-2 space-y-8">
            {/* Formulir Pengajuan */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">
                  edit_document
                </span>
                <h3 className="text-lg font-bold">Formulir Pengajuan Surat</h3>
              </div>
              <form className="p-6 space-y-6" onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">
                      Nomor Induk Kependudukan (NIK)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={nik}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed text-sm px-3 py-2"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={nama}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed text-sm px-3 py-2"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">
                    Pilih Jenis Surat
                  </label>
                  <select
                    name="jenis_surat"
                    value={form.jenis_surat}
                    onChange={handleChange}
                    className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 focus:ring-primary focus:border-primary bg-white"
                  >
                    <option value="">Pilih layanan surat...</option>
                    <option value={JENIS_MATI}>Surat Keterangan Kematian</option>
                    <option value="Surat Keterangan Domisili">
                      Surat Keterangan Domisili
                    </option>
                    <option value="Surat Keterangan Usaha (SKU)">
                      Surat Keterangan Usaha (SKU)
                    </option>
                    <option value="Surat Keterangan Tidak Mampu (SKTM)">
                      Surat Keterangan Tidak Mampu (SKTM)
                    </option>
                    <option value="Surat Keterangan Belum Menikah">
                      Surat Keterangan Belum Menikah
                    </option>                 
                    <option value="Surat Keterangan Miskin">
                      Surat Keterangan Miskin
                    </option>
                    <option value="Surat Keterangan Lahir">
                      Surat Keterangan Lahir
                    </option>
                    <option value="Surat Pengantar Keterangan Baik">
                      Surat Pengantar Keterangan Baik
                    </option>
                    
                  </select>
                </div>

                {form.jenis_surat === JENIS_SKU ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 rounded-xl border border-amber-100 bg-amber-50/50 space-y-0">
                    <div className="space-y-2 md:col-span-2">
                      <p className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                        Data usaha (SKU)
                      </p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">
                        Jenis usaha <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        name="jenis_usaha"
                        value={form.jenis_usaha}
                        onChange={handleChange}
                        placeholder="Contoh: Warung sembako, bengkel motor, …"
                        className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 focus:ring-primary focus:border-primary bg-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">
                        Lama usaha <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        name="lama_usaha"
                        value={form.lama_usaha}
                        onChange={handleChange}
                        placeholder="Contoh: 3 tahun, sejak 2020, …"
                        className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 focus:ring-primary focus:border-primary bg-white"
                      />
                    </div>
                  </div>
                ) : null}

                {form.jenis_surat === JENIS_LAHIR ? (
                  <div className="p-4 rounded-xl border border-sky-200 bg-sky-50/60 space-y-4">
                    <p className="text-xs font-bold text-sky-900 uppercase tracking-wide">
                      Data kelahiran (wajib untuk Surat Keterangan Lahir)
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Hari <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="lahir_hari"
                          value={form.lahir_hari}
                          onChange={handleChange}
                          placeholder="Contoh: Senin"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Tanggal lahir anak <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="date"
                          name="lahir_tanggal"
                          value={form.lahir_tanggal}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Di (tempat lahir) <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="lahir_di"
                          value={form.lahir_di}
                          onChange={handleChange}
                          placeholder="Rumah sakit / desa / alamat singkat"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Nama anak <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="lahir_nama_anak"
                          value={form.lahir_nama_anak}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Jenis kelamin anak <span className="text-rose-600">*</span>
                        </label>
                        <select
                          name="lahir_jenis_kelamin_anak"
                          value={form.lahir_jenis_kelamin_anak}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        >
                          <option value="">Pilih jenis kelamin</option>
                          <option value="Laki-laki">Laki-laki</option>
                          <option value="Perempuan">Perempuan</option>
                        </select>
                      </div>
                      <div className="space-y-2 md:col-span-2 border-t border-sky-100 pt-3">
                        <p className="text-[11px] font-bold text-slate-600">Data ibu</p>
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Nama ibu <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="lahir_nama_ibu"
                          value={form.lahir_nama_ibu}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Umur ibu <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="lahir_umur_ibu"
                          value={form.lahir_umur_ibu}
                          onChange={handleChange}
                          placeholder="Contoh: 28 tahun"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Pekerjaan ibu <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="lahir_pekerjaan_ibu"
                          value={form.lahir_pekerjaan_ibu}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Alamat <span className="text-rose-600">*</span>
                        </label>
                        <textarea
                          name="lahir_alamat"
                          rows={2}
                          value={form.lahir_alamat}
                          onChange={handleChange}
                          placeholder="Alamat orang tua / tempat tinggal"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2 border-t border-sky-100 pt-3">
                        <p className="text-[11px] font-bold text-slate-600">
                          Ayah (istri dari …)
                        </p>
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Nama ayah <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="lahir_nama_ayah"
                          value={form.lahir_nama_ayah}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Umur ayah <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="lahir_umur_ayah"
                          value={form.lahir_umur_ayah}
                          onChange={handleChange}
                          placeholder="Contoh: 32 tahun"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Pekerjaan ayah <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="lahir_pekerjaan_ayah"
                          value={form.lahir_pekerjaan_ayah}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                {form.jenis_surat === JENIS_MATI ? (
                  <div className="p-4 rounded-xl border border-violet-200 bg-violet-50/60 space-y-4">
                    <p className="text-xs font-bold text-violet-900 uppercase tracking-wide">
                      Data Surat Keterangan Kematian
                    </p>
                    <p className="text-[11px] text-violet-800 bg-white/80 border border-violet-100 rounded-lg px-3 py-2">
                      <span className="font-semibold">Yang menerangkan kematian</span> pada surat yang
                      diterbitkan adalah{' '}
                      <span className="font-bold">{nama}</span> (sesuai akun Anda yang mengajukan).
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600">
                      Identitas jenazah
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Nama jenazah <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="mati_nama_jenazah"
                          value={form.mati_nama_jenazah}
                          onChange={handleChange}
                          placeholder="Contoh: SUDONO"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Tempat lahir <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="mati_tempat_lahir"
                          value={form.mati_tempat_lahir}
                          onChange={handleChange}
                          placeholder="Contoh: Surabaya"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Tanggal lahir <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="date"
                          name="mati_tanggal_lahir"
                          value={form.mati_tanggal_lahir}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Jenis kelamin jenazah <span className="text-rose-600">*</span>
                        </label>
                        <select
                          name="mati_jenis_kelamin"
                          value={form.mati_jenis_kelamin}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        >
                          <option value="">Pilih</option>
                          <option value="Laki-laki">Laki-laki</option>
                          <option value="Perempuan">Perempuan</option>
                        </select>
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Pekerjaan (boleh dikosongkan)
                        </label>
                        <input
                          name="mati_pekerjaan"
                          value={form.mati_pekerjaan}
                          onChange={handleChange}
                          placeholder="Contoh: — atau petani, wiraswasta"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Alamat rumah jenazah <span className="text-rose-600">*</span>
                        </label>
                        <textarea
                          name="mati_alamat_jenazah"
                          rows={2}
                          value={form.mati_alamat_jenazah}
                          onChange={handleChange}
                          placeholder="Contoh: Desa Brambang RT. 002 RW. 004 Kecamatan Gondangwetan"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Agama <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="mati_agama"
                          value={form.mati_agama}
                          onChange={handleChange}
                          placeholder="Contoh: Islam"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-600 pt-2 border-t border-violet-100">
                      Keterangan meninggal dunia
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Hari <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="mati_hari_kematian"
                          value={form.mati_hari_kematian}
                          onChange={handleChange}
                          placeholder="Contoh: Jumat"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Tanggal meninggal <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="date"
                          name="mati_tanggal_kematian"
                          value={form.mati_tanggal_kematian}
                          onChange={handleChange}
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Jam <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="mati_jam_kematian"
                          value={form.mati_jam_kematian}
                          onChange={handleChange}
                          placeholder="Contoh: 08.35 WIB"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Sebab kematian <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="mati_sebab"
                          value={form.mati_sebab}
                          onChange={handleChange}
                          placeholder="Contoh: Sakit"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-semibold text-slate-700">
                          Tempat kematian <span className="text-rose-600">*</span>
                        </label>
                        <input
                          name="mati_tempat_kematian"
                          value={form.mati_tempat_kematian}
                          onChange={handleChange}
                          placeholder="Contoh: Pemakaman Umum Desa Brambang"
                          className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">
                    Keperluan Pengajuan
                  </label>
                  <textarea
                    name="keperluan"
                    rows={3}
                    value={form.keperluan}
                    onChange={handleChange}
                    className="w-full border border-slate-200 rounded-lg text-sm px-3 py-2 focus:ring-primary focus:border-primary bg-white"
                    placeholder="Contoh: Untuk persyaratan mendaftar beasiswa pendidikan..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Dokumen Pendukung (KTP/KK)
                  </label>
                  <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2">
                    <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                      Dokumen Identitas (KTP atau KK)
                    </p>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      disabled={!profileCompleted || submitting}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        e.target.value = ''
                        if (!file) return
                        setError('')
                        setSuccess('')
                        try {
                          validateDokumenFile(file)
                          setDokumenFile(file)
                        } catch (err) {
                          setDokumenFile(null)
                          setError(err?.message || 'File tidak valid.')
                        }
                      }}
                      className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
                    />
                    {dokumenFile ? (
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-semibold text-slate-700 truncate max-w-[280px]">
                          {dokumenFile.name}
                        </span>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => setDokumenFile(null)}
                          className="font-bold text-rose-600 hover:underline disabled:opacity-60"
                        >
                          Hapus
                        </button>
                      </div>
                    ) : null}
                    <p className="text-[11px] text-slate-500">
                      Format: JPG/PNG/WebP atau PDF (maks 2MB). File baru akan diunggah saat Anda klik "Ajukan Surat Sekarang".
                    </p>
                  </div>
                </div>

                <div className="pt-4 space-y-3">
                  {error && (
                    <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 px-4 py-3 rounded-lg">
                      {error}
                    </div>
                  )}
                  {success && (
                    <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 px-4 py-3 rounded-lg">
                      {success}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={!profileCompleted || submitting}
                    className={`w-full bg-primary text-white font-bold py-3 px-6 rounded-lg shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 ${
                      profileCompleted
                        ? 'hover:bg-primary/90'
                        : 'opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <span className="material-symbols-outlined text-xl">
                      send
                    </span>
                    {profileCompleted
                      ? submitting
                        ? 'Mengirim...'
                        : 'Ajukan Surat Sekarang'
                      : 'Lengkapi Profil Terlebih Dahulu'}
                  </button>
                </div>
              </form>
            </section>

            {/* Riwayat Pengajuan */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">
                    history
                  </span>
                  <h3 className="text-lg font-bold">Riwayat Pengajuan Terbaru</h3>
                </div>
                <button className="text-primary text-sm font-bold hover:underline">
                  Lihat Semua
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        No
                      </th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Nomor Pengajuan
                      </th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Jenis Surat
                      </th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Tanggal
                      </th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {riwayat.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-6 py-6 text-center text-sm text-slate-500"
                        >
                          Belum ada pengajuan surat.
                        </td>
                      </tr>
                    ) : (
                      riwayatPageItems.map((item, index) => (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-6 py-4 text-sm font-medium">
                            {(Math.min(riwayatPage, riwayatTotalPages) - 1) *
                              RIWAYAT_PAGE_SIZE +
                              index +
                              1}
                          </td>
                          <td className="px-6 py-4 text-sm font-mono">
                            {item.nomor_pengajuan}
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold">
                            {item.jenis_surat}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-500">
                            {new Date(item.created_at).toLocaleDateString(
                              'id-ID',
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {item.status === 'menunggu_verifikasi' && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-yellow-500 mr-1.5" />
                                Diajukan (Menunggu Verifikasi Admin)
                              </span>
                            )}
                            {item.status === 'menunggu_approval' && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-blue-500 mr-1.5" />
                                Diproses Admin
                              </span>
                            )}
                            {item.status === 'disetujui' && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-green-500 mr-1.5" />
                                Disetujui & Terbit
                              </span>
                            )}
                            {item.status === 'ditolak' && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 mr-1.5" />
                                Ditolak
                              </span>
                            )}
                            {item.status === 'ditolak' && item.catatan_admin && (
                              <div className="mt-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                                <p className="font-bold">Alasan Penolakan:</p>
                                <p className="mt-0.5 whitespace-pre-wrap">
                                  {item.catatan_admin}
                                </p>
                              </div>
                            )}
                            {item.status === 'revisi' && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mr-1.5" />
                                Perlu Revisi
                              </span>
                            )}
                            {item.status === 'revisi' && item.catatan_admin && (
                              <div className="mt-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                <p className="font-bold">Catatan Admin:</p>
                                <p className="mt-0.5 whitespace-pre-wrap">
                                  {item.catatan_admin}
                                </p>
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right space-x-2">
                            <button
                              className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors"
                              title="Detail"
                            >
                              <span className="material-symbols-outlined">
                                visibility
                              </span>
                            </button>
                            {item.status === 'revisi' && (
                              <button
                                type="button"
                                className="p-1.5 text-amber-600 hover:text-amber-700 transition-colors"
                                title="Edit & Kirim Revisi"
                                onClick={() => openRevisiModal(item)}
                              >
                                <span className="material-symbols-outlined">
                                  edit
                                </span>
                              </button>
                            )}
                            <button
                              className={`p-1.5 transition-colors ${
                                item.status === 'disetujui'
                                  ? 'text-slate-400 hover:text-primary'
                                  : 'text-slate-200 cursor-not-allowed'
                              }`}
                              title={
                                item.status === 'disetujui'
                                  ? 'Download PDF'
                                  : 'PDF tersedia setelah surat disetujui'
                              }
                              type="button"
                              onClick={async () => {
                                if (item.status !== 'disetujui') return
                                try {
                                  const res = await api.get(
                                    `/surat/${item.id}/pdf`,
                                    { responseType: 'blob' },
                                  )
                                  const blob = new Blob([res.data], {
                                    type: 'application/pdf',
                                  })
                                  const url = window.URL.createObjectURL(blob)
                                  const a = document.createElement('a')
                                  a.href = url
                                  a.download = `surat-${item.nomor_pengajuan}.pdf`
                                  document.body.appendChild(a)
                                  a.click()
                                  a.remove()
                                  window.URL.revokeObjectURL(url)
                                } catch (err) {
                                  console.error('Gagal mengunduh PDF', err)
                                  alert(
                                    'Gagal mengunduh PDF. Silakan coba lagi atau hubungi admin.',
                                  )
                                }
                              }}
                            >
                              <span className="material-symbols-outlined">
                                download
                              </span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {riwayat.length > RIWAYAT_PAGE_SIZE ? (
                <div className="px-6 py-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-xs text-slate-500 tabular-nums">
                    Menampilkan{' '}
                    {(Math.min(riwayatPage, riwayatTotalPages) - 1) * RIWAYAT_PAGE_SIZE + 1}–
                    {Math.min(
                      Math.min(riwayatPage, riwayatTotalPages) * RIWAYAT_PAGE_SIZE,
                      riwayat.length,
                    )}{' '}
                    dari {riwayat.length}
                  </p>
                  <div className="flex items-center justify-end gap-2 flex-wrap">
                    <button
                      type="button"
                      disabled={Math.min(riwayatPage, riwayatTotalPages) <= 1}
                      onClick={() => setRiwayatPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Kembali
                    </button>
                    <span className="text-xs text-slate-600 tabular-nums px-1">
                      {Math.min(riwayatPage, riwayatTotalPages)} / {riwayatTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={Math.min(riwayatPage, riwayatTotalPages) >= riwayatTotalPages}
                      onClick={() => setRiwayatPage((p) => Math.min(riwayatTotalPages, p + 1))}
                      className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Lanjut
                    </button>
                  </div>
                </div>
              ) : null}
            </section>
          </div>

          {/* Right: Info & Bantuan */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-6">
              <div className="flex items-start gap-4">
                <div className="bg-primary text-white p-2 rounded-lg">
                  <span className="material-symbols-outlined">info</span>
                </div>
                <div>
                  <h4 className="font-bold text-primary">Informasi Layanan</h4>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Waktu proses pengajuan surat standar adalah{' '}
                    <strong>1-2 hari kerja</strong>. Harap pastikan dokumen
                    pendukung yang diunggah terbaca dengan jelas.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h4 className="font-bold text-slate-900 mb-4">
                Butuh Bantuan?
              </h4>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-slate-50 rounded-full flex items-center justify-center">
                    <span className="material-symbols-outlined text-slate-500 text-xl">
                      call
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium">
                      WhatsApp Admin
                    </p>
                    <p className="text-sm font-bold">+62 812 3456 7890</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-slate-50 rounded-full flex items-center justify-center">
                    <span className="material-symbols-outlined text-slate-500 text-xl">
                      mail
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium">
                      Email Desa
                    </p>
                    <p className="text-sm font-bold">
                      pelayanan@hegarmanah.go.id
                    </p>
                  </div>
                </div>
              </div>
             
            </div>

            <div className="rounded-xl overflow-hidden shadow-sm border border-slate-200">
              <div className="relative w-full h-52 sm:h-56 bg-slate-100">
                <iframe
                  title="Peta Kantor Desa Hegarmanah — Google Maps"
                  src={KANTOR_DESA_MAP_EMBED}
                  className="absolute inset-0 z-0 w-full h-full border-0"
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              
            </div>
          </div>
        </div>
      </main>

      {/* Modal Revisi */}
      {revisiOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setRevisiOpen(false)}
            aria-hidden="true"
          />
          <div className="relative bg-white w-[min(720px,92vw)] rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">
                  Edit & Kirim Revisi
                </p>
                <h4 className="text-lg font-bold text-slate-900">
                  {revisiItem?.nomor_pengajuan || '-'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setRevisiOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-50 text-slate-500"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-6 space-y-4">
              {revisiItem?.catatan_admin && (
                <div className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                  <p className="font-bold">Catatan Admin</p>
                  <p className="mt-1 whitespace-pre-wrap">
                    {revisiItem.catatan_admin}
                  </p>
                </div>
              )}

              {revisiError && (
                <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 px-4 py-3 rounded-lg">
                  {revisiError}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Jenis Surat
                </label>
                <input
                  value={revisiForm.jenis_surat}
                  onChange={(e) =>
                    setRevisiForm((p) => ({ ...p, jenis_surat: e.target.value }))
                  }
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Keperluan
                </label>
                <textarea
                  rows={4}
                  value={revisiForm.keperluan}
                  onChange={(e) =>
                    setRevisiForm((p) => ({ ...p, keperluan: e.target.value }))
                  }
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              {revisiForm.jenis_surat === JENIS_SKU ? (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">
                      Jenis usaha
                    </label>
                    <input
                      value={revisiForm.jenis_usaha}
                      onChange={(e) =>
                        setRevisiForm((p) => ({ ...p, jenis_usaha: e.target.value }))
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">
                      Lama usaha
                    </label>
                    <input
                      value={revisiForm.lama_usaha}
                      onChange={(e) =>
                        setRevisiForm((p) => ({ ...p, lama_usaha: e.target.value }))
                      }
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                </>
              ) : null}

              {revisiForm.jenis_surat === JENIS_LAHIR ? (
                <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1 border border-sky-100 rounded-xl p-3 bg-sky-50/50">
                  <p className="text-xs font-bold text-sky-900">Data kelahiran</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    {[
                      ['lahir_hari', 'Hari'],
                      ['lahir_tanggal', 'Tanggal lahir anak', 'date'],
                      ['lahir_di', 'Di (tempat)', 'text', 'md:col-span-2'],
                      ['lahir_nama_anak', 'Nama anak', 'text', 'md:col-span-2'],
                      ['lahir_jenis_kelamin_anak', 'Jenis kelamin anak', 'select', 'md:col-span-2'],
                      ['lahir_nama_ibu', 'Nama ibu', 'text', 'md:col-span-2'],
                      ['lahir_umur_ibu', 'Umur ibu'],
                      ['lahir_pekerjaan_ibu', 'Pekerjaan ibu'],
                      ['lahir_alamat', 'Alamat', 'textarea', 'md:col-span-2'],
                      ['lahir_nama_ayah', 'Nama ayah', 'text', 'md:col-span-2'],
                      ['lahir_umur_ayah', 'Umur ayah'],
                      ['lahir_pekerjaan_ayah', 'Pekerjaan ayah'],
                    ].map((row) => {
                      const [name, label, typ = 'text', cls = ''] = row
                      const colCls = cls || ''
                      if (typ === 'textarea') {
                        return (
                          <div key={name} className={`space-y-1 ${colCls}`}>
                            <label className="text-xs font-semibold text-slate-700">{label}</label>
                            <textarea
                              rows={2}
                              value={revisiForm[name]}
                              onChange={(e) =>
                                setRevisiForm((p) => ({ ...p, [name]: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                        )
                      }
                      if (typ === 'select') {
                        return (
                          <div key={name} className={`space-y-1 ${colCls}`}>
                            <label className="text-xs font-semibold text-slate-700">{label}</label>
                            <select
                              value={revisiForm[name]}
                              onChange={(e) =>
                                setRevisiForm((p) => ({ ...p, [name]: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white"
                            >
                              <option value="">Pilih jenis kelamin</option>
                              <option value="Laki-laki">Laki-laki</option>
                              <option value="Perempuan">Perempuan</option>
                            </select>
                          </div>
                        )
                      }
                      return (
                        <div key={name} className={`space-y-1 ${colCls}`}>
                          <label className="text-xs font-semibold text-slate-700">{label}</label>
                          <input
                            type={typ === 'date' ? 'date' : 'text'}
                            value={revisiForm[name]}
                            onChange={(e) =>
                              setRevisiForm((p) => ({ ...p, [name]: e.target.value }))
                            }
                            className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                          />
                        </div>
                      )
                    })}
                  </div>
                </div>
              ) : null}

              {revisiForm.jenis_surat === JENIS_MATI ? (
                <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1 border border-violet-100 rounded-xl p-3 bg-violet-50/50">
                  <p className="text-xs font-bold text-violet-900">Data kematian</p>
                  <p className="text-[11px] text-violet-800">
                    Yang menerangkan: <span className="font-bold">{nama}</span> (pemohon)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    {[
                      ['mati_nama_jenazah', 'Nama jenazah', 'text', 'md:col-span-2'],
                      ['mati_tempat_lahir', 'Tempat lahir'],
                      ['mati_tanggal_lahir', 'Tgl lahir jenazah', 'date'],
                      ['mati_jenis_kelamin', 'Jenis kelamin', 'select', 'md:col-span-2'],
                      ['mati_pekerjaan', 'Pekerjaan (opsional)', 'text', 'md:col-span-2'],
                      ['mati_alamat_jenazah', 'Alamat jenazah', 'textarea', 'md:col-span-2'],
                      ['mati_agama', 'Agama', 'text', 'md:col-span-2'],
                      ['mati_hari_kematian', 'Hari meninggal'],
                      ['mati_tanggal_kematian', 'Tgl meninggal', 'date'],
                      ['mati_jam_kematian', 'Jam', 'text', 'md:col-span-2'],
                      ['mati_sebab', 'Sebab', 'text', 'md:col-span-2'],
                      ['mati_tempat_kematian', 'Tempat kematian', 'text', 'md:col-span-2'],
                    ].map((row) => {
                      const [name, label, typ = 'text', cls = ''] = row
                      const colCls = cls || ''
                      if (typ === 'textarea') {
                        return (
                          <div key={name} className={`space-y-1 ${colCls}`}>
                            <label className="text-xs font-semibold text-slate-700">{label}</label>
                            <textarea
                              rows={2}
                              value={revisiForm[name]}
                              onChange={(e) =>
                                setRevisiForm((p) => ({ ...p, [name]: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                            />
                          </div>
                        )
                      }
                      if (typ === 'select') {
                        return (
                          <div key={name} className={`space-y-1 ${colCls}`}>
                            <label className="text-xs font-semibold text-slate-700">{label}</label>
                            <select
                              value={revisiForm[name]}
                              onChange={(e) =>
                                setRevisiForm((p) => ({ ...p, [name]: e.target.value }))
                              }
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white"
                            >
                              <option value="">Pilih</option>
                              <option value="Laki-laki">Laki-laki</option>
                              <option value="Perempuan">Perempuan</option>
                            </select>
                          </div>
                        )
                      }
                      return (
                        <div key={name} className={`space-y-1 ${colCls}`}>
                          <label className="text-xs font-semibold text-slate-700">{label}</label>
                          <input
                            type={typ === 'date' ? 'date' : 'text'}
                            value={revisiForm[name]}
                            onChange={(e) =>
                              setRevisiForm((p) => ({ ...p, [name]: e.target.value }))
                            }
                            className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                          />
                        </div>
                      )
                    })}
                  </div>
                </div>
              ) : null}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRevisiOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={submitRevisi}
                  disabled={revisiSubmitting}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
                >
                  {revisiSubmitting ? 'Mengirim...' : 'Kirim Revisi'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PengajuanSurat

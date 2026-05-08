import { useEffect, useMemo, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from './components/AdminFeedbackBanner.jsx'
import api from '../services/api.js'
import { getUser } from '../services/auth.js'

const PER_PAGE = 10

const EMPTY_FORM = {
  nik: '',
  nama: '',
  email: '',
  no_hp: '',
  role: 'user',
  password: '',
  kk: '',
  tempat_lahir: '',
  tanggal_lahir: '',
  jenis_kelamin: '',
  agama: '',
  status_perkawinan: '',
  pekerjaan: '',
  alamat: '',
  rt: '',
  rw: '',
  dusun: '',
  hp: '',
  profil_email: '',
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

function toVerificationKtpUrl(userId) {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  const trimmed = base.replace(/\/+$/, '')
  return `${trimmed}/auth/users/${userId}/verification-ktp`
}

function isProfileComplete(user) {
  return Number(user?.profile_complete || 0) === 1
}

function ManageUsers() {
  const authUser = getUser()
  const canManageUsers = authUser?.role === 'admin'
  const [users, setUsers] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [editingUser, setEditingUser] = useState(null)
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailUser, setDetailUser] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) => {
      const haystack = [
        u.nik,
        u.nama,
        u.email,
        u.no_hp,
        u.role,
        Number(u.profile_complete || 0) === 1 ? 'lengkap' : 'belum lengkap',
      ]
        .map((v) => String(v || '').toLowerCase())
        .join(' ')
      return haystack.includes(q)
    })
  }, [users, search])

  const { paginatedUsers, totalPages, showPagination } = useMemo(() => {
    const total = filteredUsers.length
    const pages = Math.max(1, Math.ceil(total / PER_PAGE))
    const start = (currentPage - 1) * PER_PAGE
    return {
      paginatedUsers: filteredUsers.slice(start, start + PER_PAGE),
      totalPages: pages,
      showPagination: total > PER_PAGE,
    }
  }, [filteredUsers, currentPage])

  async function fetchUsers(options = {}) {
    const { notifyOnSuccess = false } = options
    if (!canManageUsers) {
      setError('Akses ditolak. Hanya admin yang dapat mengelola user.')
      setUsers([])
      return
    }
    setLoading(true)
    setError('')
    if (notifyOnSuccess) {
      setSuccess('')
      setSuccessTone('ok')
    }
    setCurrentPage(1)
    try {
      const res = await api.get('/auth/users')
      const nextUsers = res.data.users || []
      setUsers(nextUsers)
      if (notifyOnSuccess) {
        if (nextUsers.length > 0) {
          setSuccessTone('ok')
          setSuccess(`Data user berhasil dimuat (${nextUsers.length} akun).`)
        } else {
          setSuccessTone('info')
          setSuccess('Data user berhasil dimuat, namun belum ada akun terdaftar.')
        }
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Gagal memuat data user. Pastikan Anda login sebagai admin.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  useEffect(() => {
    setCurrentPage(1)
  }, [search])

  useEffect(() => {
    const validIds = new Set(users.map((u) => String(u.id)))
    setSelectedIds((prev) => prev.filter((id) => validIds.has(String(id))))
  }, [users])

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

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingUser(null)
    setFormErrors({})
  }

  function startCreate() {
    resetForm()
    setFormModalOpen(true)
  }

  async function startEdit(user) {
    if (!canManageUsers) {
      setError('Akses ditolak. Hanya admin yang dapat mengubah data user.')
      return
    }
    setEditingUser(user)
    setFormErrors({})
    setSuccess('')
    setSuccessTone('ok')
    setSaving(true)
    try {
      const res = await api.get(`/auth/users/${user.id}/verification`)
      const u = res?.data?.user || {}
      setForm({
        ...EMPTY_FORM,
        nik: u.nik || user.nik || '',
        nama: u.nama || user.nama || '',
        email: u.email || user.email || '',
        no_hp: u.no_hp || user.no_hp || '',
        role: u.role || user.role || 'user',
        kk: u.kk || '',
        tempat_lahir: u.tempat_lahir || '',
        tanggal_lahir: u.tanggal_lahir ? String(u.tanggal_lahir).slice(0, 10) : '',
        jenis_kelamin: u.jenis_kelamin || '',
        agama: u.agama || '',
        status_perkawinan: u.status_perkawinan || '',
        pekerjaan: u.pekerjaan || '',
        alamat: u.alamat || '',
        rt: u.rt || '',
        rw: u.rw || '',
        dusun: u.dusun || '',
        hp: u.hp || '',
        profil_email: u.profil_email || u.email || '',
      })
      setFormModalOpen(true)
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Gagal memuat detail user untuk diedit.',
      )
    } finally {
      setSaving(false)
    }
  }

  function validateForm() {
    const errors = {}

    if (!form.nik || !/^\d{16}$/.test(form.nik)) {
      errors.nik = 'NIK harus 16 digit angka'
    }
    if (!form.nama || form.nama.trim().length < 3) {
      errors.nama = 'Nama minimal 3 karakter'
    }
    if (!form.email) {
      errors.email = 'Email wajib diisi'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = 'Format email tidak valid'
    }
    if (!editingUser) {
      if (!form.password || form.password.length < 8) {
        errors.password = 'Password minimal 8 karakter'
      }
    } else if (form.password && form.password.length < 8) {
      errors.password = 'Password minimal 8 karakter'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSuccessTone('ok')

    if (!canManageUsers) {
      setError('Akses ditolak. Hanya admin yang dapat mengelola user.')
      return
    }
    if (!validateForm()) {
      return
    }
    setSaving(true)
    try {
      if (editingUser) {
        // Update existing user
        const payload = {
          nik: form.nik,
          nama: form.nama,
          email: form.email,
          no_hp: form.no_hp,
          role: form.role,
          kk: form.kk,
          tempat_lahir: form.tempat_lahir,
          tanggal_lahir: form.tanggal_lahir,
          jenis_kelamin: form.jenis_kelamin,
          agama: form.agama,
          status_perkawinan: form.status_perkawinan,
          pekerjaan: form.pekerjaan,
          alamat: form.alamat,
          rt: form.rt,
          rw: form.rw,
          dusun: form.dusun,
          hp: form.hp,
          profil_email: form.profil_email,
        }
        if (form.password) {
          payload.password = form.password
        }
        const res = await api.put(`/auth/users/${editingUser.id}`, payload)
        const updated = res.data.user
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)))
      } else {
        // Create new user
        const payload = {
          ...form,
        }
        const res = await api.post('/auth/users', payload)
        const created = res.data.user
        setUsers((prev) => [created, ...prev])
      }
      setSuccess(
        editingUser ? 'User berhasil diperbarui.' : 'User baru berhasil dibuat.',
      )
      setSuccessTone('ok')
      resetForm()
      setFormModalOpen(false)
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Gagal menyimpan data user. Periksa kembali input Anda.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    if (!canManageUsers) {
      setError('Akses ditolak. Hanya admin yang dapat menghapus user.')
      return
    }
    if (!window.confirm('Yakin ingin menghapus user ini?')) return
    setDeletingId(id)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await api.delete(`/auth/users/${id}`)
      setUsers((prev) => {
        const next = prev.filter((u) => u.id !== id)
        const maxPage = Math.max(1, Math.ceil(next.length / PER_PAGE))
        setCurrentPage((p) => (p > maxPage ? maxPage : p))
        return next
      })
      setSuccess('User berhasil dihapus.')
      setSuccessTone('ok')
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Gagal menghapus user. Silakan coba lagi.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  async function handleDeleteSelected() {
    if (!canManageUsers) {
      setError('Akses ditolak. Hanya admin yang dapat menghapus user.')
      return
    }
    if (selectedIds.length === 0) return
    const total = selectedIds.length
    const ok = window.confirm(
      total > 1 ? `Yakin ingin menghapus ${total} user terpilih?` : 'Yakin ingin menghapus 1 user terpilih?',
    )
    if (!ok) return

    setDeletingId('bulk')
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await Promise.all(selectedIds.map((id) => api.delete(`/auth/users/${id}`)))
      setUsers((prev) => {
        const next = prev.filter((u) => !selectedIds.includes(String(u.id)))
        const maxPage = Math.max(1, Math.ceil(next.length / PER_PAGE))
        setCurrentPage((p) => (p > maxPage ? maxPage : p))
        return next
      })
      setSelectedIds([])
      setSuccess(total > 1 ? `${total} user berhasil dihapus.` : 'User berhasil dihapus.')
      setSuccessTone('ok')
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Gagal menghapus user terpilih. Silakan coba lagi.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  async function handleDetail(userId) {
    if (!canManageUsers) {
      setError('Akses ditolak. Hanya admin yang dapat melihat detail user.')
      return
    }
    setDetailLoading(true)
    setError('')
    try {
      const res = await api.get(`/auth/users/${userId}/verification`)
      setDetailUser(res?.data?.user || null)
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Gagal memuat detail user. Silakan coba lagi.',
      )
    } finally {
      setDetailLoading(false)
    }
  }

  if (!canManageUsers) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6">
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-100 px-4 py-3 rounded-lg">
          Anda tidak memiliki hak akses untuk membuka halaman ini.
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 w-full min-w-0 overflow-x-hidden">
      <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola User</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Daftar dan pengelolaan akun yang terdaftar di sistem desa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={startCreate}
            className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 flex-1 sm:flex-none min-w-0"
          >
            Tambah User
          </button>
          <button
            type="button"
            onClick={() => fetchUsers({ notifyOnSuccess: true })}
            disabled={loading}
            className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60 flex-1 sm:flex-none min-w-0"
          >
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
        </div>
      </div>

      <AdminErrorBanner message={error} />
      <AdminSuccessBanner message={success} tone={successTone} />
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-9">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            placeholder="Cari NIK, nama, email, no HP, role, status..."
          />
        </div>
        <div className="md:col-span-3 flex md:justify-end gap-2">
          <button
            type="button"
            onClick={() => setSearch(searchInput)}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-bold hover:opacity-90"
          >
            Cari
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchInput('')
              setSearch('')
            }}
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset Cari
          </button>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 flex-wrap">
        <button
          type="button"
          disabled={loading || filteredUsers.length === 0}
          onClick={() =>
            setSelectedIds((prev) =>
              prev.length === filteredUsers.length ? [] : filteredUsers.map((u) => String(u.id)),
            )
          }
          className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          {selectedIds.length === filteredUsers.length && filteredUsers.length > 0
            ? 'Batal Pilih Semua'
            : 'Pilih Semua'}
        </button>
        <button
          type="button"
          disabled={loading || deletingId === 'bulk' || selectedIds.length === 0}
          onClick={handleDeleteSelected}
          className="px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
        >
          Hapus Terpilih ({selectedIds.length})
        </button>
      </div>
      </div>

      {/* Mobile: kartu per user */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 w-full min-w-0 overflow-x-hidden md:hidden">
      <div className="space-y-3 md:hidden">
        {loading ? (
          <p className="text-sm text-slate-500 px-2">Memuat data user...</p>
        ) : filteredUsers.length === 0 ? (
          <p className="text-sm text-slate-500 px-2">Belum ada data user.</p>
        ) : (
          paginatedUsers.map((user, index) => {
            const no = (currentPage - 1) * PER_PAGE + index + 1
            return (
            <div
              key={user.id}
              className="border border-slate-200 rounded-xl p-3 space-y-2 bg-white"
            >
              <div className="flex items-start justify-between gap-2">
                <label className="pt-0.5">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(String(user.id))}
                    onChange={(e) => {
                      const id = String(user.id)
                      setSelectedIds((prev) =>
                        e.target.checked ? Array.from(new Set(prev.concat(id))) : prev.filter((x) => x !== id),
                      )
                    }}
                  />
                </label>
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400">#{no}</p>
                  <p className="font-semibold text-slate-900 break-words">{user.nama}</p>
                  <p className="text-xs font-mono text-slate-600 mt-0.5">{user.nik}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase flex-shrink-0 ${
                      user.role === 'admin'
                        ? 'bg-primary/10 text-primary'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {user.role}
                  </span>
                  {user.role === 'user' && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        isProfileComplete(user)
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isProfileComplete(user)
                        ? 'Lengkap'
                        : 'Belum lengkap'}
                    </span>
                  )}
                </div>
              </div>
              <p className="text-xs text-slate-600 break-all">{user.email}</p>
              <p className="text-xs text-slate-500">
                {user.no_hp || '—'} • Terdaftar {new Date(user.created_at).toLocaleDateString('id-ID')}
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleDetail(user.id)}
                  className="px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-semibold flex-1"
                >
                  Detail
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(user)}
                  className="px-3 py-1.5 text-xs rounded-lg bg-amber-500 text-amber-950 hover:bg-amber-600 font-semibold flex-1"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(user.id)}
                  disabled={deletingId === user.id}
                  className="px-3 py-1.5 text-xs rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60 font-semibold flex-1"
                >
                  {deletingId === user.id ? 'Menghapus...' : 'Hapus'}
                </button>
              </div>
            </div>
            )
          })
        )}
        {showPagination && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100 px-2">
            <p className="text-xs text-slate-500 tabular-nums">
              Menampilkan {(currentPage - 1) * PER_PAGE + 1}–
              {Math.min(currentPage * PER_PAGE, filteredUsers.length)} dari{' '}
              {filteredUsers.length}
            </p>
            <div className="flex items-center justify-end gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Kembali
              </button>
              <span className="text-xs text-slate-600 tabular-nums px-1">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Lanjut
              </button>
            </div>
          </div>
        )}
      </div>
      </div>

      {/* Desktop: tabel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 w-full min-w-0 overflow-x-hidden hidden md:block">
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left border-collapse min-w-[1080px]">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">Pilih</th>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">No</th>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">NIK</th>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">Nama</th>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">Email</th>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">No. HP</th>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">Role</th>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">Terdaftar</th>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">Verifikasi</th>
              <th className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan={10} className="p-4 text-center text-sm text-slate-500">
                  Memuat data user...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={10} className="p-4 text-center text-sm text-slate-500">
                  Belum ada data user.
                </td>
              </tr>
            ) : (
              paginatedUsers.map((user, index) => {
                const no = (currentPage - 1) * PER_PAGE + index + 1
                const dateStr = user.created_at
                  ? (() => {
                      try {
                        return new Date(user.created_at).toLocaleDateString('id-ID')
                      } catch {
                        return '—'
                      }
                    })()
                  : '—'
                return (
                <tr key={user.id} className="hover:bg-slate-50/50 align-top">
                  <td className="p-3 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(String(user.id))}
                      onChange={(e) => {
                        const id = String(user.id)
                        setSelectedIds((prev) =>
                          e.target.checked ? Array.from(new Set(prev.concat(id))) : prev.filter((x) => x !== id),
                        )
                      }}
                    />
                  </td>
                  <td className="p-3 text-sm font-medium">{no}</td>
                  <td className="p-3 text-sm font-mono truncate" title={user.nik}>{user.nik}</td>
                  <td className="p-3 text-sm font-semibold truncate" title={user.nama}>{user.nama}</td>
                  <td className="p-3 text-sm truncate" title={user.email}>{user.email}</td>
                  <td className="p-3 text-sm truncate" title={user.no_hp || ''}>
                    {user.no_hp || <span className="text-slate-400">-</span>}
                  </td>
                  <td className="p-3 text-sm">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        user.role === 'admin'
                          ? 'bg-primary/10 text-primary'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-slate-500 whitespace-nowrap">{dateStr}</td>
                  <td className="p-3 text-sm">
                    {user.role === 'admin' ? (
                      <span className="text-slate-400">—</span>
                    ) : (
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold ${
                          isProfileComplete(user)
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isProfileComplete(user)
                          ? 'Lengkap'
                          : 'Belum lengkap'}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDetail(user.id)}
                        className="px-2.5 py-1 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                      >
                        Detail
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(user)}
                        className="px-2.5 py-1 text-xs rounded-lg bg-amber-500 text-amber-950 hover:bg-amber-600 whitespace-nowrap"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(user.id)}
                        disabled={deletingId === user.id}
                        className="px-2.5 py-1 text-xs rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60 whitespace-nowrap"
                      >
                        {deletingId === user.id ? '...' : 'Hapus'}
                      </button>
                    </div>
                  </td>
                </tr>
                )
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Desktop: paginasi */}
      {showPagination && (
        <div className="hidden md:flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500 tabular-nums">
            Menampilkan {(currentPage - 1) * PER_PAGE + 1}–
            {Math.min(currentPage * PER_PAGE, filteredUsers.length)} dari{' '}
            {filteredUsers.length}
          </p>
          <div className="flex items-center justify-end gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Kembali
            </button>
            <span className="text-xs text-slate-600 tabular-nums px-1">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Lanjut
            </button>
          </div>
        </div>
      )}

      {detailLoading ? (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-5 text-sm text-slate-600">
            Memuat detail user...
          </div>
        </div>
      ) : null}

      {formModalOpen ? (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  {editingUser ? 'Edit User' : 'Tambah User Baru'}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingUser
                    ? 'Perbarui data akun pengguna.'
                    : 'Buat akun pengguna baru untuk sistem desa.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormModalOpen(false)
                  resetForm()
                }}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto min-h-0">
                <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700">NIK</label>
                <input
                  type="text"
                  value={form.nik}
                  onChange={(e) => setForm({ ...form, nik: e.target.value })}
                  placeholder="16 digit NIK"
                  className={`w-full min-w-0 px-3 py-2 rounded-lg border text-sm bg-white focus:ring-2 ${
                    formErrors.nik
                      ? 'border-rose-300 focus:ring-rose-200 focus:border-rose-400'
                      : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
                  }`}
                />
                {formErrors.nik ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">{formErrors.nik}</p>
                ) : null}
                </div>
                <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Nama user"
                  className={`w-full min-w-0 px-3 py-2 rounded-lg border text-sm bg-white focus:ring-2 ${
                    formErrors.nama
                      ? 'border-rose-300 focus:ring-rose-200 focus:border-rose-400'
                      : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
                  }`}
                />
                {formErrors.nama ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">
                    {formErrors.nama}
                  </p>
                ) : null}
                </div>
                <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="email@contoh.com"
                  className={`w-full min-w-0 px-3 py-2 rounded-lg border text-sm bg-white focus:ring-2 ${
                    formErrors.email
                      ? 'border-rose-300 focus:ring-rose-200 focus:border-rose-400'
                      : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
                  }`}
                />
                {formErrors.email ? (
                  <p className="text-[11px] text-rose-600 mt-0.5">
                    {formErrors.email}
                  </p>
                ) : null}
                </div>
                <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700">
                  No. HP
                </label>
                <input
                  type="tel"
                  value={form.no_hp}
                  onChange={(e) => setForm({ ...form, no_hp: e.target.value })}
                  placeholder="0812xxxxxx"
                  className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
                />
                </div>
                <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
                </div>
                {!editingUser && (
                  <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Password (user baru)
                  </label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Minimal 8 karakter"
                    className={`w-full min-w-0 px-3 py-2 rounded-lg border text-sm bg-white focus:ring-2 ${
                      formErrors.password
                        ? 'border-rose-300 focus:ring-rose-200 focus:border-rose-400'
                        : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
                    }`}
                  />
                  {formErrors.password ? (
                    <p className="text-[11px] text-rose-600 mt-0.5">
                      {formErrors.password}
                    </p>
                  ) : null}
                  </div>
                )}
                {editingUser && (
                  <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Password Baru (opsional)
                  </label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Kosongkan jika tidak ingin mengubah"
                    className={`w-full min-w-0 px-3 py-2 rounded-lg border text-sm bg-white focus:ring-2 ${
                      formErrors.password
                        ? 'border-rose-300 focus:ring-rose-200 focus:border-rose-400'
                        : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
                    }`}
                  />
                  {formErrors.password ? (
                    <p className="text-[11px] text-rose-600 mt-0.5">
                      {formErrors.password}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Isi minimal 8 karakter untuk mengganti password user.
                    </p>
                  )}
                  </div>
                )}
                {editingUser && (
                  <>
                  <div className="md:col-span-2 pt-2 border-t border-slate-100">
                    <p className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                      Data Profil Warga
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">No. KK</label>
                    <input type="text" value={form.kk} onChange={(e) => setForm({ ...form, kk: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">Tempat Lahir</label>
                    <input type="text" value={form.tempat_lahir} onChange={(e) => setForm({ ...form, tempat_lahir: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">Tanggal Lahir</label>
                    <input type="date" value={form.tanggal_lahir} onChange={(e) => setForm({ ...form, tanggal_lahir: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">Jenis Kelamin</label>
                    <select value={form.jenis_kelamin} onChange={(e) => setForm({ ...form, jenis_kelamin: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white">
                      <option value="">Pilih</option>
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">Agama</label>
                    <input type="text" value={form.agama} onChange={(e) => setForm({ ...form, agama: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">Status Perkawinan</label>
                    <input type="text" value={form.status_perkawinan} onChange={(e) => setForm({ ...form, status_perkawinan: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">Pekerjaan</label>
                    <input type="text" value={form.pekerjaan} onChange={(e) => setForm({ ...form, pekerjaan: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">HP Profil</label>
                    <input type="text" value={form.hp} onChange={(e) => setForm({ ...form, hp: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1 md:col-span-2">
                    <label className="text-xs font-semibold text-slate-700">Email Profil</label>
                    <input type="email" value={form.profil_email} onChange={(e) => setForm({ ...form, profil_email: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">RT</label>
                    <input type="text" value={form.rt} onChange={(e) => setForm({ ...form, rt: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">RW</label>
                    <input type="text" value={form.rw} onChange={(e) => setForm({ ...form, rw: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-700">Dusun</label>
                    <input type="text" value={form.dusun} onChange={(e) => setForm({ ...form, dusun: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                  <div className="flex flex-col gap-1 md:col-span-2">
                    <label className="text-xs font-semibold text-slate-700">Alamat</label>
                    <textarea rows={2} value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white" />
                  </div>
                </>
              )}
              </div>
              <div className="px-5 py-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormModalOpen(false)
                    resetForm()
                  }}
                  className="w-full sm:w-auto px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-60"
                >
                  {saving
                    ? 'Menyimpan...'
                    : editingUser
                      ? 'Simpan Perubahan'
                      : 'Tambah User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {detailUser ? (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-slate-900">Detail User</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Informasi lengkap akun pengguna yang dipilih.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailUser(null)}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm max-h-[75vh] overflow-y-auto">
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500 mb-2">Foto Profil</p>
                <div className="w-20 h-20 rounded-full border border-slate-200 overflow-hidden bg-slate-50 flex items-center justify-center">
                  {detailUser.foto_profil ? (
                    <img
                      src={toAbsoluteUploadUrl(detailUser.foto_profil)}
                      alt="Foto profil user"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-slate-400 text-xs">Tidak ada</span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">ID</p>
                <p className="font-semibold text-slate-800">{detailUser.id}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Role</p>
                <p className="font-semibold text-slate-800 uppercase">{detailUser.role || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">NIK</p>
                <p className="font-semibold text-slate-800">{detailUser.nik || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Nama</p>
                <p className="font-semibold text-slate-800">{detailUser.nama || '-'}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-semibold text-slate-800 break-all">{detailUser.email || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">No. HP</p>
                <p className="font-semibold text-slate-800">{detailUser.no_hp || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">No. KK</p>
                <p className="font-semibold text-slate-800">{detailUser.kk || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Tempat Lahir</p>
                <p className="font-semibold text-slate-800">{detailUser.tempat_lahir || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Tanggal Lahir</p>
                <p className="font-semibold text-slate-800">
                  {detailUser.tanggal_lahir
                    ? new Date(detailUser.tanggal_lahir).toLocaleDateString('id-ID')
                    : '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Jenis Kelamin</p>
                <p className="font-semibold text-slate-800">{detailUser.jenis_kelamin || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Agama</p>
                <p className="font-semibold text-slate-800">{detailUser.agama || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status Perkawinan</p>
                <p className="font-semibold text-slate-800">
                  {detailUser.status_perkawinan || '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Pekerjaan</p>
                <p className="font-semibold text-slate-800">{detailUser.pekerjaan || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status Verifikasi</p>
                <p className="font-semibold text-slate-800">
                  {detailUser.verification_status || 'unverified'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">HP Profil</p>
                <p className="font-semibold text-slate-800">{detailUser.hp || '-'}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Alamat Lengkap</p>
                <p className="font-semibold text-slate-800">{detailUser.alamat || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">RT</p>
                <p className="font-semibold text-slate-800">{detailUser.rt || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">RW</p>
                <p className="font-semibold text-slate-800">{detailUser.rw || '-'}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Dusun</p>
                <p className="font-semibold text-slate-800">{detailUser.dusun || '-'}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500 mb-2">Foto KTP</p>
                {detailUser.foto_ktp ? (
                  <a
                    href={toVerificationKtpUrl(detailUser.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline break-all"
                  >
                    Lihat foto KTP (private)
                  </a>
                ) : (
                  <p className="font-semibold text-slate-800">-</p>
                )}
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Tanggal Daftar</p>
                <p className="font-semibold text-slate-800">
                  {detailUser.created_at
                    ? new Date(detailUser.created_at).toLocaleString('id-ID')
                    : '-'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Alasan Verifikasi</p>
                <p className="font-semibold text-slate-800">
                  {detailUser.verification_reason || '-'}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default ManageUsers



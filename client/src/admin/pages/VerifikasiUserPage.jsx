import { useEffect, useState } from 'react'

import api from '../../services/api.js'

function VerifikasiUserPage({ isActive }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [rejectingId, setRejectingId] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [submittingId, setSubmittingId] = useState(null)
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [detailUser, setDetailUser] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)

  async function loadPending() {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/auth/users/pending')
      setItems(Array.isArray(res.data?.users) ? res.data.users : [])
    } catch (err) {
      setError(err?.response?.data?.message || 'Gagal memuat data verifikasi user.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isActive) return
    loadPending()
  }, [isActive])

  async function approveUser(id) {
    if (!window.confirm('Setujui verifikasi user ini?')) {
      return
    }
    setSubmittingId(id)
    setError('')
    setSuccess('')
    try {
      await api.put(`/auth/users/${id}/verify`)
      setSuccess('User berhasil diverifikasi.')
      setDetailOpen(false)
      setSelectedUserId(null)
      setDetailUser(null)
      setRejectingId(null)
      setRejectReason('')
      await loadPending()
    } catch (err) {
      setError(err?.response?.data?.message || 'Gagal memverifikasi user.')
    } finally {
      setSubmittingId(null)
    }
  }

  async function rejectUser() {
    if (!rejectingId) return
    if (!rejectReason.trim()) {
      setError('Alasan penolakan wajib diisi.')
      return
    }
    setSubmittingId(rejectingId)
    setError('')
    setSuccess('')
    try {
      await api.put(`/auth/users/${rejectingId}/reject`, { alasan: rejectReason.trim() })
      setSuccess('User berhasil ditolak.')
      setDetailOpen(false)
      setSelectedUserId(null)
      setDetailUser(null)
      setRejectingId(null)
      setRejectReason('')
      await loadPending()
    } catch (err) {
      setError(err?.response?.data?.message || 'Gagal menolak user.')
    } finally {
      setSubmittingId(null)
    }
  }

  async function openDetail(userId) {
    setSelectedUserId(userId)
    setDetailOpen(true)
    setDetailLoading(true)
    setDetailUser(null)
    setError('')
    setSuccess('')
    try {
      const res = await api.get(`/auth/users/${userId}/verification`)
      setDetailUser(res.data?.user || null)
    } catch (err) {
      setError(err?.response?.data?.message || 'Gagal memuat detail user.')
    } finally {
      setDetailLoading(false)
    }
  }

  function closeDetail() {
    setDetailOpen(false)
    setSelectedUserId(null)
    setDetailUser(null)
    setRejectingId(null)
    setRejectReason('')
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Verifikasi User</h3>
          <p className="text-sm text-slate-500">Daftar user yang menunggu persetujuan admin.</p>
        </div>
        <button
          type="button"
          onClick={loadPending}
          disabled={loading}
          className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
        >
          {loading ? 'Memuat...' : 'Muat Ulang'}
        </button>
      </div>

      {error ? (
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
          {success}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">NIK</th>
              <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Nama</th>
              <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Kontak</th>
              <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-sm text-slate-500">
                  Tidak ada user yang menunggu verifikasi.
                </td>
              </tr>
            ) : (
              items.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 text-sm font-mono">{u.nik || '-'}</td>
                  <td className="px-4 py-3 text-sm font-semibold text-slate-800">{u.nama || '-'}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {u.email || '-'} / {u.no_hp || u.hp || '-'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openDetail(u.id)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-50"
                      >
                        Detail / Proses
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Detail/Proses */}
      {detailOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={closeDetail}
            aria-hidden="true"
          />
          <div className="relative bg-white w-[min(760px,92vw)] rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-semibold">Detail / Proses Verifikasi User</p>
                <h4 className="text-lg font-bold text-slate-900">
                  {detailUser?.nama || detailUser?.nik || 'Detail User'}
                </h4>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                className="p-2 rounded-xl hover:bg-slate-50 text-slate-500"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
              {detailLoading ? (
                <p className="text-sm text-slate-500">Memuat detail user...</p>
              ) : detailUser ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div><span className="text-slate-500">NIK:</span> <span className="font-semibold">{detailUser.nik || '-'}</span></div>
                    <div><span className="text-slate-500">Nama:</span> <span className="font-semibold">{detailUser.nama || '-'}</span></div>
                    <div><span className="text-slate-500">Email:</span> <span className="font-semibold">{detailUser.email || '-'}</span></div>
                    <div><span className="text-slate-500">No HP:</span> <span className="font-semibold">{detailUser.no_hp || detailUser.hp || '-'}</span></div>
                    <div><span className="text-slate-500">KK:</span> <span className="font-semibold">{detailUser.kk || '-'}</span></div>
                    <div><span className="text-slate-500">Tempat/Tgl Lahir:</span> <span className="font-semibold">{[detailUser.tempat_lahir, detailUser.tanggal_lahir].filter(Boolean).join(', ') || '-'}</span></div>
                    <div><span className="text-slate-500">Jenis Kelamin:</span> <span className="font-semibold">{detailUser.jenis_kelamin || '-'}</span></div>
                    <div><span className="text-slate-500">Agama:</span> <span className="font-semibold">{detailUser.agama || '-'}</span></div>
                    <div><span className="text-slate-500">Status Perkawinan:</span> <span className="font-semibold">{detailUser.status_perkawinan || '-'}</span></div>
                    <div><span className="text-slate-500">Pekerjaan:</span> <span className="font-semibold">{detailUser.pekerjaan || '-'}</span></div>
                    <div className="sm:col-span-2"><span className="text-slate-500">Alamat:</span> <span className="font-semibold">{detailUser.alamat || '-'}</span></div>
                    <div><span className="text-slate-500">RT/RW:</span> <span className="font-semibold">{detailUser.rt || '-'} / {detailUser.rw || '-'}</span></div>
                    <div><span className="text-slate-500">Dusun:</span> <span className="font-semibold">{detailUser.dusun || '-'}</span></div>
                  </div>

                  {rejectingId === selectedUserId ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
                      <p className="text-sm font-semibold text-amber-900">Alasan penolakan</p>
                      <textarea
                        rows={3}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="w-full border border-amber-200 rounded-lg px-3 py-2 text-sm bg-white"
                        placeholder="Masukkan alasan penolakan verifikasi user..."
                      />
                    </div>
                  ) : null}

                  <div className="pt-2 border-t border-slate-200 flex flex-wrap justify-end gap-2">
                    {rejectingId === selectedUserId ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingId(null)
                            setRejectReason('')
                          }}
                          className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold hover:bg-slate-50"
                        >
                          Batal Tolak
                        </button>
                        <button
                          type="button"
                          onClick={rejectUser}
                          disabled={submittingId === rejectingId}
                          className="px-3 py-2 rounded-lg bg-rose-600 text-white text-sm font-bold hover:bg-rose-700 disabled:opacity-60"
                        >
                          {submittingId === rejectingId ? 'Menyimpan...' : 'Kirim Penolakan'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => approveUser(selectedUserId)}
                          disabled={submittingId === selectedUserId}
                          className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {submittingId === selectedUserId ? 'Menyimpan...' : 'Setujui'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingId(selectedUserId)
                            setRejectReason('')
                            setError('')
                          }}
                          disabled={submittingId === selectedUserId}
                          className="px-3 py-2 rounded-lg bg-rose-600 text-white text-sm font-bold hover:bg-rose-700 disabled:opacity-60"
                        >
                          Tolak
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={closeDetail}
                      className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Tutup
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500">Data detail tidak tersedia.</p>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default VerifikasiUserPage

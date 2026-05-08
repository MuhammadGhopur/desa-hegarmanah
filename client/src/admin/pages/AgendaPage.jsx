import { useEffect, useMemo, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

const AGENDA_PAGE_SIZE = 10

function describeAgendaZodPath(path) {
  if (!Array.isArray(path) || path.length === 0) return 'Formulir'
  const [a] = path
  if (a === 'title') return 'Judul'
  if (a === 'date') return 'Tanggal'
  if (a === 'location') return 'Lokasi'
  if (a === 'description') return 'Keterangan'
  if (a === 'is_published') return 'Status publish'
  if (a === 'sort_order') return 'Urutan'
  return path.join(' → ')
}

function normalizeAgendaResponse(res) {
  const raw = res?.data
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  if (Array.isArray(raw.items)) return raw.items
  if (Array.isArray(raw.data)) return raw.data
  return []
}

function mapAgendaRow(it) {
  return {
    id: it.id,
    title: it.title ?? '',
    date: it.date ? String(it.date).slice(0, 10) : '',
    location: it.location ?? '',
    description: it.description ?? '',
    is_published:
      typeof it.is_published === 'number' || typeof it.is_published === 'boolean'
        ? Boolean(it.is_published)
        : true,
    sort_order: Number(it.sort_order ?? 0),
    updated_at: it.updated_at ?? it.updatedAt ?? it.created_at ?? it.createdAt ?? '',
  }
}

function emptyForm() {
  return {
    title: '',
    date: '',
    location: '',
    description: '',
    is_published: true,
    sort_order: 0,
  }
}

function formatDateId(dateStr) {
  if (!dateStr) return ''
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

function AgendaPage({ isActive = true }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [updatedAt, setUpdatedAt] = useState('')

  const [filter, setFilter] = useState({ q: '', published: '' })

  const [creating, setCreating] = useState(() => emptyForm())
  const [editingId, setEditingId] = useState(null)
  const [editing, setEditing] = useState(null)
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])

  const [agendaListPage, setAgendaListPage] = useState(1)

  const formattedUpdatedAt = useMemo(() => {
    if (!updatedAt) return ''
    try {
      return new Date(updatedAt).toLocaleString('id-ID')
    } catch {
      return String(updatedAt)
    }
  }, [updatedAt])

  const agendaTotalPages = Math.max(1, Math.ceil(items.length / AGENDA_PAGE_SIZE) || 1)

  useEffect(() => {
    if (!isActive) return
    if (agendaListPage > agendaTotalPages) setAgendaListPage(agendaTotalPages)
  }, [isActive, items.length, agendaListPage, agendaTotalPages])

  const agendaPageItems = useMemo(() => {
    const page = Math.min(Math.max(1, agendaListPage), agendaTotalPages)
    const start = (page - 1) * AGENDA_PAGE_SIZE
    return items.slice(start, start + AGENDA_PAGE_SIZE)
  }, [items, agendaListPage, agendaTotalPages])

  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      window.scrollTo(0, 0)
    }
  }

  async function loadAgendaFromPublicFallback() {
    const res = await api.get('/agenda')
    const its = normalizeAgendaResponse(res)
    setItems(its.map((it) => mapAgendaRow(it)))
    setUpdatedAt(new Date().toISOString())
  }

  async function loadAgenda(nextFilter = filter, options = {}) {
    const { notifyOnSuccess = false } = options
    const baseParams = {}
    if (nextFilter.q && nextFilter.q.trim()) baseParams.q = nextFilter.q.trim()
    if (nextFilter.published === '0' || nextFilter.published === '1') {
      baseParams.published = nextFilter.published
    }

    setLoading(true)
    setError('')
    if (notifyOnSuccess) {
      setSuccess('')
      setSuccessTone('ok')
    }
    try {
      const pageLimit = 100
      let page = 1
      let merged = []
      let totalFromServer = null

      for (;;) {
        const res = await api.get('/agenda/admin', {
          params: { ...baseParams, page, limit: pageLimit },
        })
        const batch = Array.isArray(res.data?.items) ? res.data.items : []
        if (totalFromServer === null && res.data?.pagination != null) {
          const t = Number(res.data.pagination.total)
          if (Number.isFinite(t)) totalFromServer = t
        }
        merged = merged.concat(batch.map((it) => mapAgendaRow(it)))

        const gotAll =
          batch.length === 0 ||
          (totalFromServer !== null && merged.length >= totalFromServer) ||
          batch.length < pageLimit

        if (gotAll) break
        page += 1
        if (page > 1000) break
      }

      setItems(merged)
      setUpdatedAt(new Date().toISOString())
      if (notifyOnSuccess) {
        setSuccessTone('ok')
        setSuccess('Data agenda berhasil dimuat dari server.')
      }
    } catch (err) {
      const status = err?.response?.status
      if (status === 401 || status === 403 || status === 404) {
        try {
          await loadAgendaFromPublicFallback()
          if (notifyOnSuccess) {
            setSuccessTone('info')
            setSuccess('Data agenda admin tidak tersedia. Menampilkan data dari endpoint publik.')
          }
        } catch (e2) {
          console.error('Gagal memuat agenda', e2)
          setError(
            formatAdminApiError(e2, 'Memuat agenda', describeAgendaZodPath),
          )
          scrollToTop()
        }
      } else {
        console.error('Gagal memuat agenda', err)
        setError(formatAdminApiError(err, 'Memuat agenda', describeAgendaZodPath))
        scrollToTop()
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isActive) return
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    setAgendaListPage(1)
    loadAgenda()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  useEffect(() => {
    const validIds = new Set(items.map((it) => String(it.id)))
    setSelectedIds((prev) => prev.filter((id) => validIds.has(String(id))))
  }, [items])

  function startEdit(item) {
    setEditingId(item.id)
    setEditing({
      title: item.title ?? '',
      date: (item.date ?? '').slice(0, 10),
      location: item.location ?? '',
      description: item.description ?? '',
      is_published: Boolean(item.is_published),
      sort_order: item.sort_order ?? 0,
    })
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    setFormModalOpen(true)
  }

  function startCreate() {
    setCreating(emptyForm())
    cancelEdit()
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    setFormModalOpen(true)
  }

  function cancelEdit() {
    setEditingId(null)
    setEditing(null)
  }

  function closeFormModal() {
    setFormModalOpen(false)
    cancelEdit()
  }

  async function createItem(e) {
    e.preventDefault()
    if (!creating.title.trim() || !creating.date) {
      setError('Judul dan tanggal wajib diisi.')
      scrollToTop()
      return
    }
    const ok = window.confirm('Tambahkan agenda baru?')
    if (!ok) return

    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      const payload = {
        title: creating.title.trim(),
        date: creating.date,
        location: creating.location?.trim() || undefined,
        description: creating.description?.trim() || undefined,
        is_published: Boolean(creating.is_published),
        sort_order: Number(creating.sort_order || 0),
      }
      await api.post('/agenda', payload)
      setSuccessTone('ok')
      setSuccess('Agenda berhasil ditambahkan.')
      setCreating(emptyForm())
      scrollToTop()
      await loadAgenda()
      closeFormModal()
    } catch (err) {
      console.error('Gagal menyimpan agenda', err)
      setError(formatAdminApiError(err, 'Menambah agenda', describeAgendaZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function saveEdit(e) {
    e?.preventDefault?.()
    if (!editingId || !editing) return
    const ok = window.confirm('Simpan perubahan agenda ini?')
    if (!ok) return

    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      const payload = {
        title: editing.title.trim(),
        date: editing.date,
        location: editing.location?.trim() || undefined,
        description: editing.description?.trim() || undefined,
        is_published: Boolean(editing.is_published),
        sort_order: Number(editing.sort_order || 0),
      }
      await api.put(`/agenda/${editingId}`, payload)
      setSuccessTone('ok')
      setSuccess('Perubahan agenda berhasil disimpan.')
      cancelEdit()
      scrollToTop()
      await loadAgenda()
      closeFormModal()
    } catch (err) {
      console.error('Gagal menyimpan agenda', err)
      setError(formatAdminApiError(err, 'Menyimpan agenda', describeAgendaZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function quickTogglePublish(item) {
    const ok = window.confirm(
      `Ubah status menjadi ${item.is_published ? 'Draft' : 'Tampil di beranda'}?`,
    )
    if (!ok) return

    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await api.put(`/agenda/${item.id}`, {
        title: String(item.title || '').trim(),
        date: String(item.date || '').slice(0, 10),
        location: String(item.location || '').trim() || undefined,
        description: String(item.description || '').trim() || undefined,
        is_published: !Boolean(item.is_published),
        sort_order: Number(item.sort_order || 0),
      })
      setSuccessTone('ok')
      setSuccess('Status agenda berhasil diperbarui.')
      scrollToTop()
      await loadAgenda()
    } catch (err) {
      console.error('Gagal mengubah status', err)
      setError(formatAdminApiError(err, 'Mengubah status agenda', describeAgendaZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function deleteItem(item) {
    if (!item.id) return
    const ok = window.confirm(`Hapus agenda "${item.title}"?`)
    if (!ok) return

    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await api.delete(`/agenda/${item.id}`)
      setSuccessTone('ok')
      setSuccess('Agenda berhasil dihapus.')
      if (editingId === item.id) cancelEdit()
      scrollToTop()
      await loadAgenda()
    } catch (err) {
      console.error('Gagal menghapus agenda', err)
      setError(formatAdminApiError(err, 'Menghapus agenda', describeAgendaZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function deleteSelectedItems() {
    if (selectedIds.length === 0) return
    const total = selectedIds.length
    const ok = window.confirm(
      total > 1 ? `Hapus ${total} agenda terpilih?` : 'Hapus 1 agenda terpilih?',
    )
    if (!ok) return

    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await Promise.all(selectedIds.map((id) => api.delete(`/agenda/${id}`)))
      setSelectedIds([])
      scrollToTop()
      await loadAgenda()
      setSuccessTone('ok')
      setSuccess(total > 1 ? `${total} agenda berhasil dihapus.` : 'Agenda berhasil dihapus.')
    } catch (err) {
      console.error('Gagal menghapus agenda terpilih', err)
      setError(formatAdminApiError(err, 'Menghapus agenda terpilih', describeAgendaZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 w-full min-w-0 overflow-x-hidden">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 w-full min-w-0 overflow-x-hidden">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900">Kelola Agenda Desa</h3>
            <p className="text-sm text-slate-500">
              Data agenda tampil di halaman beranda pada bagian &quot;Agenda Desa&quot;.
              {formattedUpdatedAt ? ` (Refresh: ${formattedUpdatedAt})` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 mt-2 sm:mt-0">
            <button
              type="button"
              onClick={startCreate}
              disabled={loading}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-60"
            >
              Tambah Agenda
            </button>
            <button
              type="button"
              onClick={() => loadAgenda(filter, { notifyOnSuccess: true })}
              disabled={loading}
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60"
            >
              {loading ? 'Memuat...' : 'Muat Ulang'}
            </button>
          </div>
        </div>

        <AdminErrorBanner message={error} />
        <AdminSuccessBanner message={success} tone={successTone} />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <input
              value={filter.q}
              onChange={(e) => setFilter((p) => ({ ...p, q: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Cari judul, lokasi, keterangan..."
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={filter.published}
              onChange={(e) => setFilter((p) => ({ ...p, published: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Semua Status</option>
              <option value="1">Tampil di beranda</option>
              <option value="0">Draft</option>
            </select>
          </div>
          <div className="md:col-span-12 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setAgendaListPage(1)
                loadAgenda(filter, { notifyOnSuccess: true })
              }}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-bold hover:opacity-90 disabled:opacity-60"
            >
              Terapkan Filter
            </button>
            <button
              type="button"
              onClick={() => {
                const reset = { q: '', published: '' }
                setFilter(reset)
                setAgendaListPage(1)
                loadAgenda(reset, { notifyOnSuccess: true })
              }}
              disabled={loading}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {formModalOpen ? (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  {editingId ? `Edit Agenda (ID: ${editingId})` : 'Tambah Agenda'}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingId
                    ? 'Perbarui data agenda lalu simpan.'
                    : 'Isi judul dan tanggal pelaksanaan. Centang publish bila perlu.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeFormModal}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                Tutup
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <AdminErrorBanner message={error} />
              <AdminSuccessBanner message={success} tone={successTone} />

              {!editingId ? (
                <form onSubmit={createItem} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Judul</label>
                    <input
                      value={creating.title}
                      onChange={(e) => setCreating((p) => ({ ...p, title: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Contoh: Musrenbang Desa"
                      required
                    />
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Tanggal pelaksanaan</label>
                    <input
                      type="date"
                      value={creating.date}
                      onChange={(e) => setCreating((p) => ({ ...p, date: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Lokasi</label>
                    <input
                      value={creating.location}
                      onChange={(e) => setCreating((p) => ({ ...p, location: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Balai Desa / ..."
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Urutan</label>
                    <input
                      type="number"
                      value={creating.sort_order}
                      onChange={(e) => setCreating((p) => ({ ...p, sort_order: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="md:col-span-12 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Keterangan (opsional)</label>
                    <textarea
                      value={creating.description}
                      onChange={(e) => setCreating((p) => ({ ...p, description: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm min-h-[72px]"
                      placeholder="Keterangan singkat kegiatan..."
                    />
                  </div>
                  <div className="md:col-span-12 flex items-center justify-between gap-3 pt-2">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={creating.is_published}
                        onChange={(e) =>
                          setCreating((p) => ({ ...p, is_published: e.target.checked }))
                        }
                      />
                      Publish (tampil di beranda)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={closeFormModal}
                        className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
                      >
                        {loading ? 'Menyimpan...' : 'Tambah Agenda'}
                      </button>
                    </div>
                  </div>
                </form>
              ) : editing ? (
                <form onSubmit={saveEdit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Judul</label>
                    <input
                      value={editing.title}
                      onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Tanggal</label>
                    <input
                      type="date"
                      value={editing.date}
                      onChange={(e) => setEditing((p) => ({ ...p, date: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Lokasi</label>
                    <input
                      value={editing.location}
                      onChange={(e) => setEditing((p) => ({ ...p, location: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Urutan</label>
                    <input
                      type="number"
                      value={editing.sort_order}
                      onChange={(e) => setEditing((p) => ({ ...p, sort_order: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="md:col-span-12 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Keterangan</label>
                    <textarea
                      value={editing.description}
                      onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm min-h-[80px]"
                    />
                  </div>
                  <div className="md:col-span-12 flex items-center justify-between gap-3 pt-2">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={editing.is_published}
                        onChange={(e) => setEditing((p) => ({ ...p, is_published: e.target.checked }))}
                      />
                      Publish (tampil di beranda)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={closeFormModal}
                        className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
                      >
                        {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                      </button>
                    </div>
                  </div>
                </form>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Daftar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 w-full min-w-0 overflow-x-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
          <h4 className="font-bold text-slate-900">Daftar Agenda</h4>
          <div className="flex items-center gap-2 flex-wrap justify-start sm:justify-end">
            <button
              type="button"
              disabled={loading || items.length === 0}
              onClick={() =>
                setSelectedIds((prev) =>
                  prev.length === items.length ? [] : items.map((it) => String(it.id)),
                )
              }
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
            >
              {selectedIds.length === items.length && items.length > 0 ? 'Batal Pilih Semua' : 'Pilih Semua'}
            </button>
            <button
              type="button"
              disabled={loading || selectedIds.length === 0}
              onClick={deleteSelectedItems}
              className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
            >
              Hapus Terpilih ({selectedIds.length})
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-slate-500">
            {loading ? 'Memuat...' : 'Belum ada agenda.'}
          </p>
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {agendaPageItems.map((item) => (
                <div
                  key={item.id}
                  className="border border-slate-200 rounded-xl p-3 space-y-3 text-sm bg-white"
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="pt-0.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(String(item.id))}
                        onChange={(e) => {
                          const id = String(item.id)
                          setSelectedIds((prev) =>
                            e.target.checked ? Array.from(new Set(prev.concat(id))) : prev.filter((x) => x !== id),
                          )
                        }}
                      />
                    </label>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-slate-900 break-words">{item.title}</p>
                      <p className="text-[11px] text-slate-500">ID: {item.id}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 mt-1">
                        <span>{formatDateId(item.date)}</span>
                        <span className="text-slate-400">•</span>
                        <span>Urutan {Number(item.sort_order ?? 0)}</span>
                        {item.location ? (
                          <>
                            <span className="text-slate-400">•</span>
                            <span className="truncate max-w-[140px]">{item.location}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  {item.description ? (
                    <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                  ) : null}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => quickTogglePublish(item)}
                      disabled={loading}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap ${
                        item.is_published
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      } disabled:opacity-60`}
                    >
                      {item.is_published ? 'Tampil' : 'Draft'}
                    </button>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="font-bold text-slate-900 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(item)}
                        className="font-bold text-rose-600 hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse min-w-[960px]">
                <thead className="bg-slate-50">
                  <tr>
                    {[
                      'Pilih',
                      'Judul',
                      'Tanggal',
                      'Lokasi',
                      'Keterangan',
                      'Status',
                      'Urutan',
                      'Diupdate',
                      'Aksi',
                    ].map((h) => (
                      <th
                        key={h}
                        className="p-4 font-bold border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {agendaPageItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 align-top">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(String(item.id))}
                          onChange={(e) => {
                            const id = String(item.id)
                            setSelectedIds((prev) =>
                              e.target.checked ? Array.from(new Set(prev.concat(id))) : prev.filter((x) => x !== id),
                            )
                          }}
                        />
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{item.title}</div>
                        <div className="text-xs text-slate-500 mt-1">ID: {item.id}</div>
                      </td>
                      <td className="p-3 text-sm">{formatDateId(item.date)}</td>
                      <td className="p-3 text-sm">{item.location || '-'}</td>
                      <td className="p-3 text-xs text-slate-600 max-w-xs">
                        <div className="line-clamp-2">{item.description || '-'}</div>
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => quickTogglePublish(item)}
                          disabled={loading}
                          className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                            item.is_published
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          } disabled:opacity-60`}
                        >
                          {item.is_published ? 'Tampil' : 'Draft'}
                        </button>
                      </td>
                      <td className="p-3 text-sm tabular-nums">{Number(item.sort_order ?? 0)}</td>
                      <td className="p-3 text-sm">
                        {(item.updated_at ?? '').toString().slice(0, 10) || '-'}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="text-xs font-bold text-slate-900 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteItem(item)}
                            className="text-xs font-bold text-rose-600 hover:underline"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {items.length > AGENDA_PAGE_SIZE ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-500 tabular-nums">
                  Menampilkan{' '}
                  {(Math.min(agendaListPage, agendaTotalPages) - 1) * AGENDA_PAGE_SIZE + 1}–
                  {Math.min(
                    Math.min(agendaListPage, agendaTotalPages) * AGENDA_PAGE_SIZE,
                    items.length,
                  )}{' '}
                  dari {items.length}
                </p>
                <div className="flex items-center justify-end gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={Math.min(agendaListPage, agendaTotalPages) <= 1 || loading}
                    onClick={() => setAgendaListPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Kembali
                  </button>
                  <span className="text-xs text-slate-600 tabular-nums px-1">
                    {Math.min(agendaListPage, agendaTotalPages)} / {agendaTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={
                      Math.min(agendaListPage, agendaTotalPages) >= agendaTotalPages || loading
                    }
                    onClick={() =>
                      setAgendaListPage((p) => Math.min(agendaTotalPages, p + 1))
                    }
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Lanjut
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

    </div>
  )
}

export default AgendaPage

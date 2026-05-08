import { useEffect, useMemo, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

const NEWS_PAGE_SIZE = 10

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

function describeNewsZodPath(path) {
  if (!Array.isArray(path) || path.length === 0) return 'Formulir'
  const [a] = path
  if (a === 'title') return 'Judul berita'
  if (a === 'category') return 'Kategori'
  if (a === 'summary') return 'Ringkasan'
  if (a === 'image_url') return 'Gambar berita'
  if (a === 'published_at') return 'Tanggal publikasi'
  if (a === 'is_published') return 'Status publish'
  if (a === 'sort_order') return 'Urutan'
  if (a === 'date') return 'Tanggal kegiatan'
  if (a === 'location') return 'Lokasi'
  if (a === 'description') return 'Keterangan'
  return path.join(' → ')
}

const FALLBACK_NEW = {
  title: '',
  category: 'Umum',
  summary: '',
  image_url: '',
  published_at: '',
  is_published: true,
}

const FALLBACK_AGENDA = {
  title: '',
  date: '',
  location: '',
  description: '',
  is_published: true,
  sort_order: 0,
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

function NewsPage({ isActive }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')

  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [updatedAt, setUpdatedAt] = useState('')

  const [agendaItems, setAgendaItems] = useState([])
  const [agendaUpdatedAt, setAgendaUpdatedAt] = useState('')

  const [filter, setFilter] = useState({ q: '', category: '', published: '' })

  const [creating, setCreating] = useState(FALLBACK_NEW)
  const [editingId, setEditingId] = useState(null)
  const [editing, setEditing] = useState(null)
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])

  const [newsListPage, setNewsListPage] = useState(1)
  const [uploadingNewsCreate, setUploadingNewsCreate] = useState(false)
  const [uploadingNewsEdit, setUploadingNewsEdit] = useState(false)

  const [agendaCreating, setAgendaCreating] = useState(FALLBACK_AGENDA)
  const [agendaEditingId, setAgendaEditingId] = useState(null)
  const [agendaEditing, setAgendaEditing] = useState(null)

  const formattedUpdatedAt = useMemo(() => {
    if (!updatedAt) return ''
    try {
      return new Date(updatedAt).toLocaleString('id-ID')
    } catch {
      return String(updatedAt)
    }
  }, [updatedAt])

  const formattedAgendaUpdatedAt = useMemo(() => {
    if (!agendaUpdatedAt) return ''
    try {
      return new Date(agendaUpdatedAt).toLocaleString('id-ID')
    } catch {
      return String(agendaUpdatedAt)
    }
  }, [agendaUpdatedAt])

  const newsTotalPages = Math.max(1, Math.ceil(items.length / NEWS_PAGE_SIZE) || 1)

  useEffect(() => {
    if (!isActive) return
    if (newsListPage > newsTotalPages) setNewsListPage(newsTotalPages)
  }, [isActive, items.length, newsListPage, newsTotalPages])

  const newsPageItems = useMemo(() => {
    const page = Math.min(Math.max(1, newsListPage), newsTotalPages)
    const start = (page - 1) * NEWS_PAGE_SIZE
    return items.slice(start, start + NEWS_PAGE_SIZE)
  }, [items, newsListPage, newsTotalPages])

  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      window.scrollTo(0, 0)
    }
  }

  async function loadData(nextFilter = filter, options = {}) {
    const { keepSuccess = false } = options
    const params = {}
    if (nextFilter.q && nextFilter.q.trim()) params.q = nextFilter.q.trim()
    if (nextFilter.category && nextFilter.category.trim()) {
      params.category = nextFilter.category.trim()
    }
    if (nextFilter.published === '0' || nextFilter.published === '1') {
      params.published = nextFilter.published
    }

    setLoading(true)
    setError('')
    if (!keepSuccess) {
      setSuccess('')
      setSuccessTone('ok')
    }
    try {
      const res = await api.get('/news/admin', { params })
      setItems(Array.isArray(res.data?.items) ? res.data.items : [])
      setCategories(Array.isArray(res.data?.categories) ? res.data.categories : [])
      setUpdatedAt(new Date().toISOString())
    } catch (err) {
      console.error('Gagal memuat berita', err)
      setError(formatAdminApiError(err, 'Memuat berita', describeNewsZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function loadAgenda() {
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      const res = await api.get('/agenda/admin')
      setAgendaItems(Array.isArray(res.data?.items) ? res.data.items : [])
      setAgendaUpdatedAt(new Date().toISOString())
    } catch (err) {
      console.error('Gagal memuat agenda', err)
      setError(formatAdminApiError(err, 'Memuat agenda', describeNewsZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isActive) return
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    setNewsListPage(1)
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  useEffect(() => {
    const validIds = new Set(items.map((it) => String(it.id)))
    setSelectedIds((prev) => prev.filter((id) => validIds.has(String(id))))
  }, [items])

  function startEdit(item) {
    setEditingId(item.id)
    setEditing({
      title: item.title || '',
      category: item.category || '',
      summary: item.summary || '',
      image_url: item.image_url || '',
      published_at: item.published_at ? String(item.published_at).slice(0, 10) : '',
      is_published: Boolean(item.is_published),
      sort_order: Number(item.sort_order || 0),
    })
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    setFormModalOpen(true)
  }

  function startCreate() {
    setCreating(FALLBACK_NEW)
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

  function startAgendaEdit(item) {
    setAgendaEditingId(item.id)
    setAgendaEditing({
      title: item.title || '',
      date: item.date ? String(item.date).slice(0, 10) : '',
      location: item.location || '',
      description: item.description || '',
      is_published: Boolean(item.is_published),
      sort_order: Number(item.sort_order || 0),
    })
  }

  function cancelAgendaEdit() {
    setAgendaEditingId(null)
    setAgendaEditing(null)
  }

  async function createItem(e) {
    e?.preventDefault?.()
    const ok = window.confirm('Tambahkan berita baru?')
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      const payload = {
        title: String(creating.title || '').trim(),
        category: String(creating.category || '').trim(),
        summary: String(creating.summary || '').trim(),
        image_url: String(creating.image_url || '').trim() || undefined,
        published_at: String(creating.published_at || '').trim() || undefined,
        is_published: Boolean(creating.is_published),
        sort_order: 0,
      }

      if (!payload.published_at) payload.published_at = ''

      await api.post('/news', payload)
      setSuccessTone('ok')
      setSuccess('Berita baru berhasil ditambahkan.')
      setCreating(FALLBACK_NEW)
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
      closeFormModal()
    } catch (err) {
      console.error('Gagal membuat berita', err)
      setError(formatAdminApiError(err, 'Menambah berita', describeNewsZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function createAgenda(e) {
    e?.preventDefault?.()
    const ok = window.confirm('Tambahkan agenda baru?')
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      const payload = {
        title: String(agendaCreating.title || '').trim(),
        date: String(agendaCreating.date || '').trim() || undefined,
        location: String(agendaCreating.location || '').trim() || undefined,
        description: String(agendaCreating.description || '').trim() || undefined,
        is_published: Boolean(agendaCreating.is_published),
        sort_order: Number(agendaCreating.sort_order || 0),
      }

      await api.post('/agenda', payload)
      setSuccessTone('ok')
      setSuccess('Agenda baru berhasil ditambahkan.')
      setAgendaCreating(FALLBACK_AGENDA)
      scrollToTop()
      await loadAgenda()
    } catch (err) {
      console.error('Gagal membuat agenda', err)
      setError(formatAdminApiError(err, 'Menambah agenda', describeNewsZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function saveEdit(e) {
    e?.preventDefault?.()
    if (!editingId || !editing) return
    const ok = window.confirm('Simpan perubahan berita ini?')
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      const payload = {
        title: String(editing.title || '').trim(),
        category: String(editing.category || '').trim(),
        summary: String(editing.summary || '').trim(),
        image_url: String(editing.image_url || '').trim() || undefined,
        published_at: String(editing.published_at || '').trim() || '',
        is_published: Boolean(editing.is_published),
        sort_order: Number(editing.sort_order || 0),
      }

      await api.put(`/news/${editingId}`, payload)
      setSuccessTone('ok')
      setSuccess('Perubahan berita berhasil disimpan.')
      cancelEdit()
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
      closeFormModal()
    } catch (err) {
      console.error('Gagal update berita', err)
      setError(formatAdminApiError(err, 'Menyimpan berita', describeNewsZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function saveAgendaEdit(e) {
    e?.preventDefault?.()
    if (!agendaEditingId || !agendaEditing) return
    const ok = window.confirm('Simpan perubahan agenda ini?')
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      const payload = {
        title: String(agendaEditing.title || '').trim(),
        date: String(agendaEditing.date || '').trim() || '',
        location: String(agendaEditing.location || '').trim() || undefined,
        description: String(agendaEditing.description || '').trim() || undefined,
        is_published: Boolean(agendaEditing.is_published),
        sort_order: Number(agendaEditing.sort_order || 0),
      }

      await api.put(`/agenda/${agendaEditingId}`, payload)
      setSuccessTone('ok')
      setSuccess('Perubahan agenda berhasil disimpan.')
      cancelAgendaEdit()
      scrollToTop()
      await loadAgenda()
    } catch (err) {
      console.error('Gagal update agenda', err)
      setError(formatAdminApiError(err, 'Menyimpan agenda', describeNewsZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function deleteItem(id) {
    const ok = window.confirm('Hapus berita ini?')
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await api.delete(`/news/${id}`)
      setSuccessTone('ok')
      setSuccess('Berita berhasil dihapus.')
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
    } catch (err) {
      console.error('Gagal hapus berita', err)
      setError(formatAdminApiError(err, 'Menghapus berita', describeNewsZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function deleteSelectedItems() {
    if (selectedIds.length === 0) return
    const total = selectedIds.length
    const ok = window.confirm(
      total > 1 ? `Hapus ${total} berita terpilih?` : 'Hapus 1 berita terpilih?',
    )
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await Promise.all(selectedIds.map((id) => api.delete(`/news/${id}`)))
      setSelectedIds([])
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
      setSuccessTone('ok')
      setSuccess(total > 1 ? `${total} berita berhasil dihapus.` : 'Berita berhasil dihapus.')
    } catch (err) {
      console.error('Gagal hapus berita terpilih', err)
      setError(formatAdminApiError(err, 'Menghapus berita terpilih', describeNewsZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function deleteAgenda(id) {
    const ok = window.confirm('Hapus agenda ini?')
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await api.delete(`/agenda/${id}`)
      setSuccessTone('ok')
      setSuccess('Agenda berhasil dihapus.')
      scrollToTop()
      await loadAgenda()
    } catch (err) {
      console.error('Gagal hapus agenda', err)
      setError(formatAdminApiError(err, 'Menghapus agenda', describeNewsZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function quickTogglePublish(item) {
    const ok = window.confirm(
      `Ubah status berita ini menjadi ${item.is_published ? 'Draft' : 'Published'}?`,
    )
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      const payload = {
        title: String(item.title || '').trim(),
        category: String(item.category || '').trim(),
        summary: String(item.summary || '').trim(),
        image_url: String(item.image_url || '').trim() || undefined,
        published_at: item.published_at ? String(item.published_at).slice(0, 10) : '',
        is_published: !Boolean(item.is_published),
        sort_order: Number(item.sort_order || 0),
      }
      await api.put(`/news/${item.id}`, payload)
      setSuccessTone('ok')
      setSuccess('Status publish berhasil diperbarui.')
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
    } catch (err) {
      console.error('Gagal toggle publish berita', err)
      setError(formatAdminApiError(err, 'Mengubah status publish berita', describeNewsZodPath))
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
            <h3 className="text-lg font-bold text-slate-900">Kelola Berita Desa</h3>
            <p className="text-sm text-slate-500">
              Data ini dipakai untuk halaman publik Berita &amp; Informasi.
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
              Tambah Berita
            </button>
            <button
              type="button"
              onClick={() => loadData()}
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
          <div className="md:col-span-5">
            <input
              value={filter.q}
              onChange={(e) => setFilter((p) => ({ ...p, q: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Cari judul/ringkasan..."
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={filter.category}
              onChange={(e) => setFilter((p) => ({ ...p, category: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.category} value={c.category}>
                  {c.category} ({c.total})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={filter.published}
              onChange={(e) => setFilter((p) => ({ ...p, published: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Semua Status</option>
              <option value="1">Published</option>
              <option value="0">Draft</option>
            </select>
          </div>
          <div className="md:col-span-12 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setNewsListPage(1)
                loadData(filter)
              }}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-bold hover:opacity-90 disabled:opacity-60"
            >
              Terapkan Filter
            </button>
            <button
              type="button"
              onClick={() => {
                const reset = { q: '', category: '', published: '' }
                setFilter(reset)
                setNewsListPage(1)
                loadData(reset)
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
                  {editingId ? `Edit Berita (ID: ${editingId})` : 'Tambah Berita Baru'}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingId
                    ? 'Simpan untuk menerapkan perubahan ke halaman publik.'
                    : 'Tulis judul singkat dan ringkasan, lalu atur status publish.'}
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
                <form
                  onSubmit={createItem}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
          <div className="md:col-span-5 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Judul</label>
            <input
              value={creating.title}
              onChange={(e) =>
                setCreating((p) => ({
                  ...p,
                  title: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Judul berita"
              required
            />
          </div>
          <div className="md:col-span-3 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Kategori</label>
            <input
              value={creating.category}
              onChange={(e) =>
                setCreating((p) => ({
                  ...p,
                  category: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Pemerintahan / Sosial / ..."
              required
            />
          </div>
          <div className="md:col-span-4 space-y-1">
            <label className="text-xs font-semibold text-slate-500">
              Tanggal Publikasi
            </label>
            <input
              type="date"
              value={creating.published_at}
              onChange={(e) =>
                setCreating((p) => ({
                  ...p,
                  published_at: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-12 space-y-2 min-w-0">
            <label className="text-xs font-semibold text-slate-500">
              Gambar (opsional, unggah dari perangkat)
            </label>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-start min-w-0">
              <div className="w-full max-w-full sm:w-40 sm:max-w-[10rem] sm:flex-shrink-0 aspect-video rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center mx-auto sm:mx-0">
                {mediaSrc(creating.image_url) ? (
                  <img
                    src={mediaSrc(creating.image_url)}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="material-symbols-outlined text-slate-400 text-3xl">image</span>
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                <input
                  type="file"
                  accept="image/*"
                  disabled={loading || uploadingNewsCreate}
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    if (!file.type.startsWith('image/')) {
                      window.alert('Pilih file gambar (mis. JPG, PNG, atau WebP).')
                      return
                    }
                    setUploadingNewsCreate(true)
                    try {
                      const fd = new FormData()
                      fd.append('photo', file)
                      const res = await api.post('/uploads/news', fd, {
                        timeout: 120000,
                      })
                      const url = res.data?.url
                      if (!url) throw new Error('Respon tidak valid')
                      setCreating((p) => ({ ...p, image_url: url }))
                    } catch (err) {
                      console.error(err)
                      window.alert(
                        err?.response?.data?.message || 'Gagal mengunggah gambar.',
                      )
                    } finally {
                      setUploadingNewsCreate(false)
                    }
                  }}
                  className="block w-full min-w-0 max-w-full text-xs sm:text-sm text-slate-600 file:mr-2 sm:file:mr-3 file:py-2 file:px-2 sm:file:px-3 file:rounded-lg file:border-0 file:text-xs sm:file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
                />
                {creating.image_url ? (
                  <button
                    type="button"
                    disabled={uploadingNewsCreate}
                    onClick={() => setCreating((p) => ({ ...p, image_url: '' }))}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 w-fit disabled:opacity-60"
                  >
                    Hapus gambar
                  </button>
                ) : null}
                {uploadingNewsCreate ? (
                  <p className="text-xs text-slate-500">Mengunggah...</p>
                ) : null}
              </div>
            </div>
          </div>
          <div className="md:col-span-12 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Ringkasan</label>
            <textarea
              value={creating.summary}
              onChange={(e) =>
                setCreating((p) => ({
                  ...p,
                  summary: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm min-h-[80px]"
              placeholder="Ringkasan singkat isi berita..."
              required
            />
          </div>
          <div className="md:col-span-12 flex items-center justify-between gap-3 pt-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={creating.is_published}
                onChange={(e) =>
                  setCreating((p) => ({
                    ...p,
                    is_published: e.target.checked,
                  }))
                }
              />
              Publish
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
                {loading ? 'Menyimpan...' : 'Tambah Berita'}
              </button>
            </div>
          </div>
                </form>
              ) : editing ? (
                <form
                  onSubmit={saveEdit}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                  <div className="md:col-span-5 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Judul</label>
                    <input
                      value={editing.title}
                      onChange={(e) =>
                        setEditing((p) => ({
                          ...p,
                          title: e.target.value,
                        }))
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Kategori</label>
                    <input
                      value={editing.category}
                      onChange={(e) =>
                        setEditing((p) => ({
                          ...p,
                          category: e.target.value,
                        }))
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">
                      Tanggal Publikasi
                    </label>
                    <input
                      type="date"
                      value={editing.published_at}
                      onChange={(e) =>
                        setEditing((p) => ({
                          ...p,
                          published_at: e.target.value,
                        }))
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="md:col-span-12 space-y-2 min-w-0">
                    <label className="text-xs font-semibold text-slate-500">
                      Gambar (opsional, unggah dari perangkat)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-start min-w-0">
                      <div className="w-full max-w-full sm:w-40 sm:max-w-[10rem] sm:flex-shrink-0 aspect-video rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center mx-auto sm:mx-0">
                        {mediaSrc(editing.image_url) ? (
                          <img
                            src={mediaSrc(editing.image_url)}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="material-symbols-outlined text-slate-400 text-3xl">image</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          disabled={loading || uploadingNewsEdit}
                          onChange={async (e) => {
                            const file = e.target.files?.[0]
                            e.target.value = ''
                            if (!file) return
                            if (!file.type.startsWith('image/')) {
                              window.alert('Pilih file gambar (mis. JPG, PNG, atau WebP).')
                              return
                            }
                            setUploadingNewsEdit(true)
                            try {
                              const fd = new FormData()
                              fd.append('photo', file)
                              const res = await api.post('/uploads/news', fd, {
                                timeout: 120000,
                              })
                              const url = res.data?.url
                              if (!url) throw new Error('Respon tidak valid')
                              setEditing((p) => (p ? { ...p, image_url: url } : p))
                            } catch (err) {
                              console.error(err)
                              window.alert(
                                err?.response?.data?.message || 'Gagal mengunggah gambar.',
                              )
                            } finally {
                              setUploadingNewsEdit(false)
                            }
                          }}
                          className="block w-full min-w-0 max-w-full text-xs sm:text-sm text-slate-600 file:mr-2 sm:file:mr-3 file:py-2 file:px-2 sm:file:px-3 file:rounded-lg file:border-0 file:text-xs sm:file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
                        />
                        {editing.image_url ? (
                          <button
                            type="button"
                            disabled={uploadingNewsEdit}
                            onClick={() => setEditing((p) => (p ? { ...p, image_url: '' } : p))}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-700 w-fit disabled:opacity-60"
                          >
                            Hapus gambar
                          </button>
                        ) : null}
                        {uploadingNewsEdit ? (
                          <p className="text-xs text-slate-500">Mengunggah...</p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className="md:col-span-12 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Ringkasan</label>
                    <textarea
                      value={editing.summary}
                      onChange={(e) =>
                        setEditing((p) => ({
                          ...p,
                          summary: e.target.value,
                        }))
                      }
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm min-h-[80px]"
                      required
                    />
                  </div>
                  <div className="md:col-span-12 flex items-center justify-between gap-3 pt-2">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={editing.is_published}
                        onChange={(e) =>
                          setEditing((p) => ({
                            ...p,
                            is_published: e.target.checked,
                          }))
                        }
                      />
                      Publish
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

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 w-full min-w-0 overflow-x-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
          <h4 className="font-bold text-slate-900">Daftar Berita</h4>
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
          <p className="text-sm text-slate-500">Belum ada berita.</p>
        ) : (
          <>
            {/* Mobile: kartu per berita */}
            <div className="space-y-3 md:hidden">
              {newsPageItems.map((it) => (
                <div
                  key={it.id}
                  className="border border-slate-200 rounded-xl p-3 space-y-2 text-sm bg-white"
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="pt-0.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(String(it.id))}
                        onChange={(e) => {
                          const id = String(it.id)
                          setSelectedIds((prev) =>
                            e.target.checked ? Array.from(new Set(prev.concat(id))) : prev.filter((x) => x !== id),
                          )
                        }}
                      />
                    </label>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 break-words">
                        {it.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">ID: {it.id}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => quickTogglePublish(it)}
                      disabled={loading}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap ${
                        it.is_published
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      } disabled:opacity-60`}
                    >
                      {it.is_published ? 'Published' : 'Draft'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200 font-medium">
                      {it.category || 'Tanpa kategori'}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span>{formatDateId(it.published_at || it.created_at)}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {it.summary}
                  </p>
                  <div className="flex items-center justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => startEdit(it)}
                      className="text-xs font-bold text-slate-900 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem(it.id)}
                      className="text-xs font-bold text-rose-600 hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop: tabel lebar */}
            <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead className="bg-slate-50">
                  <tr>
                    {[
                      'Pilih',
                      'Judul',
                      'Kategori',
                      'Tanggal',
                      'Ringkasan',
                      'Status',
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
                  {newsPageItems.map((it) => (
                    <tr key={it.id} className="hover:bg-slate-50/50 align-top">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(String(it.id))}
                          onChange={(e) => {
                            const id = String(it.id)
                            setSelectedIds((prev) =>
                              e.target.checked ? Array.from(new Set(prev.concat(id))) : prev.filter((x) => x !== id),
                            )
                          }}
                        />
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{it.title}</div>
                        <div className="text-xs text-slate-500 mt-1">ID: {it.id}</div>
                      </td>
                      <td className="p-3 text-sm">{it.category}</td>
                      <td className="p-3 text-sm">
                        {formatDateId(it.published_at || it.created_at)}
                      </td>
                      <td className="p-3 text-xs text-slate-600 max-w-xs">
                        <div className="line-clamp-3">{it.summary}</div>
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => quickTogglePublish(it)}
                          disabled={loading}
                          className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                            it.is_published
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          } disabled:opacity-60`}
                        >
                          {it.is_published ? 'Published' : 'Draft'}
                        </button>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEdit(it)}
                            className="text-xs font-bold text-slate-900 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteItem(it.id)}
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

            {items.length > NEWS_PAGE_SIZE ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-500 tabular-nums">
                  Menampilkan{' '}
                  {(Math.min(newsListPage, newsTotalPages) - 1) * NEWS_PAGE_SIZE + 1}–
                  {Math.min(
                    Math.min(newsListPage, newsTotalPages) * NEWS_PAGE_SIZE,
                    items.length,
                  )}{' '}
                  dari {items.length}
                </p>
                <div className="flex items-center justify-end gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={Math.min(newsListPage, newsTotalPages) <= 1 || loading}
                    onClick={() => setNewsListPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Kembali
                  </button>
                  <span className="text-xs text-slate-600 tabular-nums px-1">
                    {Math.min(newsListPage, newsTotalPages)} / {newsTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={
                      Math.min(newsListPage, newsTotalPages) >= newsTotalPages || loading
                    }
                    onClick={() =>
                      setNewsListPage((p) => Math.min(newsTotalPages, p + 1))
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

      {/*

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Kelola Agenda Desa</h3>
            <p className="text-sm text-slate-500">
              Data ini dipakai untuk tampilan Agenda di halaman utama.
              {formattedAgendaUpdatedAt ? ` (Refresh: ${formattedAgendaUpdatedAt})` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadAgenda()}
              disabled={loading}
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60"
            >
              {loading ? 'Memuat...' : 'Muat Ulang'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
        <div>
          <h4 className="font-bold text-slate-900">Tambah Agenda Desa</h4>
          <p className="text-xs text-slate-500">
            Isi judul, tanggal kegiatan, lokasi, dan keterangan singkat.
          </p>
        </div>
        <form
          onSubmit={createAgenda}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-5 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Judul Agenda</label>
            <input
              value={agendaCreating.title}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  title: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Contoh: Rapat Musyawarah Desa"
              required
            />
          </div>
          <div className="md:col-span-3 space-y-1">
            <label className="text-xs font-semibold text-slate-500">
              Tanggal Kegiatan (YYYY-MM-DD)
            </label>
            <input
              value={agendaCreating.date}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  date: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="2024-10-12"
            />
          </div>
          <div className="md:col-span-4 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Lokasi (opsional)</label>
            <input
              value={agendaCreating.location}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  location: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Balai Desa / Lokasi kegiatan"
            />
          </div>
          <div className="md:col-span-12 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Keterangan</label>
            <textarea
              value={agendaCreating.description}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  description: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm min-h-[80px]"
              placeholder="Keterangan singkat mengenai kegiatan..."
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Urutan</label>
            <input
              type="number"
              value={agendaCreating.sort_order}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  sort_order: Number(e.target.value || 0),
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-12 flex items-center justify-between gap-3 pt-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={agendaCreating.is_published}
                onChange={(e) =>
                  setAgendaCreating((p) => ({
                    ...p,
                    is_published: e.target.checked,
                  }))
                }
              />
              Publish ke Halaman Utama
            </label>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
            >
              {loading ? 'Menyimpan...' : 'Tambah Agenda'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h4 className="font-bold text-slate-900">Daftar Agenda Desa</h4>
          <p className="text-xs text-slate-500">
            Agenda yang berstatus publish akan tampil di section Agenda pada halaman utama.
          </p>
        </div>

        {agendaItems.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada agenda.</p>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    'Judul',
                    'Tanggal',
                    'Lokasi',
                    'Keterangan',
                    'Status',
                    'Urutan',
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
                {agendaItems.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/50 align-top">
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{it.title}</div>
                      <div className="text-xs text-slate-500 mt-1">ID: {it.id}</div>
                    </td>
                    <td className="p-3 text-sm">{formatDateId(it.date)}</td>
                    <td className="p-3 text-sm">{it.location || '-'}</td>
                    <td className="p-3 text-xs text-slate-600 max-w-xs">
                      <div className="line-clamp-3">{it.description}</div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex px-3 py-1 rounded-lg text-xs font-bold border ${
                          it.is_published
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {it.is_published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="p-3 text-sm font-semibold">
                      {Number(it.sort_order || 0)}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => startAgendaEdit(it)}
                          className="text-xs font-bold text-slate-900 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAgenda(it.id)}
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
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Kelola Agenda Desa</h3>
            <p className="text-sm text-slate-500">
              Data ini dipakai untuk tampilan Agenda di halaman utama.
              {formattedAgendaUpdatedAt ? ` (Refresh: ${formattedAgendaUpdatedAt})` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadAgenda()}
              disabled={loading}
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60"
            >
              {loading ? 'Memuat...' : 'Muat Ulang'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
        <div>
          <h4 className="font-bold text-slate-900">Tambah Agenda Desa</h4>
          <p className="text-xs text-slate-500">
            Isi judul, tanggal kegiatan, lokasi, dan keterangan singkat.
          </p>
        </div>
        <form
          onSubmit={createAgenda}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-5 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Judul Agenda</label>
            <input
              value={agendaCreating.title}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  title: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Contoh: Rapat Musyawarah Desa"
              required
            />
          </div>
          <div className="md:col-span-3 space-y-1">
            <label className="text-xs font-semibold text-slate-500">
              Tanggal Kegiatan (YYYY-MM-DD)
            </label>
            <input
              value={agendaCreating.date}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  date: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="2024-10-12"
            />
          </div>
          <div className="md:col-span-4 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Lokasi (opsional)</label>
            <input
              value={agendaCreating.location}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  location: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Balai Desa / Lokasi kegiatan"
            />
          </div>
          <div className="md:col-span-12 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Keterangan</label>
            <textarea
              value={agendaCreating.description}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  description: e.target.value,
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm min-h-[80px]"
              placeholder="Keterangan singkat mengenai kegiatan..."
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-slate-500">Urutan</label>
            <input
              type="number"
              value={agendaCreating.sort_order}
              onChange={(e) =>
                setAgendaCreating((p) => ({
                  ...p,
                  sort_order: Number(e.target.value || 0),
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-12 flex items-center justify-between gap-3 pt-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={agendaCreating.is_published}
                onChange={(e) =>
                  setAgendaCreating((p) => ({
                    ...p,
                    is_published: e.target.checked,
                  }))
                }
              />
              Publish ke Halaman Utama
            </label>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
            >
              {loading ? 'Menyimpan...' : 'Tambah Agenda'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h4 className="font-bold text-slate-900">Daftar Agenda Desa</h4>
          <p className="text-xs text-slate-500">
            Agenda yang berstatus publish akan tampil di section Agenda pada halaman utama.
          </p>
        </div>

        {agendaItems.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada agenda.</p>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    'Judul',
                    'Tanggal',
                    'Lokasi',
                    'Keterangan',
                    'Status',
                    'Urutan',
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
                {agendaItems.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/50 align-top">
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{it.title}</div>
                      <div className="text-xs text-slate-500 mt-1">ID: {it.id}</div>
                    </td>
                    <td className="p-3 text-sm">{formatDateId(it.date)}</td>
                    <td className="p-3 text-sm">{it.location || '-'}</td>
                    <td className="p-3 text-xs text-slate-600 max-w-xs">
                      <div className="line-clamp-3">{it.description}</div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex px-3 py-1 rounded-lg text-xs font-bold border ${
                          it.is_published
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {it.is_published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="p-3 text-sm font-semibold">
                      {Number(it.sort_order || 0)}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => startAgendaEdit(it)}
                          className="text-xs font-bold text-slate-900 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAgenda(it.id)}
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
        )}
      </div>

      */}

      {agendaEditingId && agendaEditing && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 w-full min-w-0 overflow-x-hidden">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3">
            <div>
              <h4 className="font-bold text-slate-900">
                Edit Agenda (ID: {agendaEditingId})
              </h4>
              <p className="text-xs text-slate-500">
                Simpan untuk menerapkan perubahan ke tampilan Agenda di halaman utama.
              </p>
            </div>
            <button
              type="button"
              onClick={cancelAgendaEdit}
              className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Tutup
            </button>
          </div>

          <form
            onSubmit={saveAgendaEdit}
            className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-5 space-y-1">
              <label className="text-xs font-semibold text-slate-500">Judul Agenda</label>
              <input
                value={agendaEditing.title}
                onChange={(e) =>
                  setAgendaEditing((p) => ({
                    ...p,
                    title: e.target.value,
                  }))
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="md:col-span-3 space-y-1">
              <label className="text-xs font-semibold text-slate-500">Tanggal Kegiatan</label>
              <input
                value={agendaEditing.date}
                onChange={(e) =>
                  setAgendaEditing((p) => ({
                    ...p,
                    date: e.target.value,
                  }))
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                placeholder="YYYY-MM-DD"
              />
            </div>
            <div className="md:col-span-4 space-y-1">
              <label className="text-xs font-semibold text-slate-500">Lokasi (opsional)</label>
              <input
                value={agendaEditing.location}
                onChange={(e) =>
                  setAgendaEditing((p) => ({
                    ...p,
                    location: e.target.value,
                  }))
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-12 space-y-1">
              <label className="text-xs font-semibold text-slate-500">Keterangan</label>
              <textarea
                value={agendaEditing.description}
                onChange={(e) =>
                  setAgendaEditing((p) => ({
                    ...p,
                    description: e.target.value,
                  }))
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm min-h-[80px]"
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-slate-500">Urutan</label>
              <input
                type="number"
                value={agendaEditing.sort_order}
                onChange={(e) =>
                  setAgendaEditing((p) => ({
                    ...p,
                    sort_order: Number(e.target.value || 0),
                  }))
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-12 flex items-center justify-between gap-3 pt-2">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={agendaEditing.is_published}
                  onChange={(e) =>
                    setAgendaEditing((p) => ({
                      ...p,
                      is_published: e.target.checked,
                    }))
                  }
                />
                Publish ke Halaman Utama
              </label>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
              >
                {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default NewsPage




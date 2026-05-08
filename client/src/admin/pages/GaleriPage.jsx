import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

const GALLERY_PAGE_SIZE = 10

function describeGaleriZodPath(path) {
  if (!Array.isArray(path) || path.length === 0) return 'Formulir'
  const [a] = path
  if (a === 'title') return 'Judul'
  if (a === 'category') return 'Kategori'
  if (a === 'image_url') return 'Foto galeri'
  if (a === 'location') return 'Lokasi'
  if (a === 'taken_at') return 'Tanggal foto'
  if (a === 'is_published') return 'Status publish'
  if (a === 'sort_order') return 'Urutan'
  return path.join(' → ')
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

async function uploadGalleryImage(file) {
  const fd = new FormData()
  fd.append('photo', file)
  const res = await api.post('/uploads/gallery', fd, { timeout: 120000 })
  const url = res.data?.url
  if (!url) throw new Error('Respon upload tidak valid')
  return url
}

async function uploadGalleryImages(files) {
  const arr = Array.from(files || []).filter(Boolean)
  if (arr.length === 0) return []
  const fd = new FormData()
  for (const f of arr) fd.append('photos', f)
  const res = await api.post('/uploads/gallery', fd, { timeout: 300000 })
  const urls = res.data?.urls
  if (!Array.isArray(urls)) throw new Error('Respon upload batch tidak valid')
  return urls
}

function filenameBase(name) {
  const v = String(name || '').trim()
  if (!v) return ''
  return v.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim()
}

function ImagePickField({
  label,
  value,
  onChange,
  busyKey,
  uploadingKey,
  setUploadingKey,
  disabled,
}) {
  const src = mediaSrc(value)
  const busy = uploadingKey === busyKey

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || disabled || busy) return
    if (!file.type.startsWith('image/')) {
      window.alert('Pilih file gambar (mis. JPG, PNG, atau WebP).')
      return
    }
    setUploadingKey(busyKey)
    try {
      const url = await uploadGalleryImage(file)
      onChange(url)
    } catch (err) {
      console.error(err)
      window.alert(err?.response?.data?.message || err?.message || 'Gagal mengunggah foto.')
    } finally {
      setUploadingKey(null)
    }
  }

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold text-slate-500">{label}</label>
      <div className="flex items-start gap-3">
        <div className="w-24 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex-shrink-0 flex items-center justify-center">
          {src ? (
            <img src={src} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="material-symbols-outlined text-slate-400 text-2xl">image</span>
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <input
            type="file"
            accept="image/*"
            disabled={disabled || busy}
            onChange={onFile}
            className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
          />
          {value ? (
            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => onChange('')}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 w-fit disabled:opacity-60"
            >
              Hapus foto
            </button>
          ) : null}
          {busy ? <p className="text-xs text-slate-500">Mengunggah...</p> : null}
        </div>
      </div>
      <p className="text-[11px] text-slate-500">Maks. 2 MB. Tipe: JPG, PNG, WebP, GIF.</p>
    </div>
  )
}

function BulkImagePickField({
  label,
  items,
  setItems,
  uploadingKey,
  setUploadingKey,
  disabled,
  onNotify,
  onError,
}) {
  const busy = uploadingKey === 'create-bulk'
  const inputId = useId()
  const inputRef = useRef(null)

  async function ingestFiles(fileList) {
    const arr = Array.from(fileList || [])
    const images = arr.filter(Boolean)
    if (images.length === 0) return

    const temp = images.map((file, idx) => {
      const key = `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 9)}`
      const previewUrl = (() => {
        try {
          return URL.createObjectURL(file)
        } catch {
          return ''
        }
      })()
      return {
        key,
        url: previewUrl,
        title: filenameBase(file?.name) || 'Foto galeri',
        _previewUrl: previewUrl,
        _uploading: true,
      }
    })
    setItems((prev) => prev.concat(temp))

    setUploadingKey('create-bulk')
    try {
      const urls = await uploadGalleryImages(images)
      setItems((prev) =>
        prev.map((it) => {
          const tIdx = temp.findIndex((t) => t.key === it.key)
          if (tIdx === -1) return it
          const nextUrl = urls[tIdx]
          if (it?._previewUrl) {
            try {
              URL.revokeObjectURL(it._previewUrl)
            } catch {
              // ignore
            }
          }
          return {
            ...it,
            url: String(nextUrl || '').trim() || it.url,
            _previewUrl: undefined,
            _uploading: false,
          }
        }),
      )
      if (typeof onNotify === 'function') {
        onNotify(urls.length > 1 ? `${urls.length} foto berhasil diunggah.` : 'Foto berhasil diunggah.')
      }
    } catch (err) {
      console.error(err)
      const msg = err?.response?.data?.message || err?.message || 'Gagal mengunggah foto.'
      if (typeof onError === 'function') onError(msg)
      // Keep previews so user knows file was selected.
      setItems((prev) =>
        prev.map((it) => {
          const isTemp = temp.some((t) => t.key === it.key)
          if (!isTemp) return it
          return { ...it, _uploading: false, _error: msg }
        }),
      )
    } finally {
      setUploadingKey(null)
    }
  }

  function onFileInput(e) {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (disabled || busy) return
    ingestFiles(files)
  }

  function onDragOver(e) {
    e.preventDefault()
    e.stopPropagation()
  }

  function onDrop(e) {
    e.preventDefault()
    e.stopPropagation()
    if (disabled || busy) return
    ingestFiles(e.dataTransfer?.files)
  }

  return (
    <div className="space-y-2" onDragOver={onDragOver} onDrop={onDrop}>
      <label className="text-xs font-semibold text-slate-500">{label}</label>

      <div
        className={`rounded-2xl border-2 border-dashed p-4 sm:p-6 bg-slate-50/60 transition ${
          disabled || busy ? 'opacity-60' : 'hover:bg-slate-50'
        }`}
      >
        <div className="flex flex-col items-center justify-center gap-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center">
            <span className="material-symbols-outlined text-slate-500">upload</span>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900">Upload gambar</p>
            <p className="text-xs text-slate-500">
              Drag & drop file di sini, atau pilih dari perangkat.
            </p>
          </div>

          <div className="flex items-center justify-center gap-2">
            <label
              htmlFor={inputId}
              className={`px-4 py-2 rounded-full bg-primary text-white text-sm font-bold hover:bg-primary/90 ${
                disabled || busy ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
              }`}
              onClick={() => {
                // Fallback in case label->input click is blocked by browser quirks.
                const el = inputRef.current
                if (!el || disabled || busy) return
                if (typeof el.showPicker === 'function') el.showPicker()
                else el.click?.()
              }}
            >
              Pilih Gambar
            </label>
            <input
              id={inputId}
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              disabled={disabled || busy}
              onChange={onFileInput}
              className="sr-only"
            />
          </div>

          {busy ? <p className="text-xs text-slate-500">Mengunggah...</p> : null}
          <p className="text-[11px] text-slate-500">Maks. 2 MB per file. Tipe: JPG, PNG, WebP, GIF.</p>
        </div>
      </div>

      {items.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600">
              {items.length} foto siap ditambahkan
            </p>
            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => setItems([])}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 disabled:opacity-60"
            >
              Hapus semua
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map((it, idx) => (
              <div key={it.key} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                <div className="w-full h-32 rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                  <img src={mediaSrc(it.url)} alt="" className="w-full h-full object-cover" />
                </div>
                {it._uploading ? (
                  <p className="text-[11px] text-slate-500">Mengunggah...</p>
                ) : it._error ? (
                  <p className="text-[11px] text-rose-600">{it._error}</p>
                ) : null}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500">
                    Judul <span className="text-rose-600">*</span>
                  </label>
                  <input
                    value={it.title}
                    onChange={(e) => {
                      const v = e.target.value
                      setItems((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, title: v } : p)),
                      )
                    }}
                    className={`w-full border rounded-lg px-3 py-2 text-sm ${
                      String(it.title || '').trim()
                        ? 'border-slate-200'
                        : 'border-rose-300 focus:border-rose-400 focus:ring-rose-200'
                    }`}
                    placeholder="Judul foto"
                    disabled={disabled || busy}
                    required
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={disabled || busy}
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 disabled:opacity-60"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

const FALLBACK_NEW = {
  title: '',
  category: 'Pemerintahan',
  image_url: '',
  location: '',
  taken_at: '',
  is_published: true,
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

function GaleriPage({ isActive }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [successTone, setSuccessTone] = useState('ok')
  const [uploadingKey, setUploadingKey] = useState(null)
  const [formModalOpen, setFormModalOpen] = useState(false)

  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [updatedAt, setUpdatedAt] = useState('')

  const [filter, setFilter] = useState({ q: '', category: '', published: '' })

  const [creating, setCreating] = useState(FALLBACK_NEW)
  const [creatingUploads, setCreatingUploads] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [editing, setEditing] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])

  const [galleryListPage, setGalleryListPage] = useState(1)

  const formattedUpdatedAt = useMemo(() => {
    if (!updatedAt) return ''
    try {
      return new Date(updatedAt).toLocaleString('id-ID')
    } catch {
      return String(updatedAt)
    }
  }, [updatedAt])

  const galleryTotalPages = Math.max(1, Math.ceil(items.length / GALLERY_PAGE_SIZE) || 1)

  useEffect(() => {
    if (!isActive) return
    if (galleryListPage > galleryTotalPages) setGalleryListPage(galleryTotalPages)
  }, [isActive, items.length, galleryListPage, galleryTotalPages])

  useEffect(() => {
    const validIds = new Set(items.map((it) => String(it.id)))
    setSelectedIds((prev) => prev.filter((id) => validIds.has(String(id))))
  }, [items])

  const galleryPageItems = useMemo(() => {
    const page = Math.min(Math.max(1, galleryListPage), galleryTotalPages)
    const start = (page - 1) * GALLERY_PAGE_SIZE
    return items.slice(start, start + GALLERY_PAGE_SIZE)
  }, [items, galleryListPage, galleryTotalPages])

  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      window.scrollTo(0, 0)
    }
  }

  async function loadData(nextFilter = filter, options = {}) {
    const { keepSuccess = false } = options
    const baseParams = {}
    if (nextFilter.q && nextFilter.q.trim()) baseParams.q = nextFilter.q.trim()
    if (nextFilter.category && nextFilter.category.trim()) {
      baseParams.category = nextFilter.category.trim()
    }
    if (nextFilter.published === '0' || nextFilter.published === '1') {
      baseParams.published = nextFilter.published
    }

    setLoading(true)
    setError('')
    if (!keepSuccess) {
      setSuccess('')
      setSuccessTone('ok')
    }
    try {
      const pageLimit = 100
      let page = 1
      let merged = []
      let catRows = []
      let totalFromServer = null

      for (;;) {
        const res = await api.get('/gallery/admin', {
          params: { ...baseParams, page, limit: pageLimit },
        })
        const batch = Array.isArray(res.data?.items) ? res.data.items : []
        if (catRows.length === 0 && Array.isArray(res.data?.categories)) {
          catRows = res.data.categories
        }
        if (totalFromServer === null && res.data?.pagination != null) {
          const t = Number(res.data.pagination.total)
          if (Number.isFinite(t)) totalFromServer = t
        }
        merged = merged.concat(batch)

        const gotAll =
          batch.length === 0 ||
          (totalFromServer !== null && merged.length >= totalFromServer) ||
          batch.length < pageLimit

        if (gotAll) break
        page += 1
        if (page > 1000) break
      }

      setItems(merged)
      setCategories(catRows)
      setUpdatedAt(new Date().toISOString())
    } catch (err) {
      console.error('Gagal memuat galeri', err)
      setError(formatAdminApiError(err, 'Memuat galeri', describeGaleriZodPath))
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
    setGalleryListPage(1)
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  function cancelEdit() {
    setEditingId(null)
    setEditing(null)
  }

  function closeFormModal() {
    setFormModalOpen(false)
    cancelEdit()
  }

  function startCreate() {
    setCreating(FALLBACK_NEW)
    setCreatingUploads([])
    cancelEdit()
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    setFormModalOpen(true)
  }

  function startEdit(item) {
    setEditingId(item.id)
    setEditing({
      title: item.title || '',
      category: item.category || '',
      image_url: item.image_url || '',
      location: item.location || '',
      taken_at: item.taken_at ? String(item.taken_at).slice(0, 10) : '',
      is_published: Boolean(item.is_published),
      sort_order: Number(item.sort_order || 0),
    })
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    setFormModalOpen(true)
  }

  async function createItem(e) {
    e?.preventDefault?.()
    if (creatingUploads.some((it) => it?._uploading)) {
      setError('Tunggu sampai semua foto selesai diunggah.')
      scrollToTop()
      return
    }

    if (!String(creating.title || '').trim()) {
      setError('Judul wajib diisi.')
      scrollToTop()
      return
    }
    if (!String(creating.category || '').trim()) {
      setError('Kategori wajib diisi.')
      scrollToTop()
      return
    }
    if (!String(creating.taken_at || '').trim()) {
      setError('Tanggal foto wajib diisi.')
      scrollToTop()
      return
    }
    if (!String(creating.location || '').trim()) {
      setError('Lokasi wajib diisi.')
      scrollToTop()
      return
    }

    const missingTitle = creatingUploads.some((it) => {
      const url = String(it?.url || '').trim()
      if (!url) return false
      return !String(it?.title || '').trim()
    })
    if (missingTitle) {
      setError('Judul untuk setiap foto wajib diisi.')
      scrollToTop()
      return
    }

    const readyUploads = creatingUploads.filter((it) => {
      const url = String(it?.url || '').trim()
      return url && !url.startsWith('blob:') && (url.startsWith('/uploads/') || /^https?:\/\//i.test(url))
    })
    const ok = window.confirm(
      readyUploads.length > 1
        ? `Tambahkan ${readyUploads.length} item galeri baru?`
        : 'Tambahkan item galeri baru?',
    )
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      if (readyUploads.length === 0 && !String(creating.image_url || '').trim()) {
        setError('Minimal 1 foto galeri wajib diunggah.')
        scrollToTop()
        setLoading(false)
        return
      }

      const shared = {
        category: String(creating.category || '').trim(),
        location: String(creating.location || '').trim() || '',
        taken_at: String(creating.taken_at || '').trim() || '',
        is_published: Boolean(creating.is_published),
        sort_order: 0,
      }

      const batch =
        readyUploads.length > 0
          ? readyUploads.map((it) => ({
              // Jika hanya 1 foto, pakai Judul utama sebagai title item.
              title:
                readyUploads.length === 1
                  ? String(creating.title || '').trim()
                  : String(it.title || '').trim() || 'Foto galeri',
              image_url: String(it.url || '').trim(),
            }))
          : [
              {
                title: String(creating.title || '').trim(),
                image_url: String(creating.image_url || '').trim(),
              },
            ]

      for (const it of batch) {
        const payload = {
          title: it.title,
          category: shared.category,
          image_url: it.image_url,
          location: shared.location,
          taken_at: shared.taken_at,
          is_published: shared.is_published,
          sort_order: 0,
        }
        await api.post('/gallery', payload)
      }

      setCreating(FALLBACK_NEW)
      setCreatingUploads([])
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
      setSuccessTone('ok')
      setSuccess(
        batch.length > 1
          ? `${batch.length} item galeri berhasil ditambahkan.`
          : 'Item galeri berhasil ditambahkan.',
      )
      closeFormModal()
    } catch (err) {
      console.error('Gagal membuat item galeri', err)
      setError(formatAdminApiError(err, 'Menambah item galeri', describeGaleriZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function saveEdit(e) {
    e?.preventDefault?.()
    if (!editingId || !editing) return
    const ok = window.confirm('Simpan perubahan item galeri ini?')
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      if (!String(editing.image_url || '').trim()) {
        setError('Foto galeri wajib diunggah.')
        scrollToTop()
        setLoading(false)
        return
      }
      // Normalize payload: pastikan taken_at adalah string kosong jika tidak ada
      const payload = {
        title: String(editing.title || '').trim(),
        category: String(editing.category || '').trim(),
        image_url: String(editing.image_url || '').trim(),
        location: String(editing.location || '').trim() || '',
        taken_at: String(editing.taken_at || '').trim() || '',
        is_published: Boolean(editing.is_published),
        sort_order: Number(editing.sort_order || 0),
      }
      
      await api.put(`/gallery/${editingId}`, payload)
      cancelEdit()
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
      setSuccessTone('ok')
      setSuccess('Perubahan item galeri berhasil disimpan.')
      closeFormModal()
    } catch (err) {
      console.error('Gagal update item galeri', err)
      setError(formatAdminApiError(err, 'Menyimpan item galeri', describeGaleriZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function deleteItem(id) {
    const ok = window.confirm('Hapus item galeri ini?')
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await api.delete(`/gallery/${id}`)
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
      setSuccessTone('ok')
      setSuccess('Item galeri berhasil dihapus.')
    } catch (err) {
      console.error('Gagal hapus item galeri', err)
      setError(formatAdminApiError(err, 'Menghapus item galeri', describeGaleriZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function deleteSelectedItems() {
    if (selectedIds.length === 0) return
    const total = selectedIds.length
    const ok = window.confirm(
      total > 1 ? `Hapus ${total} item galeri terpilih?` : 'Hapus 1 item galeri terpilih?',
    )
    if (!ok) return
    setLoading(true)
    setError('')
    setSuccess('')
    setSuccessTone('ok')
    try {
      await Promise.all(selectedIds.map((id) => api.delete(`/gallery/${id}`)))
      setSelectedIds([])
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
      setSuccessTone('ok')
      setSuccess(total > 1 ? `${total} item galeri berhasil dihapus.` : 'Item galeri berhasil dihapus.')
    } catch (err) {
      console.error('Gagal hapus item galeri terpilih', err)
      setError(formatAdminApiError(err, 'Menghapus item galeri terpilih', describeGaleriZodPath))
      scrollToTop()
    } finally {
      setLoading(false)
    }
  }

  async function quickTogglePublish(item) {
    const ok = window.confirm(
      `Ubah status item ini menjadi ${item.is_published ? 'Draft' : 'Published'}?`,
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
        image_url: String(item.image_url || '').trim(),
        location: String(item.location || '').trim() || '',
        taken_at: item.taken_at ? String(item.taken_at).slice(0, 10) : '',
        is_published: !Boolean(item.is_published),
        sort_order: Number(item.sort_order || 0),
      }
      await api.put(`/gallery/${item.id}`, payload)
      scrollToTop()
      await loadData(filter, { keepSuccess: true })
      setSuccessTone('ok')
      setSuccess('Status publish berhasil diperbarui.')
    } catch (err) {
      console.error('Gagal toggle publish', err)
      setError(formatAdminApiError(err, 'Mengubah status publish galeri', describeGaleriZodPath))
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
            <h3 className="text-lg font-bold text-slate-900">Kelola Galeri</h3>
            <p className="text-sm text-slate-500">
              Data ini dipakai untuk halaman publik Galeri.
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
              Tambah Galeri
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

        {/* Filter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <input
              value={filter.q}
              onChange={(e) => setFilter((p) => ({ ...p, q: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Cari judul/lokasi..."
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
                setGalleryListPage(1)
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
                setGalleryListPage(1)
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
                  {editingId ? `Edit Galeri (ID: ${editingId})` : 'Tambah Galeri'}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingId
                    ? 'Perbarui data item galeri.'
                    : 'Upload foto (drag & drop atau pilih file), lalu simpan.'}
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
                    <label className="text-xs font-semibold text-slate-500">
                      Judul <span className="text-rose-600">*</span>
                    </label>
                    <input
                      value={creating.title}
                      onChange={(e) => setCreating((p) => ({ ...p, title: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Judul kegiatan"
                      required
                    />
                  </div>
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">
                      Kategori <span className="text-rose-600">*</span>
                    </label>
                    <input
                      value={creating.category}
                      onChange={(e) => setCreating((p) => ({ ...p, category: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Pemerintahan / Pembangunan / ..."
                      required
                    />
                  </div>
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">
                      Tanggal foto <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="date"
                      value={creating.taken_at}
                      onChange={(e) => setCreating((p) => ({ ...p, taken_at: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">
                      Lokasi <span className="text-rose-600">*</span>
                    </label>
                    <input
                      value={creating.location}
                      onChange={(e) => setCreating((p) => ({ ...p, location: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Balai Desa / Dusun ..."
                      required
                    />
                  </div>
                  <div className="md:col-span-12 space-y-1">
                    <BulkImagePickField
                      label="Foto Galeri"
                      items={creatingUploads}
                      setItems={setCreatingUploads}
                      uploadingKey={uploadingKey}
                      setUploadingKey={setUploadingKey}
                      disabled={loading}
                      onNotify={(msg) => {
                        setError('')
                        setSuccessTone('ok')
                        setSuccess(msg)
                      }}
                      onError={(msg) => {
                        setSuccess('')
                        setSuccessTone('ok')
                        setError(msg)
                      }}
                    />
                  </div>
                  <div className="md:col-span-12 flex items-center justify-between gap-3 pt-2">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={creating.is_published}
                        onChange={(e) => setCreating((p) => ({ ...p, is_published: e.target.checked }))}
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
                        disabled={
                          loading ||
                          creatingUploads.some((it) => it?._uploading) ||
                          !String(creating.title || '').trim() ||
                          !String(creating.category || '').trim() ||
                          !String(creating.taken_at || '').trim() ||
                          !String(creating.location || '').trim() ||
                          creatingUploads.some((it) => {
                            const url = String(it?.url || '').trim()
                            if (!url) return false
                            return !String(it?.title || '').trim()
                          })
                        }
                        className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
                      >
                        {loading
                          ? 'Menyimpan...'
                          : creatingUploads.some((it) => it?._uploading)
                            ? 'Mengunggah...'
                            : creatingUploads.length > 1
                              ? `Tambah ${creatingUploads.length} Item`
                            : 'Tambah Item'}
                      </button>
                    </div>
                  </div>
                </form>
              ) : editing ? (
                <form onSubmit={saveEdit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-5 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Judul</label>
                    <input
                      value={editing.title}
                      onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Kategori</label>
                    <input
                      value={editing.category}
                      onChange={(e) => setEditing((p) => ({ ...p, category: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Tanggal foto</label>
                    <input
                      type="date"
                      value={editing.taken_at}
                      onChange={(e) => setEditing((p) => ({ ...p, taken_at: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="md:col-span-8 space-y-1">
                    <ImagePickField
                      label="Foto Galeri"
                      value={editing.image_url}
                      onChange={(url) => setEditing((p) => ({ ...p, image_url: url }))}
                      busyKey="edit"
                      uploadingKey={uploadingKey}
                      setUploadingKey={setUploadingKey}
                      disabled={loading}
                    />
                  </div>
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-xs font-semibold text-slate-500">Lokasi</label>
                    <input
                      value={editing.location}
                      onChange={(e) => setEditing((p) => ({ ...p, location: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="md:col-span-12 flex items-center justify-between gap-3 pt-2">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={editing.is_published}
                        onChange={(e) => setEditing((p) => ({ ...p, is_published: e.target.checked }))}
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

      {/* List */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 w-full min-w-0 overflow-x-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
          <h4 className="font-bold text-slate-900">Daftar Item</h4>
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
          <p className="text-sm text-slate-500">Belum ada item galeri.</p>
        ) : (
          <>
            {/* Mobile: kartu per item */}
            <div className="space-y-3 md:hidden">
              {galleryPageItems.map((it) => (
                <div
                  key={it.id}
                  className="border border-slate-200 rounded-xl p-3 space-y-3 text-sm bg-white"
                >
                  <div className="flex items-start gap-3">
                    <label className="pt-1">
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
                    <div className="w-24 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex-shrink-0">
                      <img
                        src={mediaSrc(it.image_url)}
                        alt={it.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-slate-900 break-words">
                        {it.title}
                      </p>
                      <p className="text-[11px] text-slate-500">ID: {it.id}</p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 mt-1">
                        <span className="px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200 font-medium">
                          {it.category || 'Tanpa kategori'}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span>{formatDateId(it.taken_at)}</span>
                        {it.location ? (
                          <>
                            <span className="text-slate-400">•</span>
                            <span className="truncate max-w-[120px]">{it.location}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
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
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => startEdit(it)}
                        className="font-bold text-slate-900 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(it.id)}
                        className="font-bold text-rose-600 hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop: tabel lebar */}
            <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse min-w-[920px]">
                <thead className="bg-slate-50">
                  <tr>
                    {['Pilih', 'Preview', 'Judul', 'Kategori', 'Tanggal', 'Lokasi', 'Status', 'Aksi'].map((h) => (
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
                  {galleryPageItems.map((it) => (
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
                        <div className="w-24 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                          <img
                            src={mediaSrc(it.image_url)}
                            alt={it.title}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{it.title}</div>
                        <div className="text-xs text-slate-500 mt-1">ID: {it.id}</div>
                      </td>
                      <td className="p-3 text-sm">{it.category}</td>
                      <td className="p-3 text-sm">{formatDateId(it.taken_at)}</td>
                      <td className="p-3 text-sm">{it.location || '-'}</td>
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

            {items.length > GALLERY_PAGE_SIZE ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
                <p className="text-xs text-slate-500 tabular-nums">
                  Menampilkan{' '}
                  {(Math.min(galleryListPage, galleryTotalPages) - 1) * GALLERY_PAGE_SIZE + 1}–
                  {Math.min(
                    Math.min(galleryListPage, galleryTotalPages) * GALLERY_PAGE_SIZE,
                    items.length,
                  )}{' '}
                  dari {items.length}
                </p>
                <div className="flex items-center justify-end gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={Math.min(galleryListPage, galleryTotalPages) <= 1 || loading}
                    onClick={() => setGalleryListPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Kembali
                  </button>
                  <span className="text-xs text-slate-600 tabular-nums px-1">
                    {Math.min(galleryListPage, galleryTotalPages)} / {galleryTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={
                      Math.min(galleryListPage, galleryTotalPages) >= galleryTotalPages || loading
                    }
                    onClick={() =>
                      setGalleryListPage((p) => Math.min(galleryTotalPages, p + 1))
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

export default GaleriPage



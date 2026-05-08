import { useEffect, useMemo, useState } from 'react'

import api from '../services/api.js'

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

const FALLBACK_ITEMS = [
  {
    title: 'Rapat Musyawarah Desa Semester I',
    category: 'Pemerintahan',
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAjHGT2sNk_tx1us9WUA8qICHWZSF88gLLbP0R_sa9iGQjzXdqMvZqOtXOHdJFMKUTmccto2gemet9R896vKdMDAly4NHVYAlwtq2yBvlI9YnnYMCv7eLpxnC0CSVCjfIdX4qajduW2l4K1Y_A7WRPtM4EbhoC3ctUM8Rjum1_Sh7FoLxzoT1f1I7DsEYnHYtEQT8ugtLhT5ZagfOR_aIZK5gcCR33s30TdPUg3gggcq6xKyOopmoWdW-3NDVUakwo4KBDb3rkPq58',
    taken_at: '2024-10-12',
    location: 'Balai Desa',
  },
  {
    title: 'Pengaspalan Jalan Dusun III',
    category: 'Pembangunan',
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC3RFveRh90Ouztly1dSPM4oNQG2U9vP8LyoUH4PllgVyUFtPZpZDk-VRqw8rfHoN7_gWsKZLFCQfjCQFwN5jWjIx6aZe1Qt6TcmlbJ0qkFbbJNofg2t3rMwNjknVlL5Vmd-ZsJWnpypNKJdBR3qsahRBEVgX4nrJpd-wjxlfc9sdZ-IcRscuyQwJ5bNPNgISUsWRQryrJmU8Hm1D-nx8p7DP38z4L27x4yNunTv5CP1lPmadHCS3_QKSjygWYBM72C0g4aY5YW_N8',
    taken_at: '2024-10-08',
    location: 'Dusun III',
  },
  {
    title: 'Penyaluran BLT Dana Desa Tahap IV',
    category: 'Sosial',
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCEscuXBtQ41Nt3fwUFcATm7m1UPacecscaPLAIzO7lq28P0_gIK8O_fmuriaZ3q87q1yXfq1NCBvggr65mckALTmeJNxePJj6tgR9Yj0Pz9GbOUJUrcvEcwONMbHG3UTpbUtVmxlexTS68ADuNESXAnvpdlyK9qVhkQs7YI8cBfMtmiUga63utKoOMiwFKGQCeKohbuAdC-7QaB3DBTpWZpDURhha-2qK4Rw_OM1I0tyyEMhrTee0E5zb_Jn-TiYXyX-NTrjobFjA',
    taken_at: '2024-10-05',
    location: 'Kantor Desa',
  },
  {
    title: 'Pelatihan Digital Marketing UMKM',
    category: 'Pemberdayaan',
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCSiOC0fcuDsEVD083pBTRj8FyfhxsxdHvFuJR3y3-18m9uzuwobCw0a7fyDdP5Qthlqzu3FntHl3I4pEPtc2fAan_9FAL7OHuMJThVvJXxxgUICeoa5MlrDQ1Tn9xRBUt0J4xgQWb1xfWaz6v8epHyLVbmNABDrLxtaOf3nTEbqcmq_LbV0x9haLYPGLMq10j3n-1HuBz38c3RHBfUowoAJ6kXtLBztYkDpPe0GpZo31-7j3nKPyxtqhNnA7oeVbfklDkvkBftyYw',
    taken_at: '2024-10-01',
    location: 'Ruang Komunitas',
  },
]

function fmtDate(d) {
  if (!d) return ''
  try {
    return new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return d
  }
}

function Galeri() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [previewItem, setPreviewItem] = useState(null)

  const [items, setItems] = useState(FALLBACK_ITEMS)
  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState('')

  const filtered = useMemo(() => {
    if (!activeCategory) return items
    return items.filter((x) => String(x?.category || '') === activeCategory)
  }, [items, activeCategory])

  useEffect(() => {
    if (!previewItem) return undefined
    function onKeyDown(e) {
      if (e.key === 'Escape') setPreviewItem(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [previewItem])

  useEffect(() => {
    let cancelled = false
    async function run() {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/gallery', { params: { limit: 100 } })
        const its = Array.isArray(res.data?.items) ? res.data.items : []
        const cats = Array.isArray(res.data?.categories) ? res.data.categories : []
        if (!cancelled) {
          setItems(its.length ? its : FALLBACK_ITEMS)
          setCategories(cats)
        }
      } catch (err) {
        console.error('Gagal memuat galeri', err)
        if (!cancelled) {
          setError(err?.response?.data?.message || 'Gagal memuat data. Menampilkan data cadangan.')
          setItems(FALLBACK_ITEMS)
          setCategories([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [])

  const totalFoto = items.length
  const totalKategori = categories.length || new Set(items.map((x) => x.category)).size

  return (
    <div className="max-w-7xl mx-auto px-6 py-6 md:py-10 w-full">
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600 mb-6">
          Memuat galeri dari database...
        </div>
      )}
      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 mb-6">
          {error}
        </div>
      )}

      {/* Hero Section & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="lg:col-span-2">
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-4">
            Galeri Dokumentasi Desa
          </h1>
          <p className="text-slate-600 text-base md:text-lg max-w-2xl leading-relaxed">
            Arsip visual resmi kegiatan pemerintahan, pembangunan infrastruktur, dan pemberdayaan masyarakat Desa Hegarmanah untuk transparansi publik.
          </p>
        </div>
      </div>

      <hr className="border-slate-200 mb-8" />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-10 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setActiveCategory('')}
          className={`px-6 py-2.5 rounded-full text-sm font-bold shadow-lg transition-all ${
            !activeCategory
              ? 'bg-primary text-white shadow-primary/20'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200 shadow-none font-semibold'
          }`}
        >
          Semua
        </button>
        {(categories.length ? categories.map((c) => c.category) : Array.from(new Set(items.map((x) => x.category)))).map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-6 py-2.5 rounded-full text-sm border transition-all ${
                activeCategory === cat
                  ? 'bg-primary text-white font-bold border-primary shadow-lg shadow-primary/20'
                  : 'bg-white text-slate-600 hover:bg-slate-50 font-semibold border-slate-200'
              }`}
            >
              {cat}
            </button>
          ),
        )}
      </div>

      {/* Gallery Grid */}
      <div className="columns-2 md:columns-3 lg:columns-4 gap-3 sm:gap-5 [column-fill:_balance]">
        {filtered.map((it) => (
          <button
            key={it.id || `${it.title}-${it.image_url}`}
            type="button"
            onClick={() => setPreviewItem(it)}
            className="group relative w-full text-left mb-3 sm:mb-5 break-inside-avoid rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="relative overflow-hidden">
              <img
                src={mediaSrc(it.image_url)}
                alt={it.title}
                className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                loading="lazy"
              />
              <div className="absolute top-3 left-3">
                <span className="px-3 py-1 rounded-lg bg-primary/90 text-white text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm">
                  {it.category}
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-900/60 via-slate-900/10 to-transparent">
                <span className="inline-flex items-center gap-1 text-white text-xs font-semibold">
                  <span className="material-symbols-outlined text-sm">zoom_in</span>
                  Lihat foto
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {previewItem ? (
        <div
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-[2px] p-4 sm:p-8 flex items-center justify-center"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative w-full max-w-6xl max-h-[92vh] bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              className="absolute top-3 right-3 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full bg-slate-900/70 text-white hover:bg-slate-900"
              aria-label="Tutup preview"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <div className="max-h-[78vh] overflow-auto bg-slate-100">
              <img
                src={mediaSrc(previewItem.image_url)}
                alt={previewItem.title}
                className="w-full h-auto object-contain"
              />
            </div>
            <div className="p-4 sm:p-5 border-t border-slate-200 space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">{previewItem.title}</h3>
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-600">
                {previewItem.category ? <span>{previewItem.category}</span> : null}
                {previewItem.taken_at ? <span>{fmtDate(previewItem.taken_at)}</span> : null}
                {previewItem.location ? <span>{previewItem.location}</span> : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Pagination (UI saja sementara) */}
      <div className="flex items-center justify-center gap-2 mt-10 mb-6 opacity-60">
        <button className="w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-50" disabled>
          <span className="material-symbols-outlined">chevron_left</span>
        </button>
        <button className="w-10 h-10 flex items-center justify-center rounded-lg bg-primary text-white font-bold" disabled>
          1
        </button>
        <button className="w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-50" disabled>
          <span className="material-symbols-outlined">chevron_right</span>
        </button>
      </div>
    </div>
  )
}

export default Galeri

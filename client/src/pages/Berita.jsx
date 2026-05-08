import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import api from '../services/api.js'
import SectionTitle from '../components/ui/SectionTitle.jsx'

function getApiOrigin() {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  const trimmed = base.replace(/\/+$/, '')
  return trimmed.replace(/\/api$/i, '') || trimmed
}

/** URL absolut untuk gambar: http(s), atau path /uploads/... → origin backend */
function mediaSrc(stored) {
  const v = String(stored || '').trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  if (v.startsWith('/')) return `${getApiOrigin()}${v}`
  return v
}

const FALLBACK_ITEMS = [
  {
    title: 'Implementasi Smart Village Desa Hegarmanah',
    category: 'Pembangunan',
    summary:
      'Langkah strategis dalam digitalisasi layanan publik untuk memudahkan akses masyarakat.',
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAYS1vP3BP6kEa8bCWJITYgyuTfnn5eJz1zh6l97a8aKh0mMuyMU38DdM36oYex5V9rH9yQZ3JOt2IY6-cuzfH2mniEi1bR6pNYy7aizy4CsOyk7mCAzAiWZStBRX7JFuPJtzoO0cllw4kl6fQElej1O1DBWuAGcfOw7GGzyvJ_P9w4s4vN6IDIYMWELySU2F_Q0sm6544mLsKjlIyoK9AOWKx5NdUlJRHQ8XR-KHbY4fs-3i2B4VSOFQzfCNzelXeJBq-rPy7Z8eQ',
    published_at: '2023-10-15',
  },
  {
    title: 'Optimalisasi Lahan Pertanian Desa',
    category: 'Pertanian',
    summary:
      'Pelatihan penggunaan teknologi irigasi pintar bagi kelompok tani di Desa Hegarmanah.',
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDA-A1rBTJSZcq2qhd3kcNK0c5I-TD2I3t7LAOEk_txfKIlPTFJI6-23hiPdu7WTQb8UbDLvljggrRdgIr75m1SNyeS4mQXk1Dh_rqCiguwYXWju6WFH00QalnpVBHn27dQwnZMaOojvDJ40qFnWJQMYagAI4OCQ4ZCTH2z4_73-wiRa3nSYksEMCieAMacaWeHMQLCNdU-iQyUkunw0EN9zBpjjjfiR28h6VCMZLP0kbp0De1-3IV-w1ls6htEiIooGkc4OzbGPFY',
    published_at: '2023-10-12',
  },
  {
    title: 'Pesta Rakyat Tahunan Hegarmanah',
    category: 'Budaya',
    summary:
      'Melestarikan nilai budaya lokal melalui festival seni yang melibatkan seluruh lapisan warga.',
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuALrpaARAYyyqMWJuQmx4Ju76u3H563X4cIB37eh-eVlp_zmnrIPbDEyIzZgvGLDlLgcBEyhi8G141UUyMP5AncGCLB8o2pxxRGBrejLQ6a92vv-S4GhDE-ghT4nLaZFUtbhFXmyWxFzQmgx_cbn6kh2yg3HxMmB6VFoUSUtHE4VxNo8iGJHmZSTy7DhzNYvZ5iEr4u-h0VZD_w-7O2KjW7zLMIFSy5Nw32n4O1kpbLeyW3_W3pZ0dVVfIggrGb66S_KwGc0V1mk2c',
    published_at: '2023-10-08',
  },
]

function fmtDateId(d) {
  if (!d) return ''
  try {
    return new Date(d).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return d
  }
}

function Berita() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [items, setItems] = useState(FALLBACK_ITEMS)
  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState('')

  const filtered = useMemo(() => {
    if (!activeCategory) return items
    return items.filter((x) => String(x?.category || '') === activeCategory)
  }, [items, activeCategory])

  useEffect(() => {
    let cancelled = false
    async function run() {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/news', { params: { limit: 100 } })
        const its = Array.isArray(res.data?.items) ? res.data.items : []
        const cats = Array.isArray(res.data?.categories) ? res.data.categories : []
        if (!cancelled) {
          setItems(its.length ? its : FALLBACK_ITEMS)
          setCategories(cats)
        }
      } catch (err) {
        console.error('Gagal memuat berita', err)
        if (!cancelled) {
          setError(err?.response?.data?.message || 'Gagal memuat berita. Menampilkan data cadangan.')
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

  const totalBerita = items.length
  const totalKategori = categories.length || new Set(items.map((x) => x.category)).size

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 w-full">
      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600 mb-6">
          Memuat berita dari database...
        </div>
      )}
      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 mb-6">
          {error}
        </div>
      )}

      <SectionTitle
        title="Berita & Informasi Desa"
        subtitle="Kumpulan berita resmi, program kerja, dan aktivitas terbaru di Desa Hegarmanah."
      />

   

      <div className="flex flex-wrap items-center gap-2 mb-8 overflow-x-auto pb-2">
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
        {(categories.length
          ? categories.map((c) => c.category)
          : Array.from(new Set(items.map((x) => x.category)))
        ).map((cat) => (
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
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map((it) => {
          const imgSrc = mediaSrc(it.image_url)
          const detailTo = it.id != null ? `/berita/${it.id}` : null
          const inner = (
            <>
              {imgSrc ? (
                <div className="relative overflow-hidden">
                  <img
                    src={imgSrc}
                    alt={it.title}
                    className="w-full aspect-video object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute top-4 left-4 bg-primary text-white px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest">
                    {it.category}
                  </div>
                </div>
              ) : null}
              <div className="p-6 flex flex-col flex-1">
                <span className="text-primary text-xs font-bold mb-2">
                  {fmtDateId(it.published_at || it.created_at)}
                </span>
                <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-3 group-hover:text-primary transition-colors">
                  {it.title}
                </h3>
                <p className="text-slate-600 text-sm mb-4 line-clamp-3">{it.summary}</p>
                {detailTo ? (
                  <span className="mt-auto text-primary text-sm font-bold inline-flex items-center gap-1 group-hover:gap-2 transition-all">
                    Baca selengkapnya
                    <span className="material-symbols-outlined text-lg">arrow_forward</span>
                  </span>
                ) : null}
              </div>
            </>
          )
          return (
            <article
              key={it.id || `${it.title}-${it.published_at}`}
              className="flex flex-col bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group"
            >
              {detailTo ? (
                <Link to={detailTo} className="flex flex-col flex-1 text-left min-h-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl">
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

export default Berita




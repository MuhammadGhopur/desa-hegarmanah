import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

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

function fmtDateId(d) {
  if (!d) return ''
  try {
    return new Date(d).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return String(d)
  }
}

function BeritaDetail() {
  const { id } = useParams()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [item, setItem] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function run() {
      if (!id) {
        setError('ID berita tidak valid.')
        setLoading(false)
        return
      }
      setLoading(true)
      setError('')
      setItem(null)
      try {
        const res = await api.get(`/news/${id}`)
        const it = res.data?.item
        if (!cancelled) {
          if (it && typeof it === 'object') setItem(it)
          else setError('Data berita tidak ditemukan.')
        }
      } catch (err) {
        console.error('Gagal memuat detail berita', err)
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              'Berita tidak ditemukan atau gagal dimuat.',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [id])

  const imgSrc = item ? mediaSrc(item.image_url) : ''

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 w-full min-w-0">
      <nav className="text-sm text-slate-500 mb-6 flex flex-wrap items-center gap-2">
        <Link
          to="/berita"
          className="font-semibold text-primary hover:text-rose-700 hover:underline"
        >
          Berita
        </Link>
        <span className="text-slate-300" aria-hidden>
          /
        </span>
        <span className="text-slate-700 font-medium truncate max-w-[min(100%,280px)]">
          {item?.title || 'Detail'}
        </span>
      </nav>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-600 mb-6">
          Memuat berita…
        </div>
      )}

      {error && !loading && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-sm text-amber-900 mb-6">
          {error}
          <div className="mt-4">
            <Link
              to="/berita"
              className="inline-flex items-center gap-2 font-bold text-primary hover:underline"
            >
              <span className="material-symbols-outlined text-lg">arrow_back</span>
              Kembali ke daftar berita
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && item && (
        <article className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
          {imgSrc ? (
            <div className="relative w-full aspect-[21/9] sm:aspect-[2/1] bg-slate-100">
              <img
                src={imgSrc}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
                <span className="inline-flex bg-primary text-white px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg">
                  {item.category}
                </span>
              </div>
            </div>
          ) : (
            <div className="px-6 sm:px-10 pt-8 pb-2">
              <span className="inline-flex bg-primary/10 text-primary border border-primary/20 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest">
                {item.category}
              </span>
            </div>
          )}

          <div className="p-6 sm:p-10">
            <time
              dateTime={item.published_at || item.created_at}
              className="text-primary text-sm font-bold block mb-3"
            >
              {fmtDateId(item.published_at || item.created_at)}
            </time>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 leading-tight tracking-tight mb-6">
              {item.title}
            </h1>
            <div className="text-slate-600 text-base sm:text-lg leading-relaxed whitespace-pre-wrap break-words">
              {item.summary}
            </div>
          </div>
        </article>
      )}

      {!loading && item && (
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <Link
            to="/berita"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border-2 border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
          >
            <span className="material-symbols-outlined text-xl">arrow_back</span>
            Kembali ke Berita
          </Link>
        </div>
      )}
    </div>
  )
}

export default BeritaDetail

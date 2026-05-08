import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import api from '../services/api.js'

function ProfileAvatar({ name }) {
  const initials = String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('')

  return (
    <div className="w-14 h-14 rounded-full bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-700 font-black">
      {initials || '—'}
    </div>
  )
}

function LembagaOverview({ items }) {
  return (
    <div className="bg-background-light text-slate-900">
      <main className="max-w-6xl mx-auto px-6 md:px-10 py-10 md:py-14">
        <div className="text-center mb-10">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-4">
            <span className="text-slate-900">Lembaga</span>{' '}
            <span className="text-rose-600">Desa Hegarmanah</span>
          </h2>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Pilih lembaga untuk melihat profil, struktur organisasi, tugas fungsi, kegiatan, dan kontak.
          </p>
        </div>

        {items.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) => (
              <Link
                key={item.slug}
                to={`/lembaga/${item.slug}`}
                className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md transition-shadow"
              >
                <h3 className="font-bold text-slate-900 mb-2">{item.nama}</h3>
                <p className="text-sm text-slate-600">{item.deskripsi}</p>
                <span className="inline-flex items-center mt-4 text-sm font-semibold text-rose-600">
                  Lihat detail
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
            Data lembaga belum tersedia.
          </div>
        )}
      </main>
    </div>
  )
}

function LembagaDetail({ data }) {
  return (
    <div className="bg-background-light text-slate-900">
      <main className="max-w-6xl mx-auto px-6 md:px-10 py-10 md:py-14 space-y-8">
        <header className="text-center">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-4">{data.nama}</h2>
          <p className="text-slate-600 max-w-3xl mx-auto">{data.deskripsi}</p>
        </header>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <h3 className="text-2xl font-black mb-3">Profil</h3>
          <p className="text-slate-700 leading-relaxed">{data.profil}</p>
          <ul className="mt-4 space-y-2">
            {data.tujuanPeran.map((item) => (
              <li key={item} className="flex gap-2 text-slate-700">
                <span className="text-rose-600">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <h3 className="text-2xl font-black mb-5">Struktur Organisasi</h3>
          <div className="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-100">
            <p className="text-xs font-bold uppercase text-rose-600">Ketua</p>
            <p className="text-lg font-bold text-slate-900">{data.struktur.ketua}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.struktur.anggota.map((item) => (
              <div key={`${item.nama}-${item.jabatan}`} className="border border-slate-200 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <ProfileAvatar name={item.nama} />
                  <div>
                    <p className="font-bold text-slate-900">{item.nama}</p>
                    <p className="text-sm text-slate-500">{item.jabatan}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <h3 className="text-2xl font-black mb-4">Tugas &amp; Fungsi</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {data.tugasFungsi.map((item) => (
              <div key={item} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <p className="font-semibold text-slate-800">{item}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <h3 className="text-2xl font-black mb-4">Kegiatan</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {data.kegiatan.map((item) => (
              <div key={item} className="p-4 rounded-xl border border-slate-200 hover:border-rose-200 transition-colors">
                <p className="font-medium text-slate-800">{item}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <h3 className="text-2xl font-black mb-4">Kontak</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-bold uppercase text-slate-500 mb-1">Alamat</p>
              <p className="font-medium text-slate-800">{data.kontak.alamat}</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-bold uppercase text-slate-500 mb-1">No. WA</p>
              <p className="font-medium text-slate-800">{data.kontak.wa}</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

function Lembaga() {
  const { slug } = useParams()
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadLembaga() {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/lembaga-profiles')
        const items = Array.isArray(res.data?.lembaga) ? res.data.lembaga : []
        setList(items)
      } catch (err) {
        console.error('Gagal memuat data lembaga', err)
        setError('Gagal memuat data lembaga dari server.')
        setList([])
      } finally {
        setLoading(false)
      }
    }
    loadLembaga()
  }, [])

  const dataBySlug = useMemo(() => {
    return list.reduce((acc, item) => {
      acc[item.slug] = item
      return acc
    }, {})
  }, [list])

  const overviewItems = useMemo(() => {
    return list.map((item) => ({
      slug: item.slug,
      nama: item.nama,
      deskripsi: item.deskripsi,
    }))
  }, [list])

  if (!slug) {
    return (
      <>
        {error ? <p className="text-center text-xs text-rose-500 mt-4">{error}</p> : null}
        {loading ? <p className="text-center text-xs text-slate-400 mt-4">Memuat data lembaga...</p> : null}
        <LembagaOverview items={overviewItems} />
      </>
    )
  }

  const data = dataBySlug[slug]
  if (!data) return <LembagaOverview items={overviewItems} />
  return <LembagaDetail data={data} />
}

export default Lembaga



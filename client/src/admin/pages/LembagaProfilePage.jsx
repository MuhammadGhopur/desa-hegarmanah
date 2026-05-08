import { useEffect, useMemo, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

function linesToArray(text) {
  return String(text || '')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
}

function anggotaTextToArray(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [nama, jabatan] = line.split('|').map((x) => String(x || '').trim())
      return { nama, jabatan }
    })
    .filter((it) => it.nama && it.jabatan)
}

function arrayToLines(items) {
  return (Array.isArray(items) ? items : []).map((x) => String(x || '').trim()).filter(Boolean).join('\n')
}

function anggotaArrayToText(items) {
  return (Array.isArray(items) ? items : [])
    .map((it) => `${String(it?.nama || '').trim()} | ${String(it?.jabatan || '').trim()}`)
    .join('\n')
}

function toEditable(item) {
  return {
    slug: item.slug || '',
    nama: item.nama || '',
    deskripsi: item.deskripsi || '',
    profil: item.profil || '',
    tujuanPeranText: arrayToLines(item.tujuanPeran || []),
    strukturKetua: item.struktur?.ketua || '',
    strukturAnggotaText: anggotaArrayToText(item.struktur?.anggota || []),
    tugasFungsiText: arrayToLines(item.tugasFungsi || []),
    kegiatanText: arrayToLines(item.kegiatan || []),
    kontakAlamat: item.kontak?.alamat || '',
    kontakWa: item.kontak?.wa || '',
  }
}

function LembagaProfilePage({ isActive }) {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [activeSlug, setActiveSlug] = useState('bpd')
  const [formBySlug, setFormBySlug] = useState({})

  async function loadData(notify = false) {
    setLoading(true)
    setError('')
    if (notify) setSuccess('')
    try {
      const res = await api.get('/lembaga-profiles')
      const items = Array.isArray(res.data?.lembaga) ? res.data.lembaga : []
      const next = {}
      items.forEach((it) => {
        next[it.slug] = toEditable(it)
      })
      setFormBySlug(next)
      if (!next[activeSlug]) {
        setActiveSlug(items[0]?.slug || '')
      }
      if (notify) setSuccess('Data lembaga berhasil dimuat.')
    } catch (err) {
      setError(formatAdminApiError(err, 'Memuat data lembaga'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isActive) return
    setError('')
    setSuccess('')
    loadData(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  const slugs = useMemo(() => Object.keys(formBySlug), [formBySlug])
  const current = formBySlug[activeSlug]

  function patchCurrent(key, value) {
    setFormBySlug((prev) => ({
      ...prev,
      [activeSlug]: { ...(prev[activeSlug] || {}), [key]: value },
    }))
  }

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    const payload = {
      lembaga: slugs.map((slug) => {
        const row = formBySlug[slug]
        return {
          slug: row.slug,
          nama: row.nama,
          deskripsi: row.deskripsi,
          profil: row.profil,
          tujuanPeran: linesToArray(row.tujuanPeranText),
          strukturKetua: row.strukturKetua,
          strukturAnggota: anggotaTextToArray(row.strukturAnggotaText),
          tugasFungsi: linesToArray(row.tugasFungsiText),
          kegiatan: linesToArray(row.kegiatanText),
          kontakAlamat: row.kontakAlamat,
          kontakWa: row.kontakWa,
        }
      }),
    }

    setSaving(true)
    try {
      await api.put('/lembaga-profiles', payload)
      setSuccess('Profil lembaga berhasil disimpan.')
      await loadData(false)
    } catch (err) {
      setError(formatAdminApiError(err, 'Menyimpan profil lembaga'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola Profil Lembaga</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Kelola konten lembaga dari data yang sudah tersedia di database.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={loading || saving}
          className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60"
        >
          {loading ? 'Memuat...' : 'Muat Ulang'}
        </button>
      </div>

      <AdminErrorBanner message={error} />
      <AdminSuccessBanner message={success} />

      {loading && !current ? (
        <p className="text-sm text-slate-500">Memuat data lembaga...</p>
      ) : slugs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500">
          Belum ada data lembaga. Tambahkan data melalui SQL atau endpoint API terlebih dahulu.
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-5">
          <div className="overflow-x-auto pb-1">
            <div className="inline-flex min-w-full sm:min-w-0 gap-2">
              {slugs.map((slug) => (
                <button
                  key={slug}
                  type="button"
                  onClick={() => setActiveSlug(slug)}
                  className={`px-3 py-2 rounded-lg text-sm whitespace-nowrap border ${
                    activeSlug === slug
                      ? 'bg-rose-50 border-rose-200 text-rose-700 font-bold'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {formBySlug[slug]?.nama || slug}
                </button>
              ))}
            </div>
          </div>

          {current ? (
            <div className="space-y-4">
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Slug</label>
                  <input
                    value={current.slug}
                    disabled
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Nama Lembaga</label>
                  <input
                    value={current.nama}
                    onChange={(e) => patchCurrent('nama', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </section>

              <section className="space-y-1">
                <label className="text-sm font-semibold text-slate-700">Deskripsi Singkat</label>
                <textarea
                  rows={2}
                  value={current.deskripsi}
                  onChange={(e) => patchCurrent('deskripsi', e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </section>

              <section className="space-y-1">
                <label className="text-sm font-semibold text-slate-700">Profil</label>
                <textarea
                  rows={4}
                  value={current.profil}
                  onChange={(e) => patchCurrent('profil', e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </section>

              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Tujuan & Peran (1 baris = 1 poin)</label>
                  <textarea
                    rows={5}
                    value={current.tujuanPeranText}
                    onChange={(e) => patchCurrent('tujuanPeranText', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Tugas & Fungsi (1 baris = 1 poin)</label>
                  <textarea
                    rows={5}
                    value={current.tugasFungsiText}
                    onChange={(e) => patchCurrent('tugasFungsiText', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </section>

              <section className="space-y-1">
                <label className="text-sm font-semibold text-slate-700">Kegiatan (1 baris = 1 kegiatan)</label>
                <textarea
                  rows={4}
                  value={current.kegiatanText}
                  onChange={(e) => patchCurrent('kegiatanText', e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </section>

              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Ketua</label>
                  <input
                    value={current.strukturKetua}
                    onChange={(e) => patchCurrent('strukturKetua', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Struktur Anggota</label>
                  <textarea
                    rows={4}
                    value={current.strukturAnggotaText}
                    onChange={(e) => patchCurrent('strukturAnggotaText', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                    placeholder="Nama | Jabatan"
                  />
                  <p className="text-[11px] text-slate-500">Format per baris: Nama | Jabatan</p>
                </div>
              </section>

              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Alamat Kontak</label>
                  <input
                    value={current.kontakAlamat}
                    onChange={(e) => patchCurrent('kontakAlamat', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">No. WA</label>
                  <input
                    value={current.kontakWa}
                    onChange={(e) => patchCurrent('kontakWa', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </section>
            </div>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || loading || !current}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Semua Lembaga'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default LembagaProfilePage

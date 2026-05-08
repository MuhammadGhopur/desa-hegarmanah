import { useEffect, useState } from 'react'

import { AdminErrorBanner, AdminSuccessBanner } from '../components/AdminFeedbackBanner.jsx'
import { formatAdminApiError } from '../utils/adminApiError.js'
import api from '../../services/api.js'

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

async function postDesaProfilePhoto(file) {
  const fd = new FormData()
  fd.append('photo', file)
  const res = await api.post('/uploads/desa-profile', fd, { timeout: 120000 })
  const url = res.data?.url
  if (!url) throw new Error('Respon tidak valid')
  return url
}

function SejarahPhotoField({ desaForm, setDesaForm, uploadingKey, setUploadingKey }) {
  const fieldKey = 'sejarah_foto_url'
  const src = mediaSrc(desaForm[fieldKey])
  const busy = uploadingKey === fieldKey

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      window.alert('Pilih file gambar (mis. JPG, PNG, atau WebP).')
      return
    }
    setUploadingKey(fieldKey)
    try {
      const url = await postDesaProfilePhoto(file)
      setDesaForm((p) => ({ ...p, [fieldKey]: url }))
    } catch (err) {
      console.error(err)
      window.alert(err?.response?.data?.message || 'Gagal mengunggah foto.')
    } finally {
      setUploadingKey(null)
    }
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-semibold text-slate-700">
        Foto utama sejarah (dari perangkat, opsional)
      </label>
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-28 h-28 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
          {src ? (
            <img src={src} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="material-symbols-outlined text-slate-400 text-4xl">image</span>
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={onFile}
            className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 disabled:opacity-60"
          />
          {desaForm[fieldKey] ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setDesaForm((p) => ({ ...p, [fieldKey]: '' }))}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 w-fit disabled:opacity-60"
            >
              Hapus foto
            </button>
          ) : null}
          {busy ? <p className="text-xs text-slate-500">Mengunggah...</p> : null}
          <p className="text-xs text-slate-500">Maks. 2 MB. Format: JPG, PNG, WebP, GIF.</p>
        </div>
      </div>
    </div>
  )
}

function PerangkatPhotoField({ idx, item, setDesaForm, uploadingKey, setUploadingKey }) {
  const uploadKey = `perangkat-${idx}`
  const src = mediaSrc(item.photoUrl)
  const busy = uploadingKey === uploadKey

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      window.alert('Pilih file gambar (mis. JPG, PNG, atau WebP).')
      return
    }
    setUploadingKey(uploadKey)
    try {
      const url = await postDesaProfilePhoto(file)
      setDesaForm((p) => ({
        ...p,
        perangkat: p.perangkat.map((x, i) => (i === idx ? { ...x, photoUrl: url } : x)),
      }))
    } catch (err) {
      console.error(err)
      window.alert(err?.response?.data?.message || 'Gagal mengunggah foto.')
    } finally {
      setUploadingKey(null)
    }
  }

  return (
    <div className="space-y-2 pt-1 border-t border-slate-100">
      <label className="text-xs font-semibold text-slate-600">Foto (dari perangkat, opsional)</label>
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="w-16 h-16 rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
          {src ? (
            <img src={src} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="material-symbols-outlined text-slate-400 text-2xl">person</span>
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={onFile}
            className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-white hover:file:opacity-90 disabled:opacity-60"
          />
          {item.photoUrl ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setDesaForm((p) => ({
                  ...p,
                  perangkat: p.perangkat.map((x, i) => (i === idx ? { ...x, photoUrl: '' } : x)),
                }))
              }
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 w-fit disabled:opacity-60"
            >
              Hapus foto
            </button>
          ) : null}
          {busy ? <p className="text-xs text-slate-500">Mengunggah...</p> : null}
        </div>
      </div>
    </div>
  )
}

function DesaProfilePage({ isActive }) {
  const [isEditing, setIsEditing] = useState(false)
  const [desaLoading, setDesaLoading] = useState(false)
  const [desaError, setDesaError] = useState('')
  const [desaSuccess, setDesaSuccess] = useState('')
  const [desaSuccessTone, setDesaSuccessTone] = useState('ok')
  const [uploadingKey, setUploadingKey] = useState(null)
  const [desaForm, setDesaForm] = useState({
    sejarah_title: 'Legenda (Sasakala)',
    sejarah_html: '',
    sejarah_quote: '',
    sejarah_quote_meaning: '',
    sejarah_foto_url: '',
    perangkat: [],
    pembangunan: [],
    prestasi: [],
    sosial: {
      updatedLabel: '',
      total: 0,
      male: 0,
      female: 0,
      series: [],
    },
  })

  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      window.scrollTo(0, 0)
    }
  }

  async function loadDesaProfile(options = {}) {
    const { notifyOnSuccess = false } = options
    setDesaLoading(true)
    setDesaError('')
    if (notifyOnSuccess) {
      setDesaSuccess('')
      setDesaSuccessTone('ok')
    }
    try {
      const res = await api.get('/desa-profile')
      const p = res.data?.profile || {}
      setDesaForm({
        sejarah_title: p.sejarah_title || 'Legenda (Sasakala)',
        sejarah_html: p.sejarah_html || '',
        sejarah_quote: p.sejarah_quote || '',
        sejarah_quote_meaning: p.sejarah_quote_meaning || '',
        sejarah_foto_url: p.sejarah_foto_url || '',
        perangkat: Array.isArray(p.perangkat) ? p.perangkat : [],
        pembangunan: Array.isArray(p.pembangunan) ? p.pembangunan : [],
        prestasi: Array.isArray(p.prestasi) ? p.prestasi : [],
        sosial:
          p.sosial || {
            updatedLabel: '',
            total: 0,
            male: 0,
            female: 0,
            series: [],
          },
      })
      if (notifyOnSuccess) {
        setDesaSuccessTone('ok')
        setDesaSuccess('Data profil desa berhasil dimuat dari server.')
      }
    } catch (err) {
      if (err?.response?.status !== 404) {
        console.error('Gagal memuat data profil desa', err)
        setDesaError(formatAdminApiError(err, 'Memuat data'))
      }
    } finally {
      setDesaLoading(false)
    }
  }

  useEffect(() => {
    if (!isActive) return
    setDesaError('')
    setDesaSuccess('')
    setDesaSuccessTone('ok')
    loadDesaProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive])

  async function saveDesaProfile(e) {
    e?.preventDefault?.()
    setDesaError('')
    setDesaSuccess('')
    setDesaSuccessTone('ok')

    if (!desaForm.sejarah_title.trim() || !desaForm.sejarah_html.trim()) {
      setDesaError('Judul sejarah dan isi sejarah wajib diisi.')
      scrollToTop()
      return
    }

    setDesaLoading(true)
    try {
      await api.put('/desa-profile', desaForm)
      setIsEditing(false)
      scrollToTop()
      await loadDesaProfile()
      setDesaSuccessTone('ok')
      setDesaSuccess('Profil desa berhasil disimpan ke server.')
    } catch (err) {
      console.error('Gagal menyimpan data profil desa', err)
      setDesaError(formatAdminApiError(err, 'Menyimpan data'))
      scrollToTop()
    } finally {
      setDesaLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900">Kelola Profil Desa</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Ubah sejarah, foto, perangkat desa, pembangunan, prestasi, dan kondisi sosial.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => loadDesaProfile({ notifyOnSuccess: true })}
            disabled={desaLoading}
            className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60 flex-1 sm:flex-none min-w-0"
          >
            {desaLoading ? 'Memuat...' : 'Muat Ulang'}
          </button>
          {!isEditing ? (
            <button
              type="button"
              onClick={() => {
                setDesaError('')
                setDesaSuccess('')
                setDesaSuccessTone('ok')
                setIsEditing(true)
              }}
              className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 flex items-center justify-center gap-2 flex-1 sm:flex-none min-w-0"
            >
              <span className="material-symbols-outlined text-lg">edit</span>
              Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsEditing(false)
                setDesaError('')
                setDesaSuccess('')
                setDesaSuccessTone('ok')
                loadDesaProfile()
              }}
              disabled={desaLoading}
              className="px-3 sm:px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-60 flex-1 sm:flex-none min-w-0"
            >
              Batal
            </button>
          )}
        </div>
      </div>

      <AdminErrorBanner message={desaError} />
      <AdminSuccessBanner message={desaSuccess} tone={desaSuccessTone} />

      {!isEditing ? (
        <div className="space-y-4 sm:space-y-6">
          <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
            <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Sejarah & Asal Usul</h4>
            </div>
            <div className="p-3 sm:p-5 space-y-3 text-sm">
              <p><span className="font-semibold text-slate-500">Judul:</span> {desaForm.sejarah_title || '—'}</p>
              {desaForm.sejarah_html && (
                <div className="prose prose-sm max-w-none text-slate-700 [&_p]:mb-2" dangerouslySetInnerHTML={{ __html: desaForm.sejarah_html }} />
              )}
              {(desaForm.sejarah_quote || desaForm.sejarah_quote_meaning) && (
                <p><span className="font-semibold text-slate-500">Quote:</span> {desaForm.sejarah_quote} — {desaForm.sejarah_quote_meaning}</p>
              )}
              {desaForm.sejarah_foto_url && (
                <div className="flex flex-wrap items-start gap-3 min-w-0">
                  <span className="font-semibold text-slate-500 shrink-0">Foto:</span>
                  <div className="flex flex-col sm:flex-row gap-3 items-start min-w-0">
                    <img
                      src={mediaSrc(desaForm.sejarah_foto_url)}
                      alt=""
                      className="w-32 h-24 object-cover rounded-lg border border-slate-200 shrink-0"
                    />
                    <a
                      href={mediaSrc(desaForm.sejarah_foto_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline break-all text-sm max-w-full"
                    >
                      Buka foto
                    </a>
                  </div>
                </div>
              )}
            </div>
          </section>
          <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
            <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Perangkat Desa</h4>
            </div>
            <div className="p-3 sm:p-5">
              {(desaForm.perangkat || []).length === 0 ? (
                <p className="text-slate-500 text-sm">Belum ada data perangkat.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {desaForm.perangkat.map((it, idx) => (
                    <li key={idx} className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{it.name || '—'}</span>
                      <span className="text-slate-500">({it.role || '—'})</span>
                      {it.period && <span className="text-slate-400">{it.period}</span>}
                      {it.active && <span className="px-2 py-0.5 rounded bg-primary/20 text-primary text-xs font-bold">Aktif</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
            <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Sejarah Pembangunan</h4>
            </div>
            <div className="p-3 sm:p-5">
              {(desaForm.pembangunan || []).length === 0 ? (
                <p className="text-slate-500 text-sm">Belum ada catatan.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {desaForm.pembangunan.map((it, idx) => (
                    <li key={idx}><span className="font-semibold">{it.year}</span> — {it.title}{it.desc ? `: ${it.desc}` : ''}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
            <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Capaian Prestasi</h4>
            </div>
            <div className="p-3 sm:p-5">
              {(desaForm.prestasi || []).length === 0 ? (
                <p className="text-slate-500 text-sm">Belum ada data prestasi.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {desaForm.prestasi.map((it, idx) => (
                    <li key={idx}>{it.title} {it.year ? `(${it.year})` : ''} {it.highlight ? <span className="text-primary font-semibold">— Highlight</span> : null}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
            <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-slate-50">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Keadaan Sosial Penduduk</h4>
            </div>
            <div className="p-3 sm:p-5 space-y-2 text-sm">
              {desaForm.sosial?.updatedLabel && <p><span className="font-semibold text-slate-500">Update terakhir:</span> {desaForm.sosial.updatedLabel}</p>}
              <p className="flex flex-wrap gap-x-2 gap-y-1">Total: <strong>{desaForm.sosial?.total ?? 0}</strong> — Laki-laki: <strong>{desaForm.sosial?.male ?? 0}</strong> — Perempuan: <strong>{desaForm.sosial?.female ?? 0}</strong></p>
              {(desaForm.sosial?.series || []).length > 0 && (
                <p><span className="font-semibold text-slate-500">Series:</span> {(desaForm.sosial.series || []).map(s => `${s.year}: ${s.value}`).join(', ')}</p>
              )}
            </div>
          </section>
        </div>
      ) : (
      <form onSubmit={saveDesaProfile} className="space-y-8">
        {/* Sejarah & Asal Usul */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900 text-sm sm:text-base">Sejarah & Asal Usul</h4>
            <p className="text-xs text-slate-500">
              Teks ini akan tampil di bagian “Sejarah & Asal Usul” pada halaman profil desa.
            </p>
          </div>
          <div className="p-3 sm:p-5 space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">Judul Bagian</label>
              <input
                value={desaForm.sejarah_title}
                onChange={(e) => setDesaForm((p) => ({ ...p, sejarah_title: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                placeholder="Legenda (Sasakala)"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-700">
                Isi Sejarah (HTML sederhana)
              </label>
              <textarea
                rows={6}
                value={desaForm.sejarah_html}
                onChange={(e) => setDesaForm((p) => ({ ...p, sejarah_html: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono"
                placeholder="<p>Desa Hegarmanah...</p>"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-700">Quote</label>
                <input
                  value={desaForm.sejarah_quote}
                  onChange={(e) => setDesaForm((p) => ({ ...p, sejarah_quote: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  placeholder='"Hate nu hegar tur beresih"'
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-700">Arti Quote</label>
                <input
                  value={desaForm.sejarah_quote_meaning}
                  onChange={(e) =>
                    setDesaForm((p) => ({ ...p, sejarah_quote_meaning: e.target.value }))
                  }
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  placeholder="(Hati yang lapang...)"
                />
              </div>
            </div>
            <SejarahPhotoField
              desaForm={desaForm}
              setDesaForm={setDesaForm}
              uploadingKey={uploadingKey}
              setUploadingKey={setUploadingKey}
            />
          </div>
        </section>

        {/* Perangkat Desa */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="min-w-0">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Perangkat Desa</h4>
              <p className="text-xs text-slate-500">
                Daftar perangkat desa (nama, jabatan, periode, foto).
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setDesaForm((p) => ({
                  ...p,
                  perangkat: [
                    ...(p.perangkat || []),
                    { name: '', role: '', period: '', photoUrl: '', active: false },
                  ],
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 flex-shrink-0 w-full sm:w-auto"
            >
              + Tambah
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-4">
            {(desaForm.perangkat || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada data perangkat.</p>
            ) : (
              desaForm.perangkat.map((it, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-slate-900">Perangkat #{idx + 1}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setDesaForm((p) => ({
                          ...p,
                          perangkat: p.perangkat.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs font-bold text-rose-600 hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      value={it.name || ''}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          perangkat: p.perangkat.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)),
                        }))
                      }
                      className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Nama"
                    />
                    <input
                      value={it.role || ''}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          perangkat: p.perangkat.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)),
                        }))
                      }
                      className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Jabatan"
                    />
                    <input
                      value={it.period || ''}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          perangkat: p.perangkat.map((x, i) => (i === idx ? { ...x, period: e.target.value } : x)),
                        }))
                      }
                      className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Periode (opsional)"
                    />
                  </div>
                  <PerangkatPhotoField
                    idx={idx}
                    item={it}
                    setDesaForm={setDesaForm}
                    uploadingKey={uploadingKey}
                    setUploadingKey={setUploadingKey}
                  />
                  <label className="flex items-center gap-2 text-sm text-slate-700 font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(it.active)}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          perangkat: p.perangkat.map((x, i) => (i === idx ? { ...x, active: e.target.checked } : x)),
                        }))
                      }
                    />
                    Tandai Aktif
                  </label>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Sejarah Pembangunan */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="min-w-0">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Sejarah Pembangunan</h4>
              <p className="text-xs text-slate-500">Timeline pembangunan penting di desa.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setDesaForm((p) => ({
                  ...p,
                  pembangunan: [...(p.pembangunan || []), { year: '', title: '', desc: '' }],
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 w-full sm:w-auto flex-shrink-0"
            >
              + Tambah
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-4">
            {(desaForm.pembangunan || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada catatan sejarah pembangunan.</p>
            ) : (
              desaForm.pembangunan.map((it, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-slate-900">Pembangunan #{idx + 1}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setDesaForm((p) => ({
                          ...p,
                          pembangunan: p.pembangunan.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs font-bold text-rose-600 hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      value={it.year || ''}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          pembangunan: p.pembangunan.map((x, i) => (i === idx ? { ...x, year: e.target.value } : x)),
                        }))
                      }
                      className="border border-slate-200 rounded-lg px-3 py-2 text-sm sm:col-span-1"
                      placeholder="Tahun"
                    />
                    <input
                      value={it.title || ''}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          pembangunan: p.pembangunan.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                        }))
                      }
                      className="border border-slate-200 rounded-lg px-3 py-2 text-sm sm:col-span-3"
                      placeholder="Judul pembangunan"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={it.desc || ''}
                    onChange={(e) =>
                      setDesaForm((p) => ({
                        ...p,
                        pembangunan: p.pembangunan.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)),
                      }))
                    }
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm w-full"
                    placeholder="Deskripsi singkat (opsional)"
                  />
                </div>
              ))
            )}
          </div>
        </section>

        {/* Capaian Prestasi */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="min-w-0">
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">Capaian Prestasi</h4>
              <p className="text-xs text-slate-500">
                Daftar prestasi desa, termasuk satu yang bisa dijadikan highlight.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setDesaForm((p) => ({
                  ...p,
                  prestasi: [
                    ...(p.prestasi || []),
                    { title: '', year: '', category: '', desc: '', highlight: false },
                  ],
                }))
              }
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:opacity-90 w-full sm:w-auto flex-shrink-0"
            >
              + Tambah
            </button>
          </div>
          <div className="p-3 sm:p-5 space-y-4">
            {(desaForm.prestasi || []).length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada data prestasi.</p>
            ) : (
              desaForm.prestasi.map((it, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-slate-900">Prestasi #{idx + 1}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setDesaForm((p) => ({
                          ...p,
                          prestasi: p.prestasi.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-xs font-bold text-rose-600 hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      value={it.title || ''}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          prestasi: p.prestasi.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                        }))
                      }
                      className="border border-slate-200 rounded-lg px-3 py-2 text-sm md:col-span-2"
                      placeholder="Judul prestasi"
                    />
                    <input
                      value={it.year || ''}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          prestasi: p.prestasi.map((x, i) => (i === idx ? { ...x, year: e.target.value } : x)),
                        }))
                      }
                      className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Tahun (opsional)"
                    />
                    <input
                      value={it.category || ''}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          prestasi: p.prestasi.map((x, i) => (i === idx ? { ...x, category: e.target.value } : x)),
                        }))
                      }
                      className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      placeholder="Kategori (opsional)"
                    />
                    <textarea
                      rows={2}
                      value={it.desc || ''}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          prestasi: p.prestasi.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)),
                        }))
                      }
                      className="border border-slate-200 rounded-lg px-3 py-2 text-sm md:col-span-2"
                      placeholder="Deskripsi (opsional)"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-700 font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(it.highlight)}
                      onChange={(e) =>
                        setDesaForm((p) => ({
                          ...p,
                          prestasi: p.prestasi.map((x, i) => (i === idx ? { ...x, highlight: e.target.checked } : x)),
                        }))
                      }
                    />
                    Jadikan Highlight
                  </label>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Keadaan Sosial Penduduk */}
        <section className="border border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden">
          <div className="px-3 sm:px-5 py-4 border-b border-slate-100 bg-white">
            <h4 className="font-bold text-slate-900 text-sm sm:text-base">Keadaan Sosial Penduduk</h4>
            <p className="text-xs text-slate-500">Angka statistik yang tampil di bagian penduduk.</p>
          </div>
          <div className="p-3 sm:p-5 space-y-4">
            <input
              value={desaForm.sosial.updatedLabel || ''}
              onChange={(e) =>
                setDesaForm((p) => ({
                  ...p,
                  sosial: { ...(p.sosial || {}), updatedLabel: e.target.value },
                }))
              }
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Update Terakhir: Jan 2024 (opsional)"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {['total', 'male', 'female'].map((k) => (
                <div key={k} className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700 capitalize">{k}</label>
                  <input
                    type="number"
                    value={desaForm.sosial?.[k] ?? 0}
                    onChange={(e) =>
                      setDesaForm((p) => ({
                        ...p,
                        sosial: { ...(p.sosial || {}), [k]: Number(e.target.value || 0) },
                      }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-900">Series Tahunan</p>
                <button
                  type="button"
                  onClick={() =>
                    setDesaForm((p) => ({
                      ...p,
                      sosial: {
                        ...(p.sosial || {}),
                        series: [...((p.sosial?.series || []) ?? []), { year: '', value: 0 }],
                      },
                    }))
                  }
                  className="text-xs font-bold text-primary hover:underline"
                >
                  + Tambah Tahun
                </button>
              </div>
              {(desaForm.sosial?.series || []).map((s, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    value={s.year}
                    onChange={(e) =>
                      setDesaForm((p) => ({
                        ...p,
                        sosial: {
                          ...(p.sosial || {}),
                          series: (p.sosial?.series || []).map((x, i) => (i === idx ? { ...x, year: e.target.value } : x)),
                        },
                      }))
                    }
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm sm:col-span-5 min-w-0"
                    placeholder="2025"
                  />
                  <input
                    type="number"
                    value={s.value}
                    onChange={(e) =>
                      setDesaForm((p) => ({
                        ...p,
                        sosial: {
                          ...(p.sosial || {}),
                          series: (p.sosial?.series || []).map((x, i) =>
                            i === idx ? { ...x, value: Number(e.target.value || 0) } : x,
                          ),
                        },
                      }))
                    }
                    className="border border-slate-200 rounded-lg px-3 py-2 text-sm sm:col-span-5 min-w-0"
                    placeholder="2462"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDesaForm((p) => ({
                        ...p,
                        sosial: {
                          ...(p.sosial || {}),
                          series: (p.sosial?.series || []).filter((_, i) => i !== idx),
                        },
                      }))
                    }
                    className="sm:col-span-2 text-xs font-bold text-rose-600 hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse sm:flex-row flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setDesaError('')
              setDesaSuccess('')
              setDesaSuccessTone('ok')
              loadDesaProfile()
            }}
            disabled={desaLoading}
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60 w-full sm:w-auto"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={desaLoading}
            className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60 w-full sm:w-auto"
          >
            {desaLoading ? 'Menyimpan...' : 'Simpan Profil Desa'}
          </button>
        </div>
      </form>
      )}
    </div>
  )
}

export default DesaProfilePage



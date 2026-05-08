import { useEffect, useState } from 'react'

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

function Profile() {
  const [page, setPage] = useState(null)
  const [pageLoading, setPageLoading] = useState(false)
  const [pageError, setPageError] = useState('')

  const [desaProfile, setDesaProfile] = useState(null)
  const [desaLoading, setDesaLoading] = useState(false)
  const [desaError, setDesaError] = useState('')

  const [showAllPerangkat, setShowAllPerangkat] = useState(false)
  const [showAllPembangunan, setShowAllPembangunan] = useState(false)

  useEffect(() => {
    async function loadPage() {
      setPageLoading(true)
      setPageError('')
      try {
        const res = await api.get('/pages/profil-desa')
        setPage(res.data.page)
      } catch (err) {
        if (err?.response?.status === 404) {
          setPage(null)
          setPageError('Konten halaman belum diisi.')
        } else {
          console.error('Gagal memuat profil desa (pages)', err)
          setPageError('Gagal memuat konten profil desa.')
        }
      } finally {
        setPageLoading(false)
      }
    }

    async function loadDesaProfile() {
      setDesaLoading(true)
      setDesaError('')
      try {
        const res = await api.get('/desa-profile')
        setDesaProfile(res.data.profile)
      } catch (err) {
        if (err?.response?.status === 404) {
          setDesaProfile(null)
          setDesaError('Profil desa belum diisi.')
        } else {
          console.error('Gagal memuat data profil desa (desa_profile)', err)
          setDesaError('Gagal memuat data profil desa.')
        }
      } finally {
        setDesaLoading(false)
      }
    }

    loadPage()
    loadDesaProfile()
  }, [])

  const heroTitle = page?.title || ''
  const heroSubtitle = page?.content
    ? page.content
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180)
    : ''

  const sejarahTitle = desaProfile?.sejarah_title || ''
  const sejarahQuote = desaProfile?.sejarah_quote || ''
  const sejarahQuoteMeaning = desaProfile?.sejarah_quote_meaning || ''
  const sejarahFoto = desaProfile?.sejarah_foto_url || ''

  const perangkatList =
    Array.isArray(desaProfile?.perangkat) && desaProfile.perangkat.length
      ? desaProfile.perangkat
      : null

  const pembangunanList =
    Array.isArray(desaProfile?.pembangunan) && desaProfile.pembangunan.length
      ? desaProfile.pembangunan
      : null

  const prestasiList =
    Array.isArray(desaProfile?.prestasi) && desaProfile.prestasi.length
      ? desaProfile.prestasi
      : null

  const sosial = desaProfile?.sosial || null
  const sosialSeries =
    Array.isArray(sosial?.series) && sosial.series.length ? sosial.series : []

  const totalPenduduk = typeof sosial?.total === 'number' ? sosial.total : null
  const totalLaki = typeof sosial?.male === 'number' ? sosial.male : null
  const totalPerempuan = typeof sosial?.female === 'number' ? sosial.female : null

  const nf = new Intl.NumberFormat('id-ID')

  const kepemimpinanList = perangkatList
    ? perangkatList.map((p) => ({
        name: p.name,
        role: p.role,
        period: p.period,
        img: p.photoUrl ? mediaSrc(p.photoUrl) : '',
        active: Boolean(p.active),
      }))
    : []

  const pembangunanItems = pembangunanList || []

  const prestasiHighlight = prestasiList
    ? prestasiList.find((p) => p.highlight) || prestasiList[0]
    : null
  const prestasiOthers = prestasiList
    ? prestasiList.filter((p) => p !== prestasiHighlight).slice(0, 2)
    : []

  const sosialUpdatedLabel =
    (sosial?.updatedLabel && String(sosial.updatedLabel).trim()) || ''

  const sosialTop3 = [...(sosialSeries || [])]
    .filter((x) => x && x.year)
    .sort((a, b) => String(a.year).localeCompare(String(b.year)))
    .slice(-3)

  const perangkatVisible = showAllPerangkat
    ? kepemimpinanList
    : kepemimpinanList.slice(0, 8)
  const perangkatHasMore = kepemimpinanList.length > 8

  const pembangunanVisible = showAllPembangunan
    ? pembangunanItems
    : pembangunanItems.slice(0, 6)
  const pembangunanHasMore = pembangunanItems.length > 6

  const hasSejarahSection =
    Boolean(sejarahTitle) ||
    Boolean(desaProfile?.sejarah_html) ||
    Boolean(sejarahQuote) ||
    Boolean(sejarahQuoteMeaning) ||
    Boolean(sejarahFoto)

  const hasPerangkatSection = kepemimpinanList.length > 0
  const hasPembangunanSection = pembangunanItems.length > 0
  const hasPrestasiSection = Boolean(prestasiHighlight) || prestasiOthers.length > 0
  const hasSosialSection =
    typeof totalPenduduk === 'number' ||
    typeof totalLaki === 'number' ||
    typeof totalPerempuan === 'number' ||
    sosialSeries.length > 0

  function initialsFromName(name = '') {
    return String(name)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('')
  }

  return (
    <div className="bg-background-light text-slate-900 font-display">
      {/* Hero Section */}
      <main className="flex-1">
        <div className="text-center px-6 py-8 md:pt-10 pb-0">
          {heroTitle ? (
            <>
              <h2 className="text-4xl md:text-5xl font-black mb-4 tracking-tight">
                <span className="text-slate-900">
                    Profile Desa 
                  </span>{' '}
                  <span className="text-rose-600">Hegarmanah</span>
              </h2>
              <p className="text-base md:text-lg text-slate-600 max-w-2xl mx-auto mb-2">
                Mengenal lebih dekat sejarah, perangkat desa, dan kondisi wilayah Desa Hegarmanah.
              </p>
            </>
          ) : (
            <h2 className="text-2xl md:text-3xl font-black mb-2 tracking-tight text-slate-900">
              Konten profil desa belum diisi
            </h2>
          )}
          
          {pageLoading && (
            <p className="mt-2 text-xs text-slate-400">
              Memuat konten dari server...
            </p>
          )}
          {pageError && <p className="mt-2 text-xs text-rose-500">{pageError}</p>}
          {desaLoading && (
            <p className="mt-2 text-xs text-slate-400">
              Memuat data profil desa...
            </p>
          )}
          {desaError && <p className="mt-2 text-xs text-rose-500">{desaError}</p>}
        </div>

        {/* Legenda / Sasakala */}
        {hasSejarahSection && (
          <section className="px-6 md:px-20 max-w-7xl mx-auto py-10 md:py-14">
            <div className="overflow-hidden">
              {sejarahFoto && (
                <div className="hidden md:block float-left w-full max-w-sm xl:max-w-md aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl mr-8 mb-6">
                  <img
                    src={mediaSrc(sejarahFoto)}
                    alt={sejarahTitle || 'Foto profil desa'}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="md:min-w-0">
                {sejarahTitle && (
                  <h2 className="text-3xl font-black text-slate-900 mb-6">
                    {sejarahTitle}
                  </h2>
                )}
                {desaProfile?.sejarah_html ? (
                  <div className="space-y-4 text-slate-600 leading-relaxed text-lg text-justify [&_p]:mb-4">
                    {/* eslint-disable-next-line react/no-danger */}
                    <div
                      dangerouslySetInnerHTML={{
                        __html: desaProfile.sejarah_html,
                      }}
                    />
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    Sejarah desa belum diisi.
                  </p>
                )}
                {(sejarahQuote || sejarahQuoteMeaning) && (
                  <div className="mt-8 p-6 bg-rose-50 border-l-4 border-primary rounded-r-xl">
                    <h4 className="text-primary font-bold text-sm uppercase mb-2">
                      Arti Nama Hegarmanah
                    </h4>
                    {sejarahQuote && (
                      <p className="italic text-slate-700 font-medium text-xl">
                        {`"${sejarahQuote}"`}
                      </p>
                    )}
                    {sejarahQuoteMeaning && (
                      <p className="text-slate-500 text-sm mt-2">
                        {sejarahQuoteMeaning}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Mobile: foto di bawah teks */}
            {sejarahFoto && (
              <div className="md:hidden mt-8">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl">
                  <img
                    src={mediaSrc(sejarahFoto)}
                    alt={sejarahTitle || 'Foto profil desa'}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </section>
        )}

        {/* Perangkat Desa */}
        {hasPerangkatSection && (
          <section className="py-10 md:py-14 bg-slate-50">
            <div className="px-6 md:px-20 max-w-7xl mx-auto">
              <div className="text-center mb-8 md:mb-10">
                <h2 className="text-3xl font-black text-slate-900">
                  Urutan Pejabat Desa
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {perangkatVisible.map((kades, idx) => (
                  <div
                    key={`${kades.name}-${idx}`}
                    className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center hover:shadow-md transition-shadow ${
                      kades.active ? 'ring-2 ring-primary' : ''
                    }`}
                  >
                    <div
                      className={`w-20 h-20 rounded-full mx-auto mb-4 overflow-hidden border-2 ${
                        kades.active ? 'bg-primary/10 border-primary' : 'bg-slate-100 border-primary/20'
                      }`}
                    >
                      {kades.img ? (
                        <img
                          src={kades.img}
                          alt={kades.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-700 font-black text-lg">
                          {initialsFromName(kades.name) || '—'}
                        </div>
                      )}
                    </div>
                    <h4 className="font-bold text-slate-900">{kades.name}</h4>
                    <p className="text-xs text-primary font-semibold mt-1 uppercase">
                      {kades.role}
                    </p>
                    <p className="text-xs text-slate-500 mt-2">{kades.period}</p>
                  </div>
                ))}
              </div>

              {perangkatHasMore && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllPerangkat((v) => !v)}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50"
                  >
                    {showAllPerangkat
                      ? 'Tampilkan lebih sedikit'
                      : 'Tampilkan semua perangkat'}
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Pembangunan & Prestasi */}
        {(hasPembangunanSection || hasPrestasiSection) && (
          <section className="py-10 md:py-14 px-6 md:px-20 max-w-7xl mx-auto">
            <div
              className={`grid gap-10 md:gap-12 ${
                hasPembangunanSection && hasPrestasiSection ? 'md:grid-cols-2' : 'md:grid-cols-1'
              }`}
            >
              {hasPembangunanSection && (
                <div>
                  <h2 className="text-3xl font-black text-slate-900 mb-8">
                    Sejarah Pembangunan
                  </h2>
                  <div className="space-y-6">
                    {pembangunanVisible.map((item, idx) => (
                      <div
                        key={`${item.year}-${idx}`}
                        className="flex gap-4 p-4 rounded-xl hover:bg-slate-50 transition-colors group"
                      >
                        <div className="flex-shrink-0 w-16 h-8 rounded bg-rose-100 text-primary flex items-center justify-center font-bold text-sm">
                          {item.year}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 group-hover:text-primary transition-colors">
                            {item.title}
                          </h4>
                          {item.desc && (
                            <p className="text-sm text-slate-500">{item.desc}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {pembangunanHasMore && (
                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => setShowAllPembangunan((v) => !v)}
                        className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50"
                      >
                        {showAllPembangunan
                          ? 'Tampilkan lebih sedikit'
                          : 'Tampilkan semua pembangunan'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {hasPrestasiSection && (
                <div>
                  <h2 className="text-3xl font-black text-slate-900 mb-8">
                    Capaian Prestasi
                  </h2>
                  <div className="grid grid-cols-1 gap-4">
                    {prestasiHighlight && (
                      <div className="bg-rose-600 p-8 rounded-2xl text-white relative overflow-hidden shadow-xl shadow-rose-200">
                        <span className="material-symbols-outlined absolute -right-4 -bottom-4 text-9xl opacity-10">
                          military_tech
                        </span>
                        <p className="text-rose-200 text-xs font-bold uppercase tracking-widest mb-2">
                          Penghargaan Utama
                        </p>
                        <h3 className="text-2xl font-bold leading-tight mb-4">
                          {prestasiHighlight.title}
                        </h3>
                        {(prestasiHighlight.year || prestasiHighlight.category) && (
                          <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
                            {prestasiHighlight.year && (
                              <span className="inline-flex items-center gap-2">
                                <span className="material-symbols-outlined text-sm">
                                  event
                                </span>
                                {`Tahun ${prestasiHighlight.year}`}
                              </span>
                            )}
                            {prestasiHighlight.category && (
                              <span className="inline-flex items-center gap-2">
                                <span className="material-symbols-outlined text-sm">
                                  category
                                </span>
                                {prestasiHighlight.category}
                              </span>
                            )}
                          </div>
                        )}
                        {prestasiHighlight.desc && (
                          <p className="mt-4 text-rose-50/90 text-sm">
                            {prestasiHighlight.desc}
                          </p>
                        )}
                      </div>
                    )}

                    {prestasiOthers.length > 0 && (
                      <div className="grid grid-cols-2 gap-4">
                        {prestasiOthers.map((it, idx) => (
                          <div
                            key={`${it.title}-${idx}`}
                            className={
                              idx === 0
                                ? 'bg-slate-900 p-6 rounded-2xl text-white'
                                : 'bg-slate-100 p-6 rounded-2xl border border-slate-200'
                            }
                          >
                            {it.category && (
                              <h4
                                className={
                                  idx === 0
                                    ? 'text-sm text-slate-400 mb-2 uppercase tracking-wide font-bold'
                                    : 'text-sm text-slate-500 mb-2 uppercase tracking-wide font-bold'
                                }
                              >
                                {it.category}
                              </h4>
                            )}
                            <p
                              className={
                                idx === 0
                                  ? 'font-bold text-lg'
                                  : 'font-bold text-lg text-slate-900'
                              }
                            >
                              {it.title}
                            </p>
                            {it.year && (
                              <p
                                className={
                                  idx === 0
                                    ? 'text-xs text-slate-300 mt-2 font-semibold'
                                    : 'text-xs text-slate-500 mt-2 font-semibold'
                                }
                              >
                                {`Tahun ${it.year}`}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Kondisi Umum Wilayah (statis) */}
        <section className="py-10 md:py-14 bg-slate-50 px-6 md:px-20">
          <div className="max-w-7xl mx-auto">
            <div className="mb-8 md:mb-10">
              <h2 className="text-3xl font-black text-slate-900">
                Kondisi Umum Wilayah
              </h2>
              <div className="h-1 w-20 bg-primary mt-4" />
            </div>

            {/* Geografis & Batas */}
            <div className="grid lg:grid-cols-12 gap-8 mb-8 md:mb-10">
              <div className="lg:col-span-5">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">
                    distance
                  </span>
                  Data Geografis
                </h3>
                <div className="space-y-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 flex justify-between items-center">
                    <span className="text-slate-500 font-medium">
                      Luas Wilayah
                    </span>
                    <span className="text-2xl font-black text-slate-900">
                      349{' '}
                      <span className="text-sm font-normal text-slate-400">
                        Ha
                      </span>
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { label: 'Dusun', value: '03' },
                      { label: 'RW', value: '08' },
                      { label: 'RT', value: '24' },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="bg-white p-4 rounded-xl border border-slate-200 text-center"
                      >
                        <p className="text-primary font-bold text-xl">
                          {item.value}
                        </p>
                        <p className="text-xs text-slate-500 font-bold uppercase">
                          {item.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <h3 className="text-xl font-bold mb-6">Batas-Batas Wilayah</h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    {
                      arah: 'Utara',
                      icon: 'north',
                      text: 'Desa Sukamulya',
                    },
                    {
                      arah: 'Selatan',
                      icon: 'south',
                      text: 'Kecamatan Cibalong',
                    },
                    {
                      arah: 'Timur',
                      icon: 'east',
                      text: 'Desa Hanjuang',
                    },
                    {
                      arah: 'Barat',
                      icon: 'west',
                      text: 'Desa Mekarsari',
                    },
                  ].map((batas) => (
                    <div
                      key={batas.arah}
                      className="bg-white p-5 rounded-xl border border-slate-200 flex gap-4 items-center"
                    >
                      <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                        <span className="material-symbols-outlined">
                          {batas.icon}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase">
                          {batas.arah}
                        </p>
                        <p className="font-bold text-slate-900">{batas.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Jarak ke pusat pemerintahan */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 md:mb-10">
              {[
                { label: 'Ke Kecamatan', value: '5.2 Km' },
                { label: 'Ke Kabupaten', value: '48 Km' },
                { label: 'Ke Ibu Kota Provinsi', value: '124 Km' },
                { label: 'Ke Ibu Kota Negara', value: '285 Km' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-white p-6 rounded-2xl border border-slate-100"
                >
                  <p className="text-xs font-bold text-slate-400 uppercase mb-2">
                    {item.label}
                  </p>
                  <p className="text-2xl font-black text-slate-900">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Topografi & Tata Guna Lahan */}
            <div className="grid lg:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h3 className="text-xl font-bold mb-4">Topografi &amp; Hidrologi</h3>
                <div className="bg-white p-6 rounded-2xl border border-slate-100 flex items-center gap-6">
                  <div className="w-16 h-16 rounded-xl bg-rose-50 flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-4xl">
                      height
                    </span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-lg">
                      414 mdpl
                    </h4>
                    <p className="text-slate-500 text-sm">
                      Ketinggian rata-rata di atas permukaan laut
                    </p>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-100 flex items-center gap-6">
                  <div className="w-16 h-16 rounded-xl bg-rose-50 flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-4xl">
                      water_drop
                    </span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-lg">
                      Bendungan Cirompang
                    </h4>
                    <p className="text-slate-500 text-sm">
                      Sumber utama irigasi teknis lahan pertanian warga
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold mb-4">Tata Guna Lahan</h3>
                <div className="overflow-hidden rounded-2xl border border-slate-200">
                  <table className="w-full text-left bg-white border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white">
                        <th className="p-4 text-sm font-bold uppercase tracking-wider">
                          Jenis Lahan
                        </th>
                        <th className="p-4 text-sm font-bold uppercase tracking-wider text-right">
                          Luas
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="p-4 font-medium text-slate-700">
                          Persawahan (Irigasi/Tadah Hujan)
                        </td>
                        <td className="p-4 text-right font-bold text-primary">
                          130/125 Ha
                        </td>
                      </tr>
                      <tr>
                        <td className="p-4 font-medium text-slate-700">
                          Pemukiman/Darat
                        </td>
                        <td className="p-4 text-right font-bold text-slate-900">
                          98 Ha
                        </td>
                      </tr>
                      <tr>
                        <td className="p-4 font-medium text-slate-700">
                          Perkebunan Rakyat
                        </td>
                        <td className="p-4 text-right font-bold text-slate-900">
                          42 Ha
                        </td>
                      </tr>
                      <tr>
                        <td className="p-4 font-medium text-slate-700">
                          Fasilitas Umum &amp; Lainnya
                        </td>
                        <td className="p-4 text-right font-bold text-slate-900">
                          54 Ha
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Keadaan Sosial Penduduk */}
        {hasSosialSection && (
          <section className="py-10 md:py-14 px-6 md:px-20 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end mb-8 md:mb-10 gap-6">
            <div>
              <h2 className="text-3xl font-black text-slate-900">
                Keadaan Sosial Penduduk
              </h2>
              <p className="text-slate-500 mt-2">
                Statistik kependudukan tahun 2022 - 2025
              </p>
            </div>
            <div className="flex gap-2">
              {sosialUpdatedLabel && (
                <div className="px-4 py-2 bg-rose-50 text-primary rounded-lg font-bold text-sm">
                  {`Update Terakhir: ${sosialUpdatedLabel}`}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Main population card */}
            <div className="md:col-span-8 bg-slate-900 rounded-3xl p-10 text-white relative overflow-hidden shadow-2xl">
              <div className="relative z-10">
                <h3 className="text-slate-400 font-bold uppercase tracking-widest text-sm mb-2">
                  Proyeksi Populasi 2025
                </h3>
                <div className="flex items-baseline gap-4">
                  <span className="text-6xl md:text-8xl font-black">
                    {typeof totalPenduduk === 'number' ? nf.format(totalPenduduk) : '-'}
                  </span>
                  <span className="text-2xl font-bold text-rose-500 uppercase">
                    Jiwa
                  </span>
                </div>
                {sosialSeries.length > 0 && (
                  <div className="mt-8 grid grid-cols-3 gap-6 pt-8 border-t border-slate-700">
                    {sosialTop3.map((pt, idx) => (
                      <div key={`${pt.year}-${idx}`}>
                        <p className="text-xs text-slate-400 font-bold uppercase mb-1">
                          {pt.year}
                        </p>
                        <p
                          className={`text-xl font-bold ${
                            idx === sosialTop3.length - 1 ? 'text-rose-500' : ''
                          }`}
                        >
                          {nf.format(pt.value)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="absolute -right-20 -top-20 w-80 h-80 bg-primary/20 rounded-full blur-3xl" />
            </div>

            {/* Gender stats */}
            <div className="md:col-span-4 space-y-6">
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                <div>
                  <h4 className="text-slate-400 font-bold uppercase text-xs mb-1">
                    Laki-Laki
                  </h4>
                  <p className="text-3xl font-black text-slate-900">
                    {typeof totalLaki === 'number' ? nf.format(totalLaki) : '-'}
                  </p>
                </div>
                <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl">
                    man
                  </span>
                </div>
              </div>
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                <div>
                  <h4 className="text-slate-400 font-bold uppercase text-xs mb-1">
                    Perempuan
                  </h4>
                  <p className="text-3xl font-black text-slate-900">
                    {typeof totalPerempuan === 'number' ? nf.format(totalPerempuan) : '-'}
                  </p>
                </div>
                <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl">
                    woman
                  </span>
                </div>
              </div>
            </div>
          </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default Profile



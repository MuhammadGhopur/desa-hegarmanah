import { useEffect, useState } from 'react'

import api from '../services/api.js'

const DEFAULT_DATA = {
  bpdName: 'BPD',
  kadesName: 'Pendi Effendi',
  sekdesName: 'Imat Ruhimat',

  // URL foto pimpinan (opsional)
  bpdPhotoUrl: '',
  kadesPhotoUrl: '',
  sekdesPhotoUrl: '',

  kaurPerencanaanName: 'Staf Kaur',
  kaurKeuanganName: 'Staf Keuangan',
  kaurTuUmumName: 'Staf Umum',

  // URL foto KAUR (opsional)
  kaurPerencanaanPhotoUrl: '',
  kaurKeuanganPhotoUrl: '',
  kaurTuUmumPhotoUrl: '',

  kasiPemerintahanName: 'Staf Pem.',
  kasiKesejahteraanName: 'Staf Kesra',
  kasiPelayananName: 'Staf Yan',

  // URL foto KASI (opsional)
  kasiPemerintahanPhotoUrl: '',
  kasiKesejahteraanPhotoUrl: '',
  kasiPelayananPhotoUrl: '',

  kadus1Name: 'Dusun I',
  kadus2Name: 'Dusun II',
  kadus3Name: 'Dusun III',

  // URL foto kepala dusun (opsional)
  kadus1PhotoUrl: '',
  kadus2PhotoUrl: '',
  kadus3PhotoUrl: '',
}

function safeParseJson(value) {
  try {
    if (!value) return null
    return JSON.parse(value)
  } catch {
    return null
  }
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

function StrukturOrganisasi() {
  const [org, setOrg] = useState(DEFAULT_DATA)

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/pages/struktur-organisasi')
        const parsed = safeParseJson(res.data?.page?.content)
        if (parsed && typeof parsed === 'object') {
          const rest = { ...parsed }
          delete rest.heroLine1
          delete rest.heroLine2
          delete rest.heroSubtitle
          setOrg({ ...DEFAULT_DATA, ...rest })
        }
      } catch {
        // fallback ke default/hardcoded
      }
    }

    load()
  }, [])

  const kadesPhotoSrc = mediaSrc(org.kadesPhotoUrl)

  return (
    <>
      {/* Hero tetap (tidak dari CMS) */}
      <section className="py-10 md:py-12 px-4 text-center max-w-4xl mx-auto">
        <h1 className="text-slate-900 text-2xl md:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
          Struktur Organisasi dan
          <br className="hidden md:block" /> Tata Kerja Pemerintahan Desa{' '}
          <span className="text-rose-600">Hegarmanah</span>
        </h1>
      </section>

      {/* Organigram */}
      <main className="max-w-7xl mx-auto px-4 pb-16 w-full overflow-x-auto lg:overflow-x-visible">
        <div className="min-w-[960px] py-6 mx-auto">
          {/* Level 1: Kepala Desa & BPD */}
          <div className="relative flex justify-center items-center gap-8 md:gap-10 mb-6">
            {/* BPD */}
            <div className="relative">
              <div className="bg-white border-2 border-slate-100 p-5 rounded-xl shadow-sm w-52 text-center">
                <p className="text-rose-600 text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                  Badan Permusyawaratan
                </p>
                <h3 className="text-slate-900 font-bold text-lg">{org.bpdName}</h3>
              </div>
              <div className="absolute top-1/2 -right-10 w-10 border-t-2 border-dashed border-rose-300" />
            </div>

            {/* Kepala Desa */}
            <div className="flex flex-col items-center">
              <div className="bg-white border-2 border-rose-400 p-6 rounded-2xl shadow-lg w-72 text-center ring-4 ring-rose-100">
                <div className="w-24 h-24 bg-rose-50 rounded-full mx-auto mb-4 flex items-center justify-center overflow-hidden border-2 border-rose-200 shadow-inner">
                  {kadesPhotoSrc ? (
                    <img
                      src={kadesPhotoSrc}
                      alt={`Foto ${org.kadesName || 'Kepala Desa'}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-rose-600 text-4xl">
                      person
                    </span>
                  )}
                </div>
                <p className="text-rose-600 text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                  Kepala Desa
                </p>
                <h3 className="text-slate-900 font-bold text-xl uppercase">
                  {org.kadesName}
                </h3>
              </div>
              <div className="w-[2px] h-8 bg-rose-300 mt-3" />
            </div>
          </div>

          {/* Level 2: Sekdes */}
          <div className="flex flex-col items-center mb-10">
            <div className="bg-white border-2 border-rose-200 p-5 rounded-xl shadow-sm w-64 text-center">
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                Sekretaris Desa
              </p>
              <h3 className="text-slate-900 font-bold text-lg uppercase">
                {org.sekdesName}
              </h3>
            </div>
            <div className="w-[2px] h-10 bg-rose-300 mt-3" />
          </div>

          {/* Level 3: KAUR & KASI */}
          <div className="relative pt-8">
            {/* horizontal connector */}
            <div className="absolute h-[2px] bg-rose-200 top-0 left-[8%] right-[8%]" />

            <div className="grid grid-cols-6 gap-3 md:gap-4">
              {/* KAUR Perencanaan */}
              <div className="flex flex-col items-center">
                <div className="w-[2px] h-4 bg-rose-200 -mt-4 mb-2" />
                <div className="bg-white border border-slate-100 p-3 md:p-4 rounded-lg shadow-sm w-full text-center hover:border-rose-400 transition-colors">
                  <p className="text-slate-400 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                    Kaur Perencanaan
                  </p>
                  <h4 className="text-slate-900 font-semibold text-xs md:text-sm">
                    {org.kaurPerencanaanName}
                  </h4>
                </div>
              </div>

              {/* KAUR Keuangan */}
              <div className="flex flex-col items-center">
                <div className="w-[2px] h-4 bg-rose-200 -mt-4 mb-2" />
                <div className="bg-white border border-slate-100 p-3 md:p-4 rounded-lg shadow-sm w-full text-center hover:border-rose-400 transition-colors">
                  <p className="text-slate-400 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                    Kaur Keuangan
                  </p>
                  <h4 className="text-slate-900 font-semibold text-xs md:text-sm">
                    {org.kaurKeuanganName}
                  </h4>
                </div>
              </div>

              {/* KAUR TU & Umum */}
              <div className="flex flex-col items-center">
                <div className="w-[2px] h-4 bg-rose-200 -mt-4 mb-2" />
                <div className="bg-white border border-slate-100 p-3 md:p-4 rounded-lg shadow-sm w-full text-center hover:border-rose-400 transition-colors">
                  <p className="text-slate-400 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                    Kaur TU &amp; Umum
                  </p>
                  <h4 className="text-slate-900 font-semibold text-xs md:text-sm">
                    {org.kaurTuUmumName}
                  </h4>
                </div>
              </div>

              {/* Kasi Pemerintahan */}
              <div className="flex flex-col items-center">
                <div className="w-[2px] h-4 bg-rose-200 -mt-4 mb-2" />
                <div className="bg-white border border-slate-100 p-3 md:p-4 rounded-lg shadow-sm w-full text-center hover:border-rose-400 transition-colors">
                  <p className="text-rose-500 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                    Kasi Pemerintahan
                  </p>
                  <h4 className="text-slate-900 font-semibold text-xs md:text-sm">
                    {org.kasiPemerintahanName}
                  </h4>
                </div>
              </div>

              {/* Kasi Kesejahteraan */}
              <div className="flex flex-col items-center">
                <div className="w-[2px] h-4 bg-rose-200 -mt-4 mb-2" />
                <div className="bg-white border border-slate-100 p-3 md:p-4 rounded-lg shadow-sm w-full text-center hover:border-rose-400 transition-colors">
                  <p className="text-rose-500 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                    Kasi Kesejahteraan
                  </p>
                  <h4 className="text-slate-900 font-semibold text-xs md:text-sm">
                    {org.kasiKesejahteraanName}
                  </h4>
                </div>
              </div>

              {/* Kasi Pelayanan */}
              <div className="flex flex-col items-center">
                <div className="w-[2px] h-4 bg-rose-200 -mt-4 mb-2" />
                <div className="bg-white border border-slate-100 p-3 md:p-4 rounded-lg shadow-sm w-full text-center hover:border-rose-400 transition-colors">
                  <p className="text-rose-500 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                    Kasi Pelayanan
                  </p>
                  <h4 className="text-slate-900 font-semibold text-xs md:text-sm">
                    {org.kasiPelayananName}
                  </h4>
                </div>
              </div>
            </div>
          </div>

          {/* Spacer to Kadus */}
          <div className="flex justify-center mt-12 mb-6">
            <div className="w-[2px] h-10 bg-rose-200" />
          </div>

          {/* Level 4: Kepala Dusun */}
          <div className="relative max-w-3xl mx-auto">
            <div className="absolute h-[2px] bg-rose-200 -top-4 left-[12%] right-[12%]" />
            <div className="grid grid-cols-3 gap-6">
              <div className="flex flex-col items-center">
                <div className="w-[2px] h-4 bg-rose-200 -mt-4 mb-2" />
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-lg w-full text-center">
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                    Kepala Dusun I
                  </p>
                  <h4 className="text-slate-900 font-bold text-sm">
                    {org.kadus1Name}
                  </h4>
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-[2px] h-4 bg-rose-200 -mt-4 mb-2" />
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-lg w-full text-center">
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                    Kepala Dusun II
                  </p>
                  <h4 className="text-slate-900 font-bold text-sm">
                    {org.kadus2Name}
                  </h4>
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-[2px] h-4 bg-rose-200 -mt-4 mb-2" />
                <div className="bg-slate-50 border border-slate-100 p-4 rounded-lg w-full text-center">
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.18em] mb-1">
                    Kepala Dusun III
                  </p>
                  <h4 className="text-slate-900 font-bold text-sm">
                    {org.kadus3Name}
                  </h4>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Tata Kerja Section */}
      <section className="bg-slate-50 py-10 md:py-14 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-10 md:mb-14">
            <h2 className="text-slate-900 text-2xl md:text-3xl font-bold mb-3">
              Tata Kerja Pemerintahan
            </h2>
            <p className="text-slate-500 text-sm md:text-base max-w-2xl mx-auto">
              Prosedur dan prinsip kerja aparatur desa dalam melayani
              masyarakat.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {/* Koordinasi */}
            <div className="bg-white p-7 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center mb-5">
                <span className="material-symbols-outlined text-rose-600 text-3xl">
                  sync
                </span>
              </div>
              <h3 className="text-slate-900 text-lg font-bold mb-2">
                Koordinasi
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Sinkronisasi program kerja antar perangkat desa untuk memastikan
                efisiensi dalam setiap pelaksanaan kebijakan desa.
              </p>
            </div>

            {/* Administrasi */}
            <div className="bg-white p-7 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center mb-5">
                <span className="material-symbols-outlined text-rose-600 text-3xl">
                  description
                </span>
              </div>
              <h3 className="text-slate-900 text-lg font-bold mb-2">
                Administrasi
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Pengelolaan dokumen dan data kependudukan secara digital serta
                teratur untuk kemudahan akses informasi publik.
              </p>
            </div>

            {/* Pelayanan Publik */}
            <div className="bg-white p-7 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center mb-5">
                <span className="material-symbols-outlined text-rose-600 text-3xl">
                  public
                </span>
              </div>
              <h3 className="text-slate-900 text-lg font-bold mb-2">
                Pelayanan Publik
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Komitmen melayani masyarakat dengan ramah, cepat, dan transparan
                dalam pengurusan berbagai keperluan surat-menyurat.
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap justify-center gap-3 md:gap-4 text-center">
            <div className="flex items-center gap-2 bg-white px-5 py-3 rounded-xl shadow-sm border border-slate-100">
              <span className="material-symbols-outlined text-rose-600">
                verified
              </span>
              <span className="text-slate-700 font-semibold text-sm">
                Akuntabel
              </span>
            </div>
            <div className="flex items-center gap-2 bg-white px-5 py-3 rounded-xl shadow-sm border border-slate-100">
              <span className="material-symbols-outlined text-rose-600">
                visibility
              </span>
              <span className="text-slate-700 font-semibold text-sm">
                Transparan
              </span>
            </div>
            <div className="flex items-center gap-2 bg-white px-5 py-3 rounded-xl shadow-sm border border-slate-100">
              <span className="material-symbols-outlined text-rose-600">
                bolt
              </span>
              <span className="text-slate-700 font-semibold text-sm">
                Responsif
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default StrukturOrganisasi



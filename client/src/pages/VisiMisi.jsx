import { useEffect, useState } from 'react'

import api from '../services/api.js'

function VisiMisi() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/visi-misi')
        setData(res.data?.visiMisi || null)
      } catch (err) {
        if (err?.response?.status === 404) {
          setData(null)
        } else {
          console.error('Gagal memuat visi & misi', err)
          setError('Gagal memuat data visi & misi.')
        }
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const visiText = data?.visi || ''
  const misiList = Array.isArray(data?.misi) ? data.misi : []
  const tujuanList = Array.isArray(data?.tujuan) ? data.tujuan : []
  const sasaranList = Array.isArray(data?.sasaran) ? data.sasaran : []

  const hasAnyContent =
    Boolean(visiText) || misiList.length || tujuanList.length || sasaranList.length

  return (
    <div className="bg-white font-display text-slate-900">
      <main className="flex flex-col">
        {/* Hero */}
        <div className="text-center px-6 py-12">
          <h2 className="text-4xl md:text-5xl font-black mb-4 tracking-tight">
          <span className="text-slate-900">
                    Visi &amp; Misi Desa 
                  </span>{' '}
                  <span className="text-rose-600">Hegarmanah</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Ringkasan visi dan misi desa, tujuan dan arah kebijakan, serta sasaran pembangunan di
            Desa Hegarmanah.
          </p>
          {loading && (
            <p className="mt-2 text-xs text-slate-400">Memuat data visi &amp; misi dari server…</p>
          )}
          {error && (
            <p className="mt-2 text-xs text-rose-500">
              {error} Menampilkan konten default bawaan.
            </p>
          )}
          {!loading && !error && !hasAnyContent && (
            <p className="mt-2 text-xs text-slate-400">
              Data visi &amp; misi belum diisi oleh admin.
            </p>
          )}
        </div>

        {/* Visi */}
        <section className="bg-white" id="visi-misi">
          <div className="max-w-4xl mx-auto px-6 md:px-10 text-center">
            <div className="bg-rose-50 border-l-[6px] border-rose-600 p-6 md:p-10 text-left">
              <p className="text-2xl lg:text-3xl text-slate-900 font-extrabold leading-relaxed uppercase">
                {visiText ||
                  '"MEWUJUDKAN TATA KELOLA PEMERINTAHAN YANG BERSIH, TRANSPARAN DAN BERTANGGUNG JAWAB GUNA MENCIPTAKAN MASYARAKAT DESA YANG MANDIRI DAN SEJAHTERA"'}
              </p>
            </div>
          </div>
        </section>

        {/* Misi Pembangunan */}
        <section className="bg-white py-10 md:py-12">
          <div className="max-w-[1280px] mx-auto px-6 md:px-10">
            <div className="text-center mb-8 md:mb-10">
              <h2 className="text-slate-900 text-3xl font-bold mb-4">
                Misi Pembangunan Desa
              </h2>
              <div className="w-16 h-1 bg-rose-600 mx-auto rounded-full" />
            </div>
            <div className="grid md:grid-cols-2 gap-8">
              {(misiList.length
                ? misiList.map((item, idx) => ({
                    number: String(idx + 1),
                    title: item.title,
                  }))
                : [
                    { number: '1', title: 'Reformasi Birokrasi' },
                    { number: '2', title: 'Infrastruktur Terpadu' },
                    { number: '3', title: 'Pemberdayaan Ekonomi' },
                    { number: '4', title: 'Sumber Daya Manusia' },
                    { number: '5', title: 'Kesejahteraan Sosial' },
                    { number: '6', title: 'Pelestarian Budaya & Lingkungan' },
                  ]
              ).map((item) => (
                <div
                  key={item.number}
                  className="p-8 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-rose-600 transition-all flex gap-6 items-center"
                >
                  <div className="size-14 shrink-0 rounded-full bg-rose-600 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-rose-200">
                    {item.number}
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-slate-900">
                      {item.title}
                    </h4>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tujuan & Arah Kebijakan */}
        <section className="bg-slate-50 py-10 md:py-14 lg:py-16" id="kebijakan">
          <div className="max-w-[1280px] mx-auto px-6 md:px-10">
            <div className="text-center mb-8 md:mb-10">
              <h2 className="text-slate-900 text-3xl font-bold mb-4">
                Tujuan &amp; Arah Kebijakan
              </h2>
              <p className="text-slate-500 max-w-2xl mx-auto">
                Sasaran strategis pemerintahan desa untuk periode berjalan yang berfokus pada
                pelayanan dan pembangunan.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-x-12 gap-y-4">
              {(tujuanList.length
                ? tujuanList.map((t) => t.text)
                : [
                    'Peningkatan kualitas pelayanan publik yang ramah, cepat, dan transparan.',
                    'Tata pemerintahan desa yang tertib, bersih, dan berwibawa.',
                    'Peningkatan kompetensi aparatur pemerintah desa melalui pelatihan berkala.',
                    'Optimalisasi pengelolaan aset desa demi kesejahteraan masyarakat luas.',
                    'Mendorong partisipasi aktif masyarakat dalam musyawarah perencanaan pembangunan.',
                    'Penguatan sistem informasi desa sebagai basis pengambilan kebijakan.',
                    'Pengembangan infrastruktur perdesaan yang ramah lingkungan dan berkelanjutan.',
                    'Fasilitasi pengembangan ekonomi kreatif berbasis potensi lokal.',
                    'Meningkatkan derajat kesehatan masyarakat melalui program posyandu dan sanitasi.',
                    'Mendukung kegiatan kepemudaan dan olahraga prestasi di tingkat desa.',
                    'Pewujudan kemandirian pangan melalui diversifikasi pertanian.',
                    'Penataan kawasan pemukiman yang sehat, teratur, dan produktif.',
                    'Pemantapan sistem keamanan dan ketertiban lingkungan yang kondusif.',
                  ]
              ).map((text) => (
                <div key={text} className="flex items-start gap-3 py-2">
                  <span className="material-symbols-outlined text-rose-600">
                    check_circle
                  </span>
                  <span className="text-slate-700 font-medium">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sasaran Pembangunan */}
        <section className="bg-white py-10 md:py-14 lg:py-16" id="sasaran">
          <div className="max-w-[1280px] mx-auto px-6 md:px-10">
            <div className="text-center mb-8 md:mb-10">
              <h2 className="text-slate-900 text-3xl font-bold mb-4">
                Sasaran Pembangunan
              </h2>
              <p className="text-slate-500">
                Target prioritas yang dikelompokkan berdasarkan kategori bidang
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {(sasaranList.length
                ? sasaranList
                : [
                    {
                      title: 'Tata Kelola Desa',
                      items: [
                        'Digitalisasi 100% layanan administrasi',
                        'Sertifikasi kompetensi seluruh perangkat',
                        'Predikat WTP untuk laporan keuangan',
                      ],
                    },
                    {
                      title: 'Infrastruktur',
                      items: [
                        'Peningkatan jalan poros desa 100% mulus',
                        'Pembangunan drainase di titik rawan banjir',
                        'Pembangunan Gedung Serbaguna Desa',
                      ],
                    },
                    {
                      title: 'Ekonomi Desa',
                      items: [
                        'Peningkatan laba BUMDes 20% pertahun',
                        'Pembentukan inkubator bisnis UMKM',
                        'Pengembangan pasar desa yang modern',
                      ],
                    },
                    {
                      title: 'Pendidikan',
                      items: [
                        'Pemberian beasiswa prestasi bagi warga',
                        'Renovasi dan fasilitas gedung PAUD',
                        'Program literasi digital masyarakat',
                      ],
                    },
                    {
                      title: 'Kesehatan',
                      items: [
                        'Penurunan angka stunting menjadi 0%',
                        'Ambulans desa siaga 24 jam',
                        'Peningkatan sarana alat Posyandu',
                      ],
                    },
                    {
                      title: 'Sosial Budaya',
                      items: [
                        'Pelestarian seni tradisional mingguan',
                        'Bantuan modal usaha bagi disabilitas',
                        'Pembangunan taman baca masyarakat',
                      ],
                    },
                    {
                      title: 'Lingkungan Hidup',
                      items: [
                        'Pengelolaan sampah berbasis komunitas',
                        'Penanaman 1000 pohon di bantaran sungai',
                        'Pengadaan lampu jalan hemat energi',
                      ],
                    },
                    {
                      title: 'Pertanian',
                      items: [
                        'Modernisasi alat mesin pertanian',
                        'Pembangunan embung untuk irigasi',
                        'Program subsidi pupuk desa',
                      ],
                    },
                    {
                      title: 'Keamanan',
                      items: [
                        'Pembangunan pos kamling terintegrasi',
                        'Pemasangan CCTV di titik strategis',
                        'Pelatihan rutin Linmas desa',
                      ],
                    },
                  ]
              ).map((card, idx) => {
                const categoryName = (card.category || card.title || '').trim()
                return (
                <div
                  key={`sasaran-${idx}-${categoryName || 'card'}`}
                  className="p-8 bg-white border border-slate-100 rounded-xl hover:shadow-lg transition-shadow"
                >
                  <h4 className="text-rose-600 font-bold text-lg mb-6 border-b border-rose-100 pb-3">
                    {categoryName || `Kategori ${idx + 1}`}
                  </h4>
                  <ul className="space-y-3 text-slate-600 text-sm">
                    {card.items.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span>•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                )
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default VisiMisi


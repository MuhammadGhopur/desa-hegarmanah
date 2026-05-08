import { useEffect, useState } from 'react'

import api from '../services/api.js'

const PAGE_SLUG = 'kebudayaan-pariwisata'

const FALLBACK = {
  budayaTitle: 'Warisan Budaya & Pondasi Pembangunan',
  budayaText:
    'Kebudayaan merupakan fondasi utama dalam pembangunan karakter dan identitas masyarakat Desa Hegarmanah. Kami berkomitmen untuk melestarikan tradisi leluhur sebagai identitas kolektif yang mempersatukan warga dan menjadi daya tarik utama bagi pengunjung.',
  budayaQuote:
    '"Kebudayaan adalah akar yang kuat untuk menopang dahan pembangunan yang rindang."',
  kelompokBudaya: [
    { name: 'Lingkung Seni Calung Kawungriung', count: 24, status: 'Aktif' },
    { name: 'Sanggar Tari Hegar Asih', count: 18, status: 'Aktif' },
    { name: 'Paguyuban Pencak Silat Mandiri', count: 45, status: 'Aktif' },
  ],
  wisataItems: [
    {
      title: 'Puncak Batu Nanceub',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBBhfxR6DRbXrtEsZxj7UOOOLAXInTE0B8HnHXokqXH75AWabueREI535dP_rii6vlhwrjQKDBfO_hk9nmXTwQf4ixy26Umj3V2zSTQ7DeflAJjNOl1sM7l_JMxfVla9V5Q0hspuIUkmBXqZOtbsyRbxeIwrWYD-vuo6m7HvvfYEqdKxNv6gguNb1gdbkp1kmh7gEFpQZKZslZcRD3vIPH_1YNdNTBzxamU4KCtTh6IKrhIT5QV6myeUFXhcK8rsktFAk01jjWX0RA',
      location: 'Dusun Citengah, RT 02/RW 04, Desa Hegarmanah',
    },
    {
      title: 'Puncak Gunung Hanjuang',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBsEkg3g_QbfIqFjnEhH1Pph2IGiIoGUBcbg8hgaissqs8M8Pjv3PEvvS5xxyE0cror6thLlyyXGeca8ReZOt1kq_wGtahj6sDfkx52f-QX1yM5x03aBkbKOcUChi3mQx8nHFa1lI7zbkgEL5yAPowfm8L3dIhu4VHU0Vp4dBhBc2AOx3QukdbX4xk5eMmkwgDicmxOVEoih3QLyEyNg6zwzHVw_GBWjlX-2GeQphEziyzlp5d0uPGDqSvGK4s1DUsQTAV6IwA6msc',
      location: 'Dusun Hanjuang, Perbatasan Desa Utara',
    },
    {
      title: 'Wisata Sawah Hegarmanah',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDDtmI3TaEZjqtASgMsnUXjkDIL8vFhkGazbXS-OvzmwbIDxc5x4M3xU0zY7_sWMZnrTduX5Wh-nN2tZPN5Gslcmegx3mIp853eiXVInhVZ8fgv-RKri4y9Y1CxiZv43VyxbyZlcOrChoYTKCiKYoowfjftr5t12g2iDmbOFsaUSCHCbJh2Qdki6U5RhuGI1nl3qo9O-TTbihh-pUlo6pmaLHXOQYzhnVttJyMSVME3KveCufg7G2fdxaA_Upl9j66SpoeSzDYROB0',
      location: 'Kawasan Agrowisata Blok Sawah Lega',
    },
    {
      title: 'Sungai Cirompang',
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDL6IaQ_b1b3-dmYC6VbLyAZ5px-cXnxKe06aCcld1kuKiyBKobQiewPrykpVw6LMZoy52a5_KgsHPHoc1NFOrXRj1Nmp8MCVK5p7pzngwR3u6USe6kEUsTlp9K2TIfwAM_NW-bS84JddfGjJ1Bcj6tOub4tSevgSehasijxBnvsWrLMUJcPIA5rZd1teA5gMAtVTo1JcPJCffJ8XwPcWxNMSR6fATEz-lrWhGXG43oBju643b-X5WlhnU5Ms3XFSCN2HykRB3w1MM',
      location: 'Aliran Sungai Cirompang, Dusun Kidul',
    },
  ],
  visiTitle: 'Visi Pelestarian Budaya',
  visiQuote:
    '"Mewujudkan Desa Hegarmanah sebagai pusat edukasi budaya dan destinasi ekowisata mandiri yang tetap memegang teguh nilai kearifan lokal demi kesejahteraan generasi mendatang."',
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

function KebudayaanPariwisata() {
  const [data, setData] = useState(FALLBACK)

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const res = await api.get(`/pages/${PAGE_SLUG}`)
        const parsed = safeParseJson(res.data?.page?.content)
        if (alive && parsed && typeof parsed === 'object') {
          setData({ ...FALLBACK, ...parsed })
        }
      } catch {
        // pakai fallback
      }
    }
    load()
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <header className="text-center mb-12">
        <div className="flex items-center justify-center gap-3 mb-4">
          <h1 className="text-3xl md:text-4xl font-black tracking-tight">
            Kebudayaan dan Pariwisata Desa Hegarmanah
          </h1>
        </div>
      
      </header>

      {/* Warisan Budaya */}
      <section className="mb-12">
        <div className="bg-white rounded-xl shadow-sm p-6 md:p-8 border border-slate-100">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
            <div className="flex-1">
              <h2 className="text-xl md:text-2xl font-bold mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">
                  history_edu
                </span>
                {data.budayaTitle || FALLBACK.budayaTitle}
              </h2>
              <p className="text-slate-600 leading-relaxed text-base md:text-lg">
                {data.budayaText || FALLBACK.budayaText}
              </p>
            </div>
            <div className="w-full md:w-1/3 bg-primary/10 border-l-4 border-primary p-5 md:p-6 rounded-r-lg">
              <p className="text-primary font-semibold italic text-base md:text-lg leading-snug">
                {data.budayaQuote || FALLBACK.budayaQuote}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Data Kelompok Budaya */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-6">
          <span className="material-symbols-outlined text-primary">groups</span>
          <h2 className="text-xl md:text-2xl font-bold">Data Kelompok Budaya</h2>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 font-bold text-slate-700 uppercase text-[11px] tracking-wider">
                  Nama Kelompok
                </th>
                <th className="px-6 py-4 font-bold text-slate-700 uppercase text-[11px] tracking-wider text-center">
                  Jumlah Anggota
                </th>
                <th className="px-6 py-4 font-bold text-slate-700 uppercase text-[11px] tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(Array.isArray(data.kelompokBudaya) && data.kelompokBudaya.length
                ? data.kelompokBudaya
                : FALLBACK.kelompokBudaya
              ).map((row) => (
                <tr key={row.name}>
                  <td className="px-6 py-5 font-medium text-slate-800">
                    {row.name}
                  </td>
                  <td className="px-6 py-5 text-center text-slate-800">
                    {row.count}
                  </td>
                  <td className="px-6 py-5">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mr-2" />
                      {row.status || 'Aktif'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Potensi Wisata */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-6">
          <span className="material-symbols-outlined text-primary">map</span>
          <h2 className="text-xl md:text-2xl font-bold">
            Potensi Wisata Alam &amp; Desa
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(Array.isArray(data.wisataItems) && data.wisataItems.length
            ? data.wisataItems
            : FALLBACK.wisataItems
          )
            .filter((it) => String(it?.title || '').trim())
            .map((item) => (
            <div
              key={item.title}
              className="group bg-white rounded-xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="h-48 w-full bg-slate-200 overflow-hidden">
                {item.img ? (
                  <img
                    src={mediaSrc(item.img)}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
              <div className="p-6">
                <h3 className="text-lg md:text-xl font-bold mb-2 group-hover:text-primary transition-colors">
                  {item.title}
                </h3>
                <div className="flex items-center gap-1 text-slate-600 text-xs md:text-sm">
                  <span className="material-symbols-outlined text-sm">
                    location_on
                  </span>
                  <span>{item.location}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Visi Pelestarian */}
      <section className="mb-12 md:mb-20">
        <div className="bg-white rounded-xl p-8 md:p-10 border border-slate-100 text-center">
          <div className="max-w-2xl mx-auto">
            <span className="material-symbols-outlined text-primary text-4xl md:text-5xl mb-4">
              visibility
            </span>
            <h2 className="text-xl md:text-2xl font-bold mb-4">
              {data.visiTitle || FALLBACK.visiTitle}
            </h2>
            <p className="text-slate-600 leading-relaxed italic text-base md:text-lg">
              {data.visiQuote || FALLBACK.visiQuote}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default KebudayaanPariwisata



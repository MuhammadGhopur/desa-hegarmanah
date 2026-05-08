
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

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

function initialsFromName(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || '—'
}

const FALLBACK_NEWS = [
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

const FALLBACK_GALLERY = [
  {
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBG3wC7OVEcnan5bxDSM3ETre8B6LBu8hbidYVdB_aaJx8UZ3KoqibVd-UZd-9i33atiGyOyPhPooB_W9HNoVo68PyCHd_ZxnZdcTGfoUJSKWzKMBHLEMv6_MJCe3ChAcFLfgZ6sl6iEr5R0uke2utNzF7sXY99zVpDR3b-PvXJc0KuPRIt5jMydbgiGX8SCfcpiIEsFdY7KIazl2YWfxqRASudbw676p_jVQM4NNM-DGNfJbzoqEA64vX4H95JnjJvCiPrBfQ0EHQ',
  },
  {
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD_sn3ZXV32cnk3M1qq6To5NFOvg0-OD9UWQrMP_PAtk-nDeNIl-pJa3pMbmJhLXdzSWHxeAUPQ19-t0vjuptozG90wMCwzMAnPkMpENXySshISMYqiwf7FavB87MezAnfgbq5vKXh9KKBfTEtvHHDSItV8o8aKheKB1Er7Ple83p0ZxW0EIex2rEKpqP_zYzcdKR_kMrEtgkTsn-Iil1zu6Tm6JxhayPEdr5VOcAUXlYmfkt-HKx3HzQgjFHukv9g5JKDUoQBkXe0',
  },
  {
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDbogsFc9WrcTomRwY-XfeQr2ZFYQhs-SYnMP58EMtxmjWmvuOtAuFEzP7yFL4yChKVAs3zCgUO2LvJqmGBQ3tb3pUrbheZvWEtiujW6DFqp0a6F2Yq0bvea0ZjHhm8VYAQmQLxCmP94IRjEMSIyz2FJPflDZ4c6uV3LnWdfkd9rvRURTNo4Rvhz8AZGUHTH1Q9-JI0ZmumyJ5AydMDuMe9G170Pa6ziDpuxEebRT_cBWxwVQbU33cN3P-_GmZwe34_q1l5ljcDdsk',
  },
  {
    image_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD5QkzS07KRqGj68UXCBIDXACJwVqOJT-xQC1Cg4xDSqqURJkxvwH2FnO1GO3iGhoYJocimAf8FVZhcnWSnsucZNW_-lEIVGujjebk9jEpYxmxmlh9UqcNP10V95RJ0m6CxFpcpZ3bRCHAeV_iVw-3McqUzWjxANZUYpupXor0UcMLuZXExdiDDSdP_oaKMejBVEsz4crXp5k81dMP4D97FnttOQCknlohTG45Aq_TIvdCoaE3CItIa__hW3JS_rNbfCIidd1EmFwY',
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

const FALLBACK_AGENDA = [
  {
    id: '1',
    title: 'Musrenbang Desa Hegarmanah',
    date: '2025-08-12',
    updated_at: '2025-06-15',
  },
  {
    id: '2',
    title: 'Penyaluran BLT Dana Desa',
    date: '2025-08-20',
    updated_at: '2025-06-15',
  },
]

/** Peta tertanam — Kantor Desa Hegarmanah (koordinat & place id dari Google Maps) */
const KANTOR_DESA_MAP_EMBED =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3958.5!2d107.5967764!3d-7.4699662!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e662121c64373fb%3A0x8fa8ca0a9ed374d2!2sKantor%20Desa%20Hegarmanah!5e0!3m2!1sid!2sid!4v1!5m2!1sid!2sid'

function Home() {
  const [isReady, setIsReady] = useState(false)
  const [visibleSections, setVisibleSections] = useState({})
  const sectionRefs = useRef({})
  const [newsItems, setNewsItems] = useState(FALLBACK_NEWS)
  const [galleryItems, setGalleryItems] = useState(FALLBACK_GALLERY)
  const [ringkasanPenduduk, setRingkasanPenduduk] = useState(null)
  const [perangkatHome, setPerangkatHome] = useState([])
  const [perangkatIndex, setPerangkatIndex] = useState(0)
  /** Kepala Desa & Sekdes dari `pages` slug struktur-organisasi (admin) */
  const [strukturUtama, setStrukturUtama] = useState({
    kadesName: '',
    sekdesName: '',
    kadesPhotoUrl: '',
    sekdesPhotoUrl: '',
  })
  const [agendaItems, setAgendaItems] = useState(FALLBACK_AGENDA)

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setIsReady(true))
    return () => window.cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const key = entry.target.getAttribute('data-reveal-id')
          if (!key) return
          setVisibleSections((prev) => {
            const next = entry.isIntersecting
            if (prev[key] === next) return prev
            return { ...prev, [key]: next }
          })
        })
      },
      { threshold: 0.14, rootMargin: '0px 0px -8% 0px' },
    )

    Object.values(sectionRefs.current).forEach((el) => {
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [])

  function setSectionRef(key) {
    return (el) => {
      sectionRefs.current[key] = el
    }
  }

  function revealClass(key) {
    return visibleSections[key] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
  }

  useEffect(() => {
    let cancelled = false

    async function loadHomeData() {
      try {
        // Berita terbaru (3 item)
        try {
          const resNews = await api.get('/news', { params: { limit: 3 } })
          const its = Array.isArray(resNews.data?.items) ? resNews.data.items : []
          if (!cancelled && its.length) {
            setNewsItems(its.slice(0, 3))
          }
        } catch (err) {
          console.error('Gagal memuat berita untuk beranda', err)
          if (!cancelled) {
            setNewsItems(FALLBACK_NEWS)
          }
        }

        // Galeri (4 foto)
        try {
          const resGaleri = await api.get('/gallery', { params: { limit: 4 } })
          const its = Array.isArray(resGaleri.data?.items) ? resGaleri.data.items : []
          if (!cancelled && its.length) {
            setGalleryItems(
              its
                .filter((x) => x && x.image_url)
                .slice(0, 4)
                .map((x) => ({ image_url: x.image_url, title: x.title })),
            )
          }
        } catch (err) {
          console.error('Gagal memuat galeri untuk beranda', err)
          if (!cancelled) {
            setGalleryItems(FALLBACK_GALLERY)
          }
        }

        // Ringkasan penduduk (total penduduk)
        try {
          const resPenduduk = await api.get('/data-penduduk')
          const ringkasan = resPenduduk.data?.dataPenduduk?.ringkasan
          if (!cancelled && ringkasan) {
            setRingkasanPenduduk(ringkasan)
          }
        } catch (err) {
          console.error('Gagal memuat data penduduk untuk beranda', err)
        }

        // Agenda desa
        try {
          const resAgenda = await api.get('/agenda', { params: { limit: 4 } })
          const its = Array.isArray(resAgenda.data?.items)
            ? resAgenda.data.items
            : Array.isArray(resAgenda.data)
              ? resAgenda.data
              : []
          if (!cancelled) {
            setAgendaItems(its)
          }
        } catch (err) {
          console.error('Gagal memuat agenda untuk beranda', err)
          if (!cancelled) {
            setAgendaItems(FALLBACK_AGENDA)
          }
        }

        // Perangkat desa untuk beranda (ambil dari struktur organisasi)
        try {
          const resOrg = await api.get('/pages/struktur-organisasi')
          const raw = resOrg.data?.page?.content
          let parsed = null
          try {
            parsed = raw ? JSON.parse(raw) : null
          } catch {
            parsed = null
          }
          if (!cancelled && parsed && typeof parsed === 'object') {
            const data = parsed
            setStrukturUtama({
              kadesName: String(data.kadesName || '').trim(),
              sekdesName: String(data.sekdesName || '').trim(),
              kadesPhotoUrl: String(data.kadesPhotoUrl || '').trim(),
              sekdesPhotoUrl: String(data.sekdesPhotoUrl || '').trim(),
            })
            const candidates = []

            if (data.bpdName) {
              candidates.push({
                name: data.bpdName,
                role: 'BPD',
                photoUrl: data.bpdPhotoUrl || '',
              })
            }
            if (data.kadesName) {
              candidates.push({
                name: data.kadesName,
                role: 'Kepala Desa',
                photoUrl: data.kadesPhotoUrl || '',
              })
            }
            if (data.sekdesName) {
              candidates.push({
                name: data.sekdesName,
                role: 'Sekretaris Desa',
                photoUrl: data.sekdesPhotoUrl || '',
              })
            }
            if (data.kaurPerencanaanName) {
              candidates.push({
                name: data.kaurPerencanaanName,
                role: 'Kaur Perencanaan',
                photoUrl: data.kaurPerencanaanPhotoUrl || '',
              })
            }
            if (data.kaurKeuanganName) {
              candidates.push({
                name: data.kaurKeuanganName,
                role: 'Kaur Keuangan',
                photoUrl: data.kaurKeuanganPhotoUrl || '',
              })
            }
            if (data.kaurTuUmumName) {
              candidates.push({
                name: data.kaurTuUmumName,
                role: 'Kaur TU & Umum',
                photoUrl: data.kaurTuUmumPhotoUrl || '',
              })
            }
            if (data.kasiPemerintahanName) {
              candidates.push({
                name: data.kasiPemerintahanName,
                role: 'Kasi Pemerintahan',
                photoUrl: data.kasiPemerintahanPhotoUrl || '',
              })
            }
            if (data.kasiKesejahteraanName) {
              candidates.push({
                name: data.kasiKesejahteraanName,
                role: 'Kasi Kesejahteraan',
                photoUrl: data.kasiKesejahteraanPhotoUrl || '',
              })
            }
            if (data.kasiPelayananName) {
              candidates.push({
                name: data.kasiPelayananName,
                role: 'Kasi Pelayanan',
                photoUrl: data.kasiPelayananPhotoUrl || '',
              })
            }
            if (data.kadus1Name) {
              candidates.push({
                name: data.kadus1Name,
                role: 'Kepala Dusun I',
                photoUrl: data.kadus1PhotoUrl || '',
              })
            }
            if (data.kadus2Name) {
              candidates.push({
                name: data.kadus2Name,
                role: 'Kepala Dusun II',
                photoUrl: data.kadus2PhotoUrl || '',
              })
            }
            if (data.kadus3Name) {
              candidates.push({
                name: data.kadus3Name,
                role: 'Kepala Dusun III',
                photoUrl: data.kadus3PhotoUrl || '',
              })
            }

            setPerangkatHome(candidates)
          }
        } catch (err) {
          console.error('Gagal memuat struktur organisasi untuk beranda', err)
        }
      } catch (err) {
        console.error('Gagal memuat data beranda', err)
      }
    }

    loadHomeData()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    // Reset indeks carousel jika jumlah perangkat berubah
    setPerangkatIndex(0)
  }, [perangkatHome.length])

  const kadesPhoto =
    strukturUtama.kadesPhotoUrl?.trim() ||
    perangkatHome.find((p) => p.role === 'Kepala Desa')?.photoUrl?.trim() ||
    ''
  const sekdesPhoto =
    strukturUtama.sekdesPhotoUrl?.trim() ||
    perangkatHome.find((p) => p.role === 'Sekretaris Desa')?.photoUrl?.trim() ||
    ''

  return (
    <>
      {/* Hero utama */}
      <section
        className={`relative min-h-[85vh] flex items-start md:items-center pt-4 md:pt-12 md:pb-20 transition-all duration-300 ${
          isReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        }`}
      >
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b md:bg-gradient-to-r from-slate-900/80 via-slate-900/60 to-transparent z-10" />
          <img
            src={mediaSrc('/uploads/desa-profile/home.jpg')}
            alt="Latar Desa Hegarmanah"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="relative z-20 max-w-[1220px] mx-auto px-6 w-full text-center md:text-left">
          <div className="max-w-4xl mx-auto md:mx-0">
            <span className="inline-block px-4 py-1.5 mb-6 text-[10px] md:text-xs font-bold uppercase tracking-widest text-white bg-white/10 rounded-full border border-white/15">
              Selamat Datang di Portal Resmi
            </span>
            <h1 className="text-3xl md:text-5xl lg:text-7xl font-black text-white leading-tight mb-6">
              Membangun <span className="text-primary">Desa</span> Bersama
            </h1>
            <p className="text-base md:text-lg lg:text-xl text-white/80 max-w-2xl mb-10 leading-relaxed mx-auto md:mx-0">
              Mewujudkan tata kelola Desa Hegarmanah yang transparan, inovatif,
              dan mandiri untuk kesejahteraan seluruh warga melalui pelayanan
              publik digital.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
              <NavLink to="/profile" className="w-full sm:w-auto">
                <button className="w-full bg-primary text-white px-8 py-4 rounded-xl font-bold text-lg hover:shadow-xl hover:shadow-primary/30 transition-all">
                  Jelajahi Desa
                </button>
              </NavLink>
              <NavLink to="/layanan" className="w-full sm:w-auto">
                <button className="w-full bg-white border-2 border-slate-100 text-slate-900 px-8 py-4 rounded-xl font-bold text-lg hover:bg-slate-50 transition-all flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-rose-600">
                    online_prediction
                  </span>
                  E-Layanan
                </button>
              </NavLink>
            </div>
          </div>
        </div>
      </section>

      {/* Kartu statistik singkat */}
      <div
        ref={setSectionRef('stats')}
        data-reveal-id="stats"
        className="relative z-40 max-w-[1220px] mx-auto px-6 -mt-5 md:-mt-5"
      >
        <div className="bg-white rounded-[1.5rem] md:rounded-[1rem] shadow-lg overflow-hidden border border-slate-100">
          <div className="bg-slate-900 p-8 md:p-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-24">
              <div className="flex items-center justify-between">
                <div className="text-left">
                  <p className="text-slate-400 text-[10px] md:text-xs font-bold uppercase tracking-widest mb-1">
                    Kepala Desa
                  </p>
                  <h3 className="text-xl md:text-3xl font-black text-white">
                    {strukturUtama.kadesName || '—'}
                  </h3>
                </div>
                <div className="flex-shrink-0 ml-4 relative group">
                  <div
                    className="absolute inset-0 rounded-full scale-110 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-white/10"
                    aria-hidden
                  />
                  {kadesPhoto ? (
                    <img
                      src={mediaSrc(kadesPhoto)}
                      alt={strukturUtama.kadesName || 'Kepala Desa'}
                      className="relative w-28 h-28 md:w-40 md:h-40 rounded-full object-cover object-[center_28%] border-4 border-white shadow-lg"
                    />
                  ) : (
                    <div
                      aria-hidden
                      className="relative w-28 h-28 md:w-40 md:h-40 rounded-full border-4 border-white shadow-lg bg-slate-700 flex items-center justify-center text-white text-base md:text-2xl font-black"
                    >
                      {initialsFromName(strukturUtama.kadesName)}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 pt-8 md:border-t-0 md:pt-0">
                <div className="text-left">
                  <p className="text-slate-400 text-[10px] md:text-xs font-bold uppercase tracking-widest mb-1">
                    Sekretaris Desa
                  </p>
                  <h3 className="text-xl md:text-3xl font-black text-white">
                    {strukturUtama.sekdesName || '—'}
                  </h3>
                </div>
                <div className="flex-shrink-0 ml-4 relative group">
                  <div
                    className="absolute inset-0 rounded-full scale-110 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-white/10"
                    aria-hidden
                  />
                  {sekdesPhoto ? (
                    <img
                      src={mediaSrc(sekdesPhoto)}
                      alt={strukturUtama.sekdesName || 'Sekretaris Desa'}
                      className="relative w-28 h-28 md:w-40 md:h-40 rounded-full object-cover object-[center_28%] border-4 border-white shadow-lg"
                    />
                  ) : (
                    <div
                      aria-hidden
                      className="relative w-28 h-28 md:w-40 md:h-40 rounded-full border-4 border-white shadow-lg bg-slate-700 flex items-center justify-center text-white text-base md:text-2xl font-black"
                    >
                      {initialsFromName(strukturUtama.sekdesName)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            <div className="p-6 md:p-8 text-center flex flex-col items-center group hover:bg-slate-50 transition-colors">
              <span className="material-symbols-outlined text-rose-600 text-3xl md:text-4xl mb-3">
                map
              </span>
              <p className="text-slate-500 text-xs md:text-sm font-medium mb-1">
                Luas Wilayah
              </p>
              <p className="text-lg md:text-xl font-bold text-slate-900">
              3,49 Km²
              </p>
            </div>
            <div className="p-6 md:p-8 text-center flex flex-col items-center group hover:bg-slate-50 transition-colors">
              <span className="material-symbols-outlined text-rose-600 text-3xl md:text-4xl mb-3">
                person_pin_circle
              </span>
              <p className="text-slate-500 text-xs md:text-sm font-medium mb-1">
                Populasi
              </p>
              <p className="text-lg md:text-xl font-bold text-slate-900">
                {Number(
                  ringkasanPenduduk?.total ?? 2534,
                ).toLocaleString('id-ID')}{' '}
                Jiwa
              </p>
            </div>
            <div className="p-6 md:p-8 text-center flex flex-col items-center group hover:bg-slate-50 transition-colors border-t border-slate-100 lg:border-t-0">
              <span className="material-symbols-outlined text-rose-600 text-3xl md:text-4xl mb-3">
                groups
              </span>
              <p className="text-slate-500 text-xs md:text-sm font-medium mb-1">
                Kepadatan
              </p>
              <p className="text-lg md:text-xl font-bold text-slate-900">
                15 Jiwa/Km2
              </p>
            </div>
            
          </div>
        </div>
      </div>

      {/* Visi Misi */}
      <section
        ref={setSectionRef('visi')}
        data-reveal-id="visi"
        className={`py-10 md:py-14 bg-white transition-all duration-300 ${
          isReady ? revealClass('visi') : 'opacity-0 translate-y-4'
        }`}
        id="visi-misi"
      >
        <div className="max-w-[1440px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-center">
            <div className="relative flex justify-center order-1 lg:order-1 w-full px-2 sm:px-0">
              {/* Bingkai seperti cermin vertikal: potret + lengkungan atas lembut */}
              <div className="relative w-full max-w-[min(100%,260px)] aspect-[3/4] sm:max-w-[300px] md:max-w-[360px] lg:max-w-[min(100%,420px)] mx-auto">
                <div
                  className="absolute inset-0 rounded-t-[2.75rem] rounded-b-[1.5rem] sm:rounded-t-[3.25rem] sm:rounded-b-[1.75rem] md:rounded-t-[4rem] md:rounded-b-[2rem] bg-rose-50 border-[12px] sm:border-[16px] md:border-[22px] border-white shadow-inner"
                  aria-hidden
                />
                <div
                  className="absolute inset-[clamp(0.875rem,4.5vw,2rem)] rounded-t-[2rem] rounded-b-[1.125rem] sm:rounded-t-[2.5rem] sm:rounded-b-[1.25rem] md:rounded-t-[3rem] md:rounded-b-[1.5rem] overflow-hidden z-10 shadow-xl ring-4 ring-white/90"
                >
                  {kadesPhoto ? (
                    <img
                      src={mediaSrc(kadesPhoto)}
                      alt={strukturUtama.kadesName || 'Kepala Desa'}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full bg-rose-600 flex items-center justify-center text-white text-4xl sm:text-5xl md:text-6xl font-black">
                      {initialsFromName(strukturUtama.kadesName)}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-8 order-2 lg:order-2">
              <div className="text-center lg:text-left">
                <h2 className="section-heading">
                  <span className="text-slate-900">
                    Selamat Datang di Desa 
                  </span>{' '}
                  <span className="text-rose-600">Hegarmanah</span>
                </h2>
                <p className="text-slate-600 text-base md:text-lg leading-relaxed max-w-xl mx-auto lg:mx-0">
                  Media resmi pemerintah Desa Hegarmanah dan warga sebagai
                  sarana untuk memperkenalkan desa kami beserta potensi supaya
                  dikenal lebih luas.
                </p>
              </div>
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-slate-900 border-l-4 border-rose-600 pl-4">
                  Visi Desa Hegarmanah
                </h3>
                <p className="text-slate-500 leading-relaxed">
                  &quot;MEWUJUDKAN TATA KELOLA PEMERINTAHAN YANG BERSIH TRANSPARAN DAN BERTANGGUNG JAWAB GUNA MENCIPTAKAN MASYARAKAT DESA YANG MANDIRI DAN SEJAHTERA&quot;
                </p>
              </div>
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-slate-900 border-l-4 border-rose-600 pl-4">
                  Misi Desa Hegarmanah
                </h3>
                <p className="text-slate-500 leading-relaxed">
                  Meningkatkan kualitas sumber daya manusia dan tata kelola
                  pemerintahan desa yang partisipatif dan transparan guna
                  optimalisasi pelayanan masyarakat.
                </p>
                <a
                  href="/visi-misi"
                  className="inline-flex items-center gap-2 text-rose-600 font-bold hover:translate-x-2 transition-transform"
                >
                  Lihat Selengkapnya
                  <span className="material-symbols-outlined">
                    arrow_right_alt
                  </span>
                </a>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 pt-4 justify-center lg:justify-start">
                
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Perangkat desa */}
      <section
        ref={setSectionRef('aparatur')}
        data-reveal-id="aparatur"
        className={`py-10 md:py-14 bg-slate-50 transition-all duration-300 ${
          isReady ? revealClass('aparatur') : 'opacity-0 translate-y-4'
        }`}
        id="aparatur"
      >
        <div className="max-w-[1440px] mx-auto px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="section-heading">
              <span className="text-rose-600">Perangkat</span>{' '}
              <span className="text-slate-900">Desa</span>
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto text-base md:text-lg">
              Kami berkomitmen untuk terus meningkatkan kapasitas dan kinerja
              demi memberikan pelayanan terbaik bagi masyarakat Hegarmanah.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
            {perangkatHome.length === 0 ? (
              <p className="text-sm text-slate-500 col-span-full text-center">
                Data perangkat desa belum diisi. Silakan lengkapi dari menu Kelola Struktur
                Organisasi di admin.
              </p>
            ) : (
              (() => {
                const len = perangkatHome.length
                const visibleCount = Math.min(3, len)
                const items = []
                for (let i = 0; i < visibleCount; i += 1) {
                  const idx = (perangkatIndex + i) % len
                  items.push({ ...perangkatHome[idx], _key: `${perangkatHome[idx].name}-${idx}` })
                }
                return items.map((p) => (
                  <div
                    key={p._key}
                    className="group bg-white rounded-[2rem] shadow-xl shadow-slate-100/50 border border-slate-100 p-8 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-rose-100/40"
                  >
                    <div className="flex flex-col items-center text-center">
                      <div className="relative mb-8">
                        <div className="absolute inset-0 bg-rose-100 rounded-full scale-110 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        {p.photoUrl ? (
                          <img
                            src={mediaSrc(p.photoUrl)}
                            alt={p.name}
                            className="relative w-36 h-36 md:w-44 md:h-44 rounded-full object-cover border-8 border-white shadow-xl mx-auto"
                          />
                        ) : (
                          <div className="relative w-36 h-36 md:w-44 md:h-44 rounded-full bg-slate-100 border-8 border-white shadow-xl mx-auto flex items-center justify-center text-2xl font-black text-slate-600">
                            {p.name
                              .split(' ')
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((w) => w[0]?.toUpperCase())
                              .join('')}
                          </div>
                        )}
                        <div className="absolute bottom-2 right-2 md:bottom-3 md:right-3 bg-rose-600 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-white shadow-lg border-2 border-white">
                          <span className="material-symbols-outlined text-sm md:text-lg fill-1">
                            verified
                          </span>
                        </div>
                      </div>
                      <h4 className="text-rose-600 font-extrabold text-xs uppercase tracking-widest mb-2">
                        {p.role}
                      </h4>
                      <p className="text-slate-900 font-black text-xl md:text-2xl">{p.name}</p>
                    </div>
                  </div>
                ))
              })()
            )}
          </div>

          {perangkatHome.length > 3 && (
            <div className="flex justify-center items-center gap-4 mt-12 md:mt-16">
              <button
                type="button"
                onClick={() =>
                  setPerangkatIndex((prev) =>
                    perangkatHome.length ? (prev - 1 + perangkatHome.length) % perangkatHome.length : 0,
                  )
                }
                className="w-12 h-12 md:w-14 md:h-14 rounded-full border-2 border-rose-600 text-rose-600 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all duration-300"
              >
                <span className="material-symbols-outlined text-2xl">
                  chevron_left
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setPerangkatIndex((prev) =>
                    perangkatHome.length ? (prev + 1) % perangkatHome.length : 0,
                  )
                }
                className="w-12 h-12 md:w-14 md:h-14 rounded-full border-2 border-rose-600 text-rose-600 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all duration-300"
              >
                <span className="material-symbols-outlined text-2xl">
                  chevron_right
                </span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Galeri kegiatan */}
      <section
        ref={setSectionRef('galeri')}
        data-reveal-id="galeri"
        className={`py-10 md:py-14 bg-white transition-all duration-300 ${
          isReady ? revealClass('galeri') : 'opacity-0 translate-y-4'
        }`}
        id="galeri"
      >
        <div className="max-w-[1440px] mx-auto px-6 text-center">
          <h2 className="section-heading">
            <span className="text-rose-600">Galeri</span>{' '}
            <span className="text-slate-900">Kegiatan</span>
          </h2>
          <p className="text-gray-500 max-w-3xl mx-auto mb-8 md:mb-10 text-sm md:text-base">
            Momen-momen berharga dalam pembangunan dan kemasyarakatan Desa
            Hegarmanah.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            {galleryItems.map((item) => (
              <div
                key={item.image_url}
                className="aspect-square overflow-hidden rounded-2xl group cursor-pointer"
              >
                <img
                  src={mediaSrc(item.image_url)}
                  alt={item.title || 'Aktivitas Desa'}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <NavLink to="/galeri">
              <button className="px-8 py-3 rounded-xl border-2 border-rose-600 text-rose-600 font-bold hover:bg-rose-600 hover:text-white transition-all duration-300 flex items-center gap-2">
                Lihat Lainnya
                <span className="material-symbols-outlined text-xl">
                  grid_view
                </span>
              </button>
            </NavLink>
          </div>
        </div>
      </section>

      {/* Agenda desa */}
      <section
        ref={setSectionRef('agenda')}
        data-reveal-id="agenda"
        className={`py-20 md:py-22 bg-slate-50 transition-all duration-300 ${
          isReady ? revealClass('agenda') : 'opacity-0 translate-y-4'
        }`}
        id="agenda"
      >
        <div className="max-w-[1440px] mx-auto px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="section-heading">
              <span className="text-rose-600">Agenda</span>{' '}
              <span className="text-slate-900">Desa</span>
            </h2>
            <p className="text-gray-500 max-w-3xl mx-auto text-sm md:text-base">
              Pantau terus jadwal kegiatan desa dan mari berpartisipasi aktif
              untuk kemajuan bersama.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {agendaItems.length === 0 ? (
              <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-8 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-300">
                  event_busy
                </span>
                <p className="mt-3 text-slate-600 font-semibold">Belum ada agenda</p>
                <p className="text-sm text-slate-500 mt-1">
                  Saat ini belum ada kegiatan yang dijadwalkan.
                </p>
              </div>
            ) : (
              agendaItems.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="relative bg-white rounded-xl shadow-sm border border-slate-100 p-6 md:p-8 pl-20 md:pl-24 flex flex-col justify-center min-h-[120px] md:min-h-[140px] hover:shadow-md transition-shadow"
                >
                  <div className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 w-12 h-12 bg-rose-600 rounded-lg flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-rose-100">
                    {idx + 1}
                  </div>
                  <div>
                    <h4 className="text-slate-800 font-bold text-base md:text-lg mb-1 leading-snug">
                      {item.title}
                      {item.date && (
                        <span className="block text-xs font-normal text-slate-500 mt-1">
                          {fmtDateId(item.date)}
                        </span>
                      )}
                    </h4>
                    <p className="text-gray-400 text-xs md:text-sm">
                      {item.updated_at
                        ? `Update: ${fmtDateId(item.updated_at)}`
                        : 'Jadwal dapat berubah sewaktu-waktu'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Berita desa */}
      <section
        ref={setSectionRef('berita')}
        data-reveal-id="berita"
        className={`py-10 md:py-14 bg-white transition-all duration-300 ${
          isReady ? revealClass('berita') : 'opacity-0 translate-y-4'
        }`}
        id="berita"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="section-heading">
              <span className="text-rose-600">Berita</span>{' '}
              <span className="text-slate-900">Terbaru</span>
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto text-base md:text-lg">
              Ikuti perkembangan terbaru dan informasi penting mengenai program
              kerja serta aktivitas di lingkungan Desa Hegarmanah.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-12 md:mb-16">
            {newsItems.map((it, idx) => {
              const newsImg = mediaSrc(it.image_url)
              const cardClass = `flex flex-col group/news bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 ${
                idx === 2 ? 'sm:col-span-2 lg:col-span-1' : ''
              }`
              const inner = (
                <>
                  <div className="relative overflow-hidden">
                    {newsImg ? (
                      <img
                        src={newsImg}
                        alt={it.title}
                        className="w-full aspect-video object-cover transition-transform duration-500 group-hover/news:scale-105"
                      />
                    ) : null}
                    {it.category && (
                      <div className="absolute top-4 left-4 bg-primary text-white px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest">
                        {it.category}
                      </div>
                    )}
                  </div>
                  <div className="p-6">
                    <span className="text-primary text-xs font-bold mb-2 block">
                      {fmtDateId(it.published_at || it.created_at)}
                    </span>
                    <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-3 group-hover/news:text-primary transition-colors cursor-pointer">
                      {it.title}
                    </h3>
                    {it.summary && (
                      <p className="text-slate-600 text-sm mb-4 line-clamp-3">
                        {it.summary}
                      </p>
                    )}
                  </div>
                </>
              )
              return it.id != null ? (
                <Link
                  key={it.id || `${it.title}-${idx}`}
                  to={`/berita/${it.id}`}
                  className={`${cardClass} text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl`}
                >
                  {inner}
                </Link>
              ) : (
                <div
                  key={`${it.title}-${idx}`}
                  className={cardClass}
                >
                  {inner}
                </div>
              )
            })}
          </div>

          <div className="flex justify-center">
            <NavLink to="/berita">
              <button className="bg-white border-2 border-rose-600 text-rose-600 px-10 py-3.5 rounded-xl font-bold hover:bg-rose-600 hover:text-white transition-all duration-300 shadow-lg shadow-rose-100 flex items-center gap-2">
                Lihat Lainnya
                <span className="material-symbols-outlined text-xl">
                  newspaper
                </span>
              </button>
            </NavLink>
          </div>
        </div>
      </section>

      {/* Lokasi desa */}
      <section
        ref={setSectionRef('lokasi')}
        data-reveal-id="lokasi"
        className={`py-10 md:py-12 bg-white transition-all duration-300 ${
          isReady ? revealClass('lokasi') : 'opacity-0 translate-y-4'
        }`}
        id="lokasi"
      >
        <div className="max-w-[1440px] mx-auto px-6 text-center mb-8 md:mb-10">
          <h2 className="section-heading">
            <span className="text-rose-600">Lokasi</span>{' '}
            <span className="text-slate-900">Kami</span>
          </h2>
          <p className="text-gray-500 max-w-3xl mx-auto text-sm md:text-base">
            Kunjungi kantor desa kami untuk konsultasi dan pengurusan
            administrasi secara tatap muka.
          </p>
        </div>

        <div className="relative w-full h-[500px] md:h-[600px] bg-slate-100 overflow-hidden">
          <iframe
            title="Peta Kantor Desa Hegarmanah — Google Maps"
            src={KANTOR_DESA_MAP_EMBED}
            className="absolute inset-0 z-0 w-full h-full border-0"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />

          
        </div>
      </section>
    </>
  )
}

export default Home



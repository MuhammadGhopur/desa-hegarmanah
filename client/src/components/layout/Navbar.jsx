import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'

function getApiOrigin() {
  const base =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  const trimmed = base.replace(/\/+$/, '')
  return trimmed.replace(/\/api$/i, '') || trimmed
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false)
  const [mobileLembagaOpen, setMobileLembagaOpen] = useState(false)
  const [mobileStatOpen, setMobileStatOpen] = useState(false)

  useEffect(() => {
    if (!mobileOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [mobileOpen])

  useEffect(() => {
    if (!mobileOpen) {
      setMobileProfileOpen(false)
      setMobileLembagaOpen(false)
      setMobileStatOpen(false)
    }
  }, [mobileOpen])

  const closeMobileMenu = () => setMobileOpen(false)

  return (
    <header className="sticky top-0 z-[100] bg-white border-b border-slate-100 h-[72px] md:h-[80px] flex items-center shadow-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 w-full flex items-center justify-between gap-3">
        {/* Logo kiri */}
        <div className="flex items-center gap-2 flex-shrink-0 min-w-0">
          <img
            src={`${getApiOrigin()}/uploads/desa-profile/logo-desa.png`}
            alt="Logo Desa Hegarmanah"
            className="w-8 h-8 sm:w-10 sm:h-10 object-contain"
          />
          <h2 className="text-base sm:text-xl font-extrabold tracking-tight truncate">
            <span className="text-slate-900">Desa</span>
            <span className="text-rose-600"> Hegarmanah</span>
          </h2>
        </div>

        {/* NAV DESKTOP */}
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 ml-auto mr-3 xl:mr-6">
          <NavLink
            to="/"
            className="relative py-2 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-300 flex items-center gap-1 px-2.5 xl:px-3"
          >
            Beranda
          </NavLink>
          {/* Profile */}
          <div className="relative group">
            <button
              type="button"
              className="relative py-2 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-300 flex items-center gap-1 px-2.5 xl:px-3"
            >
              Profile
              <span className="material-symbols-outlined text-sm">
                expand_more
              </span>
            </button>
            <div className="absolute top-full left-0 mt-2 min-w-[220px] bg-white border border-slate-100 rounded-xl shadow-xl z-50 py-3 opacity-0 translate-y-2 invisible transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible">
              <NavLink
                to="/profile"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Profile Desa
              </NavLink>
              <NavLink
                to="/visi-misi"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Visi &amp; Misi
              </NavLink>
              <NavLink
                to="/struktur-organisasi"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Struktur Organisasi
              </NavLink>
              <NavLink
                to="/profile-kepala-desa"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Profile Kepala Desa
              </NavLink>
              
              
            </div>
          </div>

          {/* Lembaga */}
          <div className="relative group">
            <button
              type="button"
              className="relative py-2 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-300 flex items-center gap-1 px-2.5 xl:px-3"
            >
              Lembaga
              <span className="material-symbols-outlined text-sm">
                expand_more
              </span>
            </button>
            <div className="absolute top-full left-0 mt-2 min-w-[220px] bg-white border border-slate-100 rounded-xl shadow-xl z-50 py-3 opacity-0 translate-y-2 invisible transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible">
              <NavLink
                to="/lembaga/bpd"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                BPD
              </NavLink>
              <NavLink
                to="/lembaga/pkk"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                PKK
              </NavLink>
              <NavLink
                to="/lembaga/posyandu"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Posyandu
              </NavLink>
              <NavLink
                to="/lembaga/rt-rw"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                RT/RW
              </NavLink>
              <NavLink
                to="/lembaga/karang-taruna"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Karang Taruna
              </NavLink>
              <NavLink
                to="/lembaga/bumdes"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Bumdes
              </NavLink>
            </div>
          </div>

          {/* Potensi */}
          <div className="relative group">
            <button
              type="button"
              className="relative py-2 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-300 flex items-center gap-1 px-2.5 xl:px-3"
            >
              Potensi
              <span className="material-symbols-outlined text-sm">
                expand_more
              </span>
            </button>
            <div className="absolute top-full left-0 mt-2 min-w-[220px] bg-white border border-slate-100 rounded-xl shadow-xl z-50 py-3 opacity-0 translate-y-2 invisible transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible">
              
              <NavLink
                to="/kebudayaan-pariwisata"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Kebudayaan &amp; Wisata
              </NavLink>
              
              
            </div>
          </div>

          {/* Statistik */}
          <div className="relative group">
            <button
              type="button"
              className="relative py-2 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-300 flex items-center gap-1 px-2.5 xl:px-3"
            >
              Statistik
              <span className="material-symbols-outlined text-sm">
                expand_more
              </span>
            </button>
            <div className="absolute top-full left-0 mt-2 min-w-[220px] bg-white border border-slate-100 rounded-xl shadow-xl z-50 py-3 opacity-0 translate-y-2 invisible transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible">
              <NavLink
                to="/statistik"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Data Penduduk
              </NavLink>
              <NavLink
                to="/data-kesehatan"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Data Kesehatan
              </NavLink>
              <NavLink
                to="/data-pendidikan"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Data Pendidikan
              </NavLink>
              <NavLink
                to="/data-masjid"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Data Masjid
              </NavLink>
            </div>
          </div>

          {/* Layanan */}
          <div className="relative group">
            <button
              type="button"
              className="relative py-2 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-300 flex items-center gap-1 px-2.5 xl:px-3"
            >
              Layanan
              <span className="material-symbols-outlined text-sm">
                expand_more
              </span>
            </button>
            <div className="absolute top-full left-0 mt-2 min-w-[220px] bg-white border border-slate-100 rounded-xl shadow-xl z-50 py-3 opacity-0 translate-y-2 invisible transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible">
              <NavLink
                to="/layanan"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Pengajuan Surat
              </NavLink>
            </div>
          </div>

        

          {/* Lainnya */}
          <div className="relative group">
            <button
              type="button"
              className="relative py-2 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-300 flex items-center gap-1 px-2.5 xl:px-3"
            >
              Lainnya
              <span className="material-symbols-outlined text-sm">
                expand_more
              </span>
            </button>
            <div className="absolute top-full left-0 mt-2 min-w-[220px] bg-white border border-slate-100 rounded-xl shadow-xl z-50 py-3 opacity-0 translate-y-2 invisible transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible">
              <NavLink
                to="/galeri"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Galeri
              </NavLink>
              <NavLink
                to="/dana-desa"
                className="block px-5 py-2.5 text-sm text-slate-600 hover:text-primary hover:bg-slate-50 transition-colors"
              >
                Dana Desa
              </NavLink>
              
            </div>
          </div>

          <a
            href="#lokasi"
            className="relative py-2 text-sm font-semibold text-slate-700 hover:text-primary transition-all duration-300 px-2.5 xl:px-3"
          >
            Kontak
          </a>
        </nav>

        {/* Kanan: Login + mobile toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          <NavLink to="/login">
            <button className="hidden md:flex bg-rose-600 text-white px-4 lg:px-6 xl:px-8 py-2.5 rounded-lg font-bold text-sm hover:bg-rose-700 transition-all shadow-md shadow-rose-200 flex-shrink-0 items-center gap-2">
              <span className="material-symbols-outlined text-lg">login</span>
              Login
            </button>
          </NavLink>

          {/* Toggle mobile menu */}
          <button
            type="button"
            className="lg:hidden p-2 text-slate-900 cursor-pointer rounded-md hover:bg-slate-50"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
          >
            <span className="material-symbols-outlined text-3xl">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* MOBILE MENU */}
      <div
        className={`fixed inset-0 top-[72px] md:top-[80px] bg-white z-[90] transform transition-transform duration-300 lg:hidden overflow-y-auto pb-20 ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-4 sm:px-6 py-6 sm:py-8 space-y-4">
          <NavLink
            to="/"
            onClick={closeMobileMenu}
            className="block text-lg font-bold text-slate-900 py-2 border-b border-slate-100"
          >
            Beranda
          </NavLink>

          {/* Profile */}
          <div className="border-b border-slate-100 pb-2">
            <button
              type="button"
              className="flex items-center justify-between text-lg font-bold text-slate-900 py-2 w-full"
              onClick={() => setMobileProfileOpen((prev) => !prev)}
            >
              Profile
              <span
                className={`material-symbols-outlined transition-transform ${
                  mobileProfileOpen ? 'rotate-180' : ''
                }`}
              >
                expand_more
              </span>
            </button>
            <div
              className={`max-h-0 overflow-hidden opacity-0 transition-all duration-300 flex flex-col gap-2 pl-4 ${
                mobileProfileOpen ? 'max-h-[500px] opacity-100 py-2' : ''
              }`}
            >
              <NavLink to="/profile" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                Profile Desa
              </NavLink>
              <NavLink to="/visi-misi" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                Visi &amp; Misi
              </NavLink>
              <NavLink
                to="/struktur-organisasi"
                onClick={closeMobileMenu}
                className="text-slate-600 py-1 text-sm"
              >
                Struktur Organisasi
              </NavLink>
              <NavLink
                to="/profile-kepala-desa"
                onClick={closeMobileMenu}
                className="text-slate-600 py-1 text-sm"
              >
                Profile Kepala Desa
              </NavLink>
            </div>
          </div>

          {/* Lembaga */}
          <div className="border-b border-slate-100 pb-2">
            <button
              type="button"
              className="flex items-center justify-between text-lg font-bold text-slate-900 py-2 w-full"
              onClick={() => setMobileLembagaOpen((prev) => !prev)}
            >
              Lembaga
              <span
                className={`material-symbols-outlined transition-transform ${
                  mobileLembagaOpen ? 'rotate-180' : ''
                }`}
              >
                expand_more
              </span>
            </button>
            <div
              className={`max-h-0 overflow-hidden opacity-0 transition-all duration-300 flex flex-col gap-2 pl-4 ${
                mobileLembagaOpen ? 'max-h-[500px] opacity-100 py-2' : ''
              }`}
            >
              <NavLink to="/lembaga/bpd" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                BPD
              </NavLink>
              <NavLink to="/lembaga/pkk" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                PKK
              </NavLink>
              <NavLink to="/lembaga/posyandu" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                Posyandu
              </NavLink>
              <NavLink to="/lembaga/rt-rw" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                RT/RW
              </NavLink>
              <NavLink to="/lembaga/karang-taruna" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                Karang Taruna
              </NavLink>
              <NavLink to="/lembaga/bumdes" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                Bumdes
              </NavLink>
            </div>
          </div>

          <NavLink
            to="/kebudayaan-pariwisata"
            onClick={closeMobileMenu}
            className="block text-lg font-bold text-slate-900 py-2 border-b border-slate-100"
          >
            Potensi
          </NavLink>

          {/* Statistik */}
          <div className="border-b border-slate-100 pb-2">
            <button
              type="button"
              className="flex items-center justify-between text-lg font-bold text-slate-900 py-2 w-full"
              onClick={() => setMobileStatOpen((prev) => !prev)}
            >
              Statistik
              <span
                className={`material-symbols-outlined transition-transform ${
                  mobileStatOpen ? 'rotate-180' : ''
                }`}
              >
                expand_more
              </span>
            </button>
            <div
              className={`max-h-0 overflow-hidden opacity-0 transition-all duration-300 flex flex-col gap-2 pl-4 ${
                mobileStatOpen ? 'max-h-[500px] opacity-100 py-2' : ''
              }`}
            >
              <NavLink
                to="/statistik"
                onClick={closeMobileMenu}
                className="text-slate-600 py-1 text-sm"
              >
                Data Penduduk
              </NavLink>
              <NavLink
                to="/data-kesehatan"
                onClick={closeMobileMenu}
                className="text-slate-600 py-1 text-sm"
              >
                Data Kesehatan
              </NavLink>
              <NavLink
                to="/data-pendidikan"
                onClick={closeMobileMenu}
                className="text-slate-600 py-1 text-sm"
              >
                Data Pendidikan
              </NavLink>
              <NavLink
                to="/data-masjid"
                onClick={closeMobileMenu}
                className="text-slate-600 py-1 text-sm"
              >
                Data Masjid
              </NavLink>
            </div>
          </div>

          <NavLink
            to="/layanan"
            onClick={closeMobileMenu}
            className="block text-lg font-bold text-slate-900 py-2 border-b border-slate-100"
          >
            Layanan
          </NavLink>

          <div className="border-b border-slate-100 pb-2">
            <p className="text-lg font-bold text-slate-900 py-2">Lainnya</p>
            <div className="flex flex-col gap-2 pl-4 pb-2">
              <NavLink to="/galeri" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                Galeri
              </NavLink>
              <NavLink to="/dana-desa" onClick={closeMobileMenu} className="text-slate-600 py-1 text-sm">
                Dana Desa
              </NavLink>
            </div>
          </div>

          {/* Kontak */}
          <a
            href="#lokasi"
            onClick={closeMobileMenu}
            className="block text-lg font-bold text-slate-900 py-2 border-b border-slate-100"
          >
            Kontak
          </a>

          <div className="pt-6">
            <NavLink
              to="/login"
              onClick={closeMobileMenu}
              className="w-full bg-rose-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined">login</span>
              Login Portal
            </NavLink>
          </div>
        </div>
      </div>
    </header>
  )
}



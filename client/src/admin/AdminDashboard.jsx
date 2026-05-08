import { useMemo, useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

import api from '../services/api.js'
import { clearAuth, getUser } from '../services/auth.js'
import DashboardPage from './pages/DashboardPage.jsx'
import DataPendudukPage from './pages/DataPendudukPage.jsx'
import DataKesehatanPage from './pages/DataKesehatanPage.jsx'
import DataPendidikanPage from './pages/DataPendidikanPage.jsx'
import DataMasjidPage from './pages/DataMasjidPage.jsx'
import DesaProfilePage from './pages/DesaProfilePage.jsx'
import GaleriPage from './pages/GaleriPage.jsx'
import AgendaPage from './pages/AgendaPage.jsx'
import NewsPage from './pages/NewsPage.jsx'
import RequestsPage from './pages/RequestsPage.jsx'
import StrukturOrganisasiPage from './pages/StrukturOrganisasiPage.jsx'
import UsersPage from './pages/UsersPage.jsx'
import VerifikasiUserPage from './pages/VerifikasiUserPage.jsx'
import VisiMisiPage from './pages/VisiMisiPage.jsx'
import AdminProfilePage from './pages/AdminProfilePage.jsx'
import KepalaDesaProfilePage from './pages/KepalaDesaProfilePage.jsx'
import LembagaProfilePage from './pages/LembagaProfilePage.jsx'
import KebudayaanPariwisataPage from './pages/KebudayaanPariwisataPage.jsx'

function SidebarItemButton({
  active,
  icon,
  label,
  onClick,
  badge,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-lg ${
        active
          ? 'border-r-4 border-primary bg-rose-50 text-primary font-semibold'
          : 'text-slate-600 hover:bg-slate-50'
      }`}
    >
      <span className="material-symbols-outlined">{icon}</span>
      <span>{label}</span>
      {badge ? <span className="ml-auto">{badge}</span> : null}
    </button>
  )
}

function SidebarSection({
  title,
  icon,
  open,
  onToggle,
  children,
}) {
  return (
    <div className="pt-2">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-4 py-2 rounded-lg flex items-center justify-between gap-2 text-slate-500 hover:bg-slate-50"
      >
        <span className="flex items-center gap-2 text-[11px] font-extrabold tracking-wider uppercase">
          <span className="material-symbols-outlined text-sm">{icon}</span>
          <span>{title}</span>
        </span>
        <span className={`material-symbols-outlined text-sm transition-transform ${open ? 'rotate-180' : ''}`}>
          expand_more
        </span>
      </button>
      <div className={`${open ? 'block' : 'hidden'} mt-1 ml-4 pl-3 space-y-1 border-l border-slate-200`}>
        {children}
      </div>
    </div>
  )
}

function toAbsoluteUploadUrl(url) {
  const raw = String(url || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  if (!raw.startsWith('/')) return raw
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  const origin = base.replace(/\/api\/?$/, '')
  return `${origin}${raw}`
}

function AdminDashboard() {
  const navigate = useNavigate()
  const profileMenuRef = useRef(null)
  const user = getUser()

  const [activeMenu, setActiveMenu] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0)
  const [pendingUsersCount, setPendingUsersCount] = useState(0)
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const [sectionOpen, setSectionOpen] = useState({
    layanan: true,
    publikasi: true,
    dataDesa: false,
    profilDesa: false,
    manajemen: false,
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [activeMenu])

  useEffect(() => {
    let alive = true

    async function loadPendingRequests() {
      try {
        const res = await api.get('/surat/admin', {
          params: { status: 'menunggu_verifikasi' },
        })
        const items = Array.isArray(res.data?.surat) ? res.data.surat : []
        if (alive) setPendingRequestsCount(items.length)
      } catch {
        if (alive) setPendingRequestsCount(0)
      }
    }

    loadPendingRequests()
    const intervalId = window.setInterval(loadPendingRequests, 30000)

    return () => {
      alive = false
      window.clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    let alive = true

    async function loadPendingUsers() {
      try {
        const res = await api.get('/auth/users/pending')
        const items = Array.isArray(res.data?.users) ? res.data.users : []
        if (alive) setPendingUsersCount(items.length)
      } catch {
        if (alive) setPendingUsersCount(0)
      }
    }

    loadPendingUsers()
    const intervalId = window.setInterval(loadPendingUsers, 30000)

    return () => {
      alive = false
      window.clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setIsProfileMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  useEffect(() => {
    if (activeMenu === 'requests') setSectionOpen((p) => ({ ...p, layanan: true }))
    if (
      activeMenu === 'news' ||
      activeMenu === 'gallery' ||
      activeMenu === 'agenda' ||
      activeMenu === 'kebudayaanPariwisata'
    ) {
      setSectionOpen((p) => ({ ...p, publikasi: true }))
    }
    if (activeMenu === 'dataKesehatan' || activeMenu === 'dataPendidikan' || activeMenu === 'dataMasjid') {
      setSectionOpen((p) => ({ ...p, dataDesa: true }))
    }
    if (
      activeMenu === 'desaProfile' ||
      activeMenu === 'visiMisi' ||
      activeMenu === 'strukturOrganisasi' ||
      activeMenu === 'kepalaDesaProfile' ||
      activeMenu === 'lembagaProfile'
    ) {
      setSectionOpen((p) => ({ ...p, profilDesa: true }))
    }
    if (activeMenu === 'users' || activeMenu === 'verifikasiUser' || activeMenu === 'dataPenduduk') {
      setSectionOpen((p) => ({ ...p, manajemen: true }))
    }
  }, [activeMenu])

  const handleOpenAdminProfile = () => {
    setIsProfileMenuOpen(false)
    setActiveMenu('adminProfile')
  }

  const handleLogout = () => {
    api
      .post('/auth/logout')
      .catch(() => {})
      .finally(() => {
        clearAuth()
        setIsProfileMenuOpen(false)
        navigate('/login')
      })
  }

  const pageTitle = useMemo(() => {
    if (activeMenu === 'dashboard') return 'Dashboard Overview'
    if (activeMenu === 'users') return 'Kelola User'
    if (activeMenu === 'verifikasiUser') return 'Verifikasi User'
    if (activeMenu === 'requests') return 'Pengajuan Surat'
    if (activeMenu === 'desaProfile') return 'Kelola Profil Desa'
    if (activeMenu === 'strukturOrganisasi') return 'Kelola Struktur Organisasi'
    if (activeMenu === 'visiMisi') return 'Kelola Visi & Misi'
    if (activeMenu === 'kepalaDesaProfile') return 'Profil Kepala Desa'
    if (activeMenu === 'lembagaProfile') return 'Profil Lembaga'
    if (activeMenu === 'dataPenduduk') return 'Kelola Data Penduduk'
    if (activeMenu === 'dataKesehatan') return 'Kelola Data Kesehatan'
    if (activeMenu === 'dataPendidikan') return 'Kelola Data Pendidikan'
    if (activeMenu === 'dataMasjid') return 'Kelola Data Masjid'
    if (activeMenu === 'agenda') return 'Kelola Agenda Desa'
    if (activeMenu === 'news') return 'Berita Desa'
    if (activeMenu === 'gallery') return 'Kelola Galeri'
    if (activeMenu === 'kebudayaanPariwisata') return 'Kelola Kebudayaan & Wisata'
    if (activeMenu === 'adminProfile') return 'Profil Admin'
    return 'Admin'
  }, [activeMenu])

  return (
    <div className="bg-background-light text-slate-900 min-h-screen">
      <div className="flex min-h-screen">
        {/* Mobile backdrop */}
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
          className={`fixed inset-0 bg-slate-900/40 z-40 lg:hidden ${
            sidebarOpen ? '' : 'hidden'
          }`}
        />

        {/* Sidebar Navigation */}
        <aside
          className={`w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col fixed inset-y-0 left-0 h-full z-50 transform transition-transform duration-200 lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-6 flex items-center gap-3 border-b border-slate-100">
            <div className="size-10 rounded-full bg-primary flex items-center justify-center text-white">
              <span className="material-symbols-outlined">account_balance</span>
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">Desa Hegarmanah</h1>
              <p className="text-xs text-slate-500 font-medium">Sistem Administrasi</p>
            </div>
            <button
              type="button"
              aria-label="Tutup sidebar"
              onClick={() => setSidebarOpen(false)}
              className="ml-auto lg:hidden size-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <nav className="flex-1 min-h-0 px-3 py-4 space-y-1 overflow-y-auto">
            <SidebarItemButton
              active={activeMenu === 'dashboard'}
              icon="dashboard"
              label="Dashboard"
              onClick={() => {
                setActiveMenu('dashboard')
                setSidebarOpen(false)
              }}
            />

            <SidebarSection
              title="Layanan"
              icon="support_agent"
              open={sectionOpen.layanan}
              onToggle={() => setSectionOpen((p) => ({ ...p, layanan: !p.layanan }))}
            >
              <SidebarItemButton
                active={activeMenu === 'requests'}
                icon="description"
                label="Pengajuan Surat"
                onClick={() => {
                  setActiveMenu('requests')
                  setSidebarOpen(false)
                }}
                badge={
                  pendingRequestsCount > 0 ? (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                      {pendingRequestsCount > 99 ? '99+' : pendingRequestsCount}
                    </span>
                  ) : null
                }
              />
            </SidebarSection>

            <SidebarSection
              title="Publikasi"
              icon="campaign"
              open={sectionOpen.publikasi}
              onToggle={() => setSectionOpen((p) => ({ ...p, publikasi: !p.publikasi }))}
            >
              <SidebarItemButton
                active={activeMenu === 'news'}
                icon="newspaper"
                label="Berita Desa"
                onClick={() => {
                  setActiveMenu('news')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'gallery'}
                icon="gallery_thumbnail"
                label="Galeri Desa"
                onClick={() => {
                  setActiveMenu('gallery')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'agenda'}
                icon="event"
                label="Agenda Desa"
                onClick={() => {
                  setActiveMenu('agenda')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'kebudayaanPariwisata'}
                icon="tour"
                label="Kebudayaan & Wisata"
                onClick={() => {
                  setActiveMenu('kebudayaanPariwisata')
                  setSidebarOpen(false)
                }}
              />
            </SidebarSection>

            <SidebarSection
              title="Data Desa"
              icon="database"
              open={sectionOpen.dataDesa}
              onToggle={() => setSectionOpen((p) => ({ ...p, dataDesa: !p.dataDesa }))}
            >
              <SidebarItemButton
                active={activeMenu === 'dataPenduduk'}
                icon="groups"
                label="Data Penduduk"
                onClick={() => {
                  setActiveMenu('dataPenduduk')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'dataKesehatan'}
                icon="monitor_heart"
                label="Data Kesehatan"
                onClick={() => {
                  setActiveMenu('dataKesehatan')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'dataPendidikan'}
                icon="school"
                label="Data Pendidikan"
                onClick={() => {
                  setActiveMenu('dataPendidikan')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'dataMasjid'}
                icon="account_balance"
                label="Data Masjid"
                onClick={() => {
                  setActiveMenu('dataMasjid')
                  setSidebarOpen(false)
                }}
              />
            </SidebarSection>

            <SidebarSection
              title="Profil Desa"
              icon="badge"
              open={sectionOpen.profilDesa}
              onToggle={() => setSectionOpen((p) => ({ ...p, profilDesa: !p.profilDesa }))}
            >
              <SidebarItemButton
                active={activeMenu === 'desaProfile'}
                icon="article"
                label="Profil Desa"
                onClick={() => {
                  setActiveMenu('desaProfile')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'visiMisi'}
                icon="flag"
                label="Visi & Misi"
                onClick={() => {
                  setActiveMenu('visiMisi')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'strukturOrganisasi'}
                icon="account_tree"
                label="Struktur Organisasi"
                onClick={() => {
                  setActiveMenu('strukturOrganisasi')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'kepalaDesaProfile'}
                icon="badge"
                label="Profil Kepala Desa"
                onClick={() => {
                  setActiveMenu('kepalaDesaProfile')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'lembagaProfile'}
                icon="groups"
                label="Profil Lembaga"
                onClick={() => {
                  setActiveMenu('lembagaProfile')
                  setSidebarOpen(false)
                }}
              />
            </SidebarSection>

            <SidebarSection
              title="Manajemen"
              icon="settings"
              open={sectionOpen.manajemen}
              onToggle={() => setSectionOpen((p) => ({ ...p, manajemen: !p.manajemen }))}
            >
              <SidebarItemButton
                active={activeMenu === 'users'}
                icon="group"
                label="Manage User"
                onClick={() => {
                  setActiveMenu('users')
                  setSidebarOpen(false)
                }}
              />
              <SidebarItemButton
                active={activeMenu === 'verifikasiUser'}
                icon="verified_user"
                label="Verifikasi User"
                onClick={() => {
                  setActiveMenu('verifikasiUser')
                  setSidebarOpen(false)
                }}
                badge={
                  pendingUsersCount > 0 ? (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                      {pendingUsersCount > 99 ? '99+' : pendingUsersCount}
                    </span>
                  ) : null
                }
              />
              
            </SidebarSection>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 lg:ml-72">
          {/* Topbar */}
          <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30 min-w-0">
            <div className="flex items-center gap-3 sm:gap-6 min-w-0">
              <button
                type="button"
                aria-label="Buka menu"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden size-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700"
              >
                <span className="material-symbols-outlined">menu</span>
              </button>
              <h2 className="text-base sm:text-xl font-bold truncate">{pageTitle}</h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                  className="flex items-center gap-3 pl-2 rounded-full hover:bg-slate-50 px-2 py-1 transition-colors"
                >
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-bold">{user?.nama || 'Admin Desa'}</p>
                    <p className="text-xs text-slate-500">Hegarmanah Pusat</p>
                  </div>
                  <div className="h-10 w-10 rounded-full border border-slate-200 overflow-hidden bg-slate-200 flex items-center justify-center">
                    {user?.foto_profil ? (
                      <img
                        src={toAbsoluteUploadUrl(user.foto_profil)}
                        alt="Foto profil admin"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="material-symbols-outlined text-slate-500">person</span>
                    )}
                  </div>
                  <span className="material-symbols-outlined text-slate-400">expand_more</span>
                </button>

                {isProfileMenuOpen && (
                  <div className="absolute right-0 mt-3 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-20">
                    <button
                      type="button"
                      onClick={handleOpenAdminProfile}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base text-slate-500">
                        account_circle
                      </span>
                      <span>Profile</span>
                    </button>
                    <div className="my-1 h-px bg-slate-100" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base">logout</span>
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <div className="p-4 sm:p-6 lg:p-8 space-y-8 min-w-0 max-w-full">
            <div className={activeMenu === 'dashboard' ? '' : 'hidden'}>
              <DashboardPage onNavigate={setActiveMenu} />
            </div>

            <div className={activeMenu === 'users' ? '' : 'hidden'}>
              <UsersPage />
            </div>

            <div className={activeMenu === 'verifikasiUser' ? '' : 'hidden'}>
              <VerifikasiUserPage isActive={activeMenu === 'verifikasiUser'} />
            </div>

            <div className={activeMenu === 'desaProfile' ? '' : 'hidden'}>
              <DesaProfilePage isActive={activeMenu === 'desaProfile'} />
            </div>

            <div className={activeMenu === 'visiMisi' ? '' : 'hidden'}>
              <VisiMisiPage isActive={activeMenu === 'visiMisi'} />
            </div>

            <div className={activeMenu === 'strukturOrganisasi' ? '' : 'hidden'}>
              <StrukturOrganisasiPage isActive={activeMenu === 'strukturOrganisasi'} />
            </div>

            <div className={activeMenu === 'requests' ? '' : 'hidden'}>
              <RequestsPage isActive={activeMenu === 'requests'} />
            </div>

            <div className={activeMenu === 'dataPenduduk' ? '' : 'hidden'}>
              <DataPendudukPage isActive={activeMenu === 'dataPenduduk'} />
            </div>

            <div className={activeMenu === 'dataKesehatan' ? '' : 'hidden'}>
              <DataKesehatanPage isActive={activeMenu === 'dataKesehatan'} />
            </div>

            <div className={activeMenu === 'dataPendidikan' ? '' : 'hidden'}>
              <DataPendidikanPage isActive={activeMenu === 'dataPendidikan'} />
            </div>

            <div className={activeMenu === 'dataMasjid' ? '' : 'hidden'}>
              <DataMasjidPage isActive={activeMenu === 'dataMasjid'} />
            </div>

            <div className={activeMenu === 'news' ? '' : 'hidden'}>
              <NewsPage isActive={activeMenu === 'news'} />
            </div>

            <div className={activeMenu === 'gallery' ? '' : 'hidden'}>
              <GaleriPage isActive={activeMenu === 'gallery'} />
            </div>

            <div className={activeMenu === 'agenda' ? '' : 'hidden'}>
              <AgendaPage isActive={activeMenu === 'agenda'} />
            </div>

            <div className={activeMenu === 'kebudayaanPariwisata' ? '' : 'hidden'}>
              <KebudayaanPariwisataPage isActive={activeMenu === 'kebudayaanPariwisata'} />
            </div>

            <div className={activeMenu === 'adminProfile' ? '' : 'hidden'}>
              <AdminProfilePage />
            </div>

            <div className={activeMenu === 'kepalaDesaProfile' ? '' : 'hidden'}>
              <KepalaDesaProfilePage isActive={activeMenu === 'kepalaDesaProfile'} />
            </div>

            <div className={activeMenu === 'lembagaProfile' ? '' : 'hidden'}>
              <LembagaProfilePage isActive={activeMenu === 'lembagaProfile'} />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default AdminDashboard



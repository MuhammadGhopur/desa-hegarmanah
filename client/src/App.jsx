import './App.css'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import Navbar from './components/layout/Navbar.jsx'
import Footer from './components/layout/Footer.jsx'
import Container from './components/layout/Container.jsx'
import AppRoutes from './routes/AppRoutes.jsx'

function App() {
  const location = useLocation()
  const pathname = location.pathname

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const isAdminRoute = pathname.startsWith('/admin')
  const isKadesRoute = pathname.startsWith('/kades')
  const isUserDashboardRoute =
    pathname === '/pengajuan-surat' || pathname === '/user/profile'

  const isFullPageRoute = isAdminRoute || isKadesRoute || isUserDashboardRoute

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {!isFullPageRoute && <Navbar />}

      {isFullPageRoute ? (
        <AppRoutes />
      ) : (
        <Container>
          <AppRoutes />
        </Container>
      )}

      {!isFullPageRoute && <Footer />}
    </div>
  )
}

export default App

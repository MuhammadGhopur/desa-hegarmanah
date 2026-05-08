import { Navigate, useLocation } from 'react-router-dom'

import { getUser, isAuthenticated } from '../services/auth.js'

export default function RequireAdmin({ children }) {
  const location = useLocation()
  const token = isAuthenticated()
  const user = getUser()

  // Belum login → paksa ke login dulu
  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  // Sudah login tapi bukan admin → arahkan ke halaman pengajuan surat warga
  if (user.role !== 'admin') {
    return <Navigate to="/pengajuan-surat" replace />
  }

  return children
}



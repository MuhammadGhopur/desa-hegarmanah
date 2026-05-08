import { Navigate, useLocation } from 'react-router-dom'
import { isAuthenticated } from '../services/auth.js'

export default function RequireAuth({ children }) {
  const location = useLocation()
  const token = isAuthenticated()

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}



import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/workspace/Skeleton'

export function getHomeRouteForRoles(roles) {
  if (!Array.isArray(roles) || roles.length === 0) return '/login'
  if (roles.length === 1) return `/workspace/${roles[0]}`
  return '/choose-role'
}

export default function ProtectedRoute({ role, allowedRoles, children }) {
  const { user, roles, isLoading, error } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="container section">
        <Spinner label="Verifying your session..." centered />
      </div>
    )
  }
  if (error && error.response?.status !== 401) {
    return (
      <div className="container section empty-state">
        <h1>Session unavailable</h1>
        <p>We could not verify your session. Please try again later.</p>
        <Link to="/login" className="button primary">Go to login</Link>
      </div>
    )
  }
  if (!user || error?.response?.status === 401) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  const permitted = allowedRoles || (role ? [role] : [])
  if (permitted.length > 0 && !roles.some(r => permitted.includes(r))) {
    const fallbackRoute = getHomeRouteForRoles(roles)
    return (
      <div className="container section empty-state">
        <h1>Access denied</h1>
        <p>Your account ({roles.join(', ') || 'no role'}) does not have permission to view this page or module.</p>
        <Link to={fallbackRoute} className="button primary">Go to my workspace</Link>
      </div>
    )
  }

  return children
}

export function WorkspaceProtectedRoute({ children }) {
  const { role } = useParams()
  if (!['worker', 'employer', 'admin'].includes(role)) {
    return <ProtectedRoute>{children}</ProtectedRoute>
  }
  return <ProtectedRoute role={role}>{children}</ProtectedRoute>
}

export function GuestOnlyRoute({ children }) {
  const { user, roles, isLoading } = useAuth()
  if (isLoading) {
    return (
      <div className="container section">
        <Spinner label="Verifying your session..." centered />
      </div>
    )
  }
  if (user && roles.length > 0) {
    return <Navigate to={getHomeRouteForRoles(roles)} replace />
  }
  return children
}

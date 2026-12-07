import { Navigate, useLocation, Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../hooks/useAuth.js'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <section className="sec" style={{ paddingTop: '8rem', minHeight: '60vh' }}>
        <div className="wrap" style={{ textAlign: 'center', color: 'var(--mute)' }}>
          Verifying session...
        </div>
      </section>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <section className="sec" style={{ paddingTop: '8rem', minHeight: '60vh' }}>
        <div className="wrap" style={{ maxWidth: '36rem' }}>
          <div className="admin-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
            <ShieldAlert size={36} style={{ color: 'var(--err)', marginBottom: '0.75rem' }} />
            <h2 style={{ fontSize: '1.6rem', margin: '0 auto 0.5rem' }}>Access Denied</h2>
            <p style={{ color: 'var(--mute)', marginBottom: '1.5rem' }}>
              Your role (<strong>{user.role}</strong>) does not have permission to view this page.
            </p>
            <Link className="btn sm" to="/dashboard">Back to Dashboard</Link>
          </div>
        </div>
      </section>
    )
  }

  return children
}

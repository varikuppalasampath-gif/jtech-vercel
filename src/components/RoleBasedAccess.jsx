import { useAuth } from '../hooks/useAuth.js'

export default function RoleBasedAccess({ roles = [], fallback = null, children }) {
  const { user } = useAuth()
  if (!user) return fallback
  if (roles.length > 0 && !roles.includes(user.role)) {
    return fallback
  }
  return children
}

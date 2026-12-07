import { createContext, useCallback, useEffect, useState } from 'react'
import {
  clearStoredSession,
  getStoredExpiresAt,
  getStoredToken,
  getStoredUser,
  isTokenExpired,
  setStoredSession,
  setUnauthorizedHandler,
} from '../services/apiClient.js'
import {
  fetchCurrentUser,
  login as apiLogin,
  logout as apiLogout,
} from '../services/authService.js'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = getStoredToken()
    if (!token || isTokenExpired()) return null
    return getStoredUser()
  })
  const [loading, setLoading] = useState(() => {
    const token = getStoredToken()
    return Boolean(token && !isTokenExpired())
  })
  const [authNotice, setAuthNotice] = useState('')

  const handleForceLogout = useCallback((notice = '') => {
    clearStoredSession()
    setUser(null)
    setLoading(false)
    if (notice) setAuthNotice(notice)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(handleForceLogout)
    return () => setUnauthorizedHandler(null)
  }, [handleForceLogout])

  // Verify existing sessionStorage token via GET /me on mount/refresh
  useEffect(() => {
    let active = true
    const token = getStoredToken()
    if (!token || isTokenExpired()) {
      clearStoredSession()
      setUser(null)
      setLoading(false)
      return undefined
    }

    fetchCurrentUser()
      .then((me) => {
        if (!active) return
        setUser(me)
        setStoredSession({ user: me })
      })
      .catch(() => {
        if (!active) return
        clearStoredSession()
        setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Auto-logout timer when expires_at is reached
  useEffect(() => {
    if (!user) return undefined
    const expiresAt = getStoredExpiresAt()
    if (!expiresAt) return undefined
    const normalized = expiresAt.includes('T') ? expiresAt : expiresAt.replace(' ', 'T')
    const msRemaining = Date.parse(normalized) - Date.now()
    if (Number.isNaN(msRemaining)) return undefined
    if (msRemaining <= 0) {
      handleForceLogout('Session expired. Please sign in again.')
      return undefined
    }
    const timer = setTimeout(() => {
      handleForceLogout('Session expired. Please sign in again.')
    }, Math.min(msRemaining, 2147483647))
    return () => clearTimeout(timer)
  }, [user, handleForceLogout])

  const login = useCallback(async (email, password) => {
    setAuthNotice('')
    const result = await apiLogin(email, password)
    setUser(result.user)
    return result
  }, [])

  const logout = useCallback(async () => {
    setAuthNotice('')
    try {
      await apiLogout()
    } finally {
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        authNotice,
        clearAuthNotice: () => setAuthNotice(''),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

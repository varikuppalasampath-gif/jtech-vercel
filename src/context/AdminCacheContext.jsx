import { createContext, useCallback, useContext, useEffect, useRef } from 'react'
import { useAuth } from '../hooks/useAuth.js'

const AdminCacheContext = createContext(null)

export function AdminCacheProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const storeRef = useRef(new Map())

  useEffect(() => {
    if (!isAuthenticated) {
      storeRef.current.clear()
    }
  }, [isAuthenticated])

  const getCached = useCallback((key) => storeRef.current.get(key) ?? null, [])

  const setCached = useCallback((key, value) => {
    storeRef.current.set(key, value)
  }, [])

  const invalidate = useCallback((prefix) => {
    if (!prefix) {
      storeRef.current.clear()
      return
    }
    for (const k of storeRef.current.keys()) {
      if (k === prefix || k.startsWith(`${prefix}:`)) {
        storeRef.current.delete(k)
      }
    }
  }, [])

  const clearAll = useCallback(() => {
    storeRef.current.clear()
  }, [])

  return (
    <AdminCacheContext.Provider value={{ getCached, setCached, invalidate, clearAll }}>
      {children}
    </AdminCacheContext.Provider>
  )
}

export function useAdminCache() {
  const ctx = useContext(AdminCacheContext)
  if (!ctx) {
    return {
      getCached: () => null,
      setCached: () => {},
      invalidate: () => {},
      clearAll: () => {},
    }
  }
  return ctx
}

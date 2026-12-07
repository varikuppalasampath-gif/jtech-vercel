import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, AlertCircle, Lock } from 'lucide-react'
import AdminLayout from '../../components/AdminLayout.jsx'
import { useAdminCache } from '../../context/AdminCacheContext.jsx'
import { getAdminPermissions, updateAdminPermissions } from '../../services/adminService.js'

const VISITOR_TABLES = new Set(['unique_visitors_daily', 'visitor_events'])
const PERMS_CACHE_KEY = 'admin:permissions'

export default function UserPermissions() {
  const { getCached, setCached, invalidate } = useAdminCache()
  const cached = getCached(PERMS_CACHE_KEY)

  const [rows, setRows] = useState(() => cached || [])
  const [loading, setLoading] = useState(!cached)
  const [savingKey, setSavingKey] = useState('')
  const [error, setError] = useState('')

  const loadPermissions = useCallback(async (force = false) => {
    if (!force) {
      const existing = getCached(PERMS_CACHE_KEY)
      if (existing) {
        setRows(existing)
        setLoading(false)
        return
      }
    }
    setLoading(true)
    setError('')
    try {
      const data = await getAdminPermissions()
      setRows(data)
      setCached(PERMS_CACHE_KEY, data)
    } catch (err) {
      setError(err.message || 'Failed to load permissions.')
    } finally {
      setLoading(false)
    }
  }, [getCached, setCached])

  useEffect(() => {
    loadPermissions(false)
  }, [loadPermissions])

  async function togglePermission(row, field) {
    const key = `${row.role_name}:${row.table_name}`
    setSavingKey(key)
    setError('')
    try {
      const next = {
        role_name: row.role_name,
        table_name: row.table_name,
        can_read: Number(row.can_read) === 1,
        can_create: Number(row.can_create) === 1,
        can_update: Number(row.can_update) === 1,
        can_delete: Number(row.can_delete) === 1,
        [field]: !(Number(row[field]) === 1),
      }
      await updateAdminPermissions(next)
      invalidate('admin:permissions')
      await loadPermissions(true)
    } catch (err) {
      setError(err.message || 'Failed to update permissions.')
    } finally {
      setSavingKey('')
    }
  }

  return (
    <AdminLayout
      title="Role Permissions"
      subtitle="Manage editor and viewer table access. Visitor tracking tables remain read-only."
    >
      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.2rem' }}>Editor &amp; Viewer Permissions</h2>
          <button type="button" className="proj-btn" onClick={() => loadPermissions(true)} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>

        {error && (
          <div className="vmodal-alert" role="alert" style={{ marginBottom: '1rem' }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="admin-table-scroll">
          <table className="vmodal-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Table</th>
                <th>Read</th>
                <th>Create</th>
                <th>Update</th>
                <th>Delete</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="vmodal-empty">
                    {loading ? 'Loading permissions...' : 'No role permission rows configured.'}
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const key = `${row.role_name}:${row.table_name}`
                  const isBusy = savingKey === key
                  const isVisitorTable = VISITOR_TABLES.has(row.table_name)
                  return (
                    <tr key={key}>
                      <td><strong>{row.role_name}</strong></td>
                      <td className="font-mono">
                        {row.table_name}{' '}
                        {isVisitorTable && (
                          <span className="admin-readonly-tag" style={{ marginLeft: '0.4rem' }}>
                            <Lock size={11} /> Read-Only
                          </span>
                        )}
                      </td>
                      {['can_read', 'can_create', 'can_update', 'can_delete'].map((field) => {
                        const checked = Number(row[field]) === 1
                        const lockWrite = isVisitorTable && field !== 'can_read'
                        return (
                          <td key={field}>
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isBusy || lockWrite}
                              onChange={() => togglePermission(row, field)}
                              aria-label={`${row.role_name} ${row.table_name} ${field}`}
                              style={{ width: 'auto' }}
                            />
                          </td>
                        )
                      })}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}

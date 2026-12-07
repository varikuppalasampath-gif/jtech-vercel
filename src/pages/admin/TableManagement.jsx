import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, AlertCircle, ArrowRight } from 'lucide-react'
import AdminLayout from '../../components/AdminLayout.jsx'
import { useAdminCache } from '../../context/AdminCacheContext.jsx'
import { getAdminTables, setAdminTableStatus } from '../../services/adminService.js'

const TABLES_CACHE_KEY = 'admin:tables'

export default function TableManagement() {
  const { getCached, setCached, invalidate } = useAdminCache()
  const cached = getCached(TABLES_CACHE_KEY)

  const [tables, setTables] = useState(() => cached || [])
  const [loading, setLoading] = useState(!cached)
  const [busyTable, setBusyTable] = useState('')
  const [error, setError] = useState('')

  const loadTables = useCallback(async (force = false) => {
    if (!force) {
      const existing = getCached(TABLES_CACHE_KEY)
      if (existing) {
        setTables(existing)
        setLoading(false)
        return
      }
    }
    setLoading(true)
    setError('')
    try {
      const list = await getAdminTables()
      setTables(list)
      setCached(TABLES_CACHE_KEY, list)
    } catch (err) {
      setError(err.message || 'Failed to load database tables.')
    } finally {
      setLoading(false)
    }
  }, [getCached, setCached])

  useEffect(() => {
    loadTables(false)
  }, [loadTables])

  async function toggleTable(tableName, currentlyEnabled) {
    setBusyTable(tableName)
    setError('')
    try {
      await setAdminTableStatus(tableName, !currentlyEnabled)
      invalidate('admin:tables')
      invalidate('dashboard')
      await loadTables(true)
    } catch (err) {
      setError(err.message || `Failed to update ${tableName}.`)
    } finally {
      setBusyTable('')
    }
  }

  return (
    <AdminLayout
      title="Table Management"
      subtitle="Discover MySQL base tables and manage API allowlist status."
    >
      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.2rem' }}>Database Tables (jtech_db)</h2>
          <button type="button" className="proj-btn" onClick={() => loadTables(true)} disabled={loading}>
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
                <th>Table Name</th>
                <th>API Status</th>
                <th>Toggle</th>
                <th>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {tables.length === 0 ? (
                <tr>
                  <td colSpan={4} className="vmodal-empty">
                    {loading ? 'Loading tables...' : 'No tables found.'}
                  </td>
                </tr>
              ) : (
                tables.map((t) => {
                  const enabled = Number(t.is_enabled) === 1
                  return (
                    <tr key={t.table_name}>
                      <td className="font-mono">{t.table_name}</td>
                      <td>
                        <span className={enabled ? 'admin-status-on' : 'admin-status-off'}>
                          {enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="proj-btn"
                          disabled={busyTable === t.table_name}
                          onClick={() => toggleTable(t.table_name, enabled)}
                        >
                          {busyTable === t.table_name
                            ? 'Updating...'
                            : enabled ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                      <td>
                        {enabled ? (
                          <Link className="more" to={`/admin/data/${t.table_name}`}>
                            Open <ArrowRight size={14} />
                          </Link>
                        ) : (
                          <span style={{ color: 'var(--mute)' }}>—</span>
                        )}
                      </td>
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

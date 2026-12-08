import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import AdminLayout from '../../components/AdminLayout.jsx'
import { useAdminCache } from '../../context/AdminCacheContext.jsx'
import { getAdminAuditLogs } from '../../services/adminService.js'

export default function AuditLogs() {
  const { getCached, setCached } = useAdminCache()
  const [page, setPage] = useState(1)
  const cached = getCached(`admin:audit:${page}`)

  const [logs, setLogs] = useState(() => cached || [])
  const [actionFilter, setActionFilter] = useState('')
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState('')

  const loadLogs = useCallback(async (force = false) => {
    const cacheKey = `admin:audit:${page}`
    if (!force) {
      const existing = getCached(cacheKey)
      if (existing) {
        setLogs(existing)
        setLoading(false)
        return
      }
    }
    setLoading(true)
    setError('')
    try {
      const res = await getAdminAuditLogs(page, 25)
      const list = Array.isArray(res.data) ? res.data : []
      setLogs(list)
      setCached(cacheKey, list)
    } catch (err) {
      setError(err.message || 'Failed to load audit logs.')
    } finally {
      setLoading(false)
    }
  }, [page, getCached, setCached])

  useEffect(() => {
    loadLogs(false)
  }, [loadLogs])

  const filtered = actionFilter
    ? logs.filter((l) => String(l.action || '').toLowerCase().includes(actionFilter.toLowerCase()) ||
        String(l.table_name || '').toLowerCase().includes(actionFilter.toLowerCase()))
    : logs

  return (
    <AdminLayout
      title="Audit Logs"
      subtitle="Authentication and table activity recorded by the PHP API."
    >
      <div className="admin-card">
        <div className="admin-toolbar">
          <input
            type="text"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action or table..."
            aria-label="Filter audit logs"
            className="admin-audit-filter"
          />
          <button type="button" className="proj-btn admin-touch-btn" onClick={() => loadLogs(true)} disabled={loading}>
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
                <th>ID</th>
                <th>Timestamp</th>
                <th>User ID</th>
                <th>Action</th>
                <th>Table</th>
                <th>Record ID</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="vmodal-empty">
                    {loading ? 'Loading audit logs...' : 'No audit log entries found.'}
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id}>
                    <td className="font-mono">{row.id}</td>
                    <td className="font-mono">{row.created_at}</td>
                    <td className="font-mono">{row.user_id ?? '—'}</td>
                    <td><strong>{row.action}</strong></td>
                    <td className="font-mono">{row.table_name || '—'}</td>
                    <td className="font-mono">{row.record_id || '—'}</td>
                    <td className="font-mono">{row.ip_address || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-pagination">
          <span>Page {page}</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="proj-btn"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={15} /> Prev
            </button>
            <button
              type="button"
              className="proj-btn"
              disabled={logs.length < 25 || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

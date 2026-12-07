import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Users, Calendar, Eye, RefreshCw, AlertCircle, ArrowRight } from 'lucide-react'
import AdminLayout from '../components/AdminLayout.jsx'
import { useAdminCache } from '../context/AdminCacheContext.jsx'
import { getAvailableTables, getPublicVisitorStats, getRecords } from '../services/tableService.js'

const OVERVIEW_CACHE_KEY = 'dashboard:overview'

export default function Dashboard() {
  const { getCached, setCached } = useAdminCache()
  const cached = getCached(OVERVIEW_CACHE_KEY)

  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState(() => cached || {
    enquiriesTotal: 0,
    totalUniqueVisitors: null,
    uniqueVisitorsTotal: 0,
    visitorEventsTotal: 0,
    tables: [],
    recentEnquiries: [],
    recentVisitors: [],
  })

  const loadDashboard = useCallback(async (force = false) => {
    if (!force) {
      const existing = getCached(OVERVIEW_CACHE_KEY)
      if (existing) {
        setSummary(existing)
        setLoading(false)
        return
      }
    }

    setLoading(true)
    setError('')
    try {
      const [tablesRes, enqRes, uvRes, veRes, pubStatsRes] = await Promise.allSettled([
        getAvailableTables(),
        getRecords('enquiries', { page: 1, per_page: 5, sort: 'id', order: 'DESC' }),
        getRecords('unique_visitors_daily', { page: 1, per_page: 10, sort: 'visit_date', order: 'DESC' }),
        getRecords('visitor_events', { page: 1, per_page: 5, sort: 'id', order: 'DESC' }),
        getPublicVisitorStats(),
      ])

      const errors = [enqRes, uvRes, veRes]
        .filter((r) => r.status === 'rejected')
        .map((r) => r.reason?.message)
        .filter(Boolean)

      if (errors.length === 3) {
        throw new Error(errors[0])
      }

      const nextSummary = {
        tables: tablesRes.status === 'fulfilled' ? tablesRes.value : [],
        enquiriesTotal: enqRes.status === 'fulfilled' ? Number(enqRes.value.meta?.total || 0) : 0,
        recentEnquiries: enqRes.status === 'fulfilled' ? (enqRes.value.data || []) : [],
        totalUniqueVisitors:
          pubStatsRes.status === 'fulfilled' &&
          (pubStatsRes.value?.total_unique_visitors ?? pubStatsRes.value?.total_visitors) != null
            ? Number(pubStatsRes.value.total_unique_visitors ?? pubStatsRes.value.total_visitors)
            : null,
        uniqueVisitorsTotal: uvRes.status === 'fulfilled' ? Number(uvRes.value.meta?.total || 0) : 0,
        recentVisitors: uvRes.status === 'fulfilled' ? (uvRes.value.data || []) : [],
        visitorEventsTotal: veRes.status === 'fulfilled' ? Number(veRes.value.meta?.total || 0) : 0,
      }

      setSummary(nextSummary)
      setCached(OVERVIEW_CACHE_KEY, nextSummary)
    } catch (err) {
      setError(err.message || 'Failed to load dashboard overview.')
    } finally {
      setLoading(false)
    }
  }, [getCached, setCached])

  useEffect(() => {
    loadDashboard(false)
  }, [loadDashboard])

  return (
    <AdminLayout
      title="Management Dashboard"
      subtitle="Live overview from https://api.jtech-ai.com (jtech_db)."
    >
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <button type="button" className="proj-btn" onClick={() => loadDashboard(true)} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh Overview
        </button>
      </div>

      {error && (
        <div className="vmodal-alert" role="alert" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="admin-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        <div className="admin-card">
          <div className="vmodal-card-top">
            <span className="vmodal-card-label">Total Enquiries</span>
            <span className="vmodal-card-ico ico-blue"><Mail size={18} /></span>
          </div>
          <div className="vmodal-card-num">
            {loading ? '...' : summary.enquiriesTotal.toLocaleString()}
          </div>
          <Link to="/admin/data/enquiries" className="more" style={{ marginTop: '0.6rem' }}>
            Manage enquiries <ArrowRight size={14} />
          </Link>
        </div>

        <div className="admin-card">
          <div className="vmodal-card-top">
            <span className="vmodal-card-label">Total Unique Visitors</span>
            <span className="vmodal-card-ico ico-indigo"><Users size={18} /></span>
          </div>
          <div className="vmodal-card-num">
            {loading
              ? '...'
              : summary.totalUniqueVisitors != null
                ? summary.totalUniqueVisitors.toLocaleString()
                : '—'}
          </div>
          <span className="vmodal-card-desc" style={{ marginTop: '0.45rem' }}>
            Distinct visitor IDs (matches footer)
          </span>
        </div>

        <div className="admin-card">
          <div className="vmodal-card-top">
            <span className="vmodal-card-label">Unique Visitor-Days</span>
            <span className="vmodal-card-ico ico-green"><Calendar size={18} /></span>
          </div>
          <div className="vmodal-card-num">
            {loading ? '...' : summary.uniqueVisitorsTotal.toLocaleString()}
          </div>
          <Link to="/admin/data/unique_visitors_daily" className="more" style={{ marginTop: '0.6rem' }}>
            View read-only logs <ArrowRight size={14} />
          </Link>
        </div>

        <div className="admin-card">
          <div className="vmodal-card-top">
            <span className="vmodal-card-label">Total Visitor Events</span>
            <span className="vmodal-card-ico ico-amber"><Eye size={18} /></span>
          </div>
          <div className="vmodal-card-num">
            {loading ? '...' : summary.visitorEventsTotal.toLocaleString()}
          </div>
          <Link to="/admin/data/visitor_events" className="more" style={{ marginTop: '0.6rem' }}>
            View event log <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      <div className="admin-two-col">
        <div className="admin-card">
          <div className="vmodal-section-title">
            <h4>Recent Enquiries</h4>
            <Link to="/admin/data/enquiries" className="vmodal-section-note">View all</Link>
          </div>
          {summary.recentEnquiries.length === 0 ? (
            <div className="vmodal-empty">{loading ? 'Loading...' : 'No enquiries found.'}</div>
          ) : (
            <div className="admin-table-scroll">
              <table className="vmodal-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Topic</th>
                    <th>Email</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recentEnquiries.map((row) => (
                    <tr key={row.id}>
                      <td className="font-mono">{row.id}</td>
                      <td>{row.name}</td>
                      <td>{row.topic || 'General'}</td>
                      <td>{row.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="admin-card">
          <div className="vmodal-section-title">
            <h4>Recent Daily Visitors (Read-Only)</h4>
            <span className="vmodal-section-note">{summary.tables.length} enabled table(s)</span>
          </div>
          {summary.recentVisitors.length === 0 ? (
            <div className="vmodal-empty">{loading ? 'Loading...' : 'No visitor records found.'}</div>
          ) : (
            <div className="admin-table-scroll">
              <table className="vmodal-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Visitor ID</th>
                    <th>First Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recentVisitors.map((row) => (
                    <tr key={row.id}>
                      <td className="font-mono">{String(row.visit_date || '').slice(0, 10)}</td>
                      <td className="font-mono">{String(row.visitor_id || '').slice(0, 12)}...</td>
                      <td className="font-mono">{String(row.first_seen_at || '')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}

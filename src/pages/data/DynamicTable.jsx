import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Search, Plus, Pencil, Trash2, RefreshCw, AlertCircle, X, Lock, ChevronLeft, ChevronRight,
} from 'lucide-react'
import AdminLayout from '../../components/AdminLayout.jsx'
import { useAdminCache } from '../../context/AdminCacheContext.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import {
  createRecord,
  deleteRecord,
  getRecords,
  updateRecord,
} from '../../services/tableService.js'

const READ_ONLY_TABLES = new Set(['unique_visitors_daily', 'visitor_events'])

export default function DynamicTable() {
  const { table = 'enquiries' } = useParams()
  const { user } = useAuth()
  const { getCached, setCached, invalidate } = useAdminCache()

  const isVisitorReadOnly = READ_ONLY_TABLES.has(table)
  const isViewer = user?.role === 'viewer'
  const isEditor = user?.role === 'editor'
  const isAdmin = user?.role === 'admin'

  // Backend permissions are authoritative; UI also enforces read-only on visitor tables & viewer role
  const canCreate = !isVisitorReadOnly && (isAdmin || isEditor)
  const canUpdate = !isVisitorReadOnly && (isAdmin || isEditor)
  const canDelete = !isVisitorReadOnly && isAdmin

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 25, total: 0, total_pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [page, setPage] = useState(1)
  const [perPage] = useState(25)
  const [searchText, setSearchText] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [filterCol, setFilterCol] = useState('')
  const [filterOp, setFilterOp] = useState('eq')
  const [filterVal, setFilterVal] = useState('')
  const [sortCol, setSortCol] = useState('id')
  const [sortOrder, setSortOrder] = useState('DESC')

  const [modalMode, setModalMode] = useState(null) // 'create' | 'edit' | null
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({})
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState('')

  useEffect(() => {
    setPage(1)
    setSearchText('')
    setAppliedSearch('')
    setFilterCol('')
    setFilterVal('')
    setSortCol('id')
    setSortOrder('DESC')
    setModalMode(null)
  }, [table])

  const loadRows = useCallback(async (force = false) => {
    const cacheKey = `table:${table}:${page}:${perPage}:${sortCol}:${sortOrder}:${appliedSearch}:${filterCol}:${filterOp}:${filterVal}`
    if (!force) {
      const cached = getCached(cacheKey)
      if (cached) {
        setRows(cached.rows)
        setMeta(cached.meta)
        setLoading(false)
        setError('')
        return
      }
    }

    setLoading(true)
    setError('')
    try {
      const params = {
        page,
        per_page: perPage,
        sort: sortCol,
        order: sortOrder,
      }
      if (appliedSearch) params.search = appliedSearch
      if (filterCol && filterVal !== '') {
        params.filter = { [filterCol]: filterVal }
        params.op = { [filterCol]: filterOp }
      }
      const res = await getRecords(table, params)
      const nextRows = Array.isArray(res.data) ? res.data : []
      const nextMeta = res.meta || { page, per_page: perPage, total: 0, total_pages: 1 }
      setRows(nextRows)
      setMeta(nextMeta)
      setCached(cacheKey, { rows: nextRows, meta: nextMeta })
    } catch (err) {
      setError(err.message || `Failed to load ${table}.`)
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [table, page, perPage, sortCol, sortOrder, appliedSearch, filterCol, filterOp, filterVal, getCached, setCached])

  useEffect(() => {
    loadRows(false)
  }, [loadRows])

  const columns = useMemo(() => {
    if (rows.length > 0) return Object.keys(rows[0])
    if (table === 'enquiries') return ['id', 'name', 'company', 'email', 'phone', 'topic', 'message', 'created_at']
    if (table === 'unique_visitors_daily') return ['id', 'visitor_id', 'visit_date', 'first_seen_at']
    if (table === 'visitor_events') return ['id', 'visitor_id', 'page_path', 'visited_at']
    return ['id']
  }, [rows, table])

  const writableColumns = useMemo(
    () => columns.filter((c) => c !== 'id' && c !== 'created_at'),
    [columns]
  )

  function openCreate() {
    const initial = {}
    for (const c of writableColumns) initial[c] = ''
    setFormData(initial)
    setEditingId(null)
    setModalError('')
    setModalMode('create')
  }

  function openEdit(row) {
    const initial = {}
    for (const c of writableColumns) {
      initial[c] = row[c] ?? ''
    }
    setFormData(initial)
    setEditingId(row.id)
    setModalError('')
    setModalMode('edit')
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setModalError('')
    try {
      if (modalMode === 'create') {
        await createRecord(table, formData)
      } else if (modalMode === 'edit' && editingId != null) {
        await updateRecord(table, editingId, formData)
      }
      setModalMode(null)
      invalidate(`table:${table}`)
      invalidate('dashboard')
      await loadRows(true)
    } catch (err) {
      setModalError(err.message || 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm(`Delete record #${id} from ${table}?`)) return
    setError('')
    try {
      await deleteRecord(table, id)
      invalidate(`table:${table}`)
      invalidate('dashboard')
      await loadRows(true)
    } catch (err) {
      setError(err.message || 'Delete failed.')
    }
  }

  function toggleSort(col) {
    if (sortCol === col) {
      setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'))
    } else {
      setSortCol(col)
      setSortOrder('DESC')
    }
    setPage(1)
  }

  return (
    <AdminLayout
      title={`Table: ${table}`}
      subtitle={
        isVisitorReadOnly || isViewer
          ? 'Read-only view enforced.'
          : 'Search, filter, sort, and manage records.'
      }
    >
      <div className="admin-card">
        <div className="admin-toolbar">
          <form
            className="admin-search-form"
            onSubmit={(e) => {
              e.preventDefault()
              setPage(1)
              setAppliedSearch(searchText.trim())
            }}
          >
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={`Search ${table}...`}
              aria-label={`Search ${table}`}
            />
            <button type="submit" className="btn sm">
              <Search size={14} /> Search
            </button>
          </form>

          <div className="admin-filter-group">
            <select
              value={filterCol}
              onChange={(e) => setFilterCol(e.target.value)}
              aria-label="Filter column"
            >
              <option value="">Filter column...</option>
              {columns.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={filterOp}
              onChange={(e) => setFilterOp(e.target.value)}
              aria-label="Filter operator"
            >
              <option value="eq">=</option>
              <option value="neq">!=</option>
              <option value="like">contains</option>
              <option value="gte">&gt;=</option>
              <option value="lte">&lt;=</option>
            </select>
            <input
              type="text"
              value={filterVal}
              onChange={(e) => {
                setFilterVal(e.target.value)
                setPage(1)
              }}
              placeholder="Value"
              aria-label="Filter value"
            />
          </div>

          <div className="admin-toolbar-actions">
            {(isVisitorReadOnly || isViewer) && (
              <span className="admin-readonly-tag">
                <Lock size={13} aria-hidden="true" /> Read-Only
              </span>
            )}
            <button type="button" className="proj-btn admin-touch-btn" onClick={() => loadRows(true)} disabled={loading} aria-label="Refresh records">
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
            </button>
            {canCreate && (
              <button type="button" className="btn sm admin-touch-btn" onClick={openCreate}>
                <Plus size={15} /> New Record
              </button>
            )}
          </div>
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
                {columns.map((col) => (
                  <th key={col}>
                    <button
                      type="button"
                      className="admin-sort-btn"
                      onClick={() => toggleSort(col)}
                    >
                      {col} {sortCol === col ? (sortOrder === 'ASC' ? '↑' : '↓') : ''}
                    </button>
                  </th>
                ))}
                {(canUpdate || canDelete) && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (canUpdate || canDelete ? 1 : 0)} className="vmodal-empty">
                    {loading ? 'Loading records...' : 'No records match your criteria.'}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id ?? JSON.stringify(row)}>
                    {columns.map((col) => (
                      <td key={col} className={col === 'id' || col === 'visitor_id' ? 'font-mono' : ''}>
                        {String(row[col] ?? '')}
                      </td>
                    ))}
                    {(canUpdate || canDelete) && (
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {canUpdate && (
                          <button
                            type="button"
                            className="vmodal-icon-btn"
                            style={{ display: 'inline-grid', marginRight: '0.35rem' }}
                            onClick={() => openEdit(row)}
                            title="Edit"
                            aria-label={`Edit record ${row.id}`}
                          >
                            <Pencil size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="vmodal-icon-btn"
                            style={{ display: 'inline-grid', color: 'var(--err)' }}
                            onClick={() => handleDelete(row.id)}
                            title="Delete"
                            aria-label={`Delete record ${row.id}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-pagination">
          <span>
            Page {meta.page || page} of {Math.max(1, meta.total_pages || 1)} · {Number(meta.total || 0).toLocaleString()} total record(s)
          </span>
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
              disabled={page >= (meta.total_pages || 1) || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {modalMode && (
        <div className="vmodal-backdrop" onClick={() => setModalMode(null)} role="dialog" aria-modal="true">
          <div className="vmodal-content admin-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="vmodal-header">
              <h3>{modalMode === 'create' ? `New ${table} record` : `Edit ${table} #${editingId}`}</h3>
              <button type="button" className="vmodal-icon-btn" onClick={() => setModalMode(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div className="vmodal-alert" role="alert">
                <AlertCircle size={16} />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSave} style={{ display: 'grid', gap: '0.85rem' }}>
              {writableColumns.map((col) => (
                <div className="f" key={col}>
                  <label htmlFor={`field-${col}`}>{col}</label>
                  {col === 'message' ? (
                    <textarea
                      id={`field-${col}`}
                      rows={4}
                      value={formData[col] ?? ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [col]: e.target.value }))}
                    />
                  ) : (
                    <input
                      id={`field-${col}`}
                      type="text"
                      value={formData[col] ?? ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [col]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button type="button" className="proj-btn" onClick={() => setModalMode(null)}>Cancel</button>
                <button type="submit" className="btn sm" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

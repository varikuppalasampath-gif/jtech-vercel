import { apiRequest, ApiError } from './apiClient.js'

function assertTableName(table) {
  const clean = String(table ?? '').trim()
  if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(clean)) {
    throw new ApiError('Invalid table name.', { status: 400, code: 'INVALID_TABLE' })
  }
  return clean
}

// ============================================================================
// Authenticated Table & CRUD Endpoints (index.php)
// ============================================================================

export async function getAvailableTables() {
  const { data } = await apiRequest('/tables', { method: 'GET', auth: true })
  return Array.isArray(data) ? data : []
}

export async function getApiDocs() {
  const { data } = await apiRequest('/docs', { method: 'GET', auth: true })
  return data
}

export async function getRecords(table, params = {}) {
  const safeTable = assertTableName(table)
  return apiRequest(`/${encodeURIComponent(safeTable)}`, {
    method: 'GET',
    auth: true,
    params,
  })
}

export async function getRecord(table, id) {
  const safeTable = assertTableName(table)
  if (id === undefined || id === null || String(id).trim() === '') {
    throw new ApiError('Record ID is required.', { status: 400, code: 'INVALID_ID' })
  }
  const { data } = await apiRequest(
    `/${encodeURIComponent(safeTable)}/${encodeURIComponent(String(id))}`,
    { method: 'GET', auth: true }
  )
  return data
}

export async function createRecord(table, payload) {
  const safeTable = assertTableName(table)
  const { data } = await apiRequest(`/${encodeURIComponent(safeTable)}`, {
    method: 'POST',
    auth: true,
    body: payload,
  })
  return data
}

export async function updateRecord(table, id, payload) {
  const safeTable = assertTableName(table)
  if (id === undefined || id === null || String(id).trim() === '') {
    throw new ApiError('Record ID is required.', { status: 400, code: 'INVALID_ID' })
  }
  const { data } = await apiRequest(
    `/${encodeURIComponent(safeTable)}/${encodeURIComponent(String(id))}`,
    {
      method: 'PATCH',
      auth: true,
      body: payload,
    }
  )
  return data
}

export async function deleteRecord(table, id) {
  const safeTable = assertTableName(table)
  if (id === undefined || id === null || String(id).trim() === '') {
    throw new ApiError('Record ID is required.', { status: 400, code: 'INVALID_ID' })
  }
  const { data } = await apiRequest(
    `/${encodeURIComponent(safeTable)}/${encodeURIComponent(String(id))}`,
    {
      method: 'DELETE',
      auth: true,
    }
  )
  return data
}

// ============================================================================
// Public Anonymous Endpoints (PHP /public/enquiry & /public/visitors)
// ============================================================================

export async function submitPublicEnquiry(payload) {
  const { data } = await apiRequest('/public/enquiry', {
    method: 'POST',
    auth: false,
    body: {
      name: String(payload.name || '').trim(),
      company: String(payload.company || '').trim(),
      email: String(payload.email || '').trim(),
      phone: String(payload.phone || '').trim(),
      topic: String(payload.topic || 'General').trim(),
      message: String(payload.message || '').trim(),
      website: String(payload.website || ''),
    },
  })
  return data
}

export async function getPublicVisitorStats() {
  const { data } = await apiRequest('/public/visitors', {
    method: 'GET',
    auth: false,
  })
  return data
}

export async function trackPublicVisitor(visitorId, pagePath = '/') {
  const { data } = await apiRequest('/public/visitors', {
    method: 'POST',
    auth: false,
    body: {
      visitor_id: String(visitorId || ''),
      page_path: String(pagePath || '/').slice(0, 255),
    },
  })
  return data
}

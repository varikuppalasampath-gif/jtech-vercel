/**
 * Centralized HTTP client for JTech AI PHP REST API (https://api.jtech-ai.com)
 *
 * Security & SSR safety:
 *  - Uses HTTPS exclusively for absolute URLs.
 *  - Reads/writes Bearer token from sessionStorage only in browser context.
 *  - Never hardcodes credentials or tokens.
 */

const DEFAULT_API_BASE_URL = 'https://api.jtech-ai.com'
const DEFAULT_TIMEOUT_MS = 15000

const TOKEN_KEY = 'jtech_api_token'
const USER_KEY = 'jtech_api_user'
const EXPIRES_KEY = 'jtech_api_expires_at'

function resolveBaseUrl() {
  const raw =
    (typeof import.meta !== 'undefined' &&
      import.meta.env &&
      import.meta.env.VITE_API_BASE_URL) ||
    DEFAULT_API_BASE_URL

  const trimmed = String(raw).trim().replace(/\/+$/, '')
  if (trimmed.startsWith('http://')) {
    return trimmed.replace(/^http:\/\//i, 'https://')
  }
  return trimmed || DEFAULT_API_BASE_URL
}

export const API_BASE_URL = resolveBaseUrl()

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', details = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const hasSessionStorage = () =>
  typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined'

export function getStoredToken() {
  if (!hasSessionStorage()) return null
  try {
    return window.sessionStorage.getItem(TOKEN_KEY)
  } catch (_) {
    return null
  }
}

export function getStoredExpiresAt() {
  if (!hasSessionStorage()) return null
  try {
    return window.sessionStorage.getItem(EXPIRES_KEY)
  } catch (_) {
    return null
  }
}

export function getStoredUser() {
  if (!hasSessionStorage()) return null
  try {
    const raw = window.sessionStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (_) {
    return null
  }
}

export function setStoredSession({ token, expires_at, user }) {
  if (!hasSessionStorage()) return
  try {
    if (token) window.sessionStorage.setItem(TOKEN_KEY, token)
    if (expires_at) window.sessionStorage.setItem(EXPIRES_KEY, expires_at)
    if (user) window.sessionStorage.setItem(USER_KEY, JSON.stringify(user))
  } catch (_) { }
}

export function clearStoredSession() {
  if (!hasSessionStorage()) return
  try {
    window.sessionStorage.removeItem(TOKEN_KEY)
    window.sessionStorage.removeItem(USER_KEY)
    window.sessionStorage.removeItem(EXPIRES_KEY)
  } catch (_) { }
}

export function isTokenExpired(expiresAt = getStoredExpiresAt()) {
  if (!expiresAt) return false
  // PHP formats 'Y-m-d H:i:s' (server local time) or ISO; normalize space to 'T'
  const normalized = String(expiresAt).includes('T')
    ? String(expiresAt)
    : String(expiresAt).replace(' ', 'T')
  const ts = Date.parse(normalized)
  if (Number.isNaN(ts)) return false
  return Date.now() >= ts
}

let unauthorizedHandler = null
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : null
}

function buildQueryString(params = {}) {
  const sp = new URLSearchParams()

  if (params.page != null) sp.set('page', String(params.page))
  if (params.per_page != null) sp.set('per_page', String(params.per_page))
  if (params.sort) sp.set('sort', String(params.sort))
  if (params.order) sp.set('order', String(params.order).toUpperCase())
  if (params.search != null && String(params.search).trim() !== '') {
    sp.set('search', String(params.search).trim())
  }

  if (params.filter && typeof params.filter === 'object') {
    for (const [col, val] of Object.entries(params.filter)) {
      if (val !== undefined && val !== null && String(val) !== '') {
        sp.set(`filter[${col}]`, String(val))
      }
    }
  }
  if (params.op && typeof params.op === 'object') {
    for (const [col, operator] of Object.entries(params.op)) {
      if (operator) sp.set(`op[${col}]`, String(operator))
    }
  }

  // Forward any extra scalar params (e.g. visitor_id, page_path)
  const reserved = new Set(['page', 'per_page', 'sort', 'order', 'search', 'filter', 'op'])
  for (const [k, v] of Object.entries(params)) {
    if (!reserved.has(k) && v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v))
    }
  }

  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}

const SAFE_STATUS_MESSAGES = {
  400: 'Invalid request parameters.',
  401: 'Your session is missing or expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  413: 'Request payload exceeds the maximum allowed size.',
  422: 'Please check the submitted fields and try again.',
  429: 'Too many requests. Please wait a few minutes and try again.',
  500: 'A server error occurred. Please try again later.',
}

function resolveErrorMessage(status, serverMessage) {
  if (status >= 500) {
    return SAFE_STATUS_MESSAGES[500]
  }
  if (serverMessage && typeof serverMessage === 'string') {
    return serverMessage
  }
  return SAFE_STATUS_MESSAGES[status] || 'An unexpected error occurred.'
}

/**
 * Centralized request function with request/response interception.
 */
export async function apiRequest(
  path,
  { method = 'GET', body, params, auth = true, timeoutMs = DEFAULT_TIMEOUT_MS } = {}
) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = `${API_BASE_URL}${normalizedPath}${buildQueryString(params)}`

  const headers = {
    Accept: 'application/json',
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = getStoredToken()
    if (token) {
      if (isTokenExpired()) {
        clearStoredSession()
        if (unauthorizedHandler) unauthorizedHandler('Session expired. Please sign in again.')
        throw new ApiError('Your session has expired. Please sign in again.', {
          status: 401,
          code: 'TOKEN_EXPIRED',
        })
      }
      headers.Authorization = `Bearer ${token}`
    }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  let response
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } catch (err) {
    clearTimeout(timer)
    if (err && err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please check your connection and try again.', {
        status: 0,
        code: 'TIMEOUT',
      })
    }
    throw new ApiError('Network error. Unable to reach the API server.', {
      status: 0,
      code: 'NETWORK_ERROR',
    })
  } finally {
    clearTimeout(timer)
  }

  let payload = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null)
  }

  const envelopeFailed = payload && (payload.success === false || payload.ok === false)
  if (!response.ok || envelopeFailed) {
    const errObj = payload?.error
    const code = (typeof errObj === 'object' && errObj?.code) || `HTTP_${response.status}`
    const rawMsg =
      (typeof errObj === 'object' && errObj?.message) ||
      (typeof errObj === 'string' ? errObj : null)
    const details = (typeof errObj === 'object' && errObj?.details) || null

    if (response.status === 401 && auth) {
      clearStoredSession()
      if (unauthorizedHandler) unauthorizedHandler(resolveErrorMessage(401, rawMsg))
    }

    throw new ApiError(resolveErrorMessage(response.status, rawMsg), {
      status: response.status,
      code,
      details,
    })
  }

  if (payload && payload.success === true) {
    return {
      data: payload.data,
      meta: payload.meta || {},
    }
  }

  return {
    data: payload,
    meta: {},
  }
}

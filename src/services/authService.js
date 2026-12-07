import {
  apiRequest,
  clearStoredSession,
  setStoredSession,
} from './apiClient.js'

export async function login(email, password) {
  const { data } = await apiRequest('/auth/login', {
    method: 'POST',
    auth: false,
    body: {
      email: String(email || '').trim().toLowerCase(),
      password: String(password || ''),
    },
  })

  if (!data?.token || !data?.user) {
    throw new Error('Unexpected login response from server.')
  }

  setStoredSession({
    token: data.token,
    expires_at: data.expires_at,
    user: data.user,
  })

  return data
}

export async function fetchCurrentUser() {
  const { data } = await apiRequest('/me', { method: 'GET', auth: true })
  return data
}

export async function logout() {
  try {
    await apiRequest('/auth/logout', { method: 'POST', auth: true })
  } finally {
    clearStoredSession()
  }
}

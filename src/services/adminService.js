import { apiRequest } from './apiClient.js'

export async function getAdminTables() {
  const { data } = await apiRequest('/admin/tables', { method: 'GET', auth: true })
  return Array.isArray(data) ? data : []
}

export async function setAdminTableStatus(tableName, isEnabled) {
  const { data } = await apiRequest('/admin/tables', {
    method: 'POST',
    auth: true,
    body: { table_name: tableName, is_enabled: Boolean(isEnabled) },
  })
  return data
}

export async function getAdminPermissions() {
  const { data } = await apiRequest('/admin/permissions', { method: 'GET', auth: true })
  return Array.isArray(data) ? data : []
}

export async function updateAdminPermissions({
  role_name,
  table_name,
  can_read,
  can_create,
  can_update,
  can_delete,
}) {
  const { data } = await apiRequest('/admin/permissions', {
    method: 'PUT',
    auth: true,
    body: {
      role_name,
      table_name,
      can_read: Boolean(can_read),
      can_create: Boolean(can_create),
      can_update: Boolean(can_update),
      can_delete: Boolean(can_delete),
    },
  })
  return data
}

export async function getAdminAuditLogs(page = 1, perPage = 25) {
  return apiRequest('/admin/audit-logs', {
    method: 'GET',
    auth: true,
    params: { page, per_page: perPage },
  })
}

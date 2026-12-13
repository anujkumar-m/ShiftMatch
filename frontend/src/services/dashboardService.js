import { api } from './api'

const paths = {
  worker: '/api/workers/me',
  employer: '/api/employers/me',
  admin: '/api/admin/dashboard',
}

export async function getDashboard(role) {
  const path = paths[role]
  if (!path) throw new Error('Unknown workspace')
  const { data } = await api.get(path)
  return data?.data || data
}

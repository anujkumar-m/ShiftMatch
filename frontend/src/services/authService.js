import { api, isExampleMode, setInMemoryAccessToken } from './api'

const DUMMY_STORAGE_KEY = 'shiftmatch:dummy-user'

export const DUMMY_ACCOUNTS = [
  {
    id: 'demo-worker',
    name: 'Aarav Sharma',
    email: 'worker@shiftmatch.demo',
    roles: ['worker'],
    label: 'Worker',
    description: 'Browse jobs, track applications, shifts and earnings.',
  },
  {
    id: 'demo-employer',
    name: 'The Daily Table',
    email: 'employer@shiftmatch.demo',
    roles: ['employer'],
    label: 'Employer',
    description: 'Post jobs, review applicants and manage shifts.',
  },
  {
    id: 'demo-admin',
    name: 'ShiftMatch Admin',
    email: 'admin@shiftmatch.demo',
    roles: ['admin'],
    label: 'Admin',
    description: 'Manage users, verifications, jobs and analytics.',
  },
]

function saveDummyUser(user) {
  try {
    localStorage.setItem(DUMMY_STORAGE_KEY, JSON.stringify(user))
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getDummySession() {
  try {
    const raw = localStorage.getItem(DUMMY_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.roles)) return null
    return parsed
  } catch {
    return null
  }
}

export function clearDummySession() {
  try {
    localStorage.removeItem(DUMMY_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function loginWithDummy({ identifier, password, role }) {
  if (role) {
    const account = DUMMY_ACCOUNTS.find(acc => acc.roles.includes(role))
    if (!account) {
      const err = new Error('Unknown demo role.')
      err.response = { status: 400 }
      throw err
    }
    const user = { id: account.id, name: account.name, email: account.email, roles: account.roles, isDemo: true }
    saveDummyUser(user)
    return user
  }

  const normalized = String(identifier || '').trim().toLowerCase()
  const matched = DUMMY_ACCOUNTS.find(
    acc => acc.email.toLowerCase() === normalized || acc.roles[0] === normalized
  )
  if (!matched || password !== 'demo1234') {
    const err = new Error('Invalid email or password.')
    err.response = { status: 401 }
    throw err
  }
  const user = { id: matched.id, name: matched.name, email: matched.email, roles: matched.roles, isDemo: true }
  saveDummyUser(user)
  return user
}

export async function getSession() {
  if (isExampleMode) {
    return getDummySession()
  }
  try {
    const { data } = await api.get('/api/auth/me')
    const user = data?.data?.user || data?.user
    if (data?.data?.session && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('shiftmatch:session-refreshed', { detail: data.data.session }))
    }
    if (!user || typeof user !== 'object' || typeof (user.id ?? user._id) !== 'string' || !(user.id ?? user._id).trim()) {
      return null
    }
    return user
  } catch (error) {
    if (error?.response?.status === 401) {
      return null
    }
    throw error
  }
}

export async function authRequest(path, payload) {
  if (isExampleMode) {
    if (path === 'login') {
      return { user: loginWithDummy(payload) }
    }
    if (path === 'logout') {
      clearDummySession()
      return { ok: true }
    }
    if (path === 'register') {
      const roles = payload?.role === 'both' ? ['worker', 'employer'] : [payload?.role || 'worker']
      const user = {
        id: `demo-${Date.now()}`,
        name: payload?.name || 'Demo User',
        email: payload?.email || 'user@shiftmatch.demo',
        roles,
        isDemo: true,
      }
      saveDummyUser(user)
      return { ok: true, user }
    }
    return { ok: true }
  }
  const endpoint = path === 'verify-otp' ? 'verify-email' : path
  const body =
    path === 'verify-otp' && payload?.otp && !payload?.token
      ? { token: payload.otp }
      : payload
  const { data } = await api.post(`/api/auth/${endpoint}`, body)
  const payloadData = data?.data || data
  if (payloadData?.accessToken) {
    setInMemoryAccessToken(payloadData.accessToken)
  }
  if (path === 'logout' || path === 'logout-all') {
    setInMemoryAccessToken('')
  }
  return payloadData
}

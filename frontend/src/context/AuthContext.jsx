import { createContext, useContext, useEffect, useState } from 'react'
import useSWR from 'swr'
import { authRequest, getSession, loginWithDummy } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [sessionMeta, setSessionMeta] = useState(null)
  const { data: user, error, isLoading, mutate } = useSWR('current-session', getSession, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  })

  useEffect(() => {
    const expire = () => {
      setSessionMeta(null)
      mutate(null, { revalidate: false })
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.assign('/login?expired=1')
      }
    }
    const onRefreshed = event => {
      if (event?.detail) setSessionMeta(event.detail)
    }
    window.addEventListener('shiftmatch:session-expired', expire)
    window.addEventListener('shiftmatch:session-refreshed', onRefreshed)
    return () => {
      window.removeEventListener('shiftmatch:session-expired', expire)
      window.removeEventListener('shiftmatch:session-refreshed', onRefreshed)
    }
  }, [mutate])

  useEffect(() => {
    if (!user || !sessionMeta?.sessionExpiresAt) return
    const msLeft = new Date(sessionMeta.sessionExpiresAt).getTime() - Date.now()
    if (msLeft <= 0) {
      window.dispatchEvent(new Event('shiftmatch:session-expired'))
      return
    }
    // Cap setTimeout to 24 days (max 32-bit signed int ms is ~24.8 days)
    const delay = Math.min(msLeft, 24 * 24 * 60 * 60 * 1000)
    const timer = setTimeout(() => {
      if (msLeft <= delay) {
        window.dispatchEvent(new Event('shiftmatch:session-expired'))
      }
    }, delay)
    return () => clearTimeout(timer)
  }, [user, sessionMeta?.sessionExpiresAt])

  async function login(values) {
    const response = await authRequest('login', values)
    const verified = response?.user || (await mutate())
    if (!verified) throw new Error('Unable to verify this session.')
    if (response?.session) setSessionMeta(response.session)
    await mutate(verified, { revalidate: false })
    return verified
  }

  async function demoLogin(role) {
    const userObj = loginWithDummy({ role })
    await mutate(userObj, { revalidate: false })
    return userObj
  }

  async function logout() {
    await authRequest('logout', {}).catch(() => {})
    setSessionMeta(null)
    await mutate(null, { revalidate: false })
  }

  async function logoutAll() {
    await authRequest('logout-all', {}).catch(() => {})
    setSessionMeta(null)
    await mutate(null, { revalidate: false })
  }

  const roles = (Array.isArray(user?.roles) ? user.roles : [user?.role]).filter(role =>
    ['worker', 'employer', 'admin'].includes(role)
  )

  return (
    <AuthContext.Provider
      value={{ user, roles, sessionMeta, error, isLoading, login, demoLogin, logout, logoutAll }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

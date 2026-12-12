import { createContext, useContext, useEffect } from 'react'
import useSWR from 'swr'
import { authRequest, getSession, loginWithDummy } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { data: user, error, isLoading, mutate } = useSWR('current-session', getSession, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  })

  useEffect(() => {
    const expire = () => mutate(null, { revalidate: false })
    window.addEventListener('shiftmatch:session-expired', expire)
    return () => window.removeEventListener('shiftmatch:session-expired', expire)
  }, [mutate])

  async function login(values) {
    const response = await authRequest('login', values)
    const verified = response?.user || (await mutate())
    if (!verified) throw new Error('Unable to verify this session.')
    await mutate(verified, { revalidate: false })
    return verified
  }

  async function demoLogin(role) {
    const userObj = loginWithDummy({ role })
    await mutate(userObj, { revalidate: false })
    return userObj
  }

  async function logout() {
    await authRequest('logout', {})
    await mutate(null, { revalidate: false })
  }

  const roles = (Array.isArray(user?.roles) ? user.roles : [user?.role]).filter(role =>
    ['worker', 'employer', 'admin'].includes(role)
  )

  return (
    <AuthContext.Provider value={{ user, roles, error, isLoading, login, demoLogin, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

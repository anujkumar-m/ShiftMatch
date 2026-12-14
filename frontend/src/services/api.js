import axios from 'axios'
import { exampleJobs } from '../data/marketplace'

const baseURL = import.meta.env.VITE_API_BASE_URL
export const isExampleMode = !baseURL
export const api = axios.create({ baseURL, withCredentials: true, timeout: 12000 })

let inMemoryAccessToken = ''

export function setInMemoryAccessToken(token) {
  inMemoryAccessToken = token ? String(token) : ''
}

api.interceptors.request.use(config => {
  if (inMemoryAccessToken && !config.headers?.Authorization) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`
  }
  return config
})

export function getApiErrorMessage(err, fallback = 'Request failed. Please check your input.') {
  const data = err?.response?.data
  const firstErr = Array.isArray(data?.errors) ? data.errors[0] : null
  if (firstErr?.message) {
    const field = firstErr.field ? String(firstErr.field).replace(/^body\./, '') : ''
    return field ? `${field}: ${firstErr.message}` : firstErr.message
  }
  return data?.message || err?.message || fallback
}

let refreshPromise = null

api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config
    const status = error.response?.status
    const url = String(originalRequest?.url || '')

    if (
      status === 401 &&
      !isExampleMode &&
      originalRequest &&
      !originalRequest._retry &&
      !url.includes('/api/auth/refresh') &&
      !url.includes('/api/auth/login') &&
      !url.includes('/api/auth/me')
    ) {
      originalRequest._retry = true
      try {
        if (!refreshPromise) {
          refreshPromise = api
            .post('/api/auth/refresh')
            .then(res => {
              const payload = res?.data?.data || res?.data || {}
              if (payload.accessToken) setInMemoryAccessToken(payload.accessToken)
              if (payload.session) {
                window.dispatchEvent(new CustomEvent('shiftmatch:session-refreshed', { detail: payload.session }))
              }
              return res
            })
            .finally(() => {
              refreshPromise = null
            })
        }
        await refreshPromise
        return api(originalRequest)
      } catch {
        setInMemoryAccessToken('')
        window.dispatchEvent(new Event('shiftmatch:session-expired'))
        return Promise.reject(error)
      }
    }

    if (status === 401 && !url.includes('/api/auth/login') && !url.includes('/api/auth/me')) {
      setInMemoryAccessToken('')
      window.dispatchEvent(new Event('shiftmatch:session-expired'))
    }
    return Promise.reject(error)
  }
)

export function normalizeJob(job) {
  if (!job || typeof job !== 'object') return job
  const id = job.id || job._id
  const company =
    job.company ||
    (typeof job.employerProfile === 'object' ? job.employerProfile?.employerName : '') ||
    'ShiftMatch Employer'
  const category =
    typeof job.category === 'object' ? job.category?.name || '' : job.category || ''
  const locationLabel =
    typeof job.location === 'object'
      ? job.location?.label || [job.location?.city, job.location?.state].filter(Boolean).join(', ')
      : job.location || ''
  const pay =
    job.pay ||
    (job.paymentAmount != null ? `${job.currency === 'INR' || !job.currency ? '₹' : `${job.currency} `}${job.paymentAmount}` : '')
  const basis = job.basis || job.paymentType || 'day'
  const type = job.type || job.employmentType || 'Shift-based'
  const shift =
    job.shift ||
    job.shiftTimings?.label ||
    job.workSchedule?.shiftType ||
    'Flexible shift'
  const skills = job.skills || job.requiredSkills || []
  const initials =
    job.initials ||
    company
      .split(/\s+/)
      .slice(0, 2)
      .map(w => w[0])
      .join('')
      .toUpperCase() ||
    'J'

  return {
    ...job,
    id,
    company,
    initials,
    category,
    location: locationLabel,
    pay,
    basis,
    type,
    shift,
    skills,
    employerVerified:
      job.employerVerified ??
      (typeof job.employerProfile === 'object' &&
        job.employerProfile?.verificationStatus &&
        job.employerProfile.verificationStatus !== 'unverified' &&
        job.employerProfile.verificationStatus !== 'rejected'),
  }
}

export async function getJobs(params) {
  if (isExampleMode) return exampleJobs
  const queryParams =
    params && typeof params === 'object' && !Array.isArray(params) ? params : {}
  const response = await api.get('/api/jobs', { params: queryParams })
  const list = response.data?.data?.jobs || response.data?.jobs || response.data || []
  return Array.isArray(list) ? list.map(normalizeJob) : []
}

export async function getJob(id) {
  if (isExampleMode) return exampleJobs.find(item => item.id === id) || null
  const response = await api.get(`/api/jobs/${encodeURIComponent(id)}`)
  const job = response.data?.data?.job || response.data?.job || response.data
  return normalizeJob(job)
}

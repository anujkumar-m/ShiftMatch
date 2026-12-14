import axios from 'axios'
import { exampleJobs } from '../data/marketplace'

const baseURL = import.meta.env.VITE_API_BASE_URL
export const isExampleMode = !baseURL
export const api = axios.create({ baseURL, withCredentials: true, timeout: 12000 })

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

    if (
      status === 401 &&
      !isExampleMode &&
      originalRequest &&
      !originalRequest._retry &&
      !String(originalRequest.url || '').includes('/api/auth/refresh') &&
      !String(originalRequest.url || '').includes('/api/auth/login')
    ) {
      originalRequest._retry = true
      try {
        if (!refreshPromise) {
          refreshPromise = api
            .post('/api/auth/refresh')
            .then(res => {
              const session = res?.data?.data?.session
              if (session) {
                window.dispatchEvent(new CustomEvent('shiftmatch:session-refreshed', { detail: session }))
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
        window.dispatchEvent(new Event('shiftmatch:session-expired'))
        return Promise.reject(error)
      }
    }

    if (status === 401 && !String(originalRequest?.url || '').includes('/api/auth/login')) {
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
  const list = response.data?.data?.jobs || response.data?.jobs || (Array.isArray(response.data) ? response.data : [])
  return list.map(normalizeJob)
}

export async function getJob(id) {
  if (isExampleMode) return exampleJobs.find(job => job.id === id)
  const response = await api.get(`/api/jobs/${encodeURIComponent(id)}`)
  const rawJob = response.data?.data?.job || response.data?.job || response.data
  return normalizeJob(rawJob)
}

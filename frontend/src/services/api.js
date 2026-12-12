import axios from 'axios'
import { exampleJobs } from '../data/marketplace'

const baseURL = import.meta.env.VITE_API_BASE_URL
export const isExampleMode = !baseURL
export const api = axios.create({ baseURL, withCredentials: true, timeout: 12000 })
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401) window.dispatchEvent(new Event('shiftmatch:session-expired'))
  return Promise.reject(error)
})

export async function getJobs() {
  if (isExampleMode) return exampleJobs
  const response = await api.get('/api/jobs')
  return Array.isArray(response.data) ? response.data : response.data.jobs || []
}
export async function getJob(id) {
  if (isExampleMode) return exampleJobs.find(job => job.id === id)
  const response = await api.get(`/api/jobs/${encodeURIComponent(id)}`)
  return response.data.job || response.data
}

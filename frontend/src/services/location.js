import { api } from './api'

const LOCATION_API_PATH = import.meta.env.VITE_LOCATION_API_PATH || '/api/locations'

let statesCache = null
const districtsCache = new Map()

export async function fetchStates(country = 'India') {
  if (country === 'India' && Array.isArray(statesCache) && statesCache.length) {
    return statesCache
  }

  try {
    const res = await api.get(`${LOCATION_API_PATH}/states`, { params: { country } })
    const list = res.data?.data?.states || []
    if (country === 'India' && list.length) statesCache = list
    return list
  } catch {
    return []
  }
}

export async function searchDistrictsInState(state, query = '', limit = 80) {
  const st = String(state || '').trim()
  if (!st) return []

  const q = String(query || '').trim()
  const cacheKey = `${st.toLowerCase()}:${q.toLowerCase()}:${limit}`
  if (districtsCache.has(cacheKey)) return districtsCache.get(cacheKey)

  try {
    const res = await api.get(`${LOCATION_API_PATH}/districts`, {
      params: { state: st, q, limit },
    })
    const list = res.data?.data?.districts || []
    if (list.length) districtsCache.set(cacheKey, list)
    return list
  } catch {
    return []
  }
}

export async function lookupByPincode(pincode) {
  const pin = String(pincode || '').trim()
  if (!/^\d{6}$/.test(pin)) return []

  try {
    const res = await api.get(`${LOCATION_API_PATH}/pincode/${encodeURIComponent(pin)}`)
    return res.data?.data?.locations || []
  } catch {
    return []
  }
}

export async function searchScopedLocations({ state, district, query, limit = 8 }) {
  const rawQuery = String(query || '').trim()
  if (/^\d{6}$/.test(rawQuery)) {
    const pinResults = await lookupByPincode(rawQuery)
    if (pinResults.length) return pinResults
  }
  if (rawQuery.length < 2) return []

  try {
    const res = await api.get(`${LOCATION_API_PATH}/search`, {
      params: { state, district, q: rawQuery, limit },
    })
    return res.data?.data?.locations || []
  } catch {
    return []
  }
}

export async function suggestLocations(query, limit = 6) {
  return searchScopedLocations({ query, limit })
}

export async function findLocation(query) {
  const q = String(query || '').trim()
  if (!q) return null
  const res = await api.get(`${LOCATION_API_PATH}/geocode`, { params: { q } })
  return res.data?.data?.location || null
}

export function distanceInKm(start, end) {
  const radians = degrees => (degrees * Math.PI) / 180
  const latDifference = radians(end.latitude - start.latitude)
  const lonDifference = radians(end.longitude - start.longitude)
  const a =
    Math.sin(latDifference / 2) ** 2 +
    Math.cos(radians(start.latitude)) *
      Math.cos(radians(end.latitude)) *
      Math.sin(lonDifference / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)))
}

export function getJobCoordinates(job) {
  const { latitude, longitude } = job.coordinates || {}
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null
  }
  return { latitude, longitude }
}

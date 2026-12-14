import env from '../config/env.js'

let statesCache = null
let stateDistrictDatasetCache = null
const districtsCache = new Map()

const NOMINATIM_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'ShiftMatch/1.0',
}

function normalizeAscii(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

function rankMatches(items, query, limit) {
  const q = normalizeAscii(query).toLowerCase()
  if (!q) return items.slice(0, limit)
  const starts = []
  const contains = []
  for (const item of items) {
    const lower = normalizeAscii(item).toLowerCase()
    if (lower.startsWith(q)) starts.push(item)
    else if (lower.includes(q)) contains.push(item)
  }
  return [...starts, ...contains].slice(0, limit)
}

async function fetchStateDistrictDataset() {
  if (Array.isArray(stateDistrictDatasetCache) && stateDistrictDatasetCache.length) {
    return stateDistrictDatasetCache
  }
  try {
    const response = await fetch(env.LOCATION_DISTRICTS_API_URL, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return []
    const json = await response.json()
    const list = Array.isArray(json?.states) ? json.states : []
    if (list.length) stateDistrictDatasetCache = list
    return list
  } catch {
    return []
  }
}

export async function fetchStates(country = 'India') {
  if (country === 'India' && Array.isArray(statesCache) && statesCache.length) {
    return statesCache
  }

  if (country === 'India') {
    const dataset = await fetchStateDistrictDataset()
    if (dataset.length) {
      const list = dataset
        .map(item => (item?.state === 'Delhi (NCT)' ? 'Delhi' : item?.state))
        .filter(Boolean)
      const withLadakh = Array.from(new Set([...list, 'Ladakh'])).sort((a, b) =>
        a.localeCompare(b)
      )
      statesCache = withLadakh
      return withLadakh
    }
  }

  try {
    const response = await fetch(`${env.LOCATION_COUNTRIES_API_URL}/states`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ country }),
    })
    if (!response.ok) return []
    const json = await response.json()
    const list = (json?.data?.states || [])
      .map(item => item?.name)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))
    if (country === 'India' && list.length) statesCache = list
    return list
  } catch {
    return []
  }
}

export async function fetchDistrictsForState(state, country = 'India') {
  const st = String(state || '').trim()
  if (!st) return []

  const cacheKey = `${country}:${st.toLowerCase()}`
  if (districtsCache.has(cacheKey)) return districtsCache.get(cacheKey)

  if (country === 'India') {
    const dataset = await fetchStateDistrictDataset()
    const lowerSt = st.toLowerCase()
    if (lowerSt === 'ladakh') {
      const ladakhDistricts = ['Kargil', 'Leh']
      districtsCache.set(cacheKey, ladakhDistricts)
      return ladakhDistricts
    }
    const matchedState = dataset.find(item => {
      const name = String(item?.state || '').toLowerCase()
      return (
        name === lowerSt ||
        (lowerSt === 'delhi' && name.startsWith('delhi')) ||
        name.replace(/\s*\([^)]*\)/g, '') === lowerSt
      )
    })
    if (matchedState && Array.isArray(matchedState.districts)) {
      const list = Array.from(new Set(matchedState.districts.filter(Boolean))).sort((a, b) =>
        a.localeCompare(b)
      )
      if (list.length) {
        districtsCache.set(cacheKey, list)
        return list
      }
    }
  }

  try {
    const response = await fetch(`${env.LOCATION_COUNTRIES_API_URL}/state/cities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ country, state: st }),
    })
    if (!response.ok) return []
    const json = await response.json()
    const list = Array.isArray(json?.data)
      ? Array.from(new Set(json.data.map(normalizeAscii).filter(Boolean))).sort((a, b) =>
          a.localeCompare(b)
        )
      : []
    if (list.length) districtsCache.set(cacheKey, list)
    return list
  } catch {
    return []
  }
}

export async function searchDistrictsInState(state, query = '', limit = 80) {
  const st = String(state || '').trim()
  if (!st) return []

  const q = String(query || '').trim()
  const baseDistricts = await fetchDistrictsForState(st)
  const matched = rankMatches(baseDistricts, q, limit)

  if (q.length < 2 || matched.length >= 3) return matched

  try {
    const params = new URLSearchParams({
      q: `${q}, ${st}, India`,
      format: 'jsonv2',
      addressdetails: '1',
      limit: String(limit),
    })
    const response = await fetch(`${env.LOCATION_NOMINATIM_API_URL}/search?${params}`, {
      headers: NOMINATIM_HEADERS,
    })
    if (!response.ok) return matched
    const results = await response.json()
    const remote = (Array.isArray(results) ? results : [])
      .map(r => normalizeAscii(r.address?.state_district || r.address?.county))
      .filter(Boolean)
    return rankMatches(Array.from(new Set([...matched, ...remote])), q, limit)
  } catch {
    return matched
  }
}

export async function lookupByPincode(pincode) {
  const pin = String(pincode || '').trim()
  if (!/^\d{6}$/.test(pin)) return []

  try {
    const res = await fetch(`${env.LOCATION_PINCODE_API_URL}/pincode/${pin}`)
    if (!res.ok) return []
    const json = await res.json()
    const entry = Array.isArray(json) ? json[0] : null
    if (!entry || entry.Status !== 'Success' || !Array.isArray(entry.PostOffice)) return []

    const seen = new Set()
    const items = []
    for (const po of entry.PostOffice) {
      const city = po.Block && po.Block !== 'NA' ? po.Block : po.Name
      const district = po.District || ''
      const state = po.State || ''
      const label = [city, district, state].filter(Boolean).join(', ')
      if (!seen.has(label)) {
        seen.add(label)
        items.push({
          label,
          city,
          district,
          state,
          pincode: pin,
          latitude: null,
          longitude: null,
        })
      }
    }
    return items.slice(0, 6)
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

  const q = [rawQuery, district, state, 'India'].filter(Boolean).join(', ').trim()
  if (!q || rawQuery.length < 2) return []

  const results = []
  try {
    const params = new URLSearchParams({
      q,
      format: 'jsonv2',
      addressdetails: '1',
      limit: String(limit),
    })
    const response = await fetch(`${env.LOCATION_NOMINATIM_API_URL}/search?${params}`, {
      headers: NOMINATIM_HEADERS,
    })
    if (response.ok) {
      const data = await response.json()
      for (const item of Array.isArray(data) ? data : []) {
        const addr = item.address || {}
        const city =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.suburb ||
          addr.municipality ||
          item.name ||
          ''
        const dist = addr.state_district || addr.county || district || ''
        const st = addr.state || state || ''
        const pc = addr.postcode || ''
        const label =
          [city, dist && dist !== city ? dist : '', st].filter(Boolean).join(', ') ||
          item.display_name
        results.push({
          label,
          city: city || rawQuery,
          district: dist,
          state: st,
          pincode: pc,
          latitude: Number.isFinite(Number(item.lat)) ? Number(item.lat) : null,
          longitude: Number.isFinite(Number(item.lon)) ? Number(item.lon) : null,
        })
      }
    }
  } catch {
    // ignore upstream lookup errors
  }

  if (results.length < 3 && /^[a-zA-Z\s]{3,}$/.test(rawQuery)) {
    try {
      const poRes = await fetch(
        `${env.LOCATION_PINCODE_API_URL}/postoffice/${encodeURIComponent(rawQuery)}`
      )
      if (poRes.ok) {
        const poJson = await poRes.json()
        const offices = poJson?.[0]?.PostOffice || []
        for (const po of offices) {
          if (state && po.State?.toLowerCase() !== state.toLowerCase()) continue
          const city = po.Name || po.Block
          const dist = po.District || district || ''
          const st = po.State || state || ''
          results.push({
            label: [city, dist, st].filter(Boolean).join(', '),
            city,
            district: dist,
            state: st,
            pincode: po.Pincode || '',
            latitude: null,
            longitude: null,
          })
        }
      }
    } catch {
      // ignore fallback errors
    }
  }

  return results
    .filter((item, idx, arr) => arr.findIndex(x => x.label === item.label) === idx)
    .slice(0, limit)
}

export async function geocodeQuery(query) {
  const q = String(query || '').trim()
  if (!q) return null
  const params = new URLSearchParams({ q, format: 'jsonv2', limit: '1' })
  const response = await fetch(`${env.LOCATION_NOMINATIM_API_URL}/search?${params}`, {
    headers: NOMINATIM_HEADERS,
  })
  if (!response.ok) return null
  const results = await response.json()
  if (!Array.isArray(results) || !results.length) return null
  const latitude = Number(results[0].lat)
  const longitude = Number(results[0].lon)
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null
  return { latitude, longitude, label: results[0].display_name }
}

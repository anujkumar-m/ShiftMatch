export const STATES_LIST = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
]

export const DISTRICTS_BY_STATE = {
  'Andhra Pradesh': ['Anantapur', 'Chittoor', 'East Godavari', 'Guntur', 'Krishna', 'Kurnool', 'Nellore', 'Prakasam', 'Srikakulam', 'Visakhapatnam', 'Vizianagaram', 'West Godavari'],
  Assam: ['Cachar', 'Dibrugarh', 'Guwahati (Kamrup Metro)', 'Jorhat', 'Nagaon', 'Silchar', 'Tinsukia'],
  Bihar: ['Bhagalpur', 'Darbhanga', 'Gaya', 'Muzaffarpur', 'Patna', 'Purnia'],
  Chandigarh: ['Chandigarh'],
  Chhattisgarh: ['Bilaspur', 'Durg', 'Korba', 'Raipur', 'Rajnandgaon'],
  Delhi: ['Central Delhi', 'East Delhi', 'New Delhi', 'North Delhi', 'North West Delhi', 'South Delhi', 'South West Delhi', 'West Delhi'],
  Goa: ['North Goa', 'South Goa'],
  Gujarat: ['Ahmedabad', 'Anand', 'Bhavnagar', 'Gandhinagar', 'Jamnagar', 'Rajkot', 'Surat', 'Vadodara'],
  Haryana: ['Ambala', 'Faridabad', 'Gurugram', 'Hisar', 'Karnal', 'Panipat', 'Rohtak', 'Sonipat'],
  'Himachal Pradesh': ['Kangra', 'Kullu', 'Mandi', 'Shimla', 'Solan'],
  'Jammu and Kashmir': ['Anantnag', 'Baramulla', 'Jammu', 'Srinagar', 'Udhampur'],
  Jharkhand: ['Bokaro', 'Dhanbad', 'East Singhbhum (Jamshedpur)', 'Hazaribagh', 'Ranchi'],
  Karnataka: ['Belagavi', 'Bengaluru Rural', 'Bengaluru Urban', 'Dakshina Kannada (Mangaluru)', 'Dharwad', 'Hubballi', 'Kalaburagi', 'Mysuru', 'Tumakuru', 'Udupi'],
  Kerala: ['Alappuzha', 'Ernakulam (Kochi)', 'Kannur', 'Kollam', 'Kottayam', 'Kozhikode', 'Malappuram', 'Palakkad', 'Thiruvananthapuram', 'Thrissur'],
  'Madhya Pradesh': ['Bhopal', 'Gwalior', 'Indore', 'Jabalpur', 'Rewa', 'Sagar', 'Ujjain'],
  Maharashtra: ['Ahmednagar', 'Amravati', 'Aurangabad (Chhatrapati Sambhajinagar)', 'Kolhapur', 'Mumbai City', 'Mumbai Suburban', 'Nagpur', 'Nashik', 'Palghar', 'Pune', 'Raigad', 'Sangli', 'Satara', 'Solapur', 'Thane'],
  Odisha: ['Balasore', 'Cuttack', 'Khordha (Bhubaneswar)', 'Puri', 'Rourkela (Sundargarh)', 'Sambalpur'],
  Puducherry: ['Karaikal', 'Puducherry'],
  Punjab: ['Amritsar', 'Bathinda', 'Jalandhar', 'Ludhiana', 'Mohali', 'Patiala'],
  Rajasthan: ['Ajmer', 'Alwar', 'Bikaner', 'Jaipur', 'Jodhpur', 'Kota', 'Udaipur'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Erode', 'Kanchipuram', 'Madurai', 'Salem', 'Thanjavur', 'Tiruchirappalli', 'Tirunelveli', 'Vellore'],
  Telangana: ['Hyderabad', 'Karimnagar', 'Khammam', 'Medchal-Malkajgiri', 'Nizamabad', 'Rangareddy', 'Warangal'],
  'Uttar Pradesh': ['Agra', 'Aligarh', 'Ayodhya', 'Bareilly', 'Gautam Buddha Nagar (Noida)', 'Ghaziabad', 'Gorakhpur', 'Jhansi', 'Kanpur Nagar', 'Lucknow', 'Mathura', 'Meerut', 'Moradabad', 'Prayagraj', 'Varanasi'],
  Uttarakhand: ['Dehradun', 'Haridwar', 'Nainital', 'Udham Singh Nagar'],
  'West Bengal': ['Darjeeling', 'Hooghly', 'Howrah', 'Kolkata', 'North 24 Parganas', 'Paschim Bardhaman', 'Siliguri', 'South 24 Parganas'],
}

export function getDistrictsForState(state) {
  const key = Object.keys(DISTRICTS_BY_STATE).find(
    s => s.toLowerCase() === String(state || '').trim().toLowerCase()
  )
  return key ? DISTRICTS_BY_STATE[key] : []
}

export async function searchDistrictsInState(state, query = '', limit = 8) {
  const st = String(state || '').trim()
  if (!st) return []

  const lowerQ = String(query || '').trim().toLowerCase()
  const local = getDistrictsForState(st)
    .filter(d => !lowerQ || d.toLowerCase().includes(lowerQ))
    .slice(0, limit)

  if (lowerQ.length < 2) return local

  try {
    const params = new URLSearchParams({
      q: `${query}, ${st}, India`,
      format: 'jsonv2',
      addressdetails: '1',
      limit: String(limit),
    })
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return local
    const results = await response.json()
    const remote = (Array.isArray(results) ? results : [])
      .map(r => r.address?.state_district || r.address?.county || r.name)
      .filter(Boolean)
    return Array.from(new Set([...local, ...remote])).slice(0, limit)
  } catch {
    return local
  }
}

export async function lookupByPincode(pincode) {
  const pin = String(pincode || '').trim()
  if (!/^\d{6}$/.test(pin)) return []

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`)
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
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: { Accept: 'application/json' },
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
    // ignore network errors
  }

  // Also check India Post office search if Nominatim returned few results
  if (results.length < 3 && /^[a-zA-Z\s]{3,}$/.test(rawQuery)) {
    try {
      const poRes = await fetch(
        `https://api.postalpincode.in/postoffice/${encodeURIComponent(rawQuery)}`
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

export async function suggestLocations(query, limit = 6) {
  return searchScopedLocations({ query, limit })
}

export async function findLocation(query) {
  const params = new URLSearchParams({ q: query, format: 'jsonv2', limit: '1' })
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error('Location lookup is unavailable. Please try again later.')
  const results = await response.json()
  if (!results.length) return null
  const latitude = Number(results[0].lat)
  const longitude = Number(results[0].lon)
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('Location lookup returned an invalid result.')
  }
  return { latitude, longitude, label: results[0].display_name }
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

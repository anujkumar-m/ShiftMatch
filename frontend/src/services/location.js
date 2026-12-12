export async function findLocation(query) {
  const params = new URLSearchParams({ q: query, format: 'jsonv2', limit: '1' })
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('Location lookup is unavailable. Please try again later.')
  const results = await response.json()
  if (!results.length) return null
  const latitude = Number(results[0].lat), longitude = Number(results[0].lon)
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error('Location lookup returned an invalid result.')
  return { latitude, longitude, label: results[0].display_name }
}

export function distanceInKm(start, end) {
  const radians = degrees => degrees * Math.PI / 180
  const latDifference = radians(end.latitude - start.latitude)
  const lonDifference = radians(end.longitude - start.longitude)
  const a = Math.sin(latDifference / 2) ** 2 + Math.cos(radians(start.latitude)) * Math.cos(radians(end.latitude)) * Math.sin(lonDifference / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)))
}

export function getJobCoordinates(job) {
  const { latitude, longitude } = job.coordinates || {}
  if (typeof latitude !== 'number' || typeof longitude !== 'number' || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null
  return { latitude, longitude }
}

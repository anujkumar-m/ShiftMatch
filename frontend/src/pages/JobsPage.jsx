import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { useSearchParams } from 'react-router-dom'
import {
  Bookmark,
  CircleAlert,
  Info,
  LayoutGrid,
  List,
  LocateFixed,
  MapPin,
  Search,
  SearchX,
} from 'lucide-react'
import { JobCard } from '../components/Marketplace'
import CascadingLocationSelector from '../components/CascadingLocationSelector'
import { JobsGridSkeleton, Spinner } from '../components/workspace/Skeleton'
import { getJobs, isExampleMode } from '../services/api'
import { distanceInKm, findLocation, getJobCoordinates } from '../services/location'

const radii = ['5', '10', '25', '50', '100']
const SAVED_KEY = 'shiftmatch:saved-jobs'

const payValue = job => Number(String(job.pay || '').replace(/,/g, '').match(/\d+/)?.[0] || 0)
const postedAge = job => {
  const date = Date.parse(job.postedAt)
  if (!Number.isNaN(date)) return (Date.now() - date) / 3600000
  const relative = String(job.posted || '').match(/(\d+)\s+(hour|day)/i)
  return relative ? Number(relative[1]) * (relative[2].toLowerCase() === 'day' ? 24 : 1) : Infinity
}

function readSavedIds() {
  try {
    const raw = localStorage.getItem(SAVED_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function JobsPage() {
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState('grid')
  const [savedOnly, setSavedOnly] = useState(false)
  const [savedIds, setSavedIds] = useState(readSavedIds)
  const [geoCoords, setGeoCoords] = useState(null)
  const [geoLoading, setGeoLoading] = useState(false)
  const [locState, setLocState] = useState('')
  const [locDistrict, setLocDistrict] = useState('')
  const [locCityPin, setLocCityPin] = useState('')

  const q = params.get('q') || ''
  const location = (params.get('location') || '').trim()
  const radius = radii.includes(params.get('radius')) ? params.get('radius') : '25'
  const category = params.get('category') || ''
  const sort = params.get('sort') || 'newest'
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)

  const { data: jobs = [], error: jobsError, isLoading: jobsLoading } = useSWR('jobs', getJobs)
  const {
    data: centre,
    error: locationError,
    isLoading: locationLoading,
  } = useSWR(
    location ? ['location', location] : null,
    ([, query]) => findLocation(query),
    { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false, dedupingInterval: 60000 }
  )

  const availableCategories = useMemo(() => {
    const set = new Set(jobs.map(j => j.category).filter(Boolean))
    return Array.from(set)
  }, [jobs])

  function toggleSave(jobId) {
    setSavedIds(prev => {
      const next = prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId]
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }

  function update(key, value) {
    const next = new URLSearchParams(params)
    value ? next.set(key, value) : next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  function handleNearMe() {
    if (!navigator.geolocation) return
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      pos => {
        setGeoCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
        setGeoLoading(false)
        update('sort', 'nearest')
      },
      () => {
        setGeoLoading(false)
      },
      { timeout: 8000 }
    )
  }

  const activeCentre = location ? centre : geoCoords

  const matchingJobs = useMemo(
    () =>
      jobs.filter(job => {
        const jobId = job.id || job._id
        if (savedOnly && !savedIds.includes(jobId)) return false
        if (
          q &&
          !`${job.title} ${job.company} ${job.category} ${(job.skills || []).join(' ')}`
            .toLowerCase()
            .includes(q.toLowerCase())
        ) {
          return false
        }
        if (category && job.category !== category) return false
        return true
      }),
    [jobs, q, category, savedOnly, savedIds]
  )

  const filtered = useMemo(() => {
    if (location && !centre) return []
    const results = activeCentre
      ? matchingJobs.flatMap(job => {
          const coordinates = getJobCoordinates(job)
          if (!coordinates) return []
          const distanceKm = distanceInKm(activeCentre, coordinates)
          return distanceKm <= Number(radius) ? [{ ...job, distanceKm }] : []
        })
      : [...matchingJobs]

    if (sort === 'nearest' && activeCentre) results.sort((a, b) => a.distanceKm - b.distanceKm)
    if (sort === 'pay') results.sort((a, b) => payValue(b) - payValue(a))
    if (sort === 'newest') results.sort((a, b) => postedAge(a) - postedAge(b))
    return results
  }, [matchingJobs, location, centre, activeCentre, radius, sort])

  const pageSize = view === 'grid' ? 6 : 6
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visibleJobs = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const loading = jobsLoading || (Boolean(location) && locationLoading) || geoLoading

  return (
    <section className="section jobs-directory-section">
      <div className="container">
        <div className="jd-header">
          <div>
            <div className="eyebrow">COMPLETE JOB DIRECTORY</div>
            <h1>All Jobs ({filtered.length})</h1>
            <p>
              Quickly scan every available opportunity, switch between grid and list views, bookmark
              roles, or filter by location and radius.
            </p>
          </div>
          <div className="jd-header-actions">
            <button
              type="button"
              className={`jd-saved-btn ${savedOnly ? 'active' : ''}`}
              onClick={() => setSavedOnly(!savedOnly)}
              aria-pressed={savedOnly}
            >
              <Bookmark size={15} />
              <span>Saved ({savedIds.length})</span>
            </button>
            <div className="jd-view-toggle" role="group" aria-label="Results view">
              <button
                type="button"
                className={view === 'grid' ? 'active' : ''}
                aria-pressed={view === 'grid'}
                onClick={() => setView('grid')}
              >
                <LayoutGrid size={15} />
                <span>Grid</span>
              </button>
              <button
                type="button"
                className={view === 'list' ? 'active' : ''}
                aria-pressed={view === 'list'}
                onClick={() => setView('list')}
              >
                <List size={15} />
                <span>List</span>
              </button>
            </div>
          </div>
        </div>

        <div className="jd-filter-bar">
          <label className="jd-input-box jd-search-input">
            <Search size={17} />
            <span className="sr-only">Quick filter by title, skill or company</span>
            <input
              value={q}
              onChange={e => update('q', e.target.value)}
              placeholder="Quick filter by title, skill or company"
            />
          </label>

          <CascadingLocationSelector
            compact
            stateValue={locState}
            districtValue={locDistrict}
            cityOrPincodeValue={locCityPin}
            onChange={loc => {
              setLocState(loc.state || '')
              setLocDistrict(loc.district || '')
              setLocCityPin(loc.city || loc.pincode || '')
              if (loc.latitude != null && loc.longitude != null) {
                setGeoCoords({ latitude: loc.latitude, longitude: loc.longitude })
              } else {
                setGeoCoords(null)
              }
              update('location', loc.city || loc.district || loc.state || '')
            }}
          />

          <label className="jd-select-box">
            <span>Radius</span>
            <select
              value={radius}
              onChange={e => update('radius', e.target.value)}
              aria-label="Search radius"
            >
              {radii.map(value => (
                <option key={value} value={value}>
                  Within {value} km
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`jd-near-me-btn ${geoCoords ? 'active' : ''}`}
            onClick={handleNearMe}
            disabled={geoLoading}
          >
            <LocateFixed size={16} />
            <span>{geoLoading ? 'Locating...' : 'Near me'}</span>
          </button>

          <label className="jd-select-box">
            <span>Sort</span>
            <select
              value={sort}
              onChange={e => update('sort', e.target.value)}
              aria-label="Sort jobs"
            >
              <option value="newest">Latest</option>
              <option value="relevant">Relevant</option>
              <option value="nearest" disabled={!activeCentre}>
                Nearest
              </option>
              <option value="pay">Highest pay</option>
            </select>
          </label>
        </div>

        <div className="jd-category-pills" role="tablist" aria-label="Filter by category">
          <button
            type="button"
            className={`jd-pill ${category === '' ? 'active' : ''}`}
            onClick={() => update('category', '')}
          >
            All categories
          </button>
          {availableCategories.map(cat => (
            <button
              key={cat}
              type="button"
              className={`jd-pill ${category === cat ? 'active' : ''}`}
              onClick={() => update('category', category === cat ? '' : cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {jobsError || locationError ? (
          <div className="empty-state">
            <CircleAlert />
            <h3>{jobsError ? 'Unable to load jobs' : 'Unable to find this location'}</h3>
            <p>
              {jobsError
                ? 'Jobs could not be loaded. Please try again later.'
                : 'Location lookup is unavailable. Please try again later.'}
            </p>
          </div>
        ) : loading ? (
          <>
            <Spinner
              label={
                locationLoading || geoLoading
                  ? 'Finding your location and nearby jobs...'
                  : 'Loading opportunities...'
              }
            />
            <JobsGridSkeleton count={6} />
          </>
        ) : location && !centre ? (
          <div className="empty-state">
            <SearchX size={30} />
            <h3>Location not found</h3>
            <p>Try another city, neighbourhood or a more specific location.</p>
          </div>
        ) : filtered.length ? (
          <>
            <div className={view === 'grid' ? 'jobs-grid' : 'jd-list-stack'}>
              {visibleJobs.map(job => {
                const jobId = job.id || job._id
                return (
                  <JobCard
                    key={jobId}
                    job={job}
                    saved={savedIds.includes(jobId)}
                    onToggleSave={toggleSave}
                  />
                )
              })}
            </div>
            {pageCount > 1 && (
              <nav className="pagination" aria-label="Job results pages">
                <button
                  disabled={currentPage === 1}
                  onClick={() => update('page', String(currentPage - 1))}
                >
                  Previous
                </button>
                <span>
                  Page {currentPage} of {pageCount}
                </span>
                <button
                  disabled={currentPage === pageCount}
                  onClick={() => update('page', String(currentPage + 1))}
                >
                  Next
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="empty-state">
            <SearchX size={30} />
            <h3>No opportunities found</h3>
            <p>Try a wider radius, a different keyword or clear your filters.</p>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setSavedOnly(false)
                setGeoCoords(null)
                setParams({})
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

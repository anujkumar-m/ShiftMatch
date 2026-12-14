import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import {
  fetchStates,
  findLocation,
  lookupByPincode,
  searchDistrictsInState,
  searchScopedLocations,
} from '../services/location'

function SuggestionDropdown({ items, onPick, emptyText }) {
  if (!items.length && !emptyText) return null
  return (
    <ul className="loc-ac-menu" role="listbox">
      {!items.length && <li className="loc-ac-status">{emptyText}</li>}
      {items.map(item => (
        <li key={item.key || item.label} role="option">
          <button
            type="button"
            onMouseDown={e => {
              e.preventDefault()
              onPick(item)
            }}
          >
            <MapPin size={14} />
            <span>
              <strong>{item.primary}</strong>
              {item.secondary && <small>{item.secondary}</small>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export default function CascadingLocationSelector({
  stateValue = '',
  districtValue = '',
  cityOrPincodeValue = '',
  onChange,
  compact = false,
}) {
  const [openStep, setOpenStep] = useState(null)
  const [statesList, setStatesList] = useState([])
  const [loadingStates, setLoadingStates] = useState(true)
  const [loadingDistricts, setLoadingDistricts] = useState(false)
  const [loadingCities, setLoadingCities] = useState(false)
  const [districtSuggestions, setDistrictSuggestions] = useState([])
  const [citySuggestions, setCitySuggestions] = useState([])
  const wrapRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    setLoadingStates(true)
    fetchStates()
      .then(list => {
        if (!cancelled) setStatesList(list)
      })
      .finally(() => {
        if (!cancelled) setLoadingStates(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpenStep(null)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const stateMatches = statesList
    .filter(s => s.toLowerCase().includes(String(stateValue || '').trim().toLowerCase()))
    .map(s => ({ key: s, primary: s, value: s }))

  useEffect(() => {
    if (!stateValue.trim()) {
      setDistrictSuggestions([])
      return
    }

    let cancelled = false
    const q = String(districtValue || '').trim()
    setLoadingDistricts(true)
    const timer = setTimeout(async () => {
      try {
        const list = await searchDistrictsInState(stateValue, q, 80)
        if (!cancelled) {
          setDistrictSuggestions(
            list.map(d => ({ key: d, primary: d, secondary: stateValue, value: d }))
          )
        }
      } finally {
        if (!cancelled) setLoadingDistricts(false)
      }
    }, q.length ? 200 : 0)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [stateValue, districtValue])

  useEffect(() => {
    const q = String(cityOrPincodeValue || '').trim()

    // Amazon/Flipkart style: 6-digit pincode works anytime and auto-fills State, District, City
    if (/^\d{6}$/.test(q)) {
      let cancelled = false
      setLoadingCities(true)
      lookupByPincode(q)
        .then(list => {
          if (!cancelled) {
            setCitySuggestions(
              list.map(item => ({
                key: `${item.label}-${item.pincode}`,
                primary: `${item.city} (${item.pincode})`,
                secondary: `${item.district}, ${item.state}`,
                ...item,
              }))
            )
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingCities(false)
        })
      return () => {
        cancelled = true
      }
    }

    if (!stateValue.trim() || !districtValue.trim() || q.length < 2) {
      setCitySuggestions([])
      setLoadingCities(false)
      return
    }

    let cancelled = false
    setLoadingCities(true)
    const timer = setTimeout(async () => {
      try {
        const list = await searchScopedLocations({
          state: stateValue,
          district: districtValue,
          query: q,
          limit: 8,
        })
        if (!cancelled) {
          setCitySuggestions(
            list.map(item => ({
              key: `${item.label}-${item.pincode || ''}`,
              primary: item.city || item.label,
              secondary: [item.pincode ? `Pincode: ${item.pincode}` : '', item.district, item.state]
                .filter(Boolean)
                .join(' · '),
              ...item,
            }))
          )
        }
      } finally {
        if (!cancelled) setLoadingCities(false)
      }
    }, 220)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [stateValue, districtValue, cityOrPincodeValue])

  const hasState = Boolean(stateValue.trim())
  const hasDistrict = Boolean(hasState && districtValue.trim())

  async function pickCityItem(item) {
    setOpenStep(null)
    let latitude = item.latitude ?? null
    let longitude = item.longitude ?? null
    if (latitude == null || longitude == null) {
      try {
        const geo = await findLocation(`${item.city}, ${item.district || districtValue}, ${item.state || stateValue}`)
        if (geo) {
          latitude = geo.latitude
          longitude = geo.longitude
        }
      } catch {
        // ignore geocode fallback failure
      }
    }
    onChange?.({
      state: item.state || stateValue,
      district: item.district || districtValue,
      city: item.city || item.primary,
      pincode: item.pincode || '',
      label: item.label || `${item.city}, ${districtValue}, ${stateValue}`,
      latitude,
      longitude,
    })
  }

  return (
    <div ref={wrapRef} className={compact ? 'loc-cascade-row' : 'loc-cascade-grid'}>
      <div className="loc-ac-wrap">
        <input
          aria-label="1. State"
          value={stateValue}
          placeholder="1. State (all 36 states & UTs)"
          autoComplete="off"
          onFocus={() => {
            setOpenStep('state')
            if (!statesList.length) {
              setLoadingStates(true)
              fetchStates()
                .then(list => setStatesList(list))
                .finally(() => setLoadingStates(false))
            }
          }}
          onChange={e => {
            setOpenStep('state')
            onChange?.({
              state: e.target.value,
              district: '',
              city: '',
              pincode: '',
              label: e.target.value,
              latitude: null,
              longitude: null,
            })
          }}
        />
        {openStep === 'state' && (
          <SuggestionDropdown
            items={stateMatches}
            emptyText={loadingStates ? 'Loading states...' : 'No matching state'}
            onPick={item => {
              setOpenStep('district')
              onChange?.({
                state: item.value,
                district: '',
                city: '',
                pincode: '',
                label: item.value,
                latitude: null,
                longitude: null,
              })
            }}
          />
        )}
      </div>

      <div className="loc-ac-wrap">
        <input
          aria-label="2. District"
          value={districtValue}
          disabled={!hasState}
          placeholder={hasState ? '2. District' : '2. Select state first'}
          autoComplete="off"
          onFocus={() => setOpenStep('district')}
          onChange={e => {
            setOpenStep('district')
            onChange?.({
              state: stateValue,
              district: e.target.value,
              city: '',
              pincode: '',
              label: [e.target.value, stateValue].filter(Boolean).join(', '),
              latitude: null,
              longitude: null,
            })
          }}
        />
        {openStep === 'district' && hasState && (
          <SuggestionDropdown
            items={districtSuggestions}
            emptyText={loadingDistricts ? 'Loading districts...' : 'Type any district name'}
            onPick={item => {
              setOpenStep('city')
              onChange?.({
                state: stateValue,
                district: item.value,
                city: '',
                pincode: '',
                label: `${item.value}, ${stateValue}`,
                latitude: null,
                longitude: null,
              })
            }}
          />
        )}
      </div>

      <div className="loc-ac-wrap">
        <input
          aria-label="3. City or Pincode"
          value={cityOrPincodeValue}
          disabled={!hasDistrict}
          placeholder={hasDistrict ? '3. City or 6-digit pincode' : '3. Select district first'}
          autoComplete="off"
          onFocus={() => setOpenStep('city')}
          onChange={e => {
            setOpenStep('city')
            const val = e.target.value
            const isPin = /^\d{4,6}$/.test(val.trim())
            onChange?.({
              state: stateValue,
              district: districtValue,
              city: isPin ? '' : val,
              pincode: isPin ? val.trim() : '',
              label: [val, districtValue, stateValue].filter(Boolean).join(', '),
              latitude: null,
              longitude: null,
            })
          }}
        />
        {openStep === 'city' && hasDistrict && (
          <SuggestionDropdown
            items={citySuggestions}
            emptyText={loadingCities ? 'Searching cities...' : 'Type city name or 6-digit pincode'}
            onPick={pickCityItem}
          />
        )}
      </div>
    </div>
  )
}

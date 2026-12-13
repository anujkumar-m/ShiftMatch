import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import {
  findLocation,
  getDistrictsForState,
  lookupByPincode,
  searchDistrictsInState,
  searchScopedLocations,
  STATES_LIST,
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
  const [districtSuggestions, setDistrictSuggestions] = useState([])
  const [citySuggestions, setCitySuggestions] = useState([])
  const wrapRef = useRef(null)

  useEffect(() => {
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpenStep(null)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const stateMatches = STATES_LIST.filter(s =>
    s.toLowerCase().includes(String(stateValue || '').trim().toLowerCase())
  ).map(s => ({ key: s, primary: s, value: s }))

  useEffect(() => {
    if (!stateValue.trim()) {
      setDistrictSuggestions([])
      return
    }
    const local = getDistrictsForState(stateValue)
      .filter(d => d.toLowerCase().includes(String(districtValue || '').trim().toLowerCase()))
      .map(d => ({ key: d, primary: d, secondary: stateValue, value: d }))
    setDistrictSuggestions(local)

    const q = String(districtValue || '').trim()
    if (q.length < 2) return

    let cancelled = false
    const timer = setTimeout(async () => {
      const list = await searchDistrictsInState(stateValue, q, 8)
      if (!cancelled) {
        setDistrictSuggestions(
          list.map(d => ({ key: d, primary: d, secondary: stateValue, value: d }))
        )
      }
    }, 220)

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
      lookupByPincode(q).then(list => {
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
      return () => {
        cancelled = true
      }
    }

    if (!stateValue.trim() || !districtValue.trim() || q.length < 2) {
      setCitySuggestions([])
      return
    }

    let cancelled = false
    const timer = setTimeout(async () => {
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
          onFocus={() => setOpenStep('state')}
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
            emptyText="No matching state"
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
            emptyText="Type any district name"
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
            emptyText="Type city name or 6-digit pincode"
            onPick={pickCityItem}
          />
        )}
      </div>
    </div>
  )
}

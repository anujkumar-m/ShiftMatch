import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { suggestLocations } from '../services/location'

export default function LocationAutocomplete({
  value = '',
  onChange,
  onSelect,
  placeholder = 'City, district or state',
  name,
  required = false,
  ariaDescribedBy,
}) {
  const [suggestions, setSuggestions] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    function handleOutside(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  useEffect(() => {
    const q = String(value || '').trim()
    if (q.length < 2) {
      setSuggestions([])
      return
    }

    let cancelled = false
    const timer = setTimeout(async () => {
      setLoading(true)
      const list = await suggestLocations(q, 6)
      if (!cancelled) {
        setSuggestions(list)
        setLoading(false)
      }
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [value])

  function handlePick(item) {
    onChange?.(item.label)
    onSelect?.(item)
    setOpen(false)
  }

  return (
    <div className="loc-ac-wrap" ref={wrapRef}>
      <input
        name={name}
        value={value}
        required={required}
        autoComplete="off"
        placeholder={placeholder}
        aria-describedby={ariaDescribedBy}
        aria-autocomplete="list"
        aria-expanded={open && (suggestions.length > 0 || loading)}
        onFocus={() => {
          if (String(value || '').trim().length >= 2) setOpen(true)
        }}
        onChange={e => {
          onChange?.(e.target.value)
          setOpen(true)
        }}
      />
      {open && (loading || suggestions.length > 0) && (
        <ul className="loc-ac-menu" role="listbox" aria-label="Location suggestions">
          {loading && !suggestions.length && (
            <li className="loc-ac-status">Searching locations...</li>
          )}
          {suggestions.map(item => (
            <li key={item.label} role="option" aria-selected={item.label === value}>
              <button
                type="button"
                onMouseDown={e => {
                  e.preventDefault()
                  handlePick(item)
                }}
              >
                <MapPin size={14} />
                <span>
                  <strong>{item.city || item.label}</strong>
                  {(item.district || item.state) && (
                    <small>
                      {[item.district && item.district !== item.city ? item.district : '', item.state]
                        .filter(Boolean)
                        .join(', ')}
                    </small>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

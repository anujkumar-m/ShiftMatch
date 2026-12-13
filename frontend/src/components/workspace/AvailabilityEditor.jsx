import { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { api, getApiErrorMessage } from '../../services/api'
import AvailabilityCalendar from './AvailabilityCalendar'

const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const shiftOptions = [
  { value: 'Flexible shift', label: 'Flexible' },
  { value: 'Morning shift', label: 'Morning' },
  { value: 'Day shift', label: 'Day' },
  { value: 'Evening shift', label: 'Evening' },
  { value: 'Night shift', label: 'Night' },
]

const newWindow = id => ({ id, start: '09:00', end: '17:00' })

function initialSchedule() {
  return Object.fromEntries(
    dayNames.map((day, index) => [day, { enabled: index < 5, windows: [newWindow(`${day}-1`)] }])
  )
}

function hydrateSchedule(weeklySchedule) {
  const base = initialSchedule()
  if (!weeklySchedule || typeof weeklySchedule !== 'object') return base
  for (const day of dayNames) {
    const entry = weeklySchedule[day]
    if (!entry) continue
    const windows =
      Array.isArray(entry.windows) && entry.windows.length
        ? entry.windows.map((w, idx) => ({
            id: `${day}-${idx + 1}`,
            start: w.start || '09:00',
            end: w.end || '17:00',
          }))
        : [{ id: `${day}-1`, start: entry.from || '09:00', end: entry.to || '17:00' }]
    base[day] = {
      enabled: typeof entry.available === 'boolean' ? entry.available : true,
      windows,
    }
  }
  return base
}

function findConflict(schedule) {
  for (const day of dayNames) {
    if (!schedule[day].enabled) continue
    const ranges = schedule[day].windows
    if (ranges.some(range => !range.start || !range.end || range.start >= range.end)) {
      return `${day}: end time must be later than start time on the same day.`
    }
    const sorted = [...ranges].sort((a, b) => a.start.localeCompare(b.start))
    if (sorted.some((range, index) => index > 0 && range.start < sorted[index - 1].end)) {
      return `${day}: time windows overlap.`
    }
  }
  if (!dayNames.some(day => schedule[day].enabled)) return 'Select at least one available day.'
  return ''
}

export default function AvailabilityEditor() {
  const [schedule, setSchedule] = useState(initialSchedule)
  const [selectedDay, setSelectedDay] = useState('Monday')
  const [view, setView] = useState('weekly')
  const [unavailable, setUnavailable] = useState([])
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
  const [preferredShift, setPreferredShift] = useState('Flexible shift')
  const [immediateJoining, setImmediateJoining] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedMessage, setSavedMessage] = useState('')

  const zoneOptions = useMemo(
    () => [...new Set([timezone, 'UTC', 'Asia/Kolkata', 'Europe/London', 'America/New_York', 'America/Los_Angeles'])],
    [timezone]
  )

  useEffect(() => {
    let active = true
    async function loadAvailability() {
      try {
        const res = await api.get('/api/workers/me')
        if (!active) return
        const avail = res.data?.data?.profile?.availability
        if (avail) {
          if (avail.timezone) setTimezone(avail.timezone)
          if (Array.isArray(avail.unavailableDates)) setUnavailable(avail.unavailableDates)
          if (Array.isArray(avail.shiftPreferences) && avail.shiftPreferences[0]) {
            setPreferredShift(avail.shiftPreferences[0])
          }
          if (typeof avail.isAvailableNow === 'boolean') {
            setImmediateJoining(avail.isAvailableNow)
          }
          if (avail.weeklySchedule) {
            setSchedule(hydrateSchedule(avail.weeklySchedule))
          }
        }
      } catch {
        // Use defaults if profile has not been initialized yet
      } finally {
        if (active) setLoading(false)
      }
    }
    loadAvailability()
    return () => {
      active = false
    }
  }, [])

  function update(day, patch) {
    setSavedMessage('')
    setSchedule(current => ({ ...current, [day]: { ...current[day], ...patch } }))
  }

  function updateWindow(day, id, patch) {
    update(day, {
      windows: schedule[day].windows.map(range => (range.id === id ? { ...range, ...patch } : range)),
    })
  }

  function addWindow(day) {
    update(day, {
      windows: [...schedule[day].windows, { id: `${day}-${crypto.randomUUID()}`, start: '18:00', end: '20:00' }],
    })
  }

  function removeWindow(day, id) {
    update(day, { windows: schedule[day].windows.filter(range => range.id !== id) })
  }

  async function submit(event) {
    event.preventDefault()
    setSavedMessage('')
    const conflict = findConflict(schedule)
    setError(conflict)
    if (conflict) return

    const weeklySchedulePayload = Object.fromEntries(
      dayNames.map(day => [
        day,
        {
          available: schedule[day].enabled,
          from: schedule[day].windows[0]?.start || '09:00',
          to: schedule[day].windows[0]?.end || '17:00',
          windows: schedule[day].windows.map(({ start, end }) => ({ start, end })),
        },
      ])
    )

    setSaving(true)
    try {
      const res = await api.patch('/api/workers/me/availability', {
        isAvailableNow: immediateJoining,
        timezone,
        unavailableDates: unavailable,
        shiftPreferences: [preferredShift],
        weeklySchedule: weeklySchedulePayload,
      })
      const savedAvail = res.data?.data?.profile?.availability
      if (savedAvail?.unavailableDates) setUnavailable(savedAvail.unavailableDates)
      setSavedMessage('Availability saved.')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to save availability.'))
    } finally {
      setSaving(false)
    }
  }

  const shownDays = view === 'weekly' ? dayNames : [selectedDay]

  if (loading) {
    return (
      <div className="ws-panel" role="status">
        Loading your availability...
      </div>
    )
  }

  return (
    <form className="ws-form" onSubmit={submit}>
      <section className="ws-panel ws-form-section">
        <div className="ws-panel-heading">
          <div>
            <h2>Weekly availability</h2>
            <p>Set your recurring weekly availability windows and shift preferences.</p>
          </div>
          <div className="ws-view-toggle" role="group" aria-label="Availability view">
            <button type="button" aria-pressed={view === 'weekly'} onClick={() => setView('weekly')}>
              Weekly
            </button>
            <button type="button" aria-pressed={view === 'daily'} onClick={() => setView('daily')}>
              Daily
            </button>
          </div>
        </div>

        <div className="availability-controls">
          <label className="ws-field">
            Timezone
            <select
              value={timezone}
              onChange={e => {
                setSavedMessage('')
                setTimezone(e.target.value)
              }}
            >
              {zoneOptions.map(zone => (
                <option key={zone}>{zone}</option>
              ))}
            </select>
          </label>
          {view === 'daily' && (
            <label className="ws-field">
              Day
              <select value={selectedDay} onChange={e => setSelectedDay(e.target.value)}>
                {dayNames.map(day => (
                  <option key={day}>{day}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="availability-days">
          {shownDays.map(day => (
            <div className="availability-day" key={day}>
              <label className="availability-day-toggle">
                <input
                  type="checkbox"
                  checked={schedule[day].enabled}
                  onChange={e => update(day, { enabled: e.target.checked })}
                />
                <strong>{day}</strong>
              </label>
              {schedule[day].enabled ? (
                <div className="availability-windows">
                  {schedule[day].windows.map((range, index) => (
                    <div className="availability-window" key={range.id}>
                      <label>
                        <span className="sr-only">
                          {day} window {index + 1} start
                        </span>
                        <input
                          type="time"
                          value={range.start}
                          onChange={e => updateWindow(day, range.id, { start: e.target.value })}
                        />
                      </label>
                      <span>to</span>
                      <label>
                        <span className="sr-only">
                          {day} window {index + 1} end
                        </span>
                        <input
                          type="time"
                          value={range.end}
                          onChange={e => updateWindow(day, range.id, { end: e.target.value })}
                        />
                      </label>
                      <button
                        type="button"
                        className="ws-icon-button"
                        disabled={schedule[day].windows.length === 1}
                        onClick={() => removeWindow(day, range.id)}
                        aria-label={`Remove ${day} window ${index + 1}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  <button type="button" className="availability-add" onClick={() => addWindow(day)}>
                    <Plus size={14} /> Add time window
                  </button>
                </div>
              ) : (
                <span className="availability-off">Unavailable</span>
              )}
            </div>
          ))}
        </div>

        <div className="availability-preferences">
          <label className="ws-field">
            Preferred shift
            <select
              value={preferredShift}
              onChange={e => {
                setSavedMessage('')
                setPreferredShift(e.target.value)
              }}
            >
              {shiftOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label className="ws-check">
            <input
              type="checkbox"
              checked={immediateJoining}
              onChange={e => {
                setSavedMessage('')
                setImmediateJoining(e.target.checked)
              }}
            />{' '}
            Available for immediate joining
          </label>
        </div>
      </section>

      <AvailabilityCalendar
        unavailable={unavailable}
        onChange={dates => {
          setSavedMessage('')
          setUnavailable(dates)
        }}
      />

      {error && (
        <p className="ws-form-error" role="alert">
          {error}
        </p>
      )}
      <div className="ws-form-actions">
        <button className="button primary" type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save availability'}
        </button>
        {savedMessage && <span role="status">{savedMessage}</span>}
      </div>
    </form>
  )
}

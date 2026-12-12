import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import AvailabilityCalendar from './AvailabilityCalendar'

const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const newWindow = id => ({ id, start: '09:00', end: '17:00' })
function initialSchedule() { return Object.fromEntries(dayNames.map((day, index) => [day, { enabled: index < 5, windows: [newWindow(`${day}-1`)] }])) }
function findConflict(schedule) {
  for (const day of dayNames) {
    if (!schedule[day].enabled) continue
    const ranges = schedule[day].windows
    if (ranges.some(range => !range.start || !range.end || range.start >= range.end)) return `${day}: end time must be later than start time on the same day.`
    const sorted = [...ranges].sort((a, b) => a.start.localeCompare(b.start))
    if (sorted.some((range, index) => index > 0 && range.start < sorted[index - 1].end)) return `${day}: time windows overlap.`
  }
  if (!dayNames.some(day => schedule[day].enabled)) return 'Select at least one available day.'
  return ''
}
export default function AvailabilityEditor({ onUnavailable }) {
  const [schedule, setSchedule] = useState(initialSchedule), [selectedDay, setSelectedDay] = useState('Monday'), [view, setView] = useState('weekly')
  const [unavailable, setUnavailable] = useState([]), [error, setError] = useState(''), [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
  const zoneOptions = useMemo(() => [...new Set([timezone, 'UTC', 'Asia/Kolkata', 'Europe/London', 'America/New_York', 'America/Los_Angeles'])], [timezone])
  function update(day, patch) { setSchedule(current => ({ ...current, [day]: { ...current[day], ...patch } })) }
  function updateWindow(day, id, patch) { update(day, { windows: schedule[day].windows.map(range => range.id === id ? { ...range, ...patch } : range) }) }
  function addWindow(day) { update(day, { windows: [...schedule[day].windows, { id: `${day}-${crypto.randomUUID()}`, start: '18:00', end: '20:00' }] }) }
  function removeWindow(day, id) { update(day, { windows: schedule[day].windows.filter(range => range.id !== id) }) }
  function submit(event) { event.preventDefault(); const conflict = findConflict(schedule); setError(conflict); if (!conflict) onUnavailable() }
  const shownDays = view === 'weekly' ? dayNames : [selectedDay]
  return <form className="ws-form" onSubmit={submit}><section className="ws-panel ws-form-section"><div className="ws-panel-heading"><div><h2>Weekly availability</h2><p>Set recurring windows. Changes in this preview are not saved.</p></div><div className="ws-view-toggle" role="group" aria-label="Availability view"><button type="button" aria-pressed={view === 'weekly'} onClick={() => setView('weekly')}>Weekly</button><button type="button" aria-pressed={view === 'daily'} onClick={() => setView('daily')}>Daily</button></div></div><div className="availability-controls"><label className="ws-field">Timezone<select value={timezone} onChange={e => setTimezone(e.target.value)}>{zoneOptions.map(zone => <option key={zone}>{zone}</option>)}</select></label>{view === 'daily' && <label className="ws-field">Day<select value={selectedDay} onChange={e => setSelectedDay(e.target.value)}>{dayNames.map(day => <option key={day}>{day}</option>)}</select></label>}</div><div className="availability-days">{shownDays.map(day => <div className="availability-day" key={day}><label className="availability-day-toggle"><input type="checkbox" checked={schedule[day].enabled} onChange={e => update(day, { enabled: e.target.checked })}/><strong>{day}</strong></label>{schedule[day].enabled ? <div className="availability-windows">{schedule[day].windows.map((range, index) => <div className="availability-window" key={range.id}><label><span className="sr-only">{day} window {index + 1} start</span><input type="time" value={range.start} onChange={e => updateWindow(day, range.id, { start:e.target.value })}/></label><span>to</span><label><span className="sr-only">{day} window {index + 1} end</span><input type="time" value={range.end} onChange={e => updateWindow(day, range.id, { end:e.target.value })}/></label><button type="button" className="ws-icon-button" disabled={schedule[day].windows.length === 1} onClick={() => removeWindow(day, range.id)} aria-label={`Remove ${day} window ${index + 1}`}><Trash2 size={16}/></button></div>)}<button type="button" className="availability-add" onClick={() => addWindow(day)}><Plus size={14}/> Add time window</button></div> : <span className="availability-off">Unavailable</span>}</div>)}</div><div className="availability-preferences"><label className="ws-field">Preferred shift<select><option>Flexible</option><option>Morning</option><option>Day</option><option>Evening</option><option>Night</option></select></label><label className="ws-check"><input type="checkbox"/> Available for immediate joining</label></div></section><AvailabilityCalendar unavailable={unavailable} onChange={setUnavailable}/>{error && <p className="ws-form-error" role="alert">{error}</p>}<div className="ws-form-actions"><button className="button primary">Save availability</button><span>Preview only. Nothing is saved.</span></div></form>
}

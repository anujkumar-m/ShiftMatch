import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const weekdays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const keyForDate = (year, month, day) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
export default function AvailabilityCalendar({ unavailable, onChange }) {
  const [month, setMonth] = useState(() => { const date = new Date(); return new Date(date.getFullYear(), date.getMonth(), 1) })
  const year = month.getFullYear(), monthIndex = month.getMonth(), offset = (month.getDay() + 6) % 7, days = new Date(year, monthIndex + 1, 0).getDate()
  function shift(delta) { setMonth(new Date(year, monthIndex + delta, 1)) }
  return <section className="ws-panel ws-calendar"><div className="ws-panel-heading"><div><h2>Unavailable dates</h2><p>Select dates you are not available. Changes are preview-only.</p></div><div className="ws-calendar-nav"><button type="button" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={18}/></button><strong>{month.toLocaleDateString(undefined, { month:'long', year:'numeric' })}</strong><button type="button" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={18}/></button></div></div><div className="ws-calendar-grid">{weekdays.map(day => <span key={day} className="ws-calendar-weekday">{day}</span>)}{Array.from({length:offset}, (_,index) => <span key={`blank-${index}`}/>)}{Array.from({length:days}, (_,index) => { const day = index + 1, key = keyForDate(year,monthIndex,day), selected = unavailable.includes(key); return <button type="button" key={key} aria-label={`${month.toLocaleDateString(undefined, {month:'long'})} ${day}, ${year}`} aria-pressed={selected} onClick={() => onChange(selected ? unavailable.filter(value => value !== key) : [...unavailable,key])}>{day}</button> })}</div><p className="ws-calendar-note">{unavailable.length ? `${unavailable.length} date${unavailable.length === 1 ? '' : 's'} selected as unavailable` : 'No unavailable dates selected'}</p></section>
}

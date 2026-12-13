import { useState } from 'react'
import { Bookmark, Flag, Building2, Navigation } from 'lucide-react'
import { api } from '../services/api'
import { getJobCoordinates } from '../services/location'
import { Dialog } from './workspace/Dialogs'

export default function JobDetailExtras({ job }) {
  const [dialog, setDialog] = useState('')
  const [saved, setSaved] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const coordinates = getJobCoordinates(job)

  async function handleSave() {
    setSaveMessage('')
    try {
      await api.post(`/api/jobs/${encodeURIComponent(job.id)}/bookmark`)
      setSaved(true)
      setSaveMessage('Saved to your bookmarks.')
    } catch (err) {
      if (err?.response?.status === 409) {
        setSaved(true)
        setSaveMessage('Already in your saved jobs.')
      } else {
        setSaveMessage(err?.response?.data?.message || 'Unable to save job.')
      }
    }
  }
  const details = [['Vacancies', job.vacancies], ['Experience', job.experience], ['Education', job.education], ['Duration', job.duration], ['Application deadline', job.deadline], ['Accommodation', job.accommodation], ['Meals', job.meals]]
  return <><h2>Additional details</h2><div className="job-extra-grid">{details.map(([label, value]) => <div key={label}><small>{label}</small><strong>{value == null || value === '' ? 'Not specified' : String(value)}</strong></div>)}</div>{job.responsibilities && <><h2>Responsibilities</h2><p>{Array.isArray(job.responsibilities) ? job.responsibilities.join(' · ') : job.responsibilities}</p></>}<div className="job-extra-actions"><button type="button" className="button secondary" onClick={handleSave}><Bookmark size={15} fill={saved ? 'currentColor' : 'none'}/> {saved ? 'Saved' : 'Save job'}</button><button className="button secondary" onClick={() => setDialog('report')}><Flag size={15}/> Report job</button><button className="button secondary" onClick={() => setDialog('employer')}><Building2 size={15}/> Employer profile</button>{coordinates && <a className="button secondary" href={`https://www.openstreetmap.org/directions?to=${coordinates.latitude}%2C${coordinates.longitude}`} target="_blank" rel="noreferrer"><Navigation size={15}/> Directions</a>}</div>{dialog === 'report' && <Dialog title="Report this job" onClose={() => setDialog('')}><p>Reports require a connected account service. This form is a preview; nothing will be sent.</p><form className="ws-action-form" onSubmit={event => {event.preventDefault(); setDialog('unavailable')}}><label className="ws-field">Reason<select><option>Misleading information</option><option>Unsafe working conditions</option><option>Suspected fake listing</option><option>Other</option></select></label><label className="ws-field">Details<textarea rows="3" placeholder="Describe your concern" required/></label><button className="button primary">Submit report</button></form></Dialog>}{dialog === 'employer' && <Dialog title="Employer profile" onClose={() => setDialog('')}><p>Employer profiles are not available until the backend is connected.</p><button type="button" className="button secondary" onClick={() => setDialog('')}>Close</button></Dialog>}{dialog === 'unavailable' && <Dialog title="Report not sent" onClose={() => setDialog('')}><p>Connect the backend and sign in to submit a report. No information was sent.</p><button type="button" className="button secondary" onClick={() => setDialog('')}>Close</button></Dialog>}</>
}

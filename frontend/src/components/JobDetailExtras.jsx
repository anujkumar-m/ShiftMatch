import { useEffect, useState } from 'react'
import { Bookmark, Flag, Building2, Navigation } from 'lucide-react'
import { api, getApiErrorMessage } from '../services/api'
import { getJobCoordinates } from '../services/location'
import { Dialog } from './workspace/Dialogs'

export default function JobDetailExtras({ job }) {
  const [dialog, setDialog] = useState('')
  const [saved, setSaved] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  const [reportReason, setReportReason] = useState('Misleading information')
  const [reportDetails, setReportDetails] = useState('')
  const [reportBusy, setReportBusy] = useState(false)
  const [reportError, setReportError] = useState('')
  const [reportSubmitted, setReportSubmitted] = useState(false)

  const [employerData, setEmployerData] = useState(
    typeof job.employerProfile === 'object' ? job.employerProfile : null
  )
  const [employerLoading, setEmployerLoading] = useState(false)
  const [employerError, setEmployerError] = useState('')

  const coordinates = getJobCoordinates(job)
  const employerProfileId =
    job.employerProfile?.id ||
    job.employerProfile?._id ||
    (typeof job.employerProfile === 'string' ? job.employerProfile : null)

  useEffect(() => {
    if (dialog !== 'employer' || !employerProfileId) return
    let active = true
    setEmployerLoading(true)
    setEmployerError('')
    api
      .get(`/api/employers/${encodeURIComponent(employerProfileId)}`)
      .then(res => {
        if (!active) return
        const profile = res.data?.data?.profile || res.data?.data
        if (profile) setEmployerData(profile)
      })
      .catch(err => {
        if (!active) return
        setEmployerError(getApiErrorMessage(err, 'Unable to load employer details.'))
      })
      .finally(() => {
        if (active) setEmployerLoading(false)
      })
    return () => {
      active = false
    }
  }, [dialog, employerProfileId])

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
        setSaveMessage(getApiErrorMessage(err, 'Unable to save job.'))
      }
    }
  }

  async function handleReportSubmit(event) {
    event.preventDefault()
    setReportError('')
    setReportBusy(true)
    try {
      await api.post('/api/reports', {
        targetType: 'job',
        targetId: job.id,
        reason: reportReason,
        description: reportDetails.trim(),
      })
      setReportSubmitted(true)
      setReportDetails('')
    } catch (err) {
      setReportError(getApiErrorMessage(err, 'Please sign in to submit a report.'))
    } finally {
      setReportBusy(false)
    }
  }

  function openReportDialog() {
    setReportError('')
    setReportSubmitted(false)
    setDialog('report')
  }

  const details = [
    ['Vacancies', job.vacancies],
    ['Experience', job.experience],
    ['Education', job.education],
    ['Duration', job.duration],
    ['Application deadline', job.deadline],
    ['Accommodation', job.accommodation],
    ['Meals', job.meals],
  ]

  return (
    <>
      <h2>Additional details</h2>
      <div className="job-extra-grid">
        {details.map(([label, value]) => (
          <div key={label}>
            <small>{label}</small>
            <strong>{value == null || value === '' ? 'Not specified' : String(value)}</strong>
          </div>
        ))}
      </div>
      {job.responsibilities && (
        <>
          <h2>Responsibilities</h2>
          <p>{Array.isArray(job.responsibilities) ? job.responsibilities.join(' · ') : job.responsibilities}</p>
        </>
      )}
      <div className="job-extra-actions">
        <button type="button" className="button secondary" onClick={handleSave}>
          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save job'}
        </button>
        <button type="button" className="button secondary" onClick={openReportDialog}>
          <Flag size={15} /> Report job
        </button>
        <button type="button" className="button secondary" onClick={() => setDialog('employer')}>
          <Building2 size={15} /> Employer profile
        </button>
        {coordinates && (
          <a
            className="button secondary"
            href={`https://www.openstreetmap.org/directions?to=${coordinates.latitude}%2C${coordinates.longitude}`}
            target="_blank"
            rel="noreferrer"
          >
            <Navigation size={15} /> Directions
          </a>
        )}
      </div>
      {saveMessage && (
        <p className="ws-calendar-note" role="status">
          {saveMessage}
        </p>
      )}

      {dialog === 'report' && (
        <Dialog title="Report this job" onClose={() => setDialog('')}>
          {reportSubmitted ? (
            <>
              <p>Report submitted. Our moderation team will review this listing.</p>
              <button type="button" className="button primary" onClick={() => setDialog('')}>
                Close
              </button>
            </>
          ) : (
            <form className="ws-action-form" onSubmit={handleReportSubmit}>
              <label className="ws-field">
                Reason
                <select value={reportReason} onChange={e => setReportReason(e.target.value)}>
                  <option value="Misleading information">Misleading information</option>
                  <option value="Unsafe working conditions">Unsafe working conditions</option>
                  <option value="Suspected fake listing">Suspected fake listing</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="ws-field">
                Details
                <textarea
                  rows="3"
                  placeholder="Describe your concern"
                  value={reportDetails}
                  onChange={e => setReportDetails(e.target.value)}
                  required
                />
              </label>
              {reportError && (
                <p className="ws-form-error" role="alert">
                  {reportError}
                </p>
              )}
              <div className="ws-form-actions">
                <button type="button" className="button secondary" onClick={() => setDialog('')}>
                  Cancel
                </button>
                <button className="button primary" type="submit" disabled={reportBusy}>
                  {reportBusy ? 'Submitting...' : 'Submit report'}
                </button>
              </div>
            </form>
          )}
        </Dialog>
      )}

      {dialog === 'employer' && (
        <Dialog title={employerData?.employerName || job.company || 'Employer profile'} onClose={() => setDialog('')}>
          {employerLoading && !employerData ? (
            <p>Loading employer profile...</p>
          ) : employerData ? (
            <div className="ws-detail-list">
              <div>
                <span>Employer</span>
                <strong>{employerData.employerName || job.company}</strong>
              </div>
              {employerData.employerType && (
                <div>
                  <span>Type</span>
                  <strong>{employerData.employerType}</strong>
                </div>
              )}
              {employerData.businessCategory && (
                <div>
                  <span>Category</span>
                  <strong>{employerData.businessCategory}</strong>
                </div>
              )}
              {employerData.verificationStatus && (
                <div>
                  <span>Verification</span>
                  <strong>{employerData.verificationStatus}</strong>
                </div>
              )}
              {employerData.location?.label && (
                <div>
                  <span>Location</span>
                  <strong>{employerData.location.label}</strong>
                </div>
              )}
              {employerData.website && (
                <div>
                  <span>Website</span>
                  <strong>{employerData.website}</strong>
                </div>
              )}
            </div>
          ) : (
            <p>{employerError || 'No public employer details available.'}</p>
          )}
          {employerData?.description && <p>{employerData.description}</p>}
          <button type="button" className="button secondary" onClick={() => setDialog('')}>
            Close
          </button>
        </Dialog>
      )}
    </>
  )
}

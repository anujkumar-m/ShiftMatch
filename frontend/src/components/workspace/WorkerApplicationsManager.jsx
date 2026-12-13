import { useState } from 'react'
import useSWR from 'swr'
import { CalendarClock, Eye, Undo2 } from 'lucide-react'
import { api, getApiErrorMessage } from '../../services/api'
import { Dialog } from './Dialogs'
import { TableSkeleton } from './Skeleton'
import { EmptyCard, Status } from './Widgets'

const unwrap = res => res.data?.data || res.data || {}

export default function WorkerApplicationsManager() {
  const [selectedApp, setSelectedApp] = useState(null)
  const [message, setMessage] = useState('')

  const { data: applications = [], isLoading: appsLoading, mutate } = useSWR(
    'worker-my-applications',
    async () => (await api.get('/api/workers/me/applications').then(unwrap)).applications || [],
    { shouldRetryOnError: false }
  )

  const { data: interviews = [] } = useSWR(
    'worker-my-interviews',
    async () => (await api.get('/api/workers/me/interviews').then(unwrap)).interviews || [],
    { shouldRetryOnError: false }
  )

  const interviewByAppId = new Map(
    interviews.map(item => [String(item.application), item])
  )

  async function handleWithdraw(appId) {
    setMessage('')
    try {
      await api.patch(`/api/applications/${encodeURIComponent(appId)}/withdraw`)
      setMessage('Application withdrawn.')
      mutate()
    } catch (err) {
      setMessage(getApiErrorMessage(err, 'Unable to withdraw application.'))
    }
  }

  if (appsLoading) return <TableSkeleton rows={4} cols={5} />

  const selectedInterview = selectedApp
    ? interviewByAppId.get(String(selectedApp.id)) || null
    : null

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>My Applications ({applications.length})</h2>
          <p>Track your application status and view scheduled interview details.</p>
        </div>
      </div>

      {message && (
        <p className="form-message" role="status">
          {message}
        </p>
      )}

      {!applications.length ? (
        <EmptyCard
          title="No applications yet"
          text="Apply for opportunities from Find Jobs to track them here."
        />
      ) : (
        <div className="ws-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Opportunity</th>
                <th>Location</th>
                <th>Applied</th>
                <th>Status</th>
                <th>Interview</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map(app => {
                const interview = interviewByAppId.get(String(app.id))
                const canWithdraw = ['pending', 'reviewed', 'shortlisted', 'interview_scheduled'].includes(
                  app.status
                )
                return (
                  <tr key={app.id}>
                    <td>
                      <strong>{app.job?.title || 'Job application'}</strong>
                    </td>
                    <td>{app.job?.location?.label || '—'}</td>
                    <td>{app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : '—'}</td>
                    <td>
                      <Status value={app.status} />
                    </td>
                    <td>
                      {interview ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#2563eb', fontWeight: 600 }}>
                          <CalendarClock size={14} />
                          {new Date(interview.scheduledAt).toLocaleString()}
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '12px' }}>—</span>
                      )}
                    </td>
                    <td>
                      <div className="ws-row-actions">
                        <button type="button" onClick={() => setSelectedApp(app)}>
                          <Eye size={14} /> View
                        </button>
                        {canWithdraw && (
                          <button type="button" onClick={() => handleWithdraw(app.id)}>
                            <Undo2 size={14} /> Withdraw
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedApp && (
        <Dialog
          title={selectedApp.job?.title || 'Application Details'}
          onClose={() => setSelectedApp(null)}
        >
          <div className="eyebrow">APPLICATION DETAILS</div>
          <div className="ws-detail-list">
            <div>
              <span>Opportunity</span>
              <strong>{selectedApp.job?.title || '—'}</strong>
            </div>
            <div>
              <span>Location</span>
              <strong>{selectedApp.job?.location?.label || '—'}</strong>
            </div>
            <div>
              <span>Status</span>
              <Status value={selectedApp.status} />
            </div>
            <div>
              <span>Applied on</span>
              <strong>
                {selectedApp.appliedAt ? new Date(selectedApp.appliedAt).toLocaleString() : '—'}
              </strong>
            </div>
            {selectedApp.applicationMessage && (
              <div>
                <span>Your message</span>
                <strong>{selectedApp.applicationMessage}</strong>
              </div>
            )}
          </div>

          {selectedInterview && (
            <>
              <div className="eyebrow" style={{ marginTop: '18px' }}>
                SCHEDULED INTERVIEW
              </div>
              <div className="ws-detail-list">
                <div>
                  <span>Date &amp; time</span>
                  <strong>{new Date(selectedInterview.scheduledAt).toLocaleString()}</strong>
                </div>
                <div>
                  <span>Mode</span>
                  <strong>{selectedInterview.mode?.replace('_', ' ')}</strong>
                </div>
                <div>
                  <span>Location / Meeting link</span>
                  <strong>
                    {String(selectedInterview.locationOrMeetingLink || '').startsWith('http') ? (
                      <a
                        href={selectedInterview.locationOrMeetingLink}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: '#2563eb', textDecoration: 'underline' }}
                      >
                        {selectedInterview.locationOrMeetingLink}
                      </a>
                    ) : (
                      selectedInterview.locationOrMeetingLink
                    )}
                  </strong>
                </div>
                <div>
                  <span>Interview status</span>
                  <Status value={selectedInterview.status} />
                </div>
                {selectedInterview.notes && (
                  <div>
                    <span>Employer notes</span>
                    <strong>{selectedInterview.notes}</strong>
                  </div>
                )}
              </div>
            </>
          )}

          <button type="button" className="button secondary" onClick={() => setSelectedApp(null)}>
            Close
          </button>
        </Dialog>
      )}
    </div>
  )
}

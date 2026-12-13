import { useState } from 'react'
import useSWR from 'swr'
import { Link } from 'react-router-dom'
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  PlusCircle,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { api, getApiErrorMessage } from '../../services/api'
import { Dialog } from './Dialogs'
import { TableSkeleton } from './Skeleton'
import { EmptyCard, Status } from './Widgets'

const unwrap = res => res.data?.data || res.data || {}

export function EmployerJobsManager() {
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const { data: jobs = [], isLoading, mutate } = useSWR(
    'emp-my-jobs',
    async () => (await api.get('/api/jobs/employer/my-jobs').then(unwrap)).jobs || [],
    { shouldRetryOnError: false }
  )

  async function handleStatusChange(jobId, status) {
    setMessage('')
    try {
      await api.patch(`/api/jobs/${encodeURIComponent(jobId)}/status`, { status })
      setMessage(`Job status updated to ${status}.`)
      mutate()
    } catch (err) {
      setMessage(getApiErrorMessage(err, 'Unable to update job status.'))
    }
  }

  async function handleDelete(jobId) {
    setMessage('')
    try {
      await api.delete(`/api/jobs/${encodeURIComponent(jobId)}`)
      setMessage('Job removed.')
      mutate()
    } catch (err) {
      setMessage(err?.response?.data?.message || 'Unable to delete job.')
    }
  }

  async function handleEditSubmit(e) {
    e.preventDefault()
    if (!editing) return
    setSaving(true)
    setMessage('')
    const fd = new FormData(e.currentTarget)
    try {
      await api.put(`/api/jobs/${encodeURIComponent(editing.id)}`, {
        title: String(fd.get('title') || ''),
        openings: Number(fd.get('openings') || 1),
        paymentAmount: Number(fd.get('paymentAmount') || 0),
        description: String(fd.get('description') || ''),
      })
      setEditing(null)
      setMessage('Job updated successfully.')
      mutate()
    } catch (err) {
      setMessage(getApiErrorMessage(err, 'Unable to update job.'))
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={6} />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Manage Jobs ({jobs.length})</h2>
          <p>Edit details, update hiring status, or close listings.</p>
        </div>
        <Link className="button primary" to="/workspace/employer/post-a-job">
          <PlusCircle size={16} /> Post a Job
        </Link>
      </div>

      {message && <p className="form-message" role="status">{message}</p>}

      {!jobs.length ? (
        <EmptyCard title="No jobs posted yet" text="Create your first job listing to start hiring." />
      ) : (
        <div className="ws-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Job title</th>
                <th>Category</th>
                <th>Openings</th>
                <th>Pay</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map(job => (
                <tr key={job.id}>
                  <td><strong>{job.title}</strong></td>
                  <td>{job.category?.name || '—'}</td>
                  <td>{job.openings}</td>
                  <td>{job.currency || 'INR'} {job.paymentAmount} / {job.paymentType}</td>
                  <td>
                    <select
                      aria-label={`Status for ${job.title}`}
                      value={job.status}
                      onChange={e => handleStatusChange(job.id, e.target.value)}
                      style={{ border: '1px solid #dce4ed', borderRadius: '6px', padding: '5px 8px', fontSize: '12px' }}
                    >
                      <option value="active">active</option>
                      <option value="paused">paused</option>
                      <option value="filled">filled</option>
                      <option value="closed">closed</option>
                      <option value="draft">draft</option>
                    </select>
                  </td>
                  <td>
                    <div className="ws-row-actions">
                      <button type="button" onClick={() => setEditing(job)}>
                        <Edit3 size={14} /> Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(job.id)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Dialog title={`Edit: ${editing.title}`} onClose={() => setEditing(null)}>
          <form className="ws-action-form" onSubmit={handleEditSubmit}>
            <label className="ws-field">
              <span>Job title</span>
              <input name="title" defaultValue={editing.title} required minLength={3} />
            </label>
            <label className="ws-field">
              <span>Openings</span>
              <input name="openings" type="number" min="1" defaultValue={editing.openings} required />
            </label>
            <label className="ws-field">
              <span>Payment amount ({editing.currency || 'INR'})</span>
              <input name="paymentAmount" type="number" min="0" defaultValue={editing.paymentAmount} required />
            </label>
            <label className="ws-field">
              <span>Description</span>
              <textarea name="description" rows="4" defaultValue={editing.description} required minLength={10} />
            </label>
            <button className="button primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export function EmployerApplicationsManager({ shortlistedOnly = false }) {
  const [interviewTarget, setInterviewTarget] = useState(null)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const { data: applications = [], isLoading, mutate } = useSWR(
    'emp-applications',
    async () => (await api.get('/api/employers/me/applications').then(unwrap)).applications || [],
    { shouldRetryOnError: false }
  )

  const visible = shortlistedOnly
    ? applications.filter(a => ['shortlisted', 'interview_scheduled', 'accepted'].includes(a.status))
    : applications

  async function updateStatus(appId, status) {
    setMessage('')
    try {
      await api.patch(`/api/applications/${encodeURIComponent(appId)}/status`, { status })
      setMessage(`Application marked as ${status}.`)
      mutate()
    } catch (err) {
      setMessage(err?.response?.data?.message || 'Unable to update application status.')
    }
  }

  async function submitInterview(e) {
    e.preventDefault()
    if (!interviewTarget) return
    setSaving(true)
    setMessage('')
    const fd = new FormData(e.currentTarget)
    try {
      await api.post(`/api/applications/${encodeURIComponent(interviewTarget.id)}/interviews`, {
        scheduledAt: new Date(String(fd.get('scheduledAt'))).toISOString(),
        mode: String(fd.get('mode') || 'in_person'),
        locationOrMeetingLink: String(fd.get('locationOrMeetingLink') || ''),
        notes: String(fd.get('notes') || ''),
      })
      setInterviewTarget(null)
      setMessage('Interview scheduled successfully.')
      mutate()
    } catch (err) {
      setMessage(err?.response?.data?.message || 'Unable to schedule interview.')
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={5} />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>{shortlistedOnly ? 'Shortlisted Candidates' : 'Applicants'} ({visible.length})</h2>
          <p>Review candidates, update statuses, or schedule interviews.</p>
        </div>
      </div>

      {message && <p className="form-message" role="status">{message}</p>}

      {!visible.length ? (
        <EmptyCard title="No applications yet" text="Applications from workers will appear here." />
      ) : (
        <div className="ws-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Opportunity</th>
                <th>Applied</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(app => (
                <tr key={app.id}>
                  <td><strong>{app.worker?.fullName || app.worker?.email || 'Worker'}</strong></td>
                  <td>{app.job?.title || '—'}</td>
                  <td>{app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : '—'}</td>
                  <td><Status value={app.status} /></td>
                  <td>
                    <div className="ws-row-actions">
                      {app.status === 'pending' && (
                        <button type="button" onClick={() => updateStatus(app.id, 'shortlisted')}>
                          <UserCheck size={14} /> Shortlist
                        </button>
                      )}
                      {['pending', 'reviewed', 'shortlisted'].includes(app.status) && (
                        <button type="button" onClick={() => setInterviewTarget(app)}>
                          <CalendarClock size={14} /> Interview
                        </button>
                      )}
                      {['pending', 'reviewed', 'shortlisted', 'interview_scheduled'].includes(app.status) && (
                        <>
                          <button type="button" onClick={() => updateStatus(app.id, 'accepted')}>
                            <CheckCircle2 size={14} /> Accept
                          </button>
                          <button type="button" onClick={() => updateStatus(app.id, 'rejected')}>
                            <XCircle size={14} /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {interviewTarget && (
        <Dialog title="Schedule Interview" onClose={() => setInterviewTarget(null)}>
          <form className="ws-action-form" onSubmit={submitInterview}>
            <label className="ws-field">
              <span>Date &amp; time</span>
              <input name="scheduledAt" type="datetime-local" required />
            </label>
            <label className="ws-field">
              <span>Mode</span>
              <select name="mode" defaultValue="in_person">
                <option value="in_person">In person</option>
                <option value="phone">Phone</option>
                <option value="video">Video</option>
              </select>
            </label>
            <label className="ws-field">
              <span>Location or meeting link</span>
              <input name="locationOrMeetingLink" required placeholder="Address, phone, or video URL" />
            </label>
            <label className="ws-field">
              <span>Notes</span>
              <textarea name="notes" rows="2" placeholder="Optional instructions" />
            </label>
            <button className="button primary" type="submit" disabled={saving}>
              {saving ? 'Scheduling...' : 'Schedule interview'}
            </button>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export function EmployerInterviewsManager() {
  const [message, setMessage] = useState('')
  const { data: interviews = [], isLoading, mutate } = useSWR(
    'emp-interviews',
    async () => (await api.get('/api/employers/me/interviews').then(unwrap)).interviews || [],
    { shouldRetryOnError: false }
  )

  async function updateInterviewStatus(id, status) {
    setMessage('')
    try {
      await api.patch(`/api/interviews/${encodeURIComponent(id)}`, { status })
      setMessage(`Interview marked as ${status}.`)
      mutate()
    } catch (err) {
      setMessage(err?.response?.data?.message || 'Unable to update interview.')
    }
  }

  if (isLoading) return <TableSkeleton rows={3} cols={6} />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Interviews ({interviews.length})</h2>
          <p>Manage scheduled candidate interviews.</p>
        </div>
      </div>
      {message && <p className="form-message" role="status">{message}</p>}
      {!interviews.length ? (
        <EmptyCard title="No interviews scheduled" text="Schedule interviews from the Applicants tab." />
      ) : (
        <div className="ws-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Opportunity</th>
                <th>Scheduled</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {interviews.map(item => (
                <tr key={item.id}>
                  <td>{item.worker?.fullName || 'Worker'}</td>
                  <td>{item.job?.title || '—'}</td>
                  <td>{item.scheduledAt ? new Date(item.scheduledAt).toLocaleString() : '—'}</td>
                  <td>{item.mode}</td>
                  <td><Status value={item.status} /></td>
                  <td>
                    <div className="ws-row-actions">
                      {item.status === 'scheduled' && (
                        <>
                          <button type="button" onClick={() => updateInterviewStatus(item.id, 'completed')}>
                            Complete
                          </button>
                          <button type="button" onClick={() => updateInterviewStatus(item.id, 'cancelled')}>
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function EmployerPaymentsManager() {
  const [message, setMessage] = useState('')
  const { data: payments = [], isLoading, mutate } = useSWR(
    'emp-payments',
    async () => (await api.get('/api/employers/me/payments').then(unwrap)).payments || [],
    { shouldRetryOnError: false }
  )

  async function updatePaymentStatus(id, status) {
    setMessage('')
    try {
      await api.patch(`/api/payments/${encodeURIComponent(id)}/status`, { status })
      setMessage(`Payment status updated to ${status}.`)
      mutate()
    } catch (err) {
      setMessage(err?.response?.data?.message || 'Unable to update payment status.')
    }
  }

  if (isLoading) return <TableSkeleton rows={3} cols={4} />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Payment Records ({payments.length})</h2>
          <p>Track and update recorded payouts (tracking only; no escrow).</p>
        </div>
      </div>
      {message && <p className="form-message" role="status">{message}</p>}
      {!payments.length ? (
        <EmptyCard title="No payment records" text="Payment records for active engagements will appear here." />
      ) : (
        <div className="ws-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Amount</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id}>
                  <td><strong>{p.currency || 'INR'} {p.amount}</strong></td>
                  <td>{p.paymentMethod}</td>
                  <td>{p.referenceNumber || '—'}</td>
                  <td>
                    <select
                      aria-label={`Payment status for ${p.id}`}
                      value={p.status}
                      onChange={e => updatePaymentStatus(p.id, e.target.value)}
                      style={{ border: '1px solid #dce4ed', borderRadius: '6px', padding: '5px 8px', fontSize: '12px' }}
                    >
                      <option value="pending">pending</option>
                      <option value="paid">paid</option>
                      <option value="partially_paid">partially_paid</option>
                      <option value="failed">failed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

import { useState } from 'react'
import useSWR from 'swr'
import { CheckCheck, CheckCircle2, Clock, Plus, Star, Trash2 } from 'lucide-react'
import { api, getApiErrorMessage } from '../../services/api'
import { Dialog } from './Dialogs'
import { TableSkeleton } from './Skeleton'
import { EmptyCard, Status } from './Widgets'

const unwrap = res => res.data?.data || res.data || {}

export function NotificationsManager() {
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const { data: notifications = [], isLoading, mutate } = useSWR(
    'my-notifications',
    async () => {
      const data = await api.get('/api/notifications').then(unwrap)
      return data.notifications || []
    },
    { shouldRetryOnError: false }
  )

  async function markRead(id) {
    setError('')
    setBusyId(id)
    try {
      await api.patch(`/api/notifications/${encodeURIComponent(id)}/read`)
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update notification.'))
    } finally {
      setBusyId('')
    }
  }

  async function markAllRead() {
    setError('')
    setBusyId('all')
    try {
      await api.patch('/api/notifications/read-all')
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to mark notifications as read.'))
    } finally {
      setBusyId('')
    }
  }

  async function remove(id) {
    setError('')
    setBusyId(id)
    try {
      await api.delete(`/api/notifications/${encodeURIComponent(id)}`)
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete notification.'))
    } finally {
      setBusyId('')
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={4} />
  if (!notifications.length) {
    return <EmptyCard title="No notifications" text="You are all caught up." />
  }

  const unreadCount = notifications.filter(n => !n.isRead).length

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Notifications ({notifications.length})</h2>
          <p>{unreadCount} unread notifications</p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            className="button secondary"
            disabled={busyId === 'all'}
            onClick={markAllRead}
          >
            <CheckCheck size={15} /> Mark all as read
          </button>
        )}
      </div>
      {error && (
        <p className="ws-form-error" role="alert">
          {error}
        </p>
      )}
      <div className="ws-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Message</th>
              <th>Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {notifications.map(n => (
              <tr key={n.id}>
                <td>
                  <strong>{n.title}</strong>
                </td>
                <td>{n.message}</td>
                <td>{n.createdAt ? new Date(n.createdAt).toLocaleDateString() : '—'}</td>
                <td>
                  <Status value={n.isRead ? 'Read' : 'Unread'} />
                </td>
                <td>
                  <div className="ws-row-actions">
                    {!n.isRead && (
                      <button
                        type="button"
                        disabled={busyId === n.id}
                        onClick={() => markRead(n.id)}
                      >
                        <CheckCircle2 size={14} /> Mark read
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === n.id}
                      onClick={() => remove(n.id)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function WorkerShiftsManager({ mode = 'shifts' }) {
  const [busyId, setBusyId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const { data: shifts = [], isLoading: loadingShifts, mutate: mutateShifts } = useSWR(
    'worker-shifts-live',
    async () => (await api.get('/api/workers/me/shifts').then(unwrap)).shifts || [],
    { shouldRetryOnError: false }
  )

  const { data: attendance = [], isLoading: loadingAttendance, mutate: mutateAttendance } = useSWR(
    'worker-attendance-live',
    async () => (await api.get('/api/workers/me/attendance').then(unwrap)).attendance || [],
    { shouldRetryOnError: false }
  )

  async function checkIn(shiftId) {
    setError('')
    setMessage('')
    setBusyId(shiftId)
    try {
      await api.post(`/api/shifts/${encodeURIComponent(shiftId)}/check-in`, {})
      setMessage('Checked in successfully.')
      await Promise.all([mutateShifts(), mutateAttendance()])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to check in.'))
    } finally {
      setBusyId('')
    }
  }

  async function checkOut(shiftId) {
    setError('')
    setMessage('')
    setBusyId(shiftId)
    try {
      await api.post(`/api/shifts/${encodeURIComponent(shiftId)}/check-out`, {})
      setMessage('Checked out and attendance recorded.')
      await Promise.all([mutateShifts(), mutateAttendance()])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to check out.'))
    } finally {
      setBusyId('')
    }
  }

  if (loadingShifts || loadingAttendance) return <TableSkeleton rows={4} cols={5} />

  const attendanceByShift = new Map(attendance.map(a => [String(a.shift), a]))

  if (mode === 'attendance') {
    return (
      <div className="ws-panel">
        <div className="ws-panel-heading">
          <div>
            <h2>Attendance ({attendance.length})</h2>
            <p>Check in and check out of your scheduled shifts.</p>
          </div>
        </div>
        {error && (
          <p className="ws-form-error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="ws-calendar-note" role="status">
            {message}
          </p>
        )}
        {shifts.length > 0 && (
          <div className="ws-table-scroll" style={{ marginBottom: '20px' }}>
            <table>
              <thead>
                <tr>
                  <th>Shift date</th>
                  <th>Window</th>
                  <th>Hours</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shifts.map(s => {
                  const att = attendanceByShift.get(String(s.id))
                  return (
                    <tr key={s.id}>
                      <td>{s.shiftDate ? new Date(s.shiftDate).toLocaleDateString() : '—'}</td>
                      <td>
                        {s.startTime} – {s.endTime}
                      </td>
                      <td>{att?.recordedHours != null ? `${att.recordedHours}h` : `${s.expectedHours}h`}</td>
                      <td>{att?.checkInTime ? new Date(att.checkInTime).toLocaleTimeString() : '—'}</td>
                      <td>{att?.checkOutTime ? new Date(att.checkOutTime).toLocaleTimeString() : '—'}</td>
                      <td>
                        <Status value={att?.status || s.status} />
                      </td>
                      <td>
                        <div className="ws-row-actions">
                          {!att?.checkInTime && s.status !== 'cancelled' && (
                            <button
                              type="button"
                              disabled={busyId === s.id}
                              onClick={() => checkIn(s.id)}
                            >
                              <Clock size={14} /> Check in
                            </button>
                          )}
                          {att?.checkInTime && !att?.checkOutTime && (
                            <button
                              type="button"
                              disabled={busyId === s.id}
                              onClick={() => checkOut(s.id)}
                            >
                              <CheckCircle2 size={14} /> Check out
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
        {!shifts.length && !attendance.length && (
          <EmptyCard title="No attendance records" text="Scheduled shifts and attendance logs will appear here." />
        )}
      </div>
    )
  }

  if (!shifts.length) {
    return <EmptyCard title="No upcoming shifts" text="Shifts scheduled by your employers will appear here." />
  }

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Upcoming Shifts ({shifts.length})</h2>
          <p>View your scheduled shifts and check in when your shift starts.</p>
        </div>
      </div>
      {error && (
        <p className="ws-form-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="ws-calendar-note" role="status">
          {message}
        </p>
      )}
      <div className="ws-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Expected hours</th>
              <th>Notes</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shifts.map(s => {
              const att = attendanceByShift.get(String(s.id))
              return (
                <tr key={s.id}>
                  <td>{s.shiftDate ? new Date(s.shiftDate).toLocaleDateString() : '—'}</td>
                  <td>
                    {s.startTime} – {s.endTime}
                  </td>
                  <td>{s.expectedHours}h</td>
                  <td>{s.notes || '—'}</td>
                  <td>
                    <Status value={s.status} />
                  </td>
                  <td>
                    <div className="ws-row-actions">
                      {!att?.checkInTime && s.status !== 'cancelled' && (
                        <button type="button" disabled={busyId === s.id} onClick={() => checkIn(s.id)}>
                          <Clock size={14} /> Check in
                        </button>
                      )}
                      {att?.checkInTime && !att?.checkOutTime && (
                        <button type="button" disabled={busyId === s.id} onClick={() => checkOut(s.id)}>
                          <CheckCircle2 size={14} /> Check out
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
    </div>
  )
}

export function WorkerReviewsManager() {
  const [modalOpen, setModalOpen] = useState(false)
  const [engagementId, setEngagementId] = useState('')
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const { data: reviews = [], isLoading, mutate } = useSWR(
    'worker-reviews-live',
    async () => (await api.get('/api/workers/me/reviews').then(unwrap)).reviews || [],
    { shouldRetryOnError: false }
  )

  const { data: engagements = [] } = useSWR(
    'worker-engagements-live',
    async () => (await api.get('/api/workers/me/engagements').then(unwrap)).engagements || [],
    { shouldRetryOnError: false }
  )

  const completedEngagements = engagements.filter(e => e.status === 'completed')

  async function submitReview(e) {
    e.preventDefault()
    if (!engagementId) return
    setError('')
    setSaving(true)
    try {
      await api.post(`/api/engagements/${encodeURIComponent(engagementId)}/reviews`, {
        rating: Number(rating),
        comment: comment.trim(),
      })
      setModalOpen(false)
      setComment('')
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to submit review.'))
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) return <TableSkeleton rows={3} cols={4} />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Reviews ({reviews.length})</h2>
          <p>Feedback received and reviews for completed engagements.</p>
        </div>
        {completedEngagements.length > 0 && (
          <button
            type="button"
            className="button primary"
            onClick={() => {
              setEngagementId(completedEngagements[0].id)
              setError('')
              setModalOpen(true)
            }}
          >
            <Star size={15} /> Write review
          </button>
        )}
      </div>

      {!reviews.length ? (
        <EmptyCard title="No reviews yet" text="Reviews from completed engagements will appear here." />
      ) : (
        <div className="ws-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Rating</th>
                <th>Comment</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map(r => (
                <tr key={r.id}>
                  <td>{r.rating} / 5</td>
                  <td>{r.comment || '—'}</td>
                  <td>
                    <Status value={r.status} />
                  </td>
                  <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <Dialog title="Write review" onClose={() => setModalOpen(false)}>
          <form className="ws-action-form" onSubmit={submitReview}>
            <label className="ws-field">
              Completed engagement
              <select value={engagementId} onChange={e => setEngagementId(e.target.value)} required>
                {completedEngagements.map(eng => (
                  <option key={eng.id} value={eng.id}>
                    {eng.jobTitle} ({eng.employerName})
                  </option>
                ))}
              </select>
            </label>
            <label className="ws-field">
              Rating
              <select value={rating} onChange={e => setRating(Number(e.target.value))}>
                <option value={5}>5 — Excellent</option>
                <option value={4}>4 — Good</option>
                <option value={3}>3 — Fair</option>
                <option value={2}>2 — Poor</option>
                <option value={1}>1 — Very poor</option>
              </select>
            </label>
            <label className="ws-field">
              Feedback
              <textarea
                rows="3"
                required
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder="Share your experience"
              />
            </label>
            {error && (
              <p className="ws-form-error" role="alert">
                {error}
              </p>
            )}
            <div className="ws-form-actions">
              <button type="button" className="button secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="button primary" disabled={saving}>
                {saving ? 'Submitting...' : 'Submit review'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export function EmployerShiftsManager() {
  const [modalMode, setModalMode] = useState('') // 'create' | 'edit' | ''
  const [editingShift, setEditingShift] = useState(null)
  const [engagementId, setEngagementId] = useState('')
  const [shiftDate, setShiftDate] = useState('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('17:00')
  const [breakDuration, setBreakDuration] = useState(30)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const { data: shifts = [], isLoading, mutate } = useSWR(
    'employer-shifts-live',
    async () => (await api.get('/api/employers/me/shifts').then(unwrap)).shifts || [],
    { shouldRetryOnError: false }
  )

  const { data: engagements = [] } = useSWR(
    'employer-engagements-live',
    async () => (await api.get('/api/employers/me/engagements').then(unwrap)).engagements || [],
    { shouldRetryOnError: false }
  )

  const activeEngagements = engagements.filter(e => ['upcoming', 'active'].includes(e.status))

  function openCreate() {
    setError('')
    setEditingShift(null)
    setEngagementId(activeEngagements[0]?.id || '')
    setShiftDate('')
    setStartTime('09:00')
    setEndTime('17:00')
    setBreakDuration(30)
    setNotes('')
    setModalMode('create')
  }

  function openEdit(shift) {
    setError('')
    setEditingShift(shift)
    setShiftDate(shift.shiftDate ? String(shift.shiftDate).slice(0, 10) : '')
    setStartTime(shift.startTime || '09:00')
    setEndTime(shift.endTime || '17:00')
    setBreakDuration(shift.breakDuration ?? 0)
    setNotes(shift.notes || '')
    setModalMode('edit')
  }

  async function saveShift(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = {
        shiftDate,
        startTime,
        endTime,
        breakDuration: Number(breakDuration) || 0,
        notes: notes.trim(),
      }
      if (modalMode === 'create') {
        await api.post(`/api/engagements/${encodeURIComponent(engagementId)}/shifts`, payload)
      } else if (editingShift) {
        await api.put(`/api/shifts/${encodeURIComponent(editingShift.id)}`, payload)
      }
      setModalMode('')
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to save shift.'))
    } finally {
      setSaving(false)
    }
  }

  async function deleteShift(id) {
    setError('')
    try {
      await api.delete(`/api/shifts/${encodeURIComponent(id)}`)
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete shift.'))
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={5} />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Shift Management ({shifts.length})</h2>
          <p>Schedule, edit, and manage worker shifts.</p>
        </div>
        {activeEngagements.length > 0 && (
          <button type="button" className="button primary" onClick={openCreate}>
            <Plus size={15} /> Schedule shift
          </button>
        )}
      </div>
      {error && !modalMode && (
        <p className="ws-form-error" role="alert">
          {error}
        </p>
      )}
      {!shifts.length ? (
        <EmptyCard
          title="No shifts scheduled"
          text={
            activeEngagements.length
              ? 'Click "Schedule shift" to assign a shift to an active engagement.'
              : 'Select an applicant first to create an engagement before scheduling shifts.'
          }
        />
      ) : (
        <div className="ws-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Expected hours</th>
                <th>Break</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shifts.map(s => (
                <tr key={s.id}>
                  <td>{s.shiftDate ? new Date(s.shiftDate).toLocaleDateString() : '—'}</td>
                  <td>
                    {s.startTime} – {s.endTime}
                  </td>
                  <td>{s.expectedHours}h</td>
                  <td>{s.breakDuration ?? 0}m</td>
                  <td>
                    <Status value={s.status} />
                  </td>
                  <td>
                    <div className="ws-row-actions">
                      <button type="button" onClick={() => openEdit(s)}>
                        Edit
                      </button>
                      {s.status === 'scheduled' && (
                        <button type="button" onClick={() => deleteShift(s.id)}>
                          <Trash2 size={14} /> Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalMode && (
        <Dialog title={modalMode === 'create' ? 'Schedule shift' : 'Edit shift'} onClose={() => setModalMode('')}>
          <form className="ws-action-form" onSubmit={saveShift}>
            {modalMode === 'create' && (
              <label className="ws-field">
                Engagement
                <select value={engagementId} onChange={e => setEngagementId(e.target.value)} required>
                  {activeEngagements.map(eng => (
                    <option key={eng.id} value={eng.id}>
                      {eng.jobTitle} — {eng.workerName}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="ws-field">
              Shift date
              <input type="date" value={shiftDate} onChange={e => setShiftDate(e.target.value)} required />
            </label>
            <div className="ws-form-grid">
              <label className="ws-field">
                Start time
                <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} required />
              </label>
              <label className="ws-field">
                End time
                <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} required />
              </label>
            </div>
            <label className="ws-field">
              Break duration (minutes)
              <input
                type="number"
                min="0"
                max="240"
                value={breakDuration}
                onChange={e => setBreakDuration(e.target.value)}
              />
            </label>
            <label className="ws-field">
              Notes
              <textarea rows="2" value={notes} onChange={e => setNotes(e.target.value)} />
            </label>
            {error && (
              <p className="ws-form-error" role="alert">
                {error}
              </p>
            )}
            <div className="ws-form-actions">
              <button type="button" className="button secondary" onClick={() => setModalMode('')}>
                Cancel
              </button>
              <button type="submit" className="button primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save shift'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

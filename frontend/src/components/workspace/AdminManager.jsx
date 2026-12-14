import { useState } from 'react'
import useSWR from 'swr'
import { CheckCircle2, Edit3, Eye, FileText, Plus, ShieldAlert, XCircle } from 'lucide-react'
import { api, getApiErrorMessage } from '../../services/api'
import { Dialog } from './Dialogs'
import { TableSkeleton } from './Skeleton'
import { EmptyCard, Status } from './Widgets'

const unwrap = res => res.data?.data || res.data || {}

export function AdminUsersManager() {
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const { data: users = [], isLoading, mutate } = useSWR(
    'admin-users-live',
    async () => (await api.get('/api/admin/users').then(unwrap)).users || [],
    { shouldRetryOnError: false }
  )

  async function setStatus(userId, accountStatus) {
    setError('')
    setBusyId(userId)
    try {
      await api.patch(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
        accountStatus,
        reason: `Status updated to ${accountStatus} by administrator`,
      })
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update user status.'))
    } finally {
      setBusyId('')
    }
  }

  if (isLoading) return <TableSkeleton rows={5} cols={5} />
  if (!users.length) return <EmptyCard title="No users" text="Registered users will appear here." />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>User Management ({users.length})</h2>
          <p>Manage platform accounts and account statuses.</p>
        </div>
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
              <th>Name</th>
              <th>Email</th>
              <th>Roles</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>
                  <strong>{u.fullName}</strong>
                </td>
                <td>{u.email}</td>
                <td>{(u.roles || []).join(', ')}</td>
                <td>
                  <Status value={u.accountStatus} />
                </td>
                <td>
                  <div className="ws-row-actions">
                    {u.accountStatus !== 'active' && (
                      <button type="button" disabled={busyId === u.id} onClick={() => setStatus(u.id, 'active')}>
                        <CheckCircle2 size={14} /> Activate
                      </button>
                    )}
                    {u.accountStatus !== 'suspended' && !(u.roles || []).includes('admin') && (
                      <button type="button" disabled={busyId === u.id} onClick={() => setStatus(u.id, 'suspended')}>
                        <ShieldAlert size={14} /> Suspend
                      </button>
                    )}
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

export function AdminVerificationsManager() {
  const [viewingItem, setViewingItem] = useState(null)
  const [decisionTarget, setDecisionTarget] = useState(null) // { item, mode: 'approve' | 'reject' }
  const [comments, setComments] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const apiBase = import.meta.env.VITE_API_BASE_URL || ''

  const { data: verifications = [], isLoading, mutate } = useSWR(
    'admin-verifications-live',
    async () => (await api.get('/api/admin/verifications').then(unwrap)).verifications || [],
    { shouldRetryOnError: false }
  )

  async function submitDecision(e) {
    e.preventDefault()
    if (!decisionTarget) return
    setError('')
    setSaving(true)
    try {
      const { item, mode } = decisionTarget
      await api.patch(`/api/admin/verifications/${encodeURIComponent(item.id)}/${mode}`, {
        reviewComments: comments.trim() || (mode === 'approve' ? 'Approved by administrator' : 'Rejected by administrator'),
      })
      setDecisionTarget(null)
      setComments('')
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update verification request.'))
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={5} />
  if (!verifications.length) {
    return <EmptyCard title="No verification requests" text="TrustShield verification requests will appear here." />
  }

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Verification Requests ({verifications.length})</h2>
          <p>Review TrustShield submissions and approve or reject requests.</p>
        </div>
      </div>
      <div className="ws-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Employer</th>
              <th>Level</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {verifications.map(v => (
              <tr key={v.id}>
                <td>
                  <strong>
                    {v.submissionDetails?.businessName ||
                      v.employerDetails?.employerName ||
                      v.submissionDetails?.contactName ||
                      v.applicantUser?.fullName ||
                      'Applicant'}
                  </strong>
                </td>
                <td>{v.submissionDetails?.registrationOrIdType || v.verificationType}</td>
                <td>{v.submittedAt ? new Date(v.submittedAt).toLocaleDateString() : '—'}</td>
                <td>
                  <Status value={v.status} />
                </td>
                <td>
                  <div className="ws-row-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setError('')
                        setComments('')
                        setViewingItem(v)
                      }}
                    >
                      <Eye size={14} /> View
                    </button>
                    {['pending', 'under_review', 'resubmission_required'].includes(v.status) && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setError('')
                            setComments('')
                            setDecisionTarget({ item: v, mode: 'approve' })
                          }}
                        >
                          <CheckCircle2 size={14} /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setError('')
                            setComments('')
                            setDecisionTarget({ item: v, mode: 'reject' })
                          }}
                        >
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

      {viewingItem && (
        <Dialog title="Verification request details" onClose={() => setViewingItem(null)}>
          <div className="eyebrow">TRUSTSHIELD SUBMISSION</div>
          <div className="ws-detail-list" style={{ marginTop: '10px', marginBottom: '14px' }}>
            <div>
              <span>Business / Employer</span>
              <strong>
                {viewingItem.submissionDetails?.businessName ||
                  viewingItem.employerDetails?.employerName ||
                  'Not provided'}
              </strong>
            </div>
            <div>
              <span>Status</span>
              <strong>
                <Status value={viewingItem.status} />
              </strong>
            </div>
            <div>
              <span>Authorized contact</span>
              <strong>
                {viewingItem.submissionDetails?.contactName || viewingItem.applicantUser?.fullName || '—'}
              </strong>
            </div>
            <div>
              <span>Phone</span>
              <strong>
                {viewingItem.submissionDetails?.contactPhone || viewingItem.applicantUser?.phone || '—'}
              </strong>
            </div>
            <div>
              <span>Email</span>
              <strong>
                {viewingItem.submissionDetails?.contactEmail || viewingItem.applicantUser?.email || '—'}
              </strong>
            </div>
            <div>
              <span>Document / ID type</span>
              <strong>{viewingItem.submissionDetails?.registrationOrIdType || viewingItem.verificationType}</strong>
            </div>
            <div>
              <span>Document / ID number</span>
              <strong>{viewingItem.submissionDetails?.registrationOrIdNumber || '—'}</strong>
            </div>
            <div>
              <span>Address</span>
              <strong>{viewingItem.submissionDetails?.address || '—'}</strong>
            </div>
            {viewingItem.submissionDetails?.additionalNotes && (
              <div>
                <span>Additional notes</span>
                <strong>{viewingItem.submissionDetails.additionalNotes}</strong>
              </div>
            )}
            <div>
              <span>Submitted at</span>
              <strong>{viewingItem.submittedAt ? new Date(viewingItem.submittedAt).toLocaleString() : '—'}</strong>
            </div>
            {viewingItem.reviewComments && (
              <div>
                <span>Review comments</span>
                <strong>{viewingItem.reviewComments}</strong>
              </div>
            )}
          </div>

          {Array.isArray(viewingItem.submittedDocuments) && viewingItem.submittedDocuments.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <strong style={{ display: 'block', fontSize: '13px', marginBottom: '8px' }}>
                Uploaded documents
              </strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {viewingItem.submittedDocuments.map(doc => (
                  <a
                    key={doc.id}
                    href={`${apiBase}${doc.accessUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="button secondary"
                    style={{ justifyContent: 'flex-start', padding: '8px 12px', fontSize: '13px' }}
                  >
                    <FileText size={15} /> {doc.title || doc.originalName || 'View document'}
                  </a>
                ))}
              </div>
            </div>
          )}

          {['pending', 'under_review', 'resubmission_required'].includes(viewingItem.status) && (
            <label className="ws-field" style={{ marginBottom: '12px' }}>
              Review comments
              <textarea
                rows="3"
                value={comments}
                onChange={e => setComments(e.target.value)}
                placeholder="Add reviewer notes (required if rejecting)"
              />
            </label>
          )}

          {error && (
            <p className="ws-form-error" role="alert">
              {error}
            </p>
          )}

          <div className="ws-form-actions">
            <button type="button" className="button secondary" onClick={() => setViewingItem(null)}>
              Close
            </button>
            {['pending', 'under_review', 'resubmission_required'].includes(viewingItem.status) && (
              <>
                <button
                  type="button"
                  className="button secondary"
                  disabled={saving}
                  onClick={async () => {
                    if (!comments.trim()) {
                      setError('Please enter review comments before rejecting.')
                      return
                    }
                    setError('')
                    setSaving(true)
                    try {
                      await api.patch(`/api/admin/verifications/${encodeURIComponent(viewingItem.id)}/reject`, {
                        reviewComments: comments.trim(),
                      })
                      setViewingItem(null)
                      setComments('')
                      await mutate()
                    } catch (err) {
                      setError(getApiErrorMessage(err, 'Unable to reject verification request.'))
                    } finally {
                      setSaving(false)
                    }
                  }}
                >
                  <XCircle size={14} /> {saving ? 'Saving...' : 'Reject'}
                </button>
                <button
                  type="button"
                  className="button primary"
                  disabled={saving}
                  onClick={async () => {
                    setError('')
                    setSaving(true)
                    try {
                      await api.patch(`/api/admin/verifications/${encodeURIComponent(viewingItem.id)}/approve`, {
                        reviewComments: comments.trim() || 'Approved by administrator',
                      })
                      setViewingItem(null)
                      setComments('')
                      await mutate()
                    } catch (err) {
                      setError(getApiErrorMessage(err, 'Unable to approve verification request.'))
                    } finally {
                      setSaving(false)
                    }
                  }}
                >
                  <CheckCircle2 size={14} /> {saving ? 'Saving...' : 'Approve'}
                </button>
              </>
            )}
          </div>
        </Dialog>
      )}

      {decisionTarget && (
        <Dialog
          title={decisionTarget.mode === 'approve' ? 'Approve verification' : 'Reject verification'}
          onClose={() => setDecisionTarget(null)}
        >
          {decisionTarget.item?.submissionDetails && (
            <div className="ws-detail-list" style={{ marginBottom: '12px' }}>
              {decisionTarget.item.submissionDetails.contactName && (
                <div>
                  <span>Contact</span>
                  <strong>
                    {decisionTarget.item.submissionDetails.contactName} (
                    {decisionTarget.item.submissionDetails.contactPhone || decisionTarget.item.submissionDetails.contactEmail})
                  </strong>
                </div>
              )}
              {decisionTarget.item.submissionDetails.businessName && (
                <div>
                  <span>Business</span>
                  <strong>{decisionTarget.item.submissionDetails.businessName}</strong>
                </div>
              )}
              {decisionTarget.item.submissionDetails.registrationOrIdType && (
                <div>
                  <span>Document / ID</span>
                  <strong>
                    {decisionTarget.item.submissionDetails.registrationOrIdType} —{' '}
                    {decisionTarget.item.submissionDetails.registrationOrIdNumber}
                  </strong>
                </div>
              )}
              {decisionTarget.item.submissionDetails.address && (
                <div>
                  <span>Address</span>
                  <strong>{decisionTarget.item.submissionDetails.address}</strong>
                </div>
              )}
              {decisionTarget.item.submissionDetails.additionalNotes && (
                <div>
                  <span>Notes</span>
                  <strong>{decisionTarget.item.submissionDetails.additionalNotes}</strong>
                </div>
              )}
            </div>
          )}
          <form className="ws-action-form" onSubmit={submitDecision}>
            <label className="ws-field">
              Review comments
              <textarea
                rows="3"
                value={comments}
                onChange={e => setComments(e.target.value)}
                placeholder="Add reviewer notes"
                required={decisionTarget.mode === 'reject'}
              />
            </label>
            {error && (
              <p className="ws-form-error" role="alert">
                {error}
              </p>
            )}
            <div className="ws-form-actions">
              <button type="button" className="button secondary" onClick={() => setDecisionTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="button primary" disabled={saving}>
                {saving ? 'Saving...' : decisionTarget.mode === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export function AdminJobsManager() {
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const { data: jobs = [], isLoading, mutate } = useSWR(
    'admin-jobs-live',
    async () => (await api.get('/api/admin/jobs').then(unwrap)).jobs || [],
    { shouldRetryOnError: false }
  )

  async function moderate(jobId, moderationStatus, status) {
    setError('')
    setBusyId(jobId)
    try {
      await api.patch(`/api/admin/jobs/${encodeURIComponent(jobId)}/moderate`, {
        moderationStatus,
        ...(status ? { status } : {}),
        reason: `Moderated as ${moderationStatus}`,
      })
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to moderate job.'))
    } finally {
      setBusyId('')
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={5} />
  if (!jobs.length) return <EmptyCard title="No jobs" text="Marketplace jobs will appear here." />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Job Management ({jobs.length})</h2>
          <p>Review, approve, flag, or reject job listings.</p>
        </div>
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
              <th>Employer</th>
              <th>Status</th>
              <th>Moderation</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map(j => (
              <tr key={j.id}>
                <td>
                  <strong>{j.title}</strong>
                </td>
                <td>{j.employerProfile?.employerName || 'Employer'}</td>
                <td>
                  <Status value={j.status} />
                </td>
                <td>
                  <Status value={j.moderationStatus || 'pending'} />
                </td>
                <td>
                  <div className="ws-row-actions">
                    {j.moderationStatus !== 'approved' && (
                      <button type="button" disabled={busyId === j.id} onClick={() => moderate(j.id, 'approved')}>
                        <CheckCircle2 size={14} /> Approve
                      </button>
                    )}
                    {j.moderationStatus !== 'flagged' && (
                      <button type="button" disabled={busyId === j.id} onClick={() => moderate(j.id, 'flagged')}>
                        <ShieldAlert size={14} /> Flag
                      </button>
                    )}
                    {j.moderationStatus !== 'rejected' && (
                      <button type="button" disabled={busyId === j.id} onClick={() => moderate(j.id, 'rejected', 'rejected')}>
                        <XCircle size={14} /> Reject
                      </button>
                    )}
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

export function AdminCategoriesManager() {
  const [modalMode, setModalMode] = useState('') // 'create' | 'edit' | ''
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const { data: categories = [], isLoading, mutate } = useSWR(
    'admin-categories-live',
    async () => (await api.get('/api/categories').then(unwrap)).categories || [],
    { shouldRetryOnError: false }
  )

  function openCreate() {
    setError('')
    setEditing(null)
    setName('')
    setDescription('')
    setModalMode('create')
  }

  function openEdit(cat) {
    setError('')
    setEditing(cat)
    setName(cat.name || '')
    setDescription(cat.description || '')
    setModalMode('edit')
  }

  async function saveCategory(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = { name: name.trim(), description: description.trim() }
      if (modalMode === 'create') {
        await api.post('/api/admin/categories', payload)
      } else if (editing) {
        await api.put(`/api/admin/categories/${encodeURIComponent(editing.id)}`, payload)
      }
      setModalMode('')
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to save category.'))
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus(cat) {
    setError('')
    try {
      const nextStatus = cat.status === 'active' ? 'inactive' : 'active'
      await api.patch(`/api/admin/categories/${encodeURIComponent(cat.id)}/status`, { status: nextStatus })
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update category status.'))
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={4} />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Category Management ({categories.length})</h2>
          <p>Create, edit, and activate or deactivate job categories.</p>
        </div>
        <button type="button" className="button primary" onClick={openCreate}>
          <Plus size={15} /> Add category
        </button>
      </div>
      {error && !modalMode && (
        <p className="ws-form-error" role="alert">
          {error}
        </p>
      )}
      <div className="ws-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Description</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(c => (
              <tr key={c.id}>
                <td>
                  <strong>{c.name}</strong>
                </td>
                <td>{c.description || '—'}</td>
                <td>
                  <Status value={c.status} />
                </td>
                <td>
                  <div className="ws-row-actions">
                    <button type="button" onClick={() => openEdit(c)}>
                      <Edit3 size={14} /> Edit
                    </button>
                    <button type="button" onClick={() => toggleStatus(c)}>
                      {c.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalMode && (
        <Dialog title={modalMode === 'create' ? 'Add category' : 'Edit category'} onClose={() => setModalMode('')}>
          <form className="ws-action-form" onSubmit={saveCategory}>
            <label className="ws-field">
              Category name
              <input value={name} onChange={e => setName(e.target.value)} required />
            </label>
            <label className="ws-field">
              Description
              <textarea rows="3" value={description} onChange={e => setDescription(e.target.value)} />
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
                {saving ? 'Saving...' : 'Save category'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export function AdminReportsManager() {
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState('under_review')
  const [resolution, setResolution] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const { data: reports = [], isLoading, mutate } = useSWR(
    'admin-reports-live',
    async () => (await api.get('/api/admin/reports').then(unwrap)).reports || [],
    { shouldRetryOnError: false }
  )

  async function saveUpdate(e) {
    e.preventDefault()
    if (!selected) return
    setError('')
    setSaving(true)
    try {
      await api.patch(`/api/admin/reports/${encodeURIComponent(selected.id)}`, {
        status,
        resolution: resolution.trim(),
      })
      setSelected(null)
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update report.'))
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={5} />
  if (!reports.length) return <EmptyCard title="No reports" text="Submitted reports will appear here." />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Reports ({reports.length})</h2>
          <p>Review and resolve marketplace reports.</p>
        </div>
      </div>
      <div className="ws-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Target</th>
              <th>Reason</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {reports.map(r => (
              <tr key={r.id}>
                <td>
                  <strong>{r.targetType}</strong>
                </td>
                <td>{r.reason}</td>
                <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                <td>
                  <Status value={r.status} />
                </td>
                <td>
                  <div className="ws-row-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setError('')
                        setSelected(r)
                        setStatus(r.status || 'under_review')
                        setResolution(r.resolution || '')
                      }}
                    >
                      Update status
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <Dialog title="Update report" onClose={() => setSelected(null)}>
          <form className="ws-action-form" onSubmit={saveUpdate}>
            <p>{selected.description || selected.reason}</p>
            <label className="ws-field">
              Status
              <select value={status} onChange={e => setStatus(e.target.value)}>
                <option value="open">open</option>
                <option value="under_review">under_review</option>
                <option value="resolved">resolved</option>
                <option value="dismissed">dismissed</option>
              </select>
            </label>
            <label className="ws-field">
              Resolution notes
              <textarea rows="3" value={resolution} onChange={e => setResolution(e.target.value)} />
            </label>
            {error && (
              <p className="ws-form-error" role="alert">
                {error}
              </p>
            )}
            <div className="ws-form-actions">
              <button type="button" className="button secondary" onClick={() => setSelected(null)}>
                Cancel
              </button>
              <button type="submit" className="button primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save update'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export function AdminDisputesManager() {
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState('under_review')
  const [resolution, setResolution] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const { data: disputes = [], isLoading, mutate } = useSWR(
    'admin-disputes-live',
    async () => (await api.get('/api/admin/disputes').then(unwrap)).disputes || [],
    { shouldRetryOnError: false }
  )

  async function saveUpdate(e) {
    e.preventDefault()
    if (!selected) return
    setError('')
    setSaving(true)
    try {
      await api.patch(`/api/admin/disputes/${encodeURIComponent(selected.id)}`, {
        status,
        resolution: resolution.trim(),
      })
      setSelected(null)
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update dispute.'))
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={4} />
  if (!disputes.length) return <EmptyCard title="No disputes" text="Engagement disputes will appear here." />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Disputes ({disputes.length})</h2>
          <p>Investigate and resolve engagement disputes.</p>
        </div>
      </div>
      <div className="ws-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Reason</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {disputes.map(d => (
              <tr key={d.id}>
                <td>
                  <strong>{d.reason}</strong>
                </td>
                <td>{d.createdAt ? new Date(d.createdAt).toLocaleDateString() : '—'}</td>
                <td>
                  <Status value={d.status} />
                </td>
                <td>
                  <div className="ws-row-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setError('')
                        setSelected(d)
                        setStatus(d.status || 'under_review')
                        setResolution(d.resolution || '')
                      }}
                    >
                      Update status
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <Dialog title="Update dispute" onClose={() => setSelected(null)}>
          <form className="ws-action-form" onSubmit={saveUpdate}>
            <p>{selected.description || selected.reason}</p>
            <label className="ws-field">
              Status
              <select value={status} onChange={e => setStatus(e.target.value)}>
                <option value="open">open</option>
                <option value="under_review">under_review</option>
                <option value="resolved">resolved</option>
                <option value="closed">closed</option>
              </select>
            </label>
            <label className="ws-field">
              Resolution notes
              <textarea rows="3" value={resolution} onChange={e => setResolution(e.target.value)} />
            </label>
            {error && (
              <p className="ws-form-error" role="alert">
                {error}
              </p>
            )}
            <div className="ws-form-actions">
              <button type="button" className="button secondary" onClick={() => setSelected(null)}>
                Cancel
              </button>
              <button type="submit" className="button primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save update'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export function AdminReviewsManager() {
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const { data: reviews = [], isLoading, mutate } = useSWR(
    'admin-reviews-live',
    async () => (await api.get('/api/admin/reviews').then(unwrap)).reviews || [],
    { shouldRetryOnError: false }
  )

  async function moderate(reviewId, status) {
    setError('')
    setBusyId(reviewId)
    try {
      await api.patch(`/api/admin/reviews/${encodeURIComponent(reviewId)}/moderate`, {
        status,
        reason: `Moderated as ${status}`,
      })
      await mutate()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to moderate review.'))
    } finally {
      setBusyId('')
    }
  }

  if (isLoading) return <TableSkeleton rows={4} cols={5} />
  if (!reviews.length) return <EmptyCard title="No reviews" text="Platform reviews will appear here." />

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>Reviews Moderation ({reviews.length})</h2>
          <p>Publish, hide, or remove user reviews.</p>
        </div>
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
              <th>Rating</th>
              <th>Comment</th>
              <th>Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {reviews.map(r => (
              <tr key={r.id}>
                <td>{r.rating} / 5</td>
                <td>{r.comment || '—'}</td>
                <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                <td>
                  <Status value={r.status} />
                </td>
                <td>
                  <div className="ws-row-actions">
                    {r.status !== 'published' && (
                      <button type="button" disabled={busyId === r.id} onClick={() => moderate(r.id, 'published')}>
                        Publish
                      </button>
                    )}
                    {r.status !== 'hidden' && (
                      <button type="button" disabled={busyId === r.id} onClick={() => moderate(r.id, 'hidden')}>
                        Hide
                      </button>
                    )}
                    {r.status !== 'removed' && (
                      <button type="button" disabled={busyId === r.id} onClick={() => moderate(r.id, 'removed')}>
                        Remove
                      </button>
                    )}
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

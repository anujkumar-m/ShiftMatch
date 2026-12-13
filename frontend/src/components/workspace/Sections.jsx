import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import useSWR from 'swr'
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  FileCheck2,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { api, getApiErrorMessage } from '../../services/api'
import {
  fetchConversationMessages,
  fetchConversations,
  fetchSavedBookmarks,
  fetchSectionTable,
  fetchWorkspaceOverview,
} from '../../services/workspaceService'
import { AvailabilityForm, PostJobForm, ProfileForm, SettingsForm } from './Forms'
import {
  EmployerApplicationsManager,
  EmployerInterviewsManager,
  EmployerJobsManager,
  EmployerPaymentsManager,
} from './EmployerManager'
import {
  AdminCategoriesManager,
  AdminDisputesManager,
  AdminJobsManager,
  AdminReportsManager,
  AdminReviewsManager,
  AdminUsersManager,
  AdminVerificationsManager,
} from './AdminManager'
import {
  EmployerShiftsManager,
  NotificationsManager,
  WorkerReviewsManager,
  WorkerShiftsManager,
} from './OperationsManager'
import WorkerApplicationsManager from './WorkerApplicationsManager'
import { DashboardSkeleton, Spinner, TableSkeleton } from './Skeleton'
import { EmptyCard, Metrics, Status, Table } from './Widgets'

const Analytics = lazy(() => import('./ActivityChart'))
const AnalyticsCharts = lazy(() => import('./AnalyticsCharts'))

function SectionTitle({ title, text, action, to }) {
  return (
    <div className="ws-panel-heading">
      <div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {action && (
        <Link className="ws-text-link" to={to}>
          {action} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}

function Activity({ rows, role }) {
  return (
    <div className="ws-panel">
      <SectionTitle
        title={
          role === 'employer'
            ? 'Recent job postings'
            : role === 'admin'
              ? 'Platform summary'
              : 'Application activity'
        }
        text="A snapshot of your latest updates."
      />
      {rows.length ? (
        <div className="ws-activity">
          {rows.map(([title, subtitle, status, date], idx) => (
            <div key={`${title}-${idx}`}>
              <span className="ws-activity-icon">
                <BriefcaseBusiness size={18} />
              </span>
              <span className="ws-activity-main">
                <strong>{title}</strong>
                <small>{subtitle}</small>
              </span>
              <Status value={status} />
              <small>{date}</small>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ color: '#64748b', fontSize: '13px', marginTop: '12px' }}>
          No recent activity yet.
        </p>
      )}
    </div>
  )
}

function Overview({ role }) {
  const { data, isLoading } = useSWR(['ws-overview', role], ([, r]) => fetchWorkspaceOverview(r), {
    shouldRetryOnError: false,
  })

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const metrics = data?.metrics || []
  const activity = data?.activity || []

  return (
    <>
      <Metrics items={metrics} />
      <div className="ws-overview-grid">
        <Activity rows={activity} role={role} />
        <div className="ws-panel ws-next-panel">
          <div className="ws-panel-heading">
            <div>
              <h2>
                {role === 'worker'
                  ? 'Next steps'
                  : role === 'employer'
                    ? 'Hiring workflow'
                    : 'Moderation & reviews'}
              </h2>
              <p>Stay on top of what is next.</p>
            </div>
            <span className="ws-small-icon">
              <CalendarDays size={18} />
            </span>
          </div>
          <h3>
            {role === 'worker'
              ? 'Browse open shifts'
              : role === 'employer'
                ? 'Manage jobs and applicants'
                : 'Review platform queues'}
          </h3>
          <p>
            {role === 'worker'
              ? 'Find local opportunities and track your applications.'
              : role === 'employer'
                ? 'Post roles, schedule interviews, and manage shifts.'
                : 'Review verification requests, reports, and disputes.'}
          </p>
          <Link
            className="ws-text-link"
            to={
              role === 'worker'
                ? '/jobs'
                : role === 'employer'
                  ? '/workspace/employer/manage-jobs'
                  : '/workspace/admin/verification-requests'
            }
          >
            Open module <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {role === 'worker' && (
        <div className="ws-panel ws-profile-card">
          <span className="ws-profile-icon">
            <UserRound size={20} />
          </span>
          <div>
            <h2>Make your profile stand out</h2>
            <p>Add your skills, experience and availability so employers can match with you.</p>
            <Link className="ws-text-link" to="/workspace/worker/my-profile">
              Complete your profile <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      )}

      {role === 'employer' && (
        <div className="ws-panel ws-profile-card">
          <span className="ws-profile-icon">
            <ShieldCheck size={20} />
          </span>
          <div>
            <h2>Build confidence with TrustShield</h2>
            <p>Submit supporting evidence appropriate to your business type for verification.</p>
            <Link className="ws-text-link" to="/workspace/employer/verification">
              Open verification <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      )}

      {role === 'admin' && (
        <Suspense fallback={<div className="ws-panel" role="status">Loading chart...</div>}>
          <Analytics compact />
        </Suspense>
      )}
    </>
  )
}

function Verification() {
  const [statusMessage, setStatusMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [level, setLevel] = useState('business_evidence_reviewed')
  const [file, setFile] = useState(null)

  const { data: verifications = [], mutate } = useSWR(
    'my-verifications',
    async () => {
      const res = await api.get('/api/verification/me')
      return res.data?.data?.verifications || []
    },
    { shouldRetryOnError: false }
  )

  const levels = [
    ['Contact verified', 'Email or mobile contact has been verified.'],
    ['Identity verified', 'Identity evidence has been reviewed.'],
    ['Business evidence reviewed', 'Relevant business evidence has been reviewed.'],
    ['Enhanced verified', 'Additional evidence has been reviewed.'],
  ]

  async function handleSubmit(e) {
    e.preventDefault()
    setStatusMessage('')
    setSubmitting(true)
    try {
      const form = new FormData()
      form.append('verificationType', level)
      form.append('documentTitle', 'Supporting verification evidence')
      if (file) form.append('file', file)
      await api.post('/api/verification/submit', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setFile(null)
      setStatusMessage('Verification request submitted for administrator review.')
      mutate()
    } catch (err) {
      setStatusMessage(getApiErrorMessage(err, 'Unable to submit verification request.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="ws-panel ws-verification-intro">
        <span className="ws-profile-icon">
          <ShieldCheck size={24} />
        </span>
        <div>
          <div className="eyebrow">TRUSTSHIELD</div>
          <h2>More transparency, better informed decisions.</h2>
          <p>
            Verification describes specific checks; it does not guarantee safety or imply government
            endorsement. Informal businesses may provide alternative evidence where appropriate.
          </p>
        </div>
      </div>

      <div className="ws-levels">
        {levels.map(([name, text], index) => (
          <div className="ws-panel" key={name}>
            <span className="ws-level-icon">
              <FileCheck2 size={19} />
            </span>
            <span>
              <strong>{name}</strong>
              <small>{text}</small>
            </span>
            <span className="ws-level-number">{index + 1}</span>
          </div>
        ))}
      </div>

      <form className="ws-panel ws-form-section" onSubmit={handleSubmit}>
        <div className="ws-section-title">
          <h2>Submit evidence</h2>
          <p>Uploaded documents are stored privately and reviewed only by authorized administrators.</p>
        </div>
        <label className="ws-field">
          <span>Verification level</span>
          <select value={level} onChange={e => setLevel(e.target.value)}>
            <option value="contact_verified">Contact verified</option>
            <option value="identity_verified">Identity verified</option>
            <option value="business_evidence_reviewed">Business evidence reviewed</option>
            <option value="enhanced_verified">Enhanced verified</option>
          </select>
        </label>
        <label className="ws-field">
          <span>Choose a document (PDF, JPG, PNG)</span>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            onChange={e => setFile(e.target.files?.[0] || null)}
          />
        </label>
        <button className="button primary" type="submit" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit for review'}
        </button>
        {statusMessage && (
          <p className="form-message" role="status">
            {statusMessage}
          </p>
        )}
      </form>

      {verifications.length > 0 && (
        <div className="ws-panel">
          <h2>Your verification history</h2>
          <div className="ws-activity">
            {verifications.map(v => (
              <div key={v.id}>
                <span className="ws-activity-main">
                  <strong>{v.verificationType}</strong>
                  <small>{v.reviewComments || 'Awaiting review'}</small>
                </span>
                <Status value={v.status} />
                <small>{v.submittedAt ? new Date(v.submittedAt).toLocaleDateString() : ''}</small>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

function Messages() {
  const [selectedId, setSelectedId] = useState(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const { data: conversations = [], mutate: mutateConversations } = useSWR(
    'conversations',
    fetchConversations,
    { shouldRetryOnError: false }
  )
  const activeId = selectedId || conversations[0]?.id || null
  const { data: messages = [], mutate: mutateMessages } = useSWR(
    activeId ? ['messages', activeId] : null,
    ([, cid]) => fetchConversationMessages(cid),
    { shouldRetryOnError: false, refreshInterval: 5000 }
  )

  async function selectConversation(id) {
    setSelectedId(id)
    setSendError('')
    await api.patch(`/api/conversations/${encodeURIComponent(id)}/read`).catch(() => {})
  }

  async function handleSendMessage(e) {
    e.preventDefault()
    const content = text.trim()
    if (!content || !activeId) return
    setSendError('')
    setSending(true)
    try {
      await api.post(`/api/conversations/${encodeURIComponent(activeId)}/messages`, {
        content,
        messageType: 'text',
      })
      setText('')
      await Promise.all([mutateMessages(), mutateConversations()])
    } catch (err) {
      setSendError(getApiErrorMessage(err, 'Unable to send message.'))
    } finally {
      setSending(false)
    }
  }

  if (!conversations.length) {
    return (
      <EmptyCard
        title="No conversations yet"
        text="Conversations with employers or workers will appear here once you start messaging."
      />
    )
  }

  return (
    <div className="ws-panel ws-messages">
      <div className="ws-conversations">
        <h2>Conversations</h2>
        {conversations.map(conv => {
          const label = (conv.participants || [])
            .map(p => (typeof p === 'object' ? p.fullName : p))
            .join(', ')
          return (
            <button
              type="button"
              key={conv.id}
              onClick={() => selectConversation(conv.id)}
              className={`ws-conversation ${conv.id === activeId ? 'active' : ''}`}
              style={{ width: '100%', textAlign: 'left', border: 0, background: 'transparent' }}
            >
              <span className="ws-avatar">{(label[0] || 'C').toUpperCase()}</span>
              <div>
                <strong>{label || 'Conversation'}</strong>
                <small>{conv.lastMessage?.content || 'No messages yet'}</small>
              </div>
            </button>
          )
        })}
      </div>
      <div className="ws-chat">
        <div className="ws-chat-head">
          <strong>Messages</strong>
        </div>
        <div className="ws-chat-body">
          {messages.map(m => (
            <div key={m.id} className="ws-bubble">
              {m.content}
            </div>
          ))}
        </div>
        {sendError && (
          <p className="ws-form-error" role="alert" style={{ margin: '0 16px 8px' }}>
            {sendError}
          </p>
        )}
        <form className="ws-message-form" onSubmit={handleSendMessage}>
          <label className="sr-only" htmlFor="ws-message-input">
            Message
          </label>
          <input
            id="ws-message-input"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Write a message"
            required
          />
          <button className="button primary" type="submit" disabled={sending}>
            <Send size={16} /> {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  )
}

function SavedJobs() {
  const { data: bookmarks = [], mutate, isLoading } = useSWR(
    'worker-bookmarks',
    fetchSavedBookmarks,
    { shouldRetryOnError: false }
  )

  async function removeBookmark(jobId) {
    await api.delete(`/api/jobs/${encodeURIComponent(jobId)}/bookmark`).catch(() => {})
    mutate()
  }

  if (isLoading) {
    return (
      <div className="ws-panel" role="status">
        Loading saved jobs...
      </div>
    )
  }

  if (!bookmarks.length) {
    return (
      <EmptyCard
        title="No saved jobs yet"
        text="Bookmark opportunities while browsing jobs to save them here."
      >
        <Link className="button primary" to="/jobs">
          Browse jobs <ArrowRight size={16} />
        </Link>
      </EmptyCard>
    )
  }

  return (
    <div className="ws-panel">
      <SectionTitle
        title="Saved opportunities"
        text="Jobs you have bookmarked."
        action="Browse jobs"
        to="/jobs"
      />
      {bookmarks.map(item => (
        <div className="ws-saved-item" key={item.bookmarkId}>
          <div className="ws-opportunity">
            <span className="ws-activity-icon">
              <BriefcaseBusiness size={18} />
            </span>
            <div>
              <strong>{item.job?.title}</strong>
              <small>{item.job?.location?.label || ''}</small>
            </div>
            <Link aria-label={`View ${item.job?.title}`} to={`/jobs/${item.job?.id}`}>
              <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="ws-row-actions">
            <button onClick={() => removeBookmark(item.job?.id)}>Remove</button>
          </div>
        </div>
      ))}
    </div>
  )
}

function FindJobs() {
  return (
    <div className="ws-panel ws-discovery-banner">
      <span className="ws-profile-icon">
        <Sparkles size={22} />
      </span>
      <div>
        <h2>Find work that fits your life</h2>
        <p>Search jobs by skill, category, location and distance.</p>
        <Link className="button primary" to="/jobs">
          Explore jobs <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  )
}

function LiveTableSection({ role, section, onUnavailable }) {
  const { data: table, isLoading } = useSWR(
    ['ws-table', role, section],
    ([, r, s]) => fetchSectionTable(r, s),
    { shouldRetryOnError: false }
  )

  if (isLoading) {
    return <TableSkeleton rows={4} cols={4} />
  }

  if (!table) {
    return (
      <EmptyCard
        title={section}
        text="No data available for this section yet."
      />
    )
  }

  return (
    <>
      {section === 'Earnings' && (
        <div className="ws-note">
          Payment records are for tracking only. ShiftMatch does not hold funds or provide escrow.
        </div>
      )}
      <Table key={`${role}-${section}`} table={table} onUnavailable={onUnavailable} />
    </>
  )
}

export function WorkspaceSection({ role, section, onUnavailable }) {
  if (section === 'Dashboard') return <Overview role={role} />
  if (section === 'My Profile' || section === 'Business Profile') {
    return <ProfileForm role={role} />
  }
  if (section === 'Post a Job') return <PostJobForm />
  if (section === 'Availability') return <AvailabilityForm onUnavailable={onUnavailable} />
  if (section === 'Settings') return <SettingsForm />
  if (section === 'Verification') return <Verification />
  if (section === 'Messages') return <Messages />
  if (section === 'Notifications') return <NotificationsManager />
  if (section === 'Saved Jobs') return <SavedJobs />
  if (section === 'Find Jobs') return <FindJobs />
  if (role === 'worker' && section === 'My Applications') return <WorkerApplicationsManager />
  if (role === 'worker' && section === 'Upcoming Shifts') return <WorkerShiftsManager mode="shifts" />
  if (role === 'worker' && section === 'Attendance') return <WorkerShiftsManager mode="attendance" />
  if (role === 'worker' && section === 'Reviews') return <WorkerReviewsManager />
  if (role === 'employer' && section === 'Manage Jobs') return <EmployerJobsManager />
  if (role === 'employer' && section === 'Applicants') return <EmployerApplicationsManager />
  if (role === 'employer' && section === 'Shortlisted Candidates') {
    return <EmployerApplicationsManager shortlistedOnly />
  }
  if (role === 'employer' && section === 'Interviews') return <EmployerInterviewsManager />
  if (role === 'employer' && section === 'Shift Management') return <EmployerShiftsManager />
  if (role === 'employer' && section === 'Payment Records') return <EmployerPaymentsManager />
  if (role === 'admin' && section === 'User Management') return <AdminUsersManager />
  if (role === 'admin' && section === 'Verification Requests') return <AdminVerificationsManager />
  if (role === 'admin' && section === 'Job Management') return <AdminJobsManager />
  if (role === 'admin' && section === 'Category Management') return <AdminCategoriesManager />
  if (role === 'admin' && section === 'Reports') return <AdminReportsManager />
  if (role === 'admin' && section === 'Disputes') return <AdminDisputesManager />
  if (role === 'admin' && section === 'Reviews') return <AdminReviewsManager />
  if (section === 'Analytics') {
    return (
      <Suspense fallback={<div className="ws-panel" role="status">Loading charts...</div>}>
        <Analytics />
        <AnalyticsCharts />
      </Suspense>
    )
  }

  return <LiveTableSection role={role} section={section} onUnavailable={onUnavailable} />
}

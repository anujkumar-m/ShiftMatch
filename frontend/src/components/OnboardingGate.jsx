import { useState } from 'react'
import useSWR from 'swr'
import { LogOut, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api, getApiErrorMessage } from '../services/api'
import { ProfileForm } from './workspace/Forms'
import { Spinner } from './workspace/Skeleton'
import { Status } from './workspace/Widgets'

const VERIFIED_BADGES = [
  'contact_verified',
  'identity_verified',
  'business_evidence_reviewed',
  'enhanced_verified',
]

function OnboardingShell({ eyebrow, title, subtitle, onLogout, children }) {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 16px' }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '16px',
            marginBottom: '20px',
          }}
        >
          <div>
            <div className="eyebrow">{eyebrow}</div>
            <h1 style={{ margin: '6px 0 6px' }}>{title}</h1>
            <p style={{ color: '#64748b', margin: 0 }}>{subtitle}</p>
          </div>
          <button type="button" className="button secondary" onClick={onLogout}>
            <LogOut size={15} /> Log out
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function EmployerVerificationOnboarding({ verifications, onSubmitted, onRefresh }) {
  const [level, setLevel] = useState('business_evidence_reviewed')
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')

  const latest = verifications[0] || null

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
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
      setMessage('Verification submitted. You can proceed to your dashboard once approved by an administrator.')
      await onSubmitted()
    } catch (err) {
      setMessage(getApiErrorMessage(err, 'Unable to submit verification request.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="ws-panel ws-form-section" onSubmit={handleSubmit}>
      {latest && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            padding: '12px 14px',
            borderRadius: '10px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            marginBottom: '16px',
          }}
        >
          <div>
            <strong style={{ display: 'block', fontSize: '14px' }}>
              Latest submission: {latest.verificationType}
            </strong>
            <small style={{ color: '#64748b' }}>
              {latest.reviewComments || 'Awaiting administrator review'}
            </small>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Status value={latest.status} />
            <button type="button" className="button secondary" onClick={onRefresh}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>
      )}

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
        <span>Supporting document (PDF, JPG, PNG)</span>
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          onChange={e => setFile(e.target.files?.[0] || null)}
          required
        />
      </label>

      <div className="ws-form-actions">
        <button className="button primary" type="submit" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit for verification'}
        </button>
        {message && (
          <span role="status" style={{ fontSize: '13px', color: '#0f172a' }}>
            {message}
          </span>
        )}
      </div>
    </form>
  )
}

export default function OnboardingGate({ children }) {
  const { user, roles, logout } = useAuth()

  const activeRole =
    user?.activeRole && roles.includes(user.activeRole) ? user.activeRole : roles[0]

  const isAdmin = roles.includes('admin') || activeRole === 'admin'
  const isWorker = !isAdmin && activeRole === 'worker'
  const isEmployer = !isAdmin && activeRole === 'employer'

  const {
    data: workerProfile,
    isLoading: loadingWorker,
    mutate: mutateWorker,
  } = useSWR(
    isWorker && user?.id ? ['onboarding-worker', user.id] : null,
    async () => {
      try {
        const res = await api.get('/api/workers/me')
        return res.data?.data?.profile || null
      } catch {
        return null
      }
    },
    { shouldRetryOnError: false, revalidateOnFocus: false }
  )

  const {
    data: employerProfile,
    isLoading: loadingEmployer,
    mutate: mutateEmployer,
  } = useSWR(
    isEmployer && user?.id ? ['onboarding-employer', user.id] : null,
    async () => {
      try {
        const res = await api.get('/api/employers/me')
        return res.data?.data?.profile || null
      } catch {
        return null
      }
    },
    { shouldRetryOnError: false, revalidateOnFocus: false }
  )

  const {
    data: verifications = [],
    isLoading: loadingVerification,
    mutate: mutateVerification,
  } = useSWR(
    isEmployer && user?.id ? ['onboarding-verification', user.id] : null,
    async () => {
      try {
        const res = await api.get('/api/verification/me')
        return res.data?.data?.verifications || []
      } catch {
        return []
      }
    },
    { shouldRetryOnError: false, revalidateOnFocus: false }
  )

  if (isAdmin) return children

  if (isWorker) {
    if (loadingWorker) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
          <Spinner label="Checking your profile..." centered />
        </div>
      )
    }

    const workerComplete = Boolean(
      workerProfile?.headline?.trim() && workerProfile?.description?.trim()
    )

    if (!workerComplete) {
      return (
        <OnboardingShell
          eyebrow="STEP 1 OF 1 · WORKER PROFILE"
          title="Complete your worker profile"
          subtitle="Fill in your profile details below to proceed to your dashboard."
          onLogout={logout}
        >
          <ProfileForm role="worker" onboarding onComplete={() => mutateWorker()} />
        </OnboardingShell>
      )
    }
  }

  if (isEmployer) {
    if (loadingEmployer || loadingVerification) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
          <Spinner label="Checking verification status..." centered />
        </div>
      )
    }

    if (!employerProfile?.id) {
      return (
        <OnboardingShell
          eyebrow="STEP 1 OF 2 · BUSINESS PROFILE"
          title="Complete your business profile"
          subtitle="Provide your employer details before completing TrustShield verification."
          onLogout={logout}
        >
          <ProfileForm role="employer" onboarding onComplete={() => mutateEmployer()} />
        </OnboardingShell>
      )
    }

    const isVerified = VERIFIED_BADGES.includes(employerProfile.verificationStatus)
    if (!isVerified) {
      return (
        <OnboardingShell
          eyebrow="STEP 2 OF 2 · TRUSTSHIELD VERIFICATION"
          title="Complete employer verification"
          subtitle="Submit verification evidence to unlock your employer dashboard."
          onLogout={logout}
        >
          <EmployerVerificationOnboarding
            verifications={verifications}
            onSubmitted={async () => {
              await Promise.all([mutateVerification(), mutateEmployer()])
            }}
            onRefresh={async () => {
              await Promise.all([mutateVerification(), mutateEmployer()])
            }}
          />
        </OnboardingShell>
      )
    }
  }

  return children
}

import { useState } from 'react'
import useSWR from 'swr'
import { Link, useParams } from 'react-router-dom'
import * as Icons from 'lucide-react'
import { CategoryGrid, SectionHeading } from '../components/Marketplace'
import { api, getApiErrorMessage, getJob } from '../services/api'
import JobDetailExtras from '../components/JobDetailExtras'
import { useAuth } from '../context/AuthContext'
import { getHomeRouteForRoles } from '../routes/ProtectedRoute'

export function Home() {
  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <div className="hero-pill">
              <span /> A BETTER WAY TO FIND WORK
            </div>
            <h1>
              Find work that
              <br />
              <em>works for you.</em>
            </h1>
            <p>
              ShiftMatch connects local workers and employers in one trusted platform. Sign in to
              access your role workspace, manage shifts, or find your next opportunity.
            </p>
            <div className="hero-actions" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '24px' }}>
              <Link className="button primary" to="/login">
                Log in <Icons.ArrowRight size={17} />
              </Link>
              <Link className="button secondary" to="/register">
                Create an account
              </Link>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-photo">
              <img src="/shiftmatch-workers.png" alt="A hospitality worker smiling in a bright café" />
            </div>
            <div className="floating-card floating-top">
              <span className="floating-icon">
                <Icons.BadgeCheck size={22} />
              </span>
              <span>
                <strong>Role-based workspaces</strong>
                <small>Tailored tools for workers, employers and admins</small>
              </span>
            </div>
            <div className="floating-card floating-bottom">
              <span className="avatar-stack">
                <i>A</i>
                <i>R</i>
                <i>S</i>
              </span>
              <span>
                <strong>Made for every worker</strong>
                <small>And every kind of work</small>
              </span>
            </div>
            <div className="photo-caption">
              <span>YOUR NEXT CHAPTER STARTS HERE</span>
              <strong>
                Good work.
                <br />
                Good people.
              </strong>
            </div>
          </div>
        </div>
        <div className="container hero-proof">
          <div>
            <span className="proof-icon">
              <Icons.MapPin size={19} />
            </span>
            <span>
              <strong>Work close to home</strong>
              <small>Discover local opportunities once signed in</small>
            </span>
          </div>
          <div>
            <span className="proof-icon">
              <Icons.Clock3 size={19} />
            </span>
            <span>
              <strong>Work on your terms</strong>
              <small>Manage availability, shifts and attendance</small>
            </span>
          </div>
          <div>
            <span className="proof-icon">
              <Icons.ShieldCheck size={19} />
            </span>
            <span>
              <strong>Connect with confidence</strong>
              <small>Verified accounts and TrustShield protection</small>
            </span>
          </div>
        </div>
      </section>

      <section className="section" id="how-it-works">
        <div className="container">
          <SectionHeading
            eyebrow="SIMPLE FROM THE START"
            title="How ShiftMatch works"
            text="Sign in to unlock your dedicated workspace based on your role."
          />
          <div className="steps-grid">
            <div>
              <span>
                <Icons.UserRoundPlus />
              </span>
              <h3>1. Sign in to your account</h3>
              <p>Log in as a Worker, Employer, or Administrator to access only the tools built for your role.</p>
            </div>
            <div>
              <span>
                <Icons.SearchCheck />
              </span>
              <h3>2. Manage your workflow</h3>
              <p>Workers browse and apply for shifts, employers review applicants, and admins oversee platform trust.</p>
            </div>
            <div>
              <span>
                <Icons.Handshake />
              </span>
              <h3>3. Track shifts &amp; payments</h3>
              <p>Keep attendance, schedules, notifications, and payment records organized in one place.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-inner">
          <div>
            <span>YOUR NEXT STEP STARTS HERE</span>
            <h2>
              Ready to get started
              <br />
              with ShiftMatch?
            </h2>
            <p>Log in with your account or try a demo role to explore your workspace.</p>
          </div>
          <div>
            <Link className="button light-button" to="/login">
              Log in <Icons.ArrowRight size={17} />
            </Link>
            <Link className="button outline-light" to="/register">
              Create account
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

export { default as Jobs } from './JobsPage'

export function JobDetails() {
  const { id } = useParams()
  const { roles } = useAuth()
  const isWorker = roles.includes('worker')
  const [applying, setApplying] = useState(false)
  const [applyMessage, setApplyMessage] = useState('')
  const [applyStatus, setApplyStatus] = useState('')
  const [applied, setApplied] = useState(false)

  const { data: jobData, error, isLoading } = useSWR(['job', id], ([, jobId]) => getJob(jobId))
  const { data: workerProfile } = useSWR(
    isWorker ? 'worker-profile-gate' : null,
    async () => (await api.get('/api/workers/me')).data?.data?.profile || null,
    { shouldRetryOnError: false }
  )
  const isProfileComplete = Boolean(
    workerProfile?.headline?.trim() && workerProfile?.description?.trim()
  )
  const state = { job: jobData, error, loading: isLoading }

  if (state.loading) return <div className="container section">Loading job details...</div>
  if (state.error || !state.job) {
    return (
      <div className="container section empty-state">
        <h1>Job unavailable</h1>
        <p>This listing could not be found or loaded.</p>
        <Link className="button primary" to="/jobs">
          Browse jobs
        </Link>
      </div>
    )
  }

  const job = state.job

  async function handleApply() {
    setApplying(true)
    setApplyStatus('')
    try {
      await api.post(`/api/jobs/${encodeURIComponent(job.id || id)}/apply`, {
        applicationMessage: applyMessage.trim(),
      })
      setApplied(true)
      setApplyStatus('Application submitted successfully!')
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to submit application.')
      if (err?.response?.status === 409) setApplied(true)
      setApplyStatus(msg)
    } finally {
      setApplying(false)
    }
  }
  return (
    <section className="section">
      <div className="container details-wrap">
        <Link className="back-link" to="/jobs">
          <Icons.ArrowLeft size={16} /> Back to jobs
        </Link>
        <div className="details-card">
          <div className="details-heading">
            <span className="company-icon large">{job.initials || 'J'}</span>
            <div>
              <span className="eyebrow">{job.category}</span>
              <h1>{job.title}</h1>
              <p>
                {job.company} · {job.location}
              </p>
            </div>
          </div>
          <div className="detail-facts">
            <div>
              <small>PAY</small>
              <strong>
                {job.pay} / {job.basis}
              </strong>
            </div>
            <div>
              <small>JOB TYPE</small>
              <strong>{job.type}</strong>
            </div>
            <div>
              <small>SHIFT</small>
              <strong>{job.shift}</strong>
            </div>
          </div>
          <h2>About this opportunity</h2>
          <p>{job.description}</p>
          <h2>Skills for this role</h2>
          <div className="tags">
            {(job.skills || []).map(skill => (
              <span key={skill}>{skill}</span>
            ))}
          </div>
          <JobDetailExtras job={job} />
          <div className="detail-action" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '12px' }}>
            {isWorker && workerProfile && !isProfileComplete && (
              <div className="ws-note" style={{ margin: 0 }}>
                Complete your worker profile (headline and description) before applying for jobs.{' '}
                <Link to="/workspace/worker/my-profile" style={{ fontWeight: 700, textDecoration: 'underline' }}>
                  Complete profile now
                </Link>
              </div>
            )}
            {isWorker && !applied && isProfileComplete && (
              <input
                type="text"
                value={applyMessage}
                onChange={e => setApplyMessage(e.target.value)}
                placeholder="Optional note to the employer (e.g. relevant experience or availability)"
                style={{ border: '1px solid #dce4ed', borderRadius: '6px', padding: '10px 12px', fontSize: '13px' }}
              />
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <p>{applyStatus || 'Ready to apply for this shift?'}</p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {isWorker && (
                  <button
                    type="button"
                    className="button primary"
                    onClick={handleApply}
                    disabled={applying || applied || (workerProfile && !isProfileComplete)}
                  >
                    {applied ? 'Applied' : applying ? 'Applying...' : 'Apply now'}{' '}
                    <Icons.ArrowRight size={16} />
                  </button>
                )}
                <Link className="button secondary" to="/workspace/worker/my-applications">
                  View my applications
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Categories() {
  return (
    <>
      <section className="subhero">
        <div className="container">
          <div className="eyebrow">EVERY SKILL HAS A PLACE</div>
          <h1>Find your kind of work.</h1>
          <p>Explore opportunities across a wide range of categories.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <CategoryGrid />
        </div>
      </section>
    </>
  )
}

export function InfoPage({ kind }) {
  const { user, roles } = useAuth()
  const data = {
    about: [
      'Work should work for everyone.',
      'ShiftMatch is built to make finding flexible work more straightforward. Whether you are looking for your first shift or your next career move, we believe every skill deserves an opportunity.',
    ],
    contact: [
      'We’re here to help.',
      'Have a question about ShiftMatch? Contact options will be available when our support service is connected.',
    ],
    trust: [
      'A more informed job search.',
      'TrustShield helps explain the verification information available for an employer. Verification does not guarantee safety or imply government endorsement. Always use your own judgment and report suspicious activity.',
    ],
  }[kind]

  const ctaTo = user ? getHomeRouteForRoles(roles) : '/login'
  const ctaLabel = user ? 'Go to my workspace' : 'Log in to get started'

  return (
    <section className="subhero info-page">
      <div className="container">
        <div className="eyebrow">{kind === 'trust' ? 'TRUSTSHIELD' : 'ABOUT SHIFTMATCH'}</div>
        <h1>{data[0]}</h1>
        <p>{data[1]}</p>
        <Link className="button primary" to={ctaTo}>
          {ctaLabel} <Icons.ArrowRight size={16} />
        </Link>
      </div>
    </section>
  )
}

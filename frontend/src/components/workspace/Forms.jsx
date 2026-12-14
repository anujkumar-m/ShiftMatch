import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useSWR from 'swr'
import { api, getApiErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { fetchCategories } from '../../services/workspaceService'
import CascadingLocationSelector from '../CascadingLocationSelector'
import EmailOtpVerification from '../EmailOtpVerification'
import { Dialog } from './Dialogs'

export { default as AvailabilityForm } from './AvailabilityEditor'

function Field({ label, required = false, children }) {
  return (
    <label className="ws-field">
      <span>
        {label}
        {required && (
          <span className="required-mark" aria-hidden="true">
            *
          </span>
        )}
      </span>
      {children}
    </label>
  )
}

function FormSection({ title, text, children }) {
  return (
    <section className="ws-panel ws-form-section">
      <div className="ws-section-title">
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      <div className="ws-form-grid">{children}</div>
    </section>
  )
}

export function ProfileForm({ role, onboarding = false, onComplete }) {
  const { user } = useAuth()
  const isWorker = role === 'worker'
  const [statusMessage, setStatusMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [otpToken, setOtpToken] = useState('')
  const requiresOtp = onboarding && !user?.emailVerified
  const isOtpReady = !requiresOtp || Boolean(otpToken)

  const { data: profile, mutate } = useSWR(
    ['profile-form', role],
    async () => {
      const res = await api.get(isWorker ? '/api/workers/me' : '/api/employers/me')
      return res.data?.data?.profile || {}
    },
    { shouldRetryOnError: false }
  )

  const { data: categories = [] } = useSWR('ws-categories', fetchCategories, {
    shouldRetryOnError: false,
  })

  async function handleSubmit(e) {
    e.preventDefault()
    if (!isOtpReady) {
      setStatusMessage('Please verify your email with the OTP sent via Brevo before submitting.')
      return
    }
    setStatusMessage('')
    setSaving(true)
    const fd = new FormData(e.currentTarget)
    try {
      if (isWorker) {
        await api.put('/api/workers/me', {
          headline: String(fd.get('headline') || ''),
          description: String(fd.get('description') || ''),
          languages: String(fd.get('languages') || '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean),
          maximumTravelDistance: Number(fd.get('maxDistance') || 25),
        })
      } else {
        const payload = {
          employerType: String(fd.get('employerType') || 'small_business'),
          employerName: String(fd.get('employerName') || ''),
          description: String(fd.get('description') || ''),
          businessCategory: String(fd.get('businessCategory') || ''),
        }
        if (profile?.id) {
          await api.put('/api/employers/me', payload)
        } else {
          await api.post('/api/employers', payload)
        }
      }
      await mutate()
      setStatusMessage('Profile saved successfully.')
      if (onComplete) await onComplete()
    } catch (err) {
      setStatusMessage(getApiErrorMessage(err, 'Unable to save profile.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="ws-form" onSubmit={handleSubmit}>
      <FormSection
        title={isWorker ? 'Worker profile' : 'Business information'}
        text="Keep your profile details up to date."
      >
        {isWorker ? (
          <>
            <Field label="Headline" required={onboarding}>
              <input
                name="headline"
                defaultValue={profile?.headline || ''}
                placeholder="e.g. Experienced Delivery Partner"
                required={onboarding}
              />
            </Field>
            <Field label="Languages (comma-separated)">
              <input
                name="languages"
                defaultValue={(profile?.languages || []).join(', ')}
                placeholder="e.g. Hindi, English"
              />
            </Field>
            <Field label="Maximum travel distance (km)">
              <input
                name="maxDistance"
                type="number"
                min="1"
                max="500"
                defaultValue={profile?.maximumTravelDistance || 25}
              />
            </Field>
            <Field label="About you" required={onboarding}>
              <textarea
                name="description"
                rows="3"
                defaultValue={profile?.description || ''}
                placeholder="Describe your experience and availability"
                required={onboarding}
              />
            </Field>
          </>
        ) : (
          <>
            <Field label="Business or employer name" required>
              <input
                name="employerName"
                defaultValue={profile?.employerName || ''}
                placeholder="Enter business or employer name"
                required
              />
            </Field>
            <Field label="Employer type">
              <select name="employerType" defaultValue={profile?.employerType || 'small_business'}>
                <option value="registered_company">Registered company</option>
                <option value="small_business">Small business</option>
                <option value="shop">Shop</option>
                <option value="restaurant">Restaurant</option>
                <option value="household">Household</option>
                <option value="individual">Individual</option>
                <option value="event_organizer">Event organizer</option>
                <option value="contractor">Contractor</option>
                <option value="agency">Agency</option>
                <option value="freelance_client">Freelance client</option>
              </select>
            </Field>
            <Field label="Business category">
              <select name="businessCategory" defaultValue={profile?.businessCategory || ''}>
                <option value="">Select category</option>
                {categories.map(c => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Description">
              <textarea
                name="description"
                rows="3"
                defaultValue={profile?.description || ''}
                placeholder="Tell workers about your workplace"
              />
            </Field>
          </>
        )}
      </FormSection>

      {requiresOtp && (
        <EmailOtpVerification
          email={user?.email || ''}
          name={user?.name || user?.fullName || ''}
          purpose="profile"
          verified={isOtpReady}
          onVerified={setOtpToken}
        />
      )}

      <div className="ws-form-actions">
        <button className="button primary" type="submit" disabled={saving || !isOtpReady}>
          {saving ? 'Saving...' : onboarding ? 'Save & continue' : 'Save changes'}
        </button>
        {statusMessage && (
          <span role="status" style={{ fontSize: '13px', color: '#0f172a' }}>
            {statusMessage}
          </span>
        )}
      </div>
    </form>
  )
}

export function PostJobForm() {
  const [category, setCategory] = useState('')
  const [stateName, setStateName] = useState('')
  const [districtName, setDistrictName] = useState('')
  const [cityOrPin, setCityOrPin] = useState('')
  const [pincode, setPincode] = useState('')
  const [coords, setCoords] = useState(null)
  const [preview, setPreview] = useState(null)
  const [validation, setValidation] = useState('')
  const [saving, setSaving] = useState(false)

  const { data: categories = [] } = useSWR('ws-categories', fetchCategories, {
    shouldRetryOnError: false,
  })

  const { data: employerProfile, isLoading: checkingEmployer } = useSWR(
    'emp-verification-gate',
    async () => {
      try {
        const res = await api.get('/api/employers/me')
        return res.data?.data?.profile || null
      } catch {
        return null
      }
    },
    { shouldRetryOnError: false }
  )

  const verifiedBadges = [
    'contact_verified',
    'identity_verified',
    'business_evidence_reviewed',
    'enhanced_verified',
  ]
  const isVerifiedEmployer = Boolean(
    employerProfile && verifiedBadges.includes(employerProfile.verificationStatus)
  )

  if (!checkingEmployer && !isVerifiedEmployer) {
    return (
      <div className="ws-panel ws-form-section">
        <div className="eyebrow">VERIFICATION REQUIRED</div>
        <h2>Complete TrustShield verification before posting jobs</h2>
        <p style={{ color: '#64748b', margin: '10px 0 18px' }}>
          {employerProfile
            ? `Your current verification status is "${employerProfile.verificationStatus}". Submit supporting evidence and wait for administrator approval before publishing job listings.`
            : 'Create your Business Profile first, then submit TrustShield verification evidence before posting jobs.'}
        </p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {!employerProfile && (
            <Link className="button primary" to="/workspace/employer/business-profile">
              Complete Business Profile
            </Link>
          )}
          <Link className="button primary" to="/workspace/employer/verification">
            Complete Verification
          </Link>
        </div>
      </div>
    )
  }

  function validSchedule(form) {
    const values = new FormData(form)
    const start = values.get('startDate')
    const end = values.get('endDate')
    if (start && end && end < start) {
      setValidation('End date cannot be before the start date.')
      return false
    }
    setValidation('')
    return true
  }

  async function submitJob(form, status) {
    if (!form.reportValidity() || !validSchedule(form)) return
    setSaving(true)
    setValidation('')
    const values = new FormData(form)
    try {
      await api.post('/api/jobs', {
        title: String(values.get('title') || ''),
        category: String(values.get('category') || ''),
        openings: Number(values.get('openings') || 1),
        description: String(values.get('description') || ''),
        employmentType: String(values.get('employmentType') || 'Shift-based'),
        paymentAmount: Number(values.get('pay') || 0),
        paymentType: String(values.get('paymentType') || 'day'),
        location: {
          city: cityOrPin || String(values.get('city') || ''),
          state: stateName || String(values.get('state') || ''),
          label: [cityOrPin, districtName, stateName].filter(Boolean).join(', '),
          address: pincode ? `Pincode: ${pincode}` : '',
        },
        ...(coords ? { coordinates: coords } : {}),
        status,
      })
      form.reset()
      setCategory('')
      setStateName('')
      setDistrictName('')
      setCityOrPin('')
      setPincode('')
      setCoords(null)
      setValidation(status === 'draft' ? 'Job saved as draft.' : 'Job published successfully.')
    } catch (err) {
      setValidation(getApiErrorMessage(err, 'Unable to save job.'))
    } finally {
      setSaving(false)
    }
  }

  function showPreview(event) {
    const form = event.currentTarget.form
    if (!form.reportValidity() || !validSchedule(form)) return
    const values = new FormData(form)
    setPreview({
      title: values.get('title'),
      category: values.get('category'),
      description: values.get('description'),
      pay: values.get('pay'),
      city: values.get('city'),
    })
  }

  return (
    <form
      className="ws-form"
      onSubmit={e => {
        e.preventDefault()
        submitJob(e.currentTarget, 'active')
      }}
    >
      <FormSection title="Basic information" text="Tell workers about the opportunity.">
        <Field label="Job title" required>
          <input name="title" required placeholder="e.g. Restaurant team member" />
        </Field>
        <Field label="Category" required>
          <select name="category" required value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">Select category</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Number of vacancies" required>
          <input name="openings" required type="number" min="1" defaultValue="1" />
        </Field>
        <Field label="Job description" required>
          <textarea
            name="description"
            required
            rows="4"
            minLength={10}
            placeholder="Describe the role and responsibilities"
          />
        </Field>
      </FormSection>

      <FormSection title="Employment and pay">
        <Field label="Employment type">
          <select name="employmentType" defaultValue="Shift-based">
            <option value="Daily wage">Daily wage</option>
            <option value="Temporary">Temporary</option>
            <option value="Hourly">Hourly</option>
            <option value="Shift-based">Shift-based</option>
            <option value="Part-time">Part-time</option>
            <option value="Weekend">Weekend</option>
            <option value="Full-time">Full-time</option>
            <option value="Contract">Contract</option>
            <option value="Freelance">Freelance</option>
            <option value="On-demand">On-demand</option>
            <option value="Remote">Remote</option>
            <option value="Seasonal">Seasonal</option>
          </select>
        </Field>
        <Field label="Pay amount" required>
          <input name="pay" type="number" min="1" required placeholder="Enter amount" />
        </Field>
        <Field label="Pay basis">
          <select name="paymentType" defaultValue="day">
            <option value="day">Daily</option>
            <option value="hour">Hourly</option>
            <option value="week">Weekly</option>
            <option value="month">Monthly</option>
            <option value="project">Project</option>
          </select>
        </Field>
      </FormSection>

      <FormSection title="Location and schedule" text="First select State, then District, then City or Pincode.">
        <CascadingLocationSelector
          stateValue={stateName}
          districtValue={districtName}
          cityOrPincodeValue={cityOrPin || pincode}
          onChange={loc => {
            setStateName(loc.state || '')
            setDistrictName(loc.district || '')
            setCityOrPin(loc.city || loc.pincode || '')
            setPincode(loc.pincode || '')
            if (loc.latitude != null && loc.longitude != null) {
              setCoords({ latitude: loc.latitude, longitude: loc.longitude })
            } else {
              setCoords(null)
            }
          }}
        />
        <Field label="Start date">
          <input name="startDate" type="date" />
        </Field>
        <Field label="End date">
          <input name="endDate" type="date" />
        </Field>
      </FormSection>

      {validation && (
        <p className="form-message" role="status">
          {validation}
        </p>
      )}

      <div className="ws-form-actions">
        <button
          type="button"
          className="button secondary"
          disabled={saving}
          onClick={e => submitJob(e.currentTarget.form, 'draft')}
        >
          Save draft
        </button>
        <button type="button" className="button secondary" onClick={showPreview}>
          Preview job
        </button>
        <button className="button primary" type="submit" disabled={saving}>
          {saving ? 'Publishing...' : 'Publish job'}
        </button>
      </div>

      {preview && (
        <Dialog title={preview.title} onClose={() => setPreview(null)}>
          <div className="eyebrow">JOB PREVIEW</div>
          <div className="ws-detail-list">
            <div>
              <span>Location</span>
              <strong>{preview.city}</strong>
            </div>
            <div>
              <span>Pay amount</span>
              <strong>₹{preview.pay}</strong>
            </div>
          </div>
          <p>{preview.description}</p>
          <button type="button" className="button secondary" onClick={() => setPreview(null)}>
            Edit job
          </button>
        </Dialog>
      )}
    </form>
  )
}

export function SettingsForm() {
  const { sessionMeta, logout, logoutAll } = useAuth()
  const [prefs, setPrefs] = useState({
    applicationUpdates: true,
    shiftReminders: true,
    productNews: false,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState('')
  const [error, setError] = useState('')

  const { data: activeSessions = [] } = useSWR(
    'auth-active-sessions',
    async () => {
      try {
        const res = await api.get('/api/auth/sessions')
        return res.data?.data?.sessions || []
      } catch {
        return []
      }
    },
    { shouldRetryOnError: false }
  )

  useEffect(() => {
    let active = true
    api
      .get('/api/users/me')
      .then(res => {
        if (!active) return
        const userPrefs = res.data?.data?.user?.preferences
        if (userPrefs) {
          setPrefs({
            applicationUpdates: Boolean(userPrefs.applicationUpdates ?? true),
            shiftReminders: Boolean(userPrefs.shiftReminders ?? true),
            productNews: Boolean(userPrefs.productNews ?? false),
          })
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaved('')
    setError('')
    setSaving(true)
    try {
      await api.patch('/api/users/me', { preferences: prefs })
      setSaved('Preferences saved.')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to save preferences.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="ws-panel" role="status">
        Loading preferences...
      </div>
    )
  }

  return (
    <form className="ws-form" onSubmit={handleSubmit}>
      <FormSection title="Account preferences" text="Choose how you want to hear from ShiftMatch.">
        <label className="ws-check">
          <input
            type="checkbox"
            checked={prefs.applicationUpdates}
            onChange={e => {
              setSaved('')
              setPrefs(p => ({ ...p, applicationUpdates: e.target.checked }))
            }}
          />{' '}
          Application and opportunity updates
        </label>
        <label className="ws-check">
          <input
            type="checkbox"
            checked={prefs.shiftReminders}
            onChange={e => {
              setSaved('')
              setPrefs(p => ({ ...p, shiftReminders: e.target.checked }))
            }}
          />{' '}
          Shift and schedule reminders
        </label>
        <label className="ws-check">
          <input
            type="checkbox"
            checked={prefs.productNews}
            onChange={e => {
              setSaved('')
              setPrefs(p => ({ ...p, productNews: e.target.checked }))
            }}
          />{' '}
          Product news and updates
        </label>
      </FormSection>
      {error && (
        <p className="ws-form-error" role="alert">
          {error}
        </p>
      )}
      <div className="ws-form-actions">
        <button className="button primary" type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save preferences'}
        </button>
        {saved && <span role="status">{saved}</span>}
      </div>

      <FormSection
        title="Session & JWT token expiry"
        text="Manage your active sessions and review token expiration settings."
      >
        <div className="ws-detail-list" style={{ gridColumn: '1 / -1' }}>
          <div>
            <span>Access token lifetime</span>
            <strong>{sessionMeta?.accessExpiresIn || '15m'}</strong>
          </div>
          <div>
            <span>Session lifetime</span>
            <strong>{sessionMeta?.refreshExpiresIn || '7d'}</strong>
          </div>
          {sessionMeta?.sessionExpiresAt && (
            <div>
              <span>Current session expires</span>
              <strong>{new Date(sessionMeta.sessionExpiresAt).toLocaleString()}</strong>
            </div>
          )}
          <div>
            <span>Active sessions</span>
            <strong>{activeSessions.length}</strong>
          </div>
        </div>
        <div className="ws-form-actions" style={{ gridColumn: '1 / -1' }}>
          <button type="button" className="button secondary" onClick={() => logout()}>
            Log out this device
          </button>
          <button type="button" className="button secondary" onClick={() => logoutAll()}>
            Log out all devices
          </button>
        </div>
      </FormSection>
    </form>
  )
}

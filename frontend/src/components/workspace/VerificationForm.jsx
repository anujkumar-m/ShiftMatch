import { useState } from 'react'
import { api, getApiErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import EmailOtpVerification from '../EmailOtpVerification'

export default function VerificationForm({ employerProfile, onSubmitted, submitLabel = 'Submit verification' }) {
  const { user } = useAuth()
  const [contactName, setContactName] = useState(user?.name || user?.fullName || '')
  const [contactPhone, setContactPhone] = useState(user?.phone || '')
  const [contactEmail, setContactEmail] = useState(user?.email || '')
  const [businessName, setBusinessName] = useState(employerProfile?.employerName || '')
  const [registrationOrIdType, setRegistrationOrIdType] = useState('')
  const [registrationOrIdNumber, setRegistrationOrIdNumber] = useState('')
  const [address, setAddress] = useState(employerProfile?.location?.label || '')
  const [additionalNotes, setAdditionalNotes] = useState('')
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [otpToken, setOtpToken] = useState('')

  const emailAlreadyVerified = Boolean(
    user?.emailVerified &&
      String(contactEmail || '').trim().toLowerCase() === String(user?.email || '').trim().toLowerCase()
  )
  const isOtpReady = emailAlreadyVerified || Boolean(otpToken)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!isOtpReady) {
      setError('Please verify your email with the OTP sent via Brevo before submitting.')
      return
    }
    setMessage('')
    setError('')
    setSubmitting(true)
    try {
      const form = new FormData()
      form.append('documentTitle', registrationOrIdType.trim() || 'Supporting verification evidence')
      form.append('contactName', contactName.trim())
      form.append('contactPhone', contactPhone.trim())
      form.append('contactEmail', contactEmail.trim())
      form.append('businessName', businessName.trim())
      form.append('registrationOrIdType', registrationOrIdType.trim())
      form.append('registrationOrIdNumber', registrationOrIdNumber.trim())
      form.append('address', address.trim())
      form.append('additionalNotes', additionalNotes.trim())
      if (employerProfile?.id) form.append('employerProfileId', employerProfile.id)
      if (file) form.append('file', file)

      await api.post('/api/verification/submit', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      setFile(null)
      setMessage('Verification details submitted for administrator review.')
      if (onSubmitted) await onSubmitted()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to submit verification request.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="ws-panel ws-form-section" onSubmit={handleSubmit}>
      <div className="ws-section-title">
        <h2>Submit verification details</h2>
        <p>Provide your contact, identity/business details, and supporting evidence for review.</p>
      </div>

      <div className="ws-form-grid">
        <label className="ws-field">
          <span>Authorized contact name<span className="required-mark" aria-hidden="true">*</span></span>
          <input
            value={contactName}
            onChange={e => setContactName(e.target.value)}
            placeholder="Full name"
            required
          />
        </label>

        <label className="ws-field">
          <span>Contact phone<span className="required-mark" aria-hidden="true">*</span></span>
          <input
            type="tel"
            value={contactPhone}
            onChange={e => setContactPhone(e.target.value)}
            placeholder="e.g. +91 9876543210"
            required
          />
        </label>

        <label className="ws-field">
          <span>Contact email<span className="required-mark" aria-hidden="true">*</span></span>
          <input
            type="email"
            value={contactEmail}
            onChange={e => setContactEmail(e.target.value)}
            placeholder="name@business.com"
            required
          />
        </label>

        <label className="ws-field">
          <span>Business / workplace name<span className="required-mark" aria-hidden="true">*</span></span>
          <input
            value={businessName}
            onChange={e => setBusinessName(e.target.value)}
            placeholder="Company, shop, or employer name"
            required
          />
        </label>

        <label className="ws-field">
          <span>ID or registration document type<span className="required-mark" aria-hidden="true">*</span></span>
          <input
            value={registrationOrIdType}
            onChange={e => setRegistrationOrIdType(e.target.value)}
            placeholder="e.g. Aadhaar, PAN, GSTIN, Shop Licence, Utility Bill"
            required
          />
        </label>

        <label className="ws-field">
          <span>ID or registration number<span className="required-mark" aria-hidden="true">*</span></span>
          <input
            value={registrationOrIdNumber}
            onChange={e => setRegistrationOrIdNumber(e.target.value)}
            placeholder="Enter document or registration number"
            required
          />
        </label>

        <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
          <span>Full business / workplace address<span className="required-mark" aria-hidden="true">*</span></span>
          <input
            value={address}
            onChange={e => setAddress(e.target.value)}
            placeholder="Street, area, city, district, state, pincode"
            required
          />
        </label>

        <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
          <span>Upload supporting document (PDF, JPG, PNG, WEBP)<span className="required-mark" aria-hidden="true">*</span></span>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            onChange={e => setFile(e.target.files?.[0] || null)}
            required
          />
        </label>

        <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
          <span>Other details (optional)</span>
          <textarea
            rows="3"
            value={additionalNotes}
            onChange={e => setAdditionalNotes(e.target.value)}
            placeholder="Any additional business or verification details"
          />
        </label>

        <div style={{ gridColumn: '1 / -1' }}>
          <EmailOtpVerification
            email={contactEmail}
            name={contactName}
            purpose="verification"
            verified={isOtpReady}
            onVerified={setOtpToken}
          />
        </div>
      </div>

      {error && (
        <p className="ws-form-error" role="alert">
          {error}
        </p>
      )}

      <div className="ws-form-actions">
        <button className="button primary" type="submit" disabled={submitting || !isOtpReady}>
          {submitting ? 'Submitting...' : submitLabel}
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

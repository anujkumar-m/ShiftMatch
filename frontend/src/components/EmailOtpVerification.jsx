import { useEffect, useState } from 'react'
import { CheckCircle2, MailCheck } from 'lucide-react'
import { api, getApiErrorMessage } from '../services/api'

export default function EmailOtpVerification({
  email = '',
  name = '',
  purpose = 'registration',
  verified = false,
  onVerified,
}) {
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const trimmedEmail = String(email || '').trim().toLowerCase()
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)

  useEffect(() => {
    setOtpSent(false)
    setOtp('')
    setStatus('')
    setError('')
    onVerified?.('')
  }, [trimmedEmail])

  async function handleSendOtp() {
    if (!validEmail) {
      setError('Enter a valid email address first.')
      return
    }
    setError('')
    setStatus('')
    setSending(true)
    try {
      await api.post('/api/auth/otp/send', {
        email: trimmedEmail,
        name: String(name || '').trim(),
        purpose,
      })
      setOtpSent(true)
      setStatus(`6-digit OTP sent to ${trimmedEmail} via Brevo.`)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to send OTP email.'))
    } finally {
      setSending(false)
    }
  }

  async function handleVerifyOtp() {
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit OTP code from your email.')
      return
    }
    setError('')
    setStatus('')
    setVerifying(true)
    try {
      const res = await api.post('/api/auth/otp/verify', {
        email: trimmedEmail,
        otp: otp.trim(),
        purpose,
      })
      const token = res.data?.data?.verificationToken || 'verified'
      onVerified?.(token)
      setStatus('Email verified via OTP.')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid OTP code.'))
    } finally {
      setVerifying(false)
    }
  }

  if (verified) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 12px',
          borderRadius: '10px',
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          color: '#065f46',
          fontSize: '13px',
          fontWeight: 600,
        }}
      >
        <CheckCircle2 size={16} /> Email verified via OTP ({trimmedEmail})
      </div>
    )
  }

  return (
    <div
      style={{
        padding: '12px',
        borderRadius: '10px',
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        display: 'grid',
        gap: '10px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <MailCheck size={15} /> Email OTP Authentication
        </span>
        <button
          type="button"
          className="button secondary"
          style={{ padding: '7px 12px', fontSize: '12px' }}
          disabled={!validEmail || sending}
          onClick={handleSendOtp}
        >
          {sending ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
        </button>
      </div>

      {otpSent && (
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Enter 6-digit OTP"
            aria-label="Email OTP code"
            style={{ flex: 1 }}
          />
          <button
            type="button"
            className="button primary"
            style={{ padding: '9px 14px', fontSize: '13px' }}
            disabled={verifying || otp.length !== 6}
            onClick={handleVerifyOtp}
          >
            {verifying ? 'Verifying...' : 'Verify OTP'}
          </button>
        </div>
      )}

      {status && <small style={{ color: '#0369a1' }}>{status}</small>}
      {error && <small style={{ color: '#dc2626' }}>{error}</small>}
    </div>
  )
}

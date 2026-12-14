import env from '../config/env.js'
import HTTP_STATUS from '../constants/httpStatus.js'
import ApiError from '../utils/ApiError.js'

export async function sendOtpEmail({ to, name = 'User', otp, purpose = 'verification' }) {
  if (env.NODE_ENV === 'test') {
    return { skipped: true }
  }

  const apiKey = String(env.BREVO_API_KEY || '').trim()
  const senderEmail = String(env.BREVO_SENDER_EMAIL || env.EMAIL_FROM || '').trim()

  if (!apiKey) {
    throw new ApiError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'Brevo email service is not configured. Set BREVO_API_KEY in backend/.env.'
    )
  }
  if (!senderEmail) {
    throw new ApiError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'Brevo sender email is not configured. Set BREVO_SENDER_EMAIL in backend/.env.'
    )
  }

  const purposeLabel =
    purpose === 'registration'
      ? 'account registration'
      : purpose === 'profile'
        ? 'profile completion'
        : 'verification'

  const response = await fetch(env.BREVO_API_URL, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: {
        name: env.BREVO_SENDER_NAME || 'ShiftMatch',
        email: senderEmail,
      },
      to: [{ email: to, name: name || to }],
      subject: `Your ShiftMatch OTP: ${otp}`,
      htmlContent: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="margin:0 0 8px;color:#0f172a;">ShiftMatch Verification Code</h2>
          <p style="color:#475569;margin:0 0 18px;">Hello ${name || 'there'}, use the OTP below to complete your ${purposeLabel}:</p>
          <div style="font-size:28px;font-weight:700;letter-spacing:6px;color:#2563eb;background:#f8fafc;padding:14px 20px;border-radius:8px;text-align:center;margin-bottom:18px;">
            ${otp}
          </div>
          <p style="color:#64748b;font-size:13px;margin:0;">This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
        </div>
      `,
    }),
  })

  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new ApiError(
      HTTP_STATUS.BAD_GATEWAY,
      `Failed to send OTP via Brevo (${response.status}): ${errText || 'Upstream error'}`
    )
  }

  return response.json().catch(() => ({ sent: true }))
}

import crypto from 'node:crypto'
import env from '../config/env.js'
import HTTP_STATUS from '../constants/httpStatus.js'
import { ACCOUNT_STATUSES, ROLES, SELF_ASSIGNABLE_ROLES } from '../constants/roles.js'
import OtpChallenge from '../models/otpChallenge.model.js'
import Session from '../models/session.model.js'
import User from '../models/user.model.js'
import ApiError from '../utils/ApiError.js'
import { sendOtpEmail } from './email.service.js'
import {
  comparePassword,
  generateRandomToken,
  hashPassword,
  hashToken,
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/security.js'

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000
const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000

function resolveRegistrationRoles({ role, roles }) {
  if (role === ROLES.ADMIN || (Array.isArray(roles) && roles.includes(ROLES.ADMIN))) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Administrator role cannot be self-assigned')
  }

  if (Array.isArray(roles) && roles.length > 0) {
    const unique = [...new Set(roles)]
    const invalid = unique.filter(r => !SELF_ASSIGNABLE_ROLES.includes(r))
    if (invalid.length > 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Unsupported role(s): ${invalid.join(', ')}`)
    }
    return unique
  }

  if (role === 'both') {
    return [ROLES.WORKER, ROLES.EMPLOYER]
  }
  if (!role) {
    return [ROLES.WORKER]
  }
  if (!SELF_ASSIGNABLE_ROLES.includes(role)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Unsupported role: ${role}`)
  }
  return [role]
}

function buildAccessPayload(user) {
  return {
    sub: String(user._id),
    roles: user.roles,
    activeRole: user.activeRole,
    iatMs: Date.now(),
  }
}

async function createSessionTokens(user, { userAgent = '', ipAddress = '', familyId = null } = {}) {
  const sessionFamilyId = familyId || generateRandomToken(16)
  const accessToken = signAccessToken(buildAccessPayload(user))
  const refreshToken = signRefreshToken({
    sub: String(user._id),
    familyId: sessionFamilyId,
    jti: generateRandomToken(12),
  })

  const refreshTtlMs = parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN, 7 * 24 * 60 * 60 * 1000)
  const tokenHash = hashToken(refreshToken)

  await Session.create({
    user: user._id,
    tokenHash,
    familyId: sessionFamilyId,
    userAgent: String(userAgent || '').slice(0, 255),
    ipAddress: String(ipAddress || '').slice(0, 64),
    expiresAt: new Date(Date.now() + refreshTtlMs),
  })

  return { accessToken, refreshToken, tokenHash }
}

export async function registerUser(payload) {
  const fullName = (payload.fullName || payload.name || '').trim()
  const email = payload.email.trim().toLowerCase()
  const phone = (payload.phone || payload.mobile || '').trim() || null
  const roles = resolveRegistrationRoles({ role: payload.role, roles: payload.roles })

  const existing = await User.findOne({ email }).lean()
  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'An account with this email already exists')
  }

  const passwordHash = await hashPassword(payload.password)
  const verificationToken = generateRandomToken(32)

  let emailVerified = false
  if (payload.otpVerificationToken) {
    const challenge = await OtpChallenge.findOne({
      email,
      purpose: 'registration',
      verified: true,
      verificationTokenHash: hashToken(payload.otpVerificationToken),
      expiresAt: { $gt: new Date() },
    })
    if (!challenge) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'OTP verification has expired. Please verify your email again.')
    }
    emailVerified = true
    await OtpChallenge.deleteMany({ email, purpose: 'registration' })
  }

  const user = await User.create({
    fullName,
    email,
    phone,
    passwordHash,
    roles,
    activeRole: roles[0],
    accountStatus: ACCOUNT_STATUSES.ACTIVE,
    emailVerified,
    emailVerificationTokenHash: hashToken(verificationToken),
    emailVerificationExpiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
  })

  return {
    user: user.toSafeObject(),
    ...(env.NODE_ENV === 'test' ? { verificationToken } : {}),
  }
}

export async function loginUser({ email, identifier, password, userAgent, ipAddress }) {
  const lookupValue = (email || identifier || '').trim()
  const normalizedEmail = lookupValue.toLowerCase()

  const user = await User.findOne({
    $or: [{ email: normalizedEmail }, { phone: lookupValue }],
  }).select('+passwordHash')

  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid credentials')
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash)
  if (!isPasswordValid) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid credentials')
  }

  if (user.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      `Account is ${user.accountStatus}. Please contact support.`
    )
  }

  const { accessToken, refreshToken } = await createSessionTokens(user, { userAgent, ipAddress })
  return {
    user: user.toSafeObject(),
    accessToken,
    refreshToken,
  }
}

export async function refreshUserSession({ refreshToken, userAgent, ipAddress }) {
  if (!refreshToken) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Refresh token is required')
  }

  let decoded
  try {
    decoded = verifyRefreshToken(refreshToken)
  } catch {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid or expired refresh token')
  }

  const currentHash = hashToken(refreshToken)
  const existingSession = await Session.findOne({ tokenHash: currentHash })

  if (!existingSession) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Session not found or expired')
  }

  // Refresh-token reuse detection: revoke the entire token family if a rotated/revoked token is reused
  if (existingSession.revokedAt) {
    await Session.updateMany(
      { familyId: existingSession.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    )
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Session revoked due to token reuse')
  }

  const user = await User.findById(decoded.sub)
  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User account not found')
  }

  if (user.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, `Account is ${user.accountStatus}`)
  }

  const { accessToken, refreshToken: nextRefreshToken, tokenHash: nextHash } =
    await createSessionTokens(user, {
      userAgent,
      ipAddress,
      familyId: existingSession.familyId,
    })

  existingSession.revokedAt = new Date()
  existingSession.replacedByTokenHash = nextHash
  await existingSession.save()

  return {
    user: user.toSafeObject(),
    accessToken,
    refreshToken: nextRefreshToken,
  }
}

export async function logoutUserSession(refreshToken) {
  if (!refreshToken) return
  const tokenHash = hashToken(refreshToken)
  await Session.updateOne(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}

export async function logoutAllUserSessions(userId) {
  await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}

export async function listActiveUserSessions(userId) {
  const sessions = await Session.find({
    user: userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .limit(10)

  return sessions.map(s => ({
    id: String(s._id),
    userAgent: s.userAgent || 'Unknown device',
    ipAddress: s.ipAddress || '',
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
  }))
}

export async function switchUserActiveRole({ user, activeRole }) {
  if (activeRole === ROLES.ADMIN) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Administrator access cannot be switched via this endpoint')
  }

  if (!user.roles.includes(activeRole)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      `Your account does not have the ${activeRole} role`
    )
  }

  user.activeRole = activeRole
  await user.save()

  const accessToken = signAccessToken(buildAccessPayload(user))
  return {
    user: user.toSafeObject(),
    accessToken,
  }
}

export async function requestPasswordReset(email) {
  const normalized = email.trim().toLowerCase()
  const user = await User.findOne({ email: normalized })
  if (!user || user.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
    return {}
  }

  const resetToken = generateRandomToken(32)
  user.passwordResetTokenHash = hashToken(resetToken)
  user.passwordResetExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS)
  await user.save()

  return env.NODE_ENV === 'test' ? { resetToken } : {}
}

export async function resetUserPassword({ token, password }) {
  const tokenHash = hashToken(token)
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt')

  if (!user) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid or expired password reset token')
  }

  user.passwordHash = await hashPassword(password)
  user.passwordChangedAt = new Date()
  user.passwordResetTokenHash = null
  user.passwordResetExpiresAt = null
  await user.save()

  await Session.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}

export async function verifyUserEmail(token) {
  const tokenHash = hashToken(token)
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt')

  if (!user) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid or expired verification token')
  }

  user.emailVerified = true
  user.emailVerificationTokenHash = null
  user.emailVerificationExpiresAt = null
  await user.save()

  return user.toSafeObject()
}

export async function resendEmailVerification(email) {
  const normalized = email.trim().toLowerCase()
  const user = await User.findOne({ email: normalized })
  if (!user || user.emailVerified || user.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
    return {}
  }

  const verificationToken = generateRandomToken(32)
  user.emailVerificationTokenHash = hashToken(verificationToken)
  user.emailVerificationExpiresAt = new Date(Date.now() + VERIFY_TOKEN_TTL_MS)
  await user.save()

  return env.NODE_ENV === 'test' ? { verificationToken } : {}
}

export async function sendEmailOtp({ email, name = '', purpose = 'registration' }) {
  const normalized = email.trim().toLowerCase()

  if (purpose === 'registration') {
    const existing = await User.findOne({ email: normalized }).lean()
    if (existing) {
      throw new ApiError(HTTP_STATUS.CONFLICT, 'An account with this email already exists')
    }
  }

  const otp = String(crypto.randomInt(100000, 1000000))
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

  await OtpChallenge.deleteMany({ email: normalized, purpose })
  await OtpChallenge.create({
    email: normalized,
    purpose,
    otpHash: hashToken(otp),
    expiresAt,
  })

  await sendOtpEmail({ to: normalized, name, otp, purpose })

  return {
    email: normalized,
    expiresInSeconds: 600,
    ...(env.NODE_ENV === 'test' ? { otp } : {}),
  }
}

export async function verifyEmailOtp({ email, otp, purpose = 'registration', authenticatedUserId = null }) {
  const normalized = email.trim().toLowerCase()
  const challenge = await OtpChallenge.findOne({
    email: normalized,
    purpose,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 })

  if (!challenge) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'OTP expired or not requested. Please request a new code.')
  }

  if (challenge.attempts >= 5) {
    await challenge.deleteOne()
    throw new ApiError(HTTP_STATUS.TOO_MANY_REQUESTS, 'Too many invalid OTP attempts. Please request a new code.')
  }

  if (challenge.otpHash !== hashToken(String(otp).trim())) {
    challenge.attempts += 1
    await challenge.save()
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid OTP code. Please check your email and try again.')
  }

  const verificationToken = generateRandomToken(24)
  challenge.verified = true
  challenge.verificationTokenHash = hashToken(verificationToken)
  await challenge.save()

  if (authenticatedUserId) {
    await User.updateOne(
      { _id: authenticatedUserId, email: normalized },
      { $set: { emailVerified: true } }
    )
  }

  return {
    verified: true,
    verificationToken,
  }
}

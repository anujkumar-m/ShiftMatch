import env from '../config/env.js'
import HTTP_STATUS from '../constants/httpStatus.js'
import * as authService from '../services/auth.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'
import { clearAuthCookies, COOKIE_NAMES, setAuthCookies } from '../utils/cookies.js'
import { parseDurationToMs } from '../utils/security.js'

function buildSessionMeta(accessExpMs = null) {
  const accessTtlMs = parseDurationToMs(env.JWT_ACCESS_EXPIRES_IN, 15 * 60 * 1000)
  const refreshTtlMs = parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN, 7 * 24 * 60 * 60 * 1000)
  return {
    accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
    accessExpiresAt: new Date(accessExpMs || Date.now() + accessTtlMs).toISOString(),
    sessionExpiresAt: new Date(Date.now() + refreshTtlMs).toISOString(),
  }
}

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Account registered successfully',
    data: result,
  })
})

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.loginUser({
    email: req.body.email,
    identifier: req.body.identifier,
    password: req.body.password,
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  })

  setAuthCookies(res, {
    accessToken,
    refreshToken,
    rememberMe: req.body.rememberMe !== false,
  })

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Logged in successfully',
    data: { user, accessToken, session: buildSessionMeta() },
  })
})

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN]
  await authService.logoutUserSession(refreshToken)
  clearAuthCookies(res)

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Logged out successfully',
    data: {},
  })
})

export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN] || req.body?.refreshToken
  const result = await authService.refreshUserSession({
    refreshToken,
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  })

  setAuthCookies(res, {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  })

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Session refreshed successfully',
    data: { user: result.user, accessToken: result.accessToken, session: buildSessionMeta() },
  })
})

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Authenticated user retrieved',
    data: { user: req.user.toSafeObject(), session: buildSessionMeta(req.tokenExpMs) },
  })
})

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAllUserSessions(req.user._id)
  clearAuthCookies(res)

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Logged out from all devices successfully',
    data: {},
  })
})

export const getSessions = asyncHandler(async (req, res) => {
  const sessions = await authService.listActiveUserSessions(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Active sessions retrieved',
    data: { sessions, session: buildSessionMeta(req.tokenExpMs) },
  })
})

export const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.requestPasswordReset(req.body.email)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'If an account with that email exists, password reset instructions have been sent.',
    data,
  })
})

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetUserPassword({
    token: req.body.token,
    password: req.body.password,
  })
  clearAuthCookies(res)

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Password has been reset successfully',
    data: {},
  })
})

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await authService.verifyUserEmail(req.body.token)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Email verified successfully',
    data: { user },
  })
})

export const resendVerification = asyncHandler(async (req, res) => {
  const data = await authService.resendEmailVerification(req.body.email)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'If the account exists and is unverified, a verification link has been sent.',
    data,
  })
})

export const switchActiveRole = asyncHandler(async (req, res) => {
  const { user, accessToken } = await authService.switchUserActiveRole({
    user: req.user,
    activeRole: req.body.activeRole,
  })

  setAuthCookies(res, { accessToken })

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: `Active role switched to ${user.activeRole}`,
    data: { user },
  })
})

export const sendOtp = asyncHandler(async (req, res) => {
  const data = await authService.sendEmailOtp({
    email: req.body.email,
    name: req.body.name,
    purpose: req.body.purpose,
  })
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'OTP sent to your email address',
    data,
  })
})

export const verifyOtp = asyncHandler(async (req, res) => {
  const data = await authService.verifyEmailOtp({
    email: req.body.email,
    otp: req.body.otp,
    purpose: req.body.purpose,
    authenticatedUserId: req.user?._id || null,
  })
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Email verified successfully via OTP',
    data,
  })
})

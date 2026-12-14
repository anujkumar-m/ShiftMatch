import HTTP_STATUS from '../constants/httpStatus.js'
import { ACCOUNT_STATUSES } from '../constants/roles.js'
import User from '../models/user.model.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { COOKIE_NAMES } from '../utils/cookies.js'
import { verifyAccessToken } from '../utils/security.js'

function extractAccessToken(req) {
  if (req.cookies?.[COOKIE_NAMES.ACCESS_TOKEN]) {
    return req.cookies[COOKIE_NAMES.ACCESS_TOKEN]
  }
  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  return null
}

async function resolveAuthenticatedUser(token) {
  const decoded = verifyAccessToken(token)
  if (!decoded?.sub) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid authentication token')
  }

  const user = await User.findById(decoded.sub).select('+passwordChangedAt')
  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User account no longer exists')
  }

  if (user.passwordChangedAt) {
    const issuedAtMs = decoded.iatMs ?? (decoded.iat ? decoded.iat * 1000 : 0)
    if (issuedAtMs < user.passwordChangedAt.getTime()) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Password was recently changed. Please log in again.')
    }
  }

  return { user, tokenExpMs: decoded.exp ? decoded.exp * 1000 : null }
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req)
  if (!token) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required')
  }

  try {
    const { user, tokenExpMs } = await resolveAuthenticatedUser(token)
    req.user = user
    req.tokenExpMs = tokenExpMs
    next()
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid or expired authentication token')
  }
})

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req)
  if (!token) {
    req.user = null
    return next()
  }

  try {
    const { user, tokenExpMs } = await resolveAuthenticatedUser(token)
    req.user = user
    req.tokenExpMs = tokenExpMs
  } catch {
    req.user = null
  }
  return next()
})

export function requireActiveAccount(req, _res, next) {
  if (!req.user) {
    return next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required'))
  }
  if (req.user.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
    return next(
      new ApiError(
        HTTP_STATUS.FORBIDDEN,
        `Account is ${req.user.accountStatus}. Access denied.`
      )
    )
  }
  return next()
}

export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required'))
    }
    const userRoles = Array.isArray(req.user.roles) ? req.user.roles : []
    const isAuthorized = userRoles.some(role => allowedRoles.includes(role))
    if (!isAuthorized) {
      return next(
        new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to perform this action')
      )
    }
    return next()
  }
}

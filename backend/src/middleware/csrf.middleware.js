import env from '../config/env.js'
import HTTP_STATUS from '../constants/httpStatus.js'
import ApiError from '../utils/ApiError.js'
import { COOKIE_NAMES } from '../utils/cookies.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next()
  }

  const hasAuthCookie = Boolean(
    req.cookies?.[COOKIE_NAMES.ACCESS_TOKEN] || req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN]
  )
  if (!hasAuthCookie) {
    return next()
  }

  const allowedOrigins = env.CLIENT_URL.split(',')
    .map(origin => origin.trim())
    .filter(Boolean)

  const origin = req.headers.origin
  if (origin && !allowedOrigins.includes(origin)) {
    return next(new ApiError(HTTP_STATUS.FORBIDDEN, 'Invalid request origin'))
  }

  const csrfHeader = req.headers['x-csrf-token']
  const csrfCookie = req.cookies?.[COOKIE_NAMES.CSRF_TOKEN]
  if (csrfHeader && csrfCookie && csrfHeader !== csrfCookie) {
    return next(new ApiError(HTTP_STATUS.FORBIDDEN, 'Invalid CSRF token'))
  }

  return next()
}

import env from '../config/env.js'
import { generateRandomToken, parseDurationToMs } from './security.js'

export const COOKIE_NAMES = Object.freeze({
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  CSRF_TOKEN: 'csrfToken',
})

function baseCookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  }
}

export function setAuthCookies(res, { accessToken, refreshToken, rememberMe = true }) {
  const accessMaxAge = parseDurationToMs(env.JWT_ACCESS_EXPIRES_IN, 15 * 60 * 1000)
  const refreshMaxAge = parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN, 7 * 24 * 60 * 60 * 1000)

  res.cookie(COOKIE_NAMES.ACCESS_TOKEN, accessToken, {
    ...baseCookieOptions(),
    maxAge: accessMaxAge,
  })

  if (refreshToken) {
    res.cookie(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, {
      ...baseCookieOptions(),
      ...(rememberMe ? { maxAge: refreshMaxAge } : {}),
    })
  }

  // Readable CSRF token cookie for double-submit protection on state-changing browser requests
  res.cookie(COOKIE_NAMES.CSRF_TOKEN, generateRandomToken(16), {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    maxAge: refreshMaxAge,
  })
}

export function clearAuthCookies(res) {
  const opts = baseCookieOptions()
  res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, opts)
  res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, opts)
  res.clearCookie(COOKIE_NAMES.CSRF_TOKEN, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  })
}

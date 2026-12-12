import rateLimit from 'express-rate-limit'
import HTTP_STATUS from '../constants/httpStatus.js'

export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 200, message = 'Too many requests, please try again later.' } = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        message,
        errors: [],
      })
    },
  })
}

export const apiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
})

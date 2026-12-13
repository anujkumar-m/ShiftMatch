import { ZodError } from 'zod'
import HTTP_STATUS from '../constants/httpStatus.js'
import ApiError from '../utils/ApiError.js'
import { sendError } from '../utils/apiResponse.js'
import env from '../config/env.js'

export function notFoundHandler(req, _res, next) {
  next(new ApiError(HTTP_STATUS.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`))
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR
  let message = err.message || 'Something went wrong'
  let errors = Array.isArray(err.errors) ? err.errors : []

  if (err instanceof ZodError) {
    statusCode = HTTP_STATUS.BAD_REQUEST
    message = 'Validation failed'
    errors = err.issues.map(issue => ({
      field: issue.path.join('.'),
      message: issue.message,
    }))
  } else if (err.name === 'ValidationError') {
    statusCode = HTTP_STATUS.BAD_REQUEST
    message = 'Validation failed'
    errors = Object.values(err.errors || {}).map(item => ({
      field: item.path,
      message: item.message,
    }))
  } else if (err.name === 'CastError') {
    statusCode = HTTP_STATUS.BAD_REQUEST
    message = `Invalid ${err.path}: ${err.value}`
  } else if (err.code === 11000) {
    statusCode = HTTP_STATUS.CONFLICT
    const fields = Object.keys(err.keyPattern || {})
    message = fields.length ? `Duplicate value for ${fields.join(', ')}` : 'Duplicate resource'
  } else if (err.type === 'entity.parse.failed') {
    statusCode = HTTP_STATUS.BAD_REQUEST
    message = 'Malformed JSON payload'
  }

  if (env.NODE_ENV !== 'test' && statusCode >= 500) {
    console.error('[ErrorHandler]', err)
  }

  // Prevent internal error message leakage in production for 500-level failures
  if (env.NODE_ENV === 'production' && statusCode >= 500) {
    message = 'Internal server error'
    errors = []
  }

  return sendError(res, { statusCode, message, errors })
}

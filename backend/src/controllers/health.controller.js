import HTTP_STATUS from '../constants/httpStatus.js'
import { getApiHealth, getDatabaseHealth } from '../services/health.service.js'
import { sendError, sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const checkHealth = asyncHandler(async (_req, res) => {
  const data = getApiHealth()
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'API is healthy',
    data,
  })
})

export const checkDatabaseHealth = asyncHandler(async (_req, res) => {
  const dbStatus = getDatabaseHealth()
  if (dbStatus.status !== 'connected') {
    return sendError(res, {
      statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
      message: dbStatus.configured
        ? `Database is currently ${dbStatus.status}`
        : 'Database URI is not configured',
      errors: [dbStatus],
    })
  }

  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'MongoDB connected successfully',
    data: dbStatus,
  })
})

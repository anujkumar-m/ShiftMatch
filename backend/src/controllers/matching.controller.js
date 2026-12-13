import HTTP_STATUS from '../constants/httpStatus.js'
import * as matchingService from '../services/matching.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const getMatchedJobs = asyncHandler(async (req, res) => {
  const data = await matchingService.getMatchedJobsForWorker(req.user._id, req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Matched jobs retrieved',
    data,
  })
})

export const getMatchedWorkers = asyncHandler(async (req, res) => {
  const data = await matchingService.getMatchedWorkersForEmployerJob(
    req.user._id,
    req.query.jobId,
    req.query
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Matched workers retrieved',
    data,
  })
})

export const getRecommendations = asyncHandler(async (req, res) => {
  const data = await matchingService.getUnifiedRecommendations(req.user, req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Recommendations retrieved',
    data,
  })
})

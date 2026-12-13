import HTTP_STATUS from '../constants/httpStatus.js'
import * as interviewService from '../services/interview.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const scheduleInterview = asyncHandler(async (req, res) => {
  const interview = await interviewService.scheduleInterview(
    req.user._id,
    req.params.applicationId,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Interview scheduled successfully',
    data: { interview },
  })
})

export const getWorkerInterviews = asyncHandler(async (req, res) => {
  const interviews = await interviewService.listWorkerInterviews(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Worker interviews retrieved',
    data: { interviews },
  })
})

export const getEmployerInterviews = asyncHandler(async (req, res) => {
  const interviews = await interviewService.listEmployerInterviews(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer interviews retrieved',
    data: { interviews },
  })
})

export const updateInterview = asyncHandler(async (req, res) => {
  const interview = await interviewService.updateInterview(
    req.params.interviewId,
    req.user._id,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Interview updated successfully',
    data: { interview },
  })
})

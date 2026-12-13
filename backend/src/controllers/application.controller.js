import HTTP_STATUS from '../constants/httpStatus.js'
import * as applicationService from '../services/application.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const applyToJob = asyncHandler(async (req, res) => {
  const application = await applicationService.applyToJob(req.user._id, req.params.jobId, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Application submitted successfully',
    data: { application },
  })
})

export const getWorkerApplications = asyncHandler(async (req, res) => {
  const result = await applicationService.getWorkerApplications(req.user._id, req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Worker applications retrieved',
    data: result,
  })
})

export const getEmployerApplications = asyncHandler(async (req, res) => {
  const result = await applicationService.getEmployerApplications(req.user._id, req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer applications retrieved',
    data: result,
  })
})

export const getJobApplications = asyncHandler(async (req, res) => {
  const result = await applicationService.getJobApplicationsForEmployer(
    req.user._id,
    req.params.jobId,
    req.query
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Job applications retrieved',
    data: result,
  })
})

export const getApplicationById = asyncHandler(async (req, res) => {
  const application = await applicationService.getApplicationById(req.params.applicationId, req.user)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Application retrieved',
    data: { application },
  })
})

export const withdrawApplication = asyncHandler(async (req, res) => {
  const application = await applicationService.withdrawApplication(
    req.user._id,
    req.params.applicationId
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Application withdrawn',
    data: { application },
  })
})

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const result = await applicationService.updateApplicationStatusByEmployer(
    req.user._id,
    req.params.applicationId,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: `Application status updated to ${result.application.status}`,
    data: result,
  })
})

export const updateApplicationNotes = asyncHandler(async (req, res) => {
  const application = await applicationService.updateApplicationNotesByEmployer(
    req.user._id,
    req.params.applicationId,
    req.body.employerNotes
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer notes updated',
    data: { application },
  })
})

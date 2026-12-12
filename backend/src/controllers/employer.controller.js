import HTTP_STATUS from '../constants/httpStatus.js'
import * as employerService from '../services/employer.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const createProfile = asyncHandler(async (req, res) => {
  const profile = await employerService.createEmployerProfile(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Employer profile created',
    data: { profile },
  })
})

export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await employerService.getMyEmployerProfile(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer profile retrieved',
    data: { profile },
  })
})

export const updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await employerService.updateMyEmployerProfile(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer profile updated',
    data: { profile },
  })
})

export const getPublicProfile = asyncHandler(async (req, res) => {
  const profile = await employerService.getPublicEmployerProfile(req.params.id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Public employer profile retrieved',
    data: { profile },
  })
})

export const updateLocation = asyncHandler(async (req, res) => {
  const profile = await employerService.updateMyEmployerLocation(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer location updated',
    data: { profile },
  })
})

export const uploadDocument = asyncHandler(async (req, res) => {
  const profile = await employerService.addMyEmployerDocument(req.user._id, req.file, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Supporting document uploaded securely',
    data: { profile },
  })
})

export const getEmployerJobs = asyncHandler(async (req, res) => {
  const data = await employerService.getEmployerPublicJobs(req.params.id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer jobs retrieved',
    data,
  })
})

import HTTP_STATUS from '../constants/httpStatus.js'
import * as verificationService from '../services/verification.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const submitVerification = asyncHandler(async (req, res) => {
  const verification = await verificationService.submitVerificationRequest(
    req.user,
    req.file,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Verification request submitted for review',
    data: { verification },
  })
})

export const getMyVerifications = asyncHandler(async (req, res) => {
  const verifications = await verificationService.getMyVerifications(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Verification requests retrieved',
    data: { verifications },
  })
})

export const getVerificationStatus = asyncHandler(async (req, res) => {
  const verification = await verificationService.getVerificationById(req.params.id, req.user)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Verification status retrieved',
    data: { verification },
  })
})

export const listAdminVerifications = asyncHandler(async (req, res) => {
  const verifications = await verificationService.listVerificationsForAdmin(req.query.status)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Verification queue retrieved',
    data: { verifications },
  })
})

export const reviewAdminVerification = asyncHandler(async (req, res) => {
  const verification = await verificationService.reviewVerificationByAdmin(
    req.params.id,
    req.user,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: `Verification marked as ${verification.status}`,
    data: { verification },
  })
})

export const getAdminVerificationById = asyncHandler(async (req, res) => {
  const verification = await verificationService.getVerificationById(
    req.params.verificationId,
    req.user
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Verification retrieved',
    data: { verification },
  })
})

export const approveAdminVerification = asyncHandler(async (req, res) => {
  const verification = await verificationService.reviewVerificationByAdmin(
    req.params.verificationId,
    req.user,
    { status: 'approved', reviewComments: req.body.reviewComments || '' }
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Verification approved',
    data: { verification },
  })
})

export const rejectAdminVerification = asyncHandler(async (req, res) => {
  const verification = await verificationService.reviewVerificationByAdmin(
    req.params.verificationId,
    req.user,
    { status: 'rejected', reviewComments: req.body.reviewComments || '' }
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Verification rejected',
    data: { verification },
  })
})

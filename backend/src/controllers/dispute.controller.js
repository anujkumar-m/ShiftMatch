import HTTP_STATUS from '../constants/httpStatus.js'
import * as disputeService from '../services/dispute.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const createDispute = asyncHandler(async (req, res) => {
  const dispute = await disputeService.createDispute(
    req.user._id,
    req.params.engagementId,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Dispute submitted successfully',
    data: { dispute },
  })
})

export const getDisputeById = asyncHandler(async (req, res) => {
  const dispute = await disputeService.getDisputeById(req.params.disputeId, req.user)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Dispute retrieved',
    data: { dispute },
  })
})

export const getAdminDisputes = asyncHandler(async (req, res) => {
  const disputes = await disputeService.listDisputesForAdmin(req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin disputes retrieved',
    data: { disputes },
  })
})

export const updateAdminDispute = asyncHandler(async (req, res) => {
  const dispute = await disputeService.updateDisputeByAdmin(
    req.params.disputeId,
    req.user._id,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Dispute updated',
    data: { dispute },
  })
})

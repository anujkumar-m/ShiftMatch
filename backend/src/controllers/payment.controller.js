import HTTP_STATUS from '../constants/httpStatus.js'
import * as paymentService from '../services/payment.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const createPaymentRecord = asyncHandler(async (req, res) => {
  const payment = await paymentService.createPaymentRecord(
    req.user._id,
    req.params.engagementId,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Payment record created',
    data: { payment },
  })
})

export const getWorkerPayments = asyncHandler(async (req, res) => {
  const payments = await paymentService.listWorkerPayments(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Worker payment records retrieved',
    data: { payments },
  })
})

export const getEmployerPayments = asyncHandler(async (req, res) => {
  const payments = await paymentService.listEmployerPayments(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer payment records retrieved',
    data: { payments },
  })
})

export const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await paymentService.getPaymentById(req.params.paymentId, req.user)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Payment record retrieved',
    data: { payment },
  })
})

export const updatePaymentStatus = asyncHandler(async (req, res) => {
  const payment = await paymentService.updatePaymentStatus(
    req.user._id,
    req.params.paymentId,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: `Payment status updated to ${payment.status}`,
    data: { payment },
  })
})

import HTTP_STATUS from '../constants/httpStatus.js'
import * as shiftService from '../services/shift.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const createShift = asyncHandler(async (req, res) => {
  const shift = await shiftService.createShift(req.user._id, req.params.engagementId, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Shift scheduled successfully',
    data: { shift },
  })
})

export const getEngagementShifts = asyncHandler(async (req, res) => {
  const shifts = await shiftService.listEngagementShifts(req.params.engagementId, req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Engagement shifts retrieved',
    data: { shifts },
  })
})

export const updateShift = asyncHandler(async (req, res) => {
  const shift = await shiftService.updateShift(req.user._id, req.params.shiftId, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Shift updated successfully',
    data: { shift },
  })
})

export const deleteShift = asyncHandler(async (req, res) => {
  await shiftService.deleteShift(req.user._id, req.params.shiftId)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Shift deleted successfully',
    data: {},
  })
})

export const getWorkerShifts = asyncHandler(async (req, res) => {
  const shifts = await shiftService.listWorkerShifts(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Worker shifts retrieved',
    data: { shifts },
  })
})

export const getEmployerShifts = asyncHandler(async (req, res) => {
  const shifts = await shiftService.listEmployerShifts(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer shifts retrieved',
    data: { shifts },
  })
})

export const getWorkerEngagements = asyncHandler(async (req, res) => {
  const engagements = await shiftService.listMyEngagements(req.user._id, 'worker')
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Worker engagements retrieved',
    data: { engagements },
  })
})

export const getEmployerEngagements = asyncHandler(async (req, res) => {
  const engagements = await shiftService.listMyEngagements(req.user._id, 'employer')
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer engagements retrieved',
    data: { engagements },
  })
})

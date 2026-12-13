import HTTP_STATUS from '../constants/httpStatus.js'
import * as attendanceService from '../services/attendance.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const checkIn = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.checkInToShift(
    req.user._id,
    req.params.shiftId,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Checked in successfully',
    data: { attendance },
  })
})

export const checkOut = asyncHandler(async (req, res) => {
  const attendance = await attendanceService.checkOutFromShift(
    req.user._id,
    req.params.shiftId,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Checked out successfully',
    data: { attendance },
  })
})

export const getWorkerAttendance = asyncHandler(async (req, res) => {
  const records = await attendanceService.listWorkerAttendance(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Worker attendance records retrieved',
    data: { attendance: records },
  })
})

export const getEmployerAttendance = asyncHandler(async (req, res) => {
  const records = await attendanceService.listEmployerAttendance(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer attendance records retrieved',
    data: { attendance: records },
  })
})

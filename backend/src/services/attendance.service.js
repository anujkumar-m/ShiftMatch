import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import {
  ATTENDANCE_STATUSES,
  ENGAGEMENT_STATUSES,
  SHIFT_STATUSES,
} from '../constants/hiring.js'
import Attendance from '../models/attendance.model.js'
import Engagement from '../models/engagement.model.js'
import Shift from '../models/shift.model.js'
import ApiError from '../utils/ApiError.js'

export async function checkInToShift(workerId, shiftId, payload = {}) {
  if (!mongoose.Types.ObjectId.isValid(shiftId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid shift ID')
  }

  const shift = await Shift.findById(shiftId)
  if (!shift) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Shift not found')
  }
  if (String(shift.worker) !== String(workerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only the assigned worker can check in to this shift')
  }

  const existing = await Attendance.findOne({ shift: shift._id }).lean()
  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Already checked in for this shift')
  }

  if (shift.status !== SHIFT_STATUSES.SCHEDULED) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Cannot check in to a shift with status ${shift.status}`
    )
  }

  const checkInTime = payload.checkInTime ? new Date(payload.checkInTime) : new Date()
  const locInput = payload.locationConfirmation || {}
  const consented = Boolean(locInput.consented)

  // Respect consent & privacy: store coordinates only when explicitly consented
  const locationConfirmation = {
    consented,
    latitude: consented && locInput.latitude != null ? Number(locInput.latitude) : null,
    longitude: consented && locInput.longitude != null ? Number(locInput.longitude) : null,
    note: locInput.note || '',
  }

  const attendance = await Attendance.create({
    shift: shift._id,
    worker: shift.worker,
    employer: shift.employer,
    checkInTime,
    status: ATTENDANCE_STATUSES.CHECKED_IN,
    locationConfirmation,
    notes: payload.notes || '',
  })

  shift.status = SHIFT_STATUSES.IN_PROGRESS
  await shift.save()

  await Engagement.updateOne(
    { _id: shift.engagement, status: ENGAGEMENT_STATUSES.UPCOMING },
    { $set: { status: ENGAGEMENT_STATUSES.ACTIVE } }
  )

  return attendance.toSafeObject()
}

export async function checkOutFromShift(workerId, shiftId, payload = {}) {
  if (!mongoose.Types.ObjectId.isValid(shiftId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid shift ID')
  }

  const shift = await Shift.findById(shiftId)
  if (!shift) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Shift not found')
  }
  if (String(shift.worker) !== String(workerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only the assigned worker can check out of this shift')
  }

  const attendance = await Attendance.findOne({ shift: shift._id })
  if (!attendance) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Cannot check out without checking in first')
  }
  if (attendance.checkOutTime) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Already checked out from this shift')
  }

  const checkOutTime = payload.checkOutTime ? new Date(payload.checkOutTime) : new Date()
  if (checkOutTime <= attendance.checkInTime) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Check-out time must be after check-in time')
  }

  // Calculate recorded hours strictly on the backend
  const rawElapsedMs = checkOutTime.getTime() - attendance.checkInTime.getTime()
  const breakMs = (shift.breakDuration || 0) * 60 * 1000
  const netMs = Math.max(0, rawElapsedMs - breakMs)
  const recordedHours = Math.round((netMs / 3600000) * 100) / 100

  attendance.checkOutTime = checkOutTime
  attendance.recordedHours = recordedHours
  attendance.status = ATTENDANCE_STATUSES.CHECKED_OUT
  if (payload.notes) {
    attendance.notes = payload.notes
  }
  await attendance.save()

  shift.status = SHIFT_STATUSES.COMPLETED
  await shift.save()

  return attendance.toSafeObject()
}

export async function listWorkerAttendance(workerId) {
  const records = await Attendance.find({ worker: workerId }).sort({ checkInTime: -1 })
  return records.map(r => r.toSafeObject())
}

export async function listEmployerAttendance(employerId) {
  const records = await Attendance.find({ employer: employerId }).sort({ checkInTime: -1 })
  return records.map(r => r.toSafeObject())
}

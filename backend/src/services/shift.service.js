import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { ENGAGEMENT_STATUSES, SHIFT_STATUSES } from '../constants/hiring.js'
import { NOTIFICATION_TYPES } from '../constants/engagement.js'
import Engagement from '../models/engagement.model.js'
import Shift from '../models/shift.model.js'
import ApiError from '../utils/ApiError.js'
import { createNotification } from './notification.service.js'

function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + m
}

function computeExpectedHours(startTime, endTime, breakDuration = 0) {
  const startMin = toMinutes(startTime)
  const endMin = toMinutes(endTime)
  if (endMin <= startMin) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Shift endTime must be after startTime')
  }
  const netMin = endMin - startMin - (breakDuration || 0)
  if (netMin <= 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Break duration cannot exceed total shift duration')
  }
  return Math.round((netMin / 60) * 100) / 100
}

function dayBounds(dateInput) {
  const dt = new Date(dateInput)
  const start = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), 0, 0, 0, 0))
  const end = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), 23, 59, 59, 999))
  return { start, end }
}

async function assertNoOverlappingShift({ workerId, shiftDate, startTime, endTime, excludeShiftId = null }) {
  const { start, end } = dayBounds(shiftDate)
  const query = {
    worker: workerId,
    shiftDate: { $gte: start, $lte: end },
    status: { $ne: SHIFT_STATUSES.CANCELLED },
  }
  if (excludeShiftId) {
    query._id = { $ne: excludeShiftId }
  }

  const sameDayShifts = await Shift.find(query).lean()
  const newStart = toMinutes(startTime)
  const newEnd = toMinutes(endTime)

  for (const existing of sameDayShifts) {
    const exStart = toMinutes(existing.startTime)
    const exEnd = toMinutes(existing.endTime)
    if (newStart < exEnd && newEnd > exStart) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        `Overlapping shift exists on this date (${existing.startTime} - ${existing.endTime})`
      )
    }
  }
}

export async function createShift(employerId, engagementId, payload) {
  if (!mongoose.Types.ObjectId.isValid(engagementId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid engagement ID')
  }

  const engagement = await Engagement.findById(engagementId)
  if (!engagement) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Engagement not found')
  }
  if (String(engagement.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only the owning employer can schedule shifts')
  }
  if (![ENGAGEMENT_STATUSES.UPCOMING, ENGAGEMENT_STATUSES.ACTIVE].includes(engagement.status)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Cannot schedule shifts for engagement in status ${engagement.status}`
    )
  }

  const expectedHours = computeExpectedHours(
    payload.startTime,
    payload.endTime,
    payload.breakDuration || 0
  )

  await assertNoOverlappingShift({
    workerId: engagement.worker,
    shiftDate: payload.shiftDate,
    startTime: payload.startTime,
    endTime: payload.endTime,
  })

  const shift = await Shift.create({
    engagement: engagement._id,
    worker: engagement.worker,
    employer: engagement.employer,
    shiftDate: new Date(payload.shiftDate),
    startTime: payload.startTime,
    endTime: payload.endTime,
    breakDuration: payload.breakDuration || 0,
    expectedHours,
    status: SHIFT_STATUSES.SCHEDULED,
    notes: payload.notes || '',
  })

  await createNotification({
    userId: engagement.worker,
    type: NOTIFICATION_TYPES.SHIFT_REMINDER,
    title: 'New shift scheduled',
    message: `A new shift (${shift.startTime} - ${shift.endTime}) has been scheduled.`,
    relatedResource: { resourceType: 'Shift', resourceId: String(shift._id) },
    dedupeKey: `shift-created:${shift._id}`,
  })

  return shift.toSafeObject()
}

export async function listEngagementShifts(engagementId, requesterId) {
  if (!mongoose.Types.ObjectId.isValid(engagementId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid engagement ID')
  }

  const engagement = await Engagement.findById(engagementId).lean()
  if (!engagement) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Engagement not found')
  }

  const isParty =
    String(engagement.employer) === String(requesterId) ||
    String(engagement.worker) === String(requesterId)
  if (!isParty) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have access to this engagement')
  }

  const shifts = await Shift.find({ engagement: engagementId }).sort({ shiftDate: 1, startTime: 1 })
  return shifts.map(s => s.toSafeObject())
}

export async function updateShift(employerId, shiftId, payload) {
  if (!mongoose.Types.ObjectId.isValid(shiftId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid shift ID')
  }

  const shift = await Shift.findById(shiftId)
  if (!shift) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Shift not found')
  }
  if (String(shift.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only the owning employer can modify this shift')
  }

  const nextDate = payload.shiftDate ? new Date(payload.shiftDate) : shift.shiftDate
  const nextStart = payload.startTime || shift.startTime
  const nextEnd = payload.endTime || shift.endTime
  const nextBreak = Object.hasOwn(payload, 'breakDuration')
    ? payload.breakDuration
    : shift.breakDuration

  const expectedHours = computeExpectedHours(nextStart, nextEnd, nextBreak)

  if (payload.status !== SHIFT_STATUSES.CANCELLED) {
    await assertNoOverlappingShift({
      workerId: shift.worker,
      shiftDate: nextDate,
      startTime: nextStart,
      endTime: nextEnd,
      excludeShiftId: shift._id,
    })
  }

  shift.shiftDate = nextDate
  shift.startTime = nextStart
  shift.endTime = nextEnd
  shift.breakDuration = nextBreak
  shift.expectedHours = expectedHours
  if (payload.status) shift.status = payload.status
  if (Object.hasOwn(payload, 'notes')) shift.notes = payload.notes

  await shift.save()
  await createNotification({
    userId: shift.worker,
    type: NOTIFICATION_TYPES.SHIFT_CHANGE,
    title: 'Shift updated',
    message: `Your shift (${shift.startTime} - ${shift.endTime}) was updated (${shift.status}).`,
    relatedResource: { resourceType: 'Shift', resourceId: String(shift._id) },
    dedupeKey: `shift-updated:${shift._id}:${shift.updatedAt.getTime()}`,
  })

  return shift.toSafeObject()
}

export async function deleteShift(employerId, shiftId) {
  if (!mongoose.Types.ObjectId.isValid(shiftId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid shift ID')
  }

  const shift = await Shift.findById(shiftId)
  if (!shift) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Shift not found')
  }
  if (String(shift.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only the owning employer can delete this shift')
  }
  if (shift.status !== SHIFT_STATUSES.SCHEDULED) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Only scheduled shifts can be deleted')
  }

  await shift.deleteOne()
}

export async function listWorkerShifts(workerId) {
  const shifts = await Shift.find({ worker: workerId }).sort({ shiftDate: 1, startTime: 1 })
  return shifts.map(s => s.toSafeObject())
}

export async function listEmployerShifts(employerId) {
  const shifts = await Shift.find({ employer: employerId }).sort({ shiftDate: 1, startTime: 1 })
  return shifts.map(s => s.toSafeObject())
}

export async function listMyEngagements(userId, role) {
  const filter = role === 'employer' ? { employer: userId } : { worker: userId }
  const engagements = await Engagement.find(filter)
    .populate('job', 'title location paymentAmount paymentType')
    .populate('worker', 'fullName email')
    .populate('employer', 'fullName email')
    .sort({ createdAt: -1 })

  return engagements.map(e => ({
    ...e.toSafeObject(),
    jobTitle: e.job?.title || 'Engagement',
    workerName: e.worker?.fullName || 'Worker',
    employerName: e.employer?.fullName || 'Employer',
  }))
}

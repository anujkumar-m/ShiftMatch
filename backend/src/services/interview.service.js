import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { APPLICATION_STATUSES, INTERVIEW_STATUSES } from '../constants/hiring.js'
import { NOTIFICATION_TYPES } from '../constants/engagement.js'
import Interview from '../models/interview.model.js'
import JobApplication from '../models/jobApplication.model.js'
import ApiError from '../utils/ApiError.js'
import { createNotification } from './notification.service.js'

export async function scheduleInterview(employerId, applicationId, payload) {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid application ID')
  }

  const application = await JobApplication.findById(applicationId)
  if (!application) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Application not found')
  }
  if (String(application.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not own this application')
  }

  const schedulable = [
    APPLICATION_STATUSES.PENDING,
    APPLICATION_STATUSES.REVIEWED,
    APPLICATION_STATUSES.SHORTLISTED,
    APPLICATION_STATUSES.INTERVIEW_SCHEDULED,
  ]
  if (!schedulable.includes(application.status)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Cannot schedule interview for application in status ${application.status}`
    )
  }

  const scheduledDate = new Date(payload.scheduledAt)
  if (scheduledDate <= new Date()) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Interview scheduledAt must be in the future')
  }

  const interview = await Interview.create({
    application: application._id,
    job: application.job,
    worker: application.worker,
    employer: application.employer,
    scheduledAt: scheduledDate,
    mode: payload.mode,
    locationOrMeetingLink: payload.locationOrMeetingLink,
    status: INTERVIEW_STATUSES.SCHEDULED,
    notes: payload.notes || '',
  })

  if (application.status !== APPLICATION_STATUSES.INTERVIEW_SCHEDULED) {
    const prev = application.status
    application.status = APPLICATION_STATUSES.INTERVIEW_SCHEDULED
    application.statusHistory.push({
      fromStatus: prev,
      toStatus: APPLICATION_STATUSES.INTERVIEW_SCHEDULED,
      changedBy: employerId,
      note: 'Interview scheduled',
    })
    await application.save()
  }

  await createNotification({
    userId: application.worker,
    type: NOTIFICATION_TYPES.INTERVIEW_SCHEDULED,
    title: 'Interview scheduled',
    message: `An interview (${interview.mode}) has been scheduled for ${scheduledDate.toISOString()}.`,
    relatedResource: { resourceType: 'Interview', resourceId: String(interview._id) },
    dedupeKey: `interview:${interview._id}`,
  })

  return interview.toSafeObject()
}

export async function listWorkerInterviews(workerId) {
  const items = await Interview.find({ worker: workerId })
    .populate('job', 'title')
    .sort({ scheduledAt: 1 })
  return items.map(i => i.toSafeObject())
}

export async function listEmployerInterviews(employerId) {
  const items = await Interview.find({ employer: employerId })
    .populate('job', 'title')
    .populate('worker', 'fullName')
    .sort({ scheduledAt: 1 })
  return items.map(i => i.toSafeObject())
}

export async function updateInterview(interviewId, requesterId, payload) {
  if (!mongoose.Types.ObjectId.isValid(interviewId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid interview ID')
  }

  const interview = await Interview.findById(interviewId)
  if (!interview) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Interview not found')
  }

  if (String(interview.employer) !== String(requesterId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only the scheduling employer can update this interview')
  }

  if (payload.scheduledAt) {
    const dt = new Date(payload.scheduledAt)
    if (dt <= new Date()) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Interview scheduledAt must be in the future')
    }
    interview.scheduledAt = dt
  }
  if (payload.mode) interview.mode = payload.mode
  if (payload.locationOrMeetingLink) interview.locationOrMeetingLink = payload.locationOrMeetingLink
  if (payload.status) interview.status = payload.status
  if (Object.hasOwn(payload, 'notes')) interview.notes = payload.notes

  await interview.save()
  return interview.toSafeObject()
}

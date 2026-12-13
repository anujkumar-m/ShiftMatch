import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import {
  ALLOWED_EMPLOYER_APPLICATION_TRANSITIONS,
  APPLICATION_STATUSES,
  ENGAGEMENT_STATUSES,
  WITHDRAWABLE_APPLICATION_STATUSES,
} from '../constants/hiring.js'
import { NOTIFICATION_TYPES } from '../constants/engagement.js'
import { JOB_STATUSES } from '../constants/jobs.js'
import { ROLES } from '../constants/roles.js'
import Engagement from '../models/engagement.model.js'
import Job from '../models/job.model.js'
import JobApplication from '../models/jobApplication.model.js'
import WorkerProfile from '../models/workerProfile.model.js'
import ApiError from '../utils/ApiError.js'
import { createNotification } from './notification.service.js'

function validatePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 10))
  return { page, limit, skip: (page - 1) * limit }
}

export async function applyToJob(workerId, jobId, payload) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid job ID')
  }

  const job = await Job.findById(jobId)
  if (!job || job.isDeleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found')
  }

  if (job.status !== JOB_STATUSES.ACTIVE || job.moderationStatus === 'rejected') {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Cannot apply to a job with status ${job.status}`)
  }

  if (job.applicationDeadline && new Date(job.applicationDeadline) < new Date()) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Application deadline for this job has passed')
  }

  if (String(job.employer) === String(workerId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'You cannot apply to your own job posting')
  }

  const existingActive = await JobApplication.findOne({
    job: job._id,
    worker: workerId,
    status: { $ne: APPLICATION_STATUSES.WITHDRAWN },
  }).lean()
  if (existingActive) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'You have already applied to this job')
  }

  const workerProfile = await WorkerProfile.findOne({ user: workerId }).lean()
  if (!workerProfile || !workerProfile.headline?.trim() || !workerProfile.description?.trim()) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Please complete your worker profile (headline and description) before applying for jobs'
    )
  }

  // Validate mandatory qualifications when job requires a licence or specific certifications
  const qualReq = job.qualificationRequirements || {}
  if (qualReq.licenceRequired || (Array.isArray(qualReq.certifications) && qualReq.certifications.length > 0)) {
    if (qualReq.licenceRequired && !(workerProfile?.qualifications?.length > 0)) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'This job requires a relevant licence/qualification on your worker profile'
      )
    }
    if (Array.isArray(qualReq.certifications) && qualReq.certifications.length > 0) {
      const workerCertNames = new Set(
        (workerProfile?.certifications || []).map(c => c.name.toLowerCase())
      )
      const missing = qualReq.certifications.filter(reqCert => !workerCertNames.has(reqCert.toLowerCase()))
      if (missing.length > 0) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          `Missing required certification(s): ${missing.join(', ')}`
        )
      }
    }
  }

  const application = await JobApplication.create({
    job: job._id,
    worker: workerId,
    employer: job.employer,
    applicationMessage: payload.applicationMessage || '',
    relevantSkills: payload.relevantSkills || [],
    status: APPLICATION_STATUSES.PENDING,
    statusHistory: [
      {
        fromStatus: null,
        toStatus: APPLICATION_STATUSES.PENDING,
        changedBy: workerId,
        note: 'Application submitted',
      },
    ],
  })

  await createNotification({
    userId: job.employer,
    type: NOTIFICATION_TYPES.NEW_APPLICANT,
    title: 'New job application',
    message: `A candidate applied for ${job.title}.`,
    relatedResource: { resourceType: 'JobApplication', resourceId: String(application._id) },
    dedupeKey: `new-app:${application._id}`,
  })

  return application.toSafeObject()
}

export async function getWorkerApplications(workerId, query = {}) {
  const { page, limit, skip } = validatePagination(query)
  const filter = { worker: workerId }
  if (query.status) filter.status = query.status

  const [applications, total] = await Promise.all([
    JobApplication.find(filter)
      .populate('job', 'title paymentAmount paymentType currency location status')
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit),
    JobApplication.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))
  return {
    applications: applications.map(a => a.toSafeObject({ includeEmployerNotes: false })),
    pagination: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }
}

export async function getEmployerApplications(employerId, query = {}) {
  const { page, limit, skip } = validatePagination(query)
  const filter = { employer: employerId }
  if (query.status) filter.status = query.status

  const [applications, total] = await Promise.all([
    JobApplication.find(filter)
      .populate('job', 'title paymentAmount paymentType currency location status')
      .populate('worker', 'fullName email')
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit),
    JobApplication.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))
  return {
    applications: applications.map(a => a.toSafeObject({ includeEmployerNotes: true })),
    pagination: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }
}

export async function getJobApplicationsForEmployer(employerId, jobId, query = {}) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid job ID')
  }

  const job = await Job.findById(jobId).lean()
  if (!job || job.isDeleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found')
  }
  if (String(job.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not own this job posting')
  }

  const { page, limit, skip } = validatePagination(query)
  const filter = { job: jobId, employer: employerId }
  if (query.status) filter.status = query.status

  const [applications, total] = await Promise.all([
    JobApplication.find(filter)
      .populate('worker', 'fullName email')
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit),
    JobApplication.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))
  return {
    applications: applications.map(a => a.toSafeObject({ includeEmployerNotes: true })),
    pagination: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }
}

export async function getApplicationById(applicationId, requester) {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid application ID')
  }

  const application = await JobApplication.findById(applicationId)
    .populate('job', 'title paymentAmount paymentType currency location status')
    .populate('worker', 'fullName email')

  if (!application) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Application not found')
  }

  const isWorkerOwner = String(application.worker?._id || application.worker) === String(requester._id)
  const isEmployerOwner = String(application.employer) === String(requester._id)
  const isAdmin = requester.roles?.includes(ROLES.ADMIN)

  if (!isWorkerOwner && !isEmployerOwner && !isAdmin) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to view this application')
  }

  return application.toSafeObject({ includeEmployerNotes: isEmployerOwner || isAdmin })
}

export async function withdrawApplication(workerId, applicationId) {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid application ID')
  }

  const application = await JobApplication.findById(applicationId)
  if (!application) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Application not found')
  }
  if (String(application.worker) !== String(workerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You can only withdraw your own application')
  }

  if (!WITHDRAWABLE_APPLICATION_STATUSES.includes(application.status)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Application cannot be withdrawn from status ${application.status}`
    )
  }

  const prev = application.status
  application.status = APPLICATION_STATUSES.WITHDRAWN
  application.statusHistory.push({
    fromStatus: prev,
    toStatus: APPLICATION_STATUSES.WITHDRAWN,
    changedBy: workerId,
    note: 'Withdrawn by worker',
  })
  await application.save()
  await createNotification({
    userId: job.employer,
    type: NOTIFICATION_TYPES.NEW_APPLICANT,
    title: 'New job application',
    message: `A candidate applied for ${job.title}.`,
    relatedResource: { resourceType: 'JobApplication', resourceId: String(application._id) },
    dedupeKey: `new-app:${application._id}`,
  })

  return application.toSafeObject()
}

export async function updateApplicationStatusByEmployer(employerId, applicationId, { status, note }) {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid application ID')
  }

  const application = await JobApplication.findById(applicationId)
  if (!application) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Application not found')
  }
  if (String(application.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to update this application')
  }

  const allowedNext = ALLOWED_EMPLOYER_APPLICATION_TRANSITIONS[application.status] || []
  if (!allowedNext.includes(status)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Invalid status transition from ${application.status} to ${status}`
    )
  }

  const job = await Job.findById(application.job)
  if (!job || job.isDeleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Associated job not found')
  }

  const isAcceptedOrSelected =
    status === APPLICATION_STATUSES.ACCEPTED || status === APPLICATION_STATUSES.SELECTED

  if (isAcceptedOrSelected) {
    const acceptedCount = await JobApplication.countDocuments({
      job: job._id,
      status: {
        $in: [
          APPLICATION_STATUSES.ACCEPTED,
          APPLICATION_STATUSES.SELECTED,
          APPLICATION_STATUSES.COMPLETED,
        ],
      },
    })
    if (acceptedCount >= job.openings) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Cannot accept more workers than available openings (${job.openings})`
      )
    }
  }

  let engagement = null
  const prevStatus = application.status
  application.status = status
  application.statusHistory.push({
    fromStatus: prevStatus,
    toStatus: status,
    changedBy: employerId,
    note: note || '',
  })
  await application.save()

  if (isAcceptedOrSelected) {
    const existingEngagement = await Engagement.findOne({ application: application._id })
    if (existingEngagement) {
      engagement = existingEngagement.toSafeObject()
    } else {
      const created = await Engagement.create({
        job: job._id,
        application: application._id,
        worker: application.worker,
        employer: application.employer,
        agreedPayment: {
          amount: job.paymentAmount,
          paymentType: job.paymentType,
          currency: job.currency || 'INR',
        },
        startDate: job.startDate || new Date(),
        endDate: job.endDate || null,
        status: ENGAGEMENT_STATUSES.UPCOMING,
      })
      engagement = created.toSafeObject()
    }
  }

  await createNotification({
    userId: application.worker,
    type: isAcceptedOrSelected
      ? NOTIFICATION_TYPES.APPLICATION_ACCEPTED
      : NOTIFICATION_TYPES.APPLICATION_UPDATE,
    title: `Application ${status}`,
    message: `Your application for ${job.title} is now ${status}.`,
    relatedResource: { resourceType: 'JobApplication', resourceId: String(application._id) },
    dedupeKey: `app-status:${application._id}:${status}:${application.statusHistory.length}`,
  })

  return {
    application: application.toSafeObject({ includeEmployerNotes: true }),
    ...(engagement ? { engagement } : {}),
  }
}

export async function updateApplicationNotesByEmployer(employerId, applicationId, employerNotes) {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid application ID')
  }

  const application = await JobApplication.findById(applicationId)
  if (!application) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Application not found')
  }
  if (String(application.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to update this application')
  }

  application.employerNotes = employerNotes
  await application.save()
  return application.toSafeObject({ includeEmployerNotes: true })
}

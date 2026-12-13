import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { EMPLOYMENT_TYPES, JOB_STATUSES, PAYMENT_TYPES } from '../constants/jobs.js'
import { EMPLOYER_VERIFICATION_BADGES } from '../constants/profiles.js'
import EmployerProfile from '../models/employerProfile.model.js'
import Job from '../models/job.model.js'
import JobCategory from '../models/jobCategory.model.js'
import ApiError from '../utils/ApiError.js'
import { ensureDefaultCategories } from './category.service.js'

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function resolveActiveCategory(categoryInput) {
  await ensureDefaultCategories()
  const query = mongoose.Types.ObjectId.isValid(categoryInput)
    ? { _id: categoryInput, status: 'active' }
    : { slug: String(categoryInput).trim().toLowerCase(), status: 'active' }

  const cat = await JobCategory.findOne(query)
  if (!cat) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid or inactive job category')
  }
  return cat
}

function normalizeCoordinates(coordsInput) {
  if (!coordsInput) return undefined
  return {
    type: 'Point',
    coordinates: [Number(coordsInput.longitude), Number(coordsInput.latitude)],
  }
}

export function buildPublicVisibilityFilter(now = new Date()) {
  return {
    isDeleted: false,
    status: JOB_STATUSES.ACTIVE,
    moderationStatus: { $ne: 'rejected' },
    $and: [
      { $or: [{ applicationDeadline: null }, { applicationDeadline: { $gte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
    ],
  }
}

function isJobPubliclyVisible(job, now = new Date()) {
  if (job.isDeleted || job.status !== JOB_STATUSES.ACTIVE || job.moderationStatus === 'rejected') {
    return false
  }
  if (job.applicationDeadline && new Date(job.applicationDeadline) < now) return false
  if (job.endDate && new Date(job.endDate) < now) return false
  return true
}

export async function createJob(userId, payload) {
  const employerProfile = await EmployerProfile.findOne({ user: userId })
  if (!employerProfile) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Create an employer profile before posting a job'
    )
  }

  const verifiedBadges = [
    EMPLOYER_VERIFICATION_BADGES.CONTACT_VERIFIED,
    EMPLOYER_VERIFICATION_BADGES.IDENTITY_VERIFIED,
    EMPLOYER_VERIFICATION_BADGES.BUSINESS_EVIDENCE_REVIEWED,
    EMPLOYER_VERIFICATION_BADGES.ENHANCED_VERIFIED,
  ]
  if (!verifiedBadges.includes(employerProfile.verificationStatus)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      'Complete TrustShield verification before posting jobs'
    )
  }

  const categoryDoc = await resolveActiveCategory(payload.category)

  const job = await Job.create({
    employer: userId,
    employerProfile: employerProfile._id,
    title: payload.title,
    description: payload.description,
    category: categoryDoc._id,
    employmentType: payload.employmentType,
    requiredSkills: payload.requiredSkills || [],
    openings: payload.openings ?? 1,
    paymentAmount: payload.paymentAmount,
    paymentType: payload.paymentType,
    currency: payload.currency || 'INR',
    location: payload.location || {},
    coordinates: normalizeCoordinates(payload.coordinates),
    workSchedule: payload.workSchedule || {},
    shiftTimings: payload.shiftTimings || {},
    startDate: payload.startDate ? new Date(payload.startDate) : null,
    endDate: payload.endDate ? new Date(payload.endDate) : null,
    experienceRequirements: payload.experienceRequirements || {},
    qualificationRequirements: payload.qualificationRequirements || {},
    benefits: payload.benefits || [],
    applicationDeadline: payload.applicationDeadline ? new Date(payload.applicationDeadline) : null,
    status: payload.status || JOB_STATUSES.ACTIVE,
    isFeatured: Boolean(payload.isFeatured),
  })

  await job.populate([
    { path: 'category', select: 'name slug' },
    { path: 'employerProfile', select: 'employerName employerType verificationStatus logo' },
  ])

  return job.toSafeObject()
}

export async function getJobById(jobId, requester = null) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid job ID')
  }

  const job = await Job.findById(jobId)
    .populate('category', 'name slug')
    .populate('employerProfile', 'employerName employerType verificationStatus logo')

  if (!job || job.isDeleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found')
  }

  const isOwner = requester && String(job.employer) === String(requester._id)
  const isAdmin = requester && requester.roles?.includes('admin')

  if (!isJobPubliclyVisible(job) && !isOwner && !isAdmin) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found')
  }

  return job.toSafeObject()
}

export async function updateJob(jobId, userId, payload) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid job ID')
  }

  const job = await Job.findById(jobId)
  if (!job || job.isDeleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found')
  }

  if (String(job.employer) !== String(userId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to edit this job')
  }

  if (payload.category) {
    const categoryDoc = await resolveActiveCategory(payload.category)
    job.category = categoryDoc._id
  }

  const directFields = [
    'title',
    'description',
    'employmentType',
    'requiredSkills',
    'openings',
    'paymentAmount',
    'paymentType',
    'currency',
    'location',
    'workSchedule',
    'shiftTimings',
    'experienceRequirements',
    'qualificationRequirements',
    'benefits',
    'status',
    'isFeatured',
  ]

  for (const field of directFields) {
    if (Object.hasOwn(payload, field)) {
      job[field] = payload[field]
    }
  }

  if (Object.hasOwn(payload, 'coordinates')) {
    job.coordinates = normalizeCoordinates(payload.coordinates)
  }
  if (Object.hasOwn(payload, 'startDate')) {
    job.startDate = payload.startDate ? new Date(payload.startDate) : null
  }
  if (Object.hasOwn(payload, 'endDate')) {
    job.endDate = payload.endDate ? new Date(payload.endDate) : null
  }
  if (Object.hasOwn(payload, 'applicationDeadline')) {
    job.applicationDeadline = payload.applicationDeadline ? new Date(payload.applicationDeadline) : null
  }

  if (job.startDate && job.endDate && job.endDate < job.startDate) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'End date must be on or after start date')
  }

  await job.save()
  await job.populate([
    { path: 'category', select: 'name slug' },
    { path: 'employerProfile', select: 'employerName employerType verificationStatus logo' },
  ])

  return job.toSafeObject()
}

export async function updateJobStatus(jobId, userId, status) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid job ID')
  }

  const job = await Job.findById(jobId)
  if (!job || job.isDeleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found')
  }

  if (String(job.employer) !== String(userId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to update this job status')
  }

  job.status = status
  await job.save()
  return job.toSafeObject()
}

export async function softDeleteJob(jobId, userId) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid job ID')
  }

  const job = await Job.findById(jobId)
  if (!job || job.isDeleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found')
  }

  if (String(job.employer) !== String(userId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to delete this job')
  }

  job.isDeleted = true
  job.deletedAt = new Date()
  job.status = JOB_STATUSES.CLOSED
  await job.save()
}

export async function getEmployerMyJobs(userId, query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 10))
  const skip = (page - 1) * limit

  const filter = { employer: userId, isDeleted: false }
  if (query.status) {
    filter.status = query.status
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('category', 'name slug')
      .populate('employerProfile', 'employerName employerType verificationStatus logo')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Job.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))
  return {
    jobs: jobs.map(j => j.toSafeObject()),
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  }
}

export async function discoverJobs(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 10))
  const skip = (page - 1) * limit

  const filter = buildPublicVisibilityFilter()

  if (query.featured === 'true' || query.featured === true) {
    filter.isFeatured = true
  }

  const keyword = (query.q || query.keyword || '').trim()
  if (keyword) {
    const rx = new RegExp(escapeRegex(keyword), 'i')
    filter.$and.push({
      $or: [{ title: rx }, { description: rx }, { requiredSkills: rx }, { 'location.label': rx }],
    })
  }

  if (query.title) {
    filter.title = new RegExp(escapeRegex(query.title.trim()), 'i')
  }

  if (query.category) {
    if (mongoose.Types.ObjectId.isValid(query.category)) {
      filter.category = new mongoose.Types.ObjectId(query.category)
    } else {
      const cat = await JobCategory.findOne({ slug: String(query.category).trim().toLowerCase() }).lean()
      if (!cat) {
        return {
          jobs: [],
          pagination: { total: 0, page, limit, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        }
      }
      filter.category = cat._id
    }
  }

  if (query.location) {
    const locRx = new RegExp(escapeRegex(query.location.trim()), 'i')
    filter.$and.push({
      $or: [
        { 'location.city': locRx },
        { 'location.state': locRx },
        { 'location.label': locRx },
        { 'location.address': locRx },
      ],
    })
  }

  if (query.employmentType && EMPLOYMENT_TYPES.includes(query.employmentType)) {
    filter.employmentType = query.employmentType
  }

  if (query.paymentType && PAYMENT_TYPES.includes(query.paymentType)) {
    filter.paymentType = query.paymentType
  }

  const minPay = query.minPay !== undefined && query.minPay !== '' ? Number(query.minPay) : null
  const maxPay = query.maxPay !== undefined && query.maxPay !== '' ? Number(query.maxPay) : null
  if (Number.isFinite(minPay) || Number.isFinite(maxPay)) {
    filter.paymentAmount = {}
    if (Number.isFinite(minPay)) filter.paymentAmount.$gte = minPay
    if (Number.isFinite(maxPay)) filter.paymentAmount.$lte = maxPay
  }

  if (query.experience) {
    filter['experienceRequirements.level'] = query.experience
  }

  if (query.skills) {
    const skillList = Array.isArray(query.skills)
      ? query.skills
      : String(query.skills)
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
    if (skillList.length > 0) {
      filter.requiredSkills = { $in: skillList.map(s => new RegExp(`^${escapeRegex(s)}$`, 'i')) }
    }
  }

  if (query.shiftType) {
    filter['workSchedule.shiftType'] = query.shiftType
  }

  if (query.startDate) {
    const dt = new Date(query.startDate)
    if (!Number.isNaN(dt.getTime())) {
      filter.startDate = { $gte: dt }
    }
  }

  const lat = query.lat !== undefined && query.lat !== '' ? Number(query.lat) : null
  const lng = query.lng !== undefined && query.lng !== '' ? Number(query.lng) : null
  const hasGeo = Number.isFinite(lat) && Number.isFinite(lng)

  const sortMap = {
    newest: { createdAt: -1 },
    payment_desc: { paymentAmount: -1, createdAt: -1 },
    payment_asc: { paymentAmount: 1, createdAt: -1 },
    distance: hasGeo ? { distanceMeters: 1, createdAt: -1 } : { createdAt: -1 },
  }
  const sortSpec = sortMap[query.sort] || sortMap.newest

  if (hasGeo) {
    const distanceKm = Number(query.distanceKm || query.radius || 25)
    const maxDistanceMeters = Math.max(1, Number.isFinite(distanceKm) ? distanceKm : 25) * 1000

    const [aggResult] = await Job.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distanceMeters',
          maxDistance: maxDistanceMeters,
          spherical: true,
          query: filter,
        },
      },
      { $sort: sortSpec },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          items: [{ $skip: skip }, { $limit: limit }],
        },
      },
    ])

    const total = aggResult?.metadata?.[0]?.total || 0
    const rawItems = aggResult?.items || []
    const populated = await Job.populate(rawItems, [
      { path: 'category', select: 'name slug' },
      { path: 'employerProfile', select: 'employerName employerType verificationStatus logo' },
    ])

    const jobs = populated.map(item => {
      const distKm = Math.round((item.distanceMeters / 1000) * 10) / 10
      const doc = new Job(item)
      doc.category = item.category
      doc.employerProfile = item.employerProfile
      return doc.toSafeObject(distKm)
    })

    const totalPages = Math.max(1, Math.ceil(total / limit))
    return {
      jobs,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    }
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('category', 'name slug')
      .populate('employerProfile', 'employerName employerType verificationStatus logo')
      .sort(sortSpec)
      .skip(skip)
      .limit(limit),
    Job.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))
  return {
    jobs: jobs.map(j => j.toSafeObject()),
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  }
}

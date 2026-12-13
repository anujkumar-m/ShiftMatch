import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { ACCOUNT_STATUSES, ROLES } from '../constants/roles.js'
import AuditLog from '../models/auditLog.model.js'
import Dispute from '../models/dispute.model.js'
import EmployerProfile from '../models/employerProfile.model.js'
import Engagement from '../models/engagement.model.js'
import Job from '../models/job.model.js'
import JobApplication from '../models/jobApplication.model.js'
import JobCategory from '../models/jobCategory.model.js'
import PaymentRecord from '../models/paymentRecord.model.js'
import Report from '../models/report.model.js'
import Review from '../models/review.model.js'
import Session from '../models/session.model.js'
import Shift from '../models/shift.model.js'
import User from '../models/user.model.js'
import Verification from '../models/verification.model.js'
import WorkerProfile from '../models/workerProfile.model.js'
import ApiError from '../utils/ApiError.js'

export async function getAdminAnalytics() {
  const [
    userStats,
    activeJobs,
    applications,
    engagements,
    paymentRecords,
    pendingVerifications,
    openReports,
    openDisputes,
  ] = await Promise.all([
    User.aggregate([
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          totalWorkers: {
            $sum: { $cond: [{ $in: [ROLES.WORKER, '$roles'] }, 1, 0] },
          },
          totalEmployers: {
            $sum: { $cond: [{ $in: [ROLES.EMPLOYER, '$roles'] }, 1, 0] },
          },
          totalAdmins: {
            $sum: { $cond: [{ $in: [ROLES.ADMIN, '$roles'] }, 1, 0] },
          },
        },
      },
    ]),
    Job.countDocuments({ isDeleted: false, status: 'active' }),
    JobApplication.countDocuments(),
    Engagement.countDocuments(),
    PaymentRecord.countDocuments(),
    Verification.countDocuments({ status: { $in: ['pending', 'under_review'] } }),
    Report.countDocuments({ status: { $in: ['open', 'under_review'] } }),
    Dispute.countDocuments({ status: { $in: ['open', 'under_review'] } }),
  ])

  const counts = userStats[0] || {
    totalUsers: 0,
    totalWorkers: 0,
    totalEmployers: 0,
    totalAdmins: 0,
  }

  const sixMonthsAgo = new Date()
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5)
  sixMonthsAgo.setDate(1)
  sixMonthsAgo.setHours(0, 0, 0, 0)

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const monthBuckets = []
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() - i)
    monthBuckets.push({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      label: monthNames[d.getMonth()],
    })
  }

  const groupByMonth = (model, dateField = 'createdAt', match = {}) =>
    model.aggregate([
      { $match: { ...match, [dateField]: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: `$${dateField}` }, month: { $month: `$${dateField}` } },
          count: { $sum: 1 },
        },
      },
    ])

  const [
    userMonthly,
    jobMonthly,
    appMonthly,
    shiftMonthly,
    jobsByCategoryAgg,
    jobsByLocationAgg,
    verificationBreakdownAgg,
  ] = await Promise.all([
    groupByMonth(User),
    groupByMonth(Job, 'createdAt', { isDeleted: false }),
    groupByMonth(JobApplication, 'appliedAt'),
    groupByMonth(Shift, 'shiftDate'),
    Job.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$category', value: { $sum: 1 } } },
      { $sort: { value: -1 } },
      { $limit: 6 },
      {
        $lookup: {
          from: 'jobcategories',
          localField: '_id',
          foreignField: '_id',
          as: 'cat',
        },
      },
      {
        $project: {
          _id: 0,
          name: { $ifNull: [{ $arrayElemAt: ['$cat.name', 0] }, 'Other'] },
          value: 1,
        },
      },
    ]),
    Job.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: { $ifNull: ['$location.city', { $ifNull: ['$location.label', 'Unspecified'] }] },
          value: { $sum: 1 },
        },
      },
      { $sort: { value: -1 } },
      { $limit: 6 },
      { $project: { _id: 0, name: '$_id', value: 1 } },
    ]),
    EmployerProfile.aggregate([
      { $group: { _id: { $ifNull: ['$verificationStatus', 'unverified'] }, value: { $sum: 1 } } },
      { $project: { _id: 0, name: '$_id', value: 1 } },
    ]),
  ])

  const toMap = rows => {
    const map = new Map()
    for (const r of rows) {
      map.set(`${r._id.year}-${r._id.month}`, r.count)
    }
    return map
  }
  const uMap = toMap(userMonthly)
  const jMap = toMap(jobMonthly)
  const aMap = toMap(appMonthly)
  const sMap = toMap(shiftMonthly)

  const monthlyTrend = monthBuckets.map(b => {
    const key = `${b.year}-${b.month}`
    return {
      month: b.label,
      registrations: uMap.get(key) || 0,
      jobs: jMap.get(key) || 0,
      applications: aMap.get(key) || 0,
      shifts: sMap.get(key) || 0,
    }
  })

  return {
    totalUsers: counts.totalUsers,
    totalWorkers: counts.totalWorkers,
    totalEmployers: counts.totalEmployers,
    totalAdmins: counts.totalAdmins,
    activeJobs,
    applications,
    engagements,
    paymentRecords,
    pendingVerifications,
    reports: openReports,
    disputes: openDisputes,
    monthlyTrend,
    jobsByCategory: jobsByCategoryAgg,
    jobsByLocation: jobsByLocationAgg,
    verificationBreakdown: verificationBreakdownAgg,
  }
}

export async function listUsersForAdmin(query = {}) {
  const filter = {}
  if (query.role) filter.roles = query.role
  if (query.accountStatus) filter.accountStatus = query.accountStatus

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100)
  return users.map(u => u.toSafeObject())
}

export async function getUserByIdForAdmin(userId) {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid user ID')
  }
  const user = await User.findById(userId)
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found')
  }
  return user.toSafeObject()
}

export async function updateUserStatusByAdmin(userId, adminId, { accountStatus, reason }) {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid user ID')
  }
  if (String(userId) === String(adminId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Administrators cannot change their own account status')
  }

  const user = await User.findById(userId)
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found')
  }

  const prevStatus = user.accountStatus
  user.accountStatus = accountStatus
  await user.save()

  if (accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
    await Session.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    )
  }

  await AuditLog.create({
    actor: adminId,
    action: 'user.status_updated',
    targetType: 'User',
    targetId: String(user._id),
    details: { prevStatus, accountStatus, reason },
  })

  return user.toSafeObject()
}

export async function listWorkersForAdmin() {
  const workers = await WorkerProfile.find({})
    .populate('user', 'fullName email accountStatus')
    .sort({ createdAt: -1 })
    .limit(100)
  return workers.map(w => w.toPublicObject())
}

export async function listEmployersForAdmin() {
  const employers = await EmployerProfile.find({}).sort({ createdAt: -1 }).limit(100)
  return employers.map(e => e.toPublicObject())
}

export async function listJobsForAdmin(query = {}) {
  const filter = { isDeleted: false }
  if (query.status) filter.status = query.status
  if (query.moderationStatus) filter.moderationStatus = query.moderationStatus

  const jobs = await Job.find(filter)
    .populate('category', 'name slug')
    .populate('employerProfile', 'employerName verificationStatus')
    .sort({ createdAt: -1 })
    .limit(100)
  return jobs.map(j => j.toSafeObject())
}

export async function moderateJobByAdmin(jobId, adminId, { moderationStatus, status, reason }) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid job ID')
  }

  const job = await Job.findById(jobId)
  if (!job || job.isDeleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found')
  }

  job.moderationStatus = moderationStatus
  if (status) {
    job.status = status
  } else if (moderationStatus === 'rejected') {
    job.status = 'rejected'
  }
  await job.save()

  await AuditLog.create({
    actor: adminId,
    action: 'job.moderated',
    targetType: 'Job',
    targetId: String(job._id),
    details: { moderationStatus, status: job.status, reason },
  })

  return job.toSafeObject()
}

export async function createCategoryByAdmin(adminId, payload) {
  const slug =
    payload.slug ||
    payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')

  const existing = await JobCategory.findOne({ $or: [{ name: payload.name }, { slug }] }).lean()
  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Category name or slug already exists')
  }

  const category = await JobCategory.create({
    name: payload.name,
    slug,
    description: payload.description || '',
    icon: payload.icon || 'BriefcaseBusiness',
    status: 'active',
  })

  await AuditLog.create({
    actor: adminId,
    action: 'category.created',
    targetType: 'JobCategory',
    targetId: String(category._id),
    details: { name: category.name, slug: category.slug },
  })

  return category.toSafeObject()
}

export async function updateCategoryByAdmin(categoryId, adminId, payload) {
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid category ID')
  }
  const category = await JobCategory.findById(categoryId)
  if (!category) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Category not found')
  }

  if (payload.name) category.name = payload.name
  if (payload.slug) category.slug = payload.slug
  if (Object.hasOwn(payload, 'description')) category.description = payload.description
  if (payload.icon) category.icon = payload.icon
  await category.save()

  await AuditLog.create({
    actor: adminId,
    action: 'category.updated',
    targetType: 'JobCategory',
    targetId: String(category._id),
    details: payload,
  })

  return category.toSafeObject()
}

export async function updateCategoryStatusByAdmin(categoryId, adminId, status) {
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid category ID')
  }
  const category = await JobCategory.findById(categoryId)
  if (!category) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Category not found')
  }

  category.status = status
  await category.save()

  await AuditLog.create({
    actor: adminId,
    action: 'category.status_updated',
    targetType: 'JobCategory',
    targetId: String(category._id),
    details: { status },
  })

  return category.toSafeObject()
}

export async function listReviewsForAdmin(query = {}) {
  const filter = {}
  if (query.status) filter.status = query.status
  const reviews = await Review.find(filter)
    .populate('reviewer', 'fullName')
    .populate('reviewee', 'fullName')
    .sort({ createdAt: -1 })
    .limit(100)
  return reviews.map(r => r.toSafeObject())
}

export async function moderateReviewByAdmin(reviewId, adminId, { status, reason }) {
  if (!mongoose.Types.ObjectId.isValid(reviewId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid review ID')
  }
  const review = await Review.findById(reviewId)
  if (!review) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Review not found')
  }

  review.status = status
  await review.save()

  await AuditLog.create({
    actor: adminId,
    action: 'review.moderated',
    targetType: 'Review',
    targetId: String(review._id),
    details: { status, reason },
  })

  return review.toSafeObject()
}

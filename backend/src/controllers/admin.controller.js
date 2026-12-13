import HTTP_STATUS from '../constants/httpStatus.js'
import * as adminService from '../services/admin.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const getDashboard = asyncHandler(async (req, res) => {
  const analytics = await adminService.getAdminAnalytics()
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin dashboard retrieved',
    data: { user: req.user.toSafeObject(), analytics },
  })
})

export const getAnalytics = asyncHandler(async (_req, res) => {
  const analytics = await adminService.getAdminAnalytics()
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Platform analytics retrieved',
    data: { analytics },
  })
})

export const listUsers = asyncHandler(async (req, res) => {
  const users = await adminService.listUsersForAdmin(req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Users retrieved',
    data: { users },
  })
})

export const getUserById = asyncHandler(async (req, res) => {
  const user = await adminService.getUserByIdForAdmin(req.params.userId)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'User retrieved',
    data: { user },
  })
})

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatusByAdmin(
    req.params.userId,
    req.user._id,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: `User status updated to ${user.accountStatus}`,
    data: { user },
  })
})

export const listWorkers = asyncHandler(async (_req, res) => {
  const workers = await adminService.listWorkersForAdmin()
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Workers retrieved',
    data: { workers },
  })
})

export const listEmployers = asyncHandler(async (_req, res) => {
  const employers = await adminService.listEmployersForAdmin()
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employers retrieved',
    data: { employers },
  })
})

export const listJobs = asyncHandler(async (req, res) => {
  const jobs = await adminService.listJobsForAdmin(req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin jobs retrieved',
    data: { jobs },
  })
})

export const moderateJob = asyncHandler(async (req, res) => {
  const job = await adminService.moderateJobByAdmin(
    req.params.jobId,
    req.user._id,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Job moderation updated',
    data: { job },
  })
})

export const createCategory = asyncHandler(async (req, res) => {
  const category = await adminService.createCategoryByAdmin(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Category created',
    data: { category },
  })
})

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await adminService.updateCategoryByAdmin(
    req.params.categoryId,
    req.user._id,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Category updated',
    data: { category },
  })
})

export const updateCategoryStatus = asyncHandler(async (req, res) => {
  const category = await adminService.updateCategoryStatusByAdmin(
    req.params.categoryId,
    req.user._id,
    req.body.status
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: `Category status updated to ${category.status}`,
    data: { category },
  })
})

export const listReviews = asyncHandler(async (req, res) => {
  const reviews = await adminService.listReviewsForAdmin(req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Reviews retrieved',
    data: { reviews },
  })
})

export const moderateReview = asyncHandler(async (req, res) => {
  const review = await adminService.moderateReviewByAdmin(
    req.params.reviewId,
    req.user._id,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: `Review moderation status updated to ${review.status}`,
    data: { review },
  })
})

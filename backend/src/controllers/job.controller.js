import HTTP_STATUS from '../constants/httpStatus.js'
import * as bookmarkService from '../services/bookmark.service.js'
import * as jobService from '../services/job.service.js'
import ApiError from '../utils/ApiError.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const createJob = asyncHandler(async (req, res) => {
  const job = await jobService.createJob(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Job created successfully',
    data: { job },
  })
})

export const listJobs = asyncHandler(async (req, res) => {
  const result = await jobService.discoverJobs(req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Jobs retrieved',
    data: result,
  })
})

export const getFeaturedJobs = asyncHandler(async (req, res) => {
  const result = await jobService.discoverJobs({
    ...req.query,
    featured: 'true',
    sort: 'newest',
  })
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Featured jobs retrieved',
    data: result,
  })
})

export const getRecentJobs = asyncHandler(async (req, res) => {
  const result = await jobService.discoverJobs({
    ...req.query,
    sort: 'newest',
  })
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Recent jobs retrieved',
    data: result,
  })
})

export const getNearbyJobs = asyncHandler(async (req, res) => {
  const { lat, lng } = req.query
  if (lat === undefined || lng === undefined) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Latitude (lat) and longitude (lng) query parameters are required')
  }
  const result = await jobService.discoverJobs({
    ...req.query,
    sort: req.query.sort || 'distance',
  })
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Nearby jobs retrieved',
    data: result,
  })
})

export const getJobsByCategory = asyncHandler(async (req, res) => {
  const result = await jobService.discoverJobs({
    ...req.query,
    category: req.params.categoryId,
  })
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Category jobs retrieved',
    data: result,
  })
})

export const getEmployerMyJobs = asyncHandler(async (req, res) => {
  const result = await jobService.getEmployerMyJobs(req.user._id, req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Employer jobs retrieved',
    data: result,
  })
})

export const getJobById = asyncHandler(async (req, res) => {
  const job = await jobService.getJobById(req.params.jobId, req.user)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Job retrieved',
    data: { job },
  })
})

export const updateJob = asyncHandler(async (req, res) => {
  const job = await jobService.updateJob(req.params.jobId, req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Job updated successfully',
    data: { job },
  })
})

export const updateJobStatus = asyncHandler(async (req, res) => {
  const job = await jobService.updateJobStatus(req.params.jobId, req.user._id, req.body.status)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: `Job status updated to ${job.status}`,
    data: { job },
  })
})

export const deleteJob = asyncHandler(async (req, res) => {
  await jobService.softDeleteJob(req.params.jobId, req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Job deactivated successfully',
    data: {},
  })
})

export const bookmarkJob = asyncHandler(async (req, res) => {
  const bookmark = await bookmarkService.addJobBookmark(req.user._id, req.params.jobId)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Job bookmarked',
    data: { bookmark },
  })
})

export const unbookmarkJob = asyncHandler(async (req, res) => {
  await bookmarkService.removeJobBookmark(req.user._id, req.params.jobId)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Bookmark removed',
    data: {},
  })
})

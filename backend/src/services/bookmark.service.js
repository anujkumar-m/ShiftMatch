import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { JOB_STATUSES } from '../constants/jobs.js'
import Job from '../models/job.model.js'
import JobBookmark from '../models/jobBookmark.model.js'
import ApiError from '../utils/ApiError.js'

export async function addJobBookmark(workerId, jobId) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid job ID')
  }

  const job = await Job.findById(jobId).lean()
  if (!job || job.isDeleted || job.status !== JOB_STATUSES.ACTIVE) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found or unavailable')
  }

  const existing = await JobBookmark.findOne({ worker: workerId, job: jobId }).lean()
  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Job is already bookmarked')
  }

  const bookmark = await JobBookmark.create({ worker: workerId, job: jobId })
  return {
    id: String(bookmark._id),
    job: String(bookmark.job),
    createdAt: bookmark.createdAt,
  }
}

export async function removeJobBookmark(workerId, jobId) {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid job ID')
  }

  const deleted = await JobBookmark.findOneAndDelete({ worker: workerId, job: jobId })
  if (!deleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Bookmark not found')
  }
}

export async function listWorkerBookmarks(workerId, query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 10))
  const skip = (page - 1) * limit

  const [bookmarks, total] = await Promise.all([
    JobBookmark.find({ worker: workerId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'job',
        match: { isDeleted: false, status: JOB_STATUSES.ACTIVE },
        populate: [
          { path: 'category', select: 'name slug' },
          { path: 'employerProfile', select: 'employerName employerType verificationStatus logo' },
        ],
      }),
    JobBookmark.countDocuments({ worker: workerId }),
  ])

  const items = bookmarks
    .filter(b => Boolean(b.job))
    .map(b => ({
      bookmarkId: String(b._id),
      bookmarkedAt: b.createdAt,
      job: b.job.toSafeObject(),
    }))

  const totalPages = Math.max(1, Math.ceil(total / limit))
  return {
    bookmarks: items,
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

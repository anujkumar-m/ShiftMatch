import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { REVIEW_STATUSES } from '../constants/engagement.js'
import { ENGAGEMENT_STATUSES } from '../constants/hiring.js'
import Engagement from '../models/engagement.model.js'
import Review from '../models/review.model.js'
import ApiError from '../utils/ApiError.js'

export async function createReview(reviewerId, engagementId, payload) {
  if (!mongoose.Types.ObjectId.isValid(engagementId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid engagement ID')
  }

  const engagement = await Engagement.findById(engagementId)
  if (!engagement) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Engagement not found')
  }

  const isWorker = String(engagement.worker) === String(reviewerId)
  const isEmployer = String(engagement.employer) === String(reviewerId)
  if (!isWorker && !isEmployer) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only engagement participants can submit reviews')
  }

  if (engagement.status !== ENGAGEMENT_STATUSES.COMPLETED) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Reviews can only be submitted for completed engagements'
    )
  }

  const existing = await Review.findOne({ engagement: engagement._id, reviewer: reviewerId }).lean()
  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'You have already reviewed this engagement')
  }

  const revieweeId = isWorker ? engagement.employer : engagement.worker

  const review = await Review.create({
    engagement: engagement._id,
    reviewer: reviewerId,
    reviewee: revieweeId,
    rating: payload.rating,
    comment: payload.comment || '',
    status: REVIEW_STATUSES.PUBLISHED,
  })

  return review.toSafeObject()
}

export async function listPublicUserReviews(userId) {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid user ID')
  }

  const reviews = await Review.find({
    reviewee: userId,
    status: REVIEW_STATUSES.PUBLISHED,
  })
    .populate('reviewer', 'fullName')
    .sort({ createdAt: -1 })

  const count = reviews.length
  const averageRating =
    count > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10
      : 0

  return {
    averageRating,
    totalReviews: count,
    reviews: reviews.map(r => r.toSafeObject()),
  }
}

export async function listMyReceivedReviews(userId) {
  return listPublicUserReviews(String(userId))
}

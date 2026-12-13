import HTTP_STATUS from '../constants/httpStatus.js'
import * as reviewService from '../services/review.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(
    req.user._id,
    req.params.engagementId,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Review submitted successfully',
    data: { review },
  })
})

export const getUserReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.listPublicUserReviews(req.params.userId)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'User reviews retrieved',
    data,
  })
})

export const getMyReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.listMyReceivedReviews(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Reviews retrieved',
    data,
  })
})

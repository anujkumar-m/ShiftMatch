import HTTP_STATUS from '../constants/httpStatus.js'
import * as bookmarkService from '../services/bookmark.service.js'
import * as workerService from '../services/worker.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await workerService.getOrCreateMyWorkerProfile(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Worker profile retrieved',
    data: { profile },
  })
})

export const updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await workerService.updateMyWorkerProfile(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Worker profile updated',
    data: { profile },
  })
})

export const getPublicProfile = asyncHandler(async (req, res) => {
  const profile = await workerService.getPublicWorkerProfile(req.params.id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Public worker profile retrieved',
    data: { profile },
  })
})

export const updateAvailability = asyncHandler(async (req, res) => {
  const profile = await workerService.updateMyAvailability(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Availability updated',
    data: { profile },
  })
})

export const addSkill = asyncHandler(async (req, res) => {
  const profile = await workerService.addMySkill(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Skill added',
    data: { profile },
  })
})

export const removeSkill = asyncHandler(async (req, res) => {
  const profile = await workerService.removeMySkill(req.user._id, req.params.skillId)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Skill removed',
    data: { profile },
  })
})

export const uploadDocument = asyncHandler(async (req, res) => {
  const profile = await workerService.addMyWorkerDocument(req.user._id, req.file, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Document uploaded securely',
    data: { profile },
  })
})

export const deleteDocument = asyncHandler(async (req, res) => {
  const profile = await workerService.removeMyWorkerDocument(req.user._id, req.params.documentId)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Document removed',
    data: { profile },
  })
})

export const getMyBookmarks = asyncHandler(async (req, res) => {
  const result = await bookmarkService.listWorkerBookmarks(req.user._id, req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Bookmarked jobs retrieved',
    data: result,
  })
})

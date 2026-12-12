import HTTP_STATUS from '../constants/httpStatus.js'
import * as userService from '../services/user.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'
import { clearAuthCookies } from '../utils/cookies.js'

export const getMyProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'User profile retrieved',
    data: { user: req.user.toSafeObject() },
  })
})

export const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateCurrentUserProfile(req.user, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Profile updated successfully',
    data: { user },
  })
})

export const changeMyPassword = asyncHandler(async (req, res) => {
  await userService.changeCurrentUserPassword(req.user._id, req.body)
  clearAuthCookies(res)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Password updated successfully. Please log in again.',
    data: {},
  })
})

export const updateMyRoles = asyncHandler(async (req, res) => {
  const user = await userService.updateCurrentUserRoles(req.user, req.body.roles)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Roles updated successfully',
    data: { user },
  })
})

export const deleteMyAccount = asyncHandler(async (req, res) => {
  await userService.deactivateCurrentUser(req.user)
  clearAuthCookies(res)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Account deactivated successfully',
    data: {},
  })
})

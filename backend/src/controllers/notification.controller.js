import HTTP_STATUS from '../constants/httpStatus.js'
import * as notificationService from '../services/notification.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const getNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.listMyNotifications(req.user._id, req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Notifications retrieved',
    data,
  })
})

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationRead(
    req.user._id,
    req.params.notificationId
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Notification marked as read',
    data: { notification },
  })
})

export const markAllAsRead = asyncHandler(async (req, res) => {
  const data = await notificationService.markAllNotificationsRead(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'All notifications marked as read',
    data,
  })
})

export const deleteNotification = asyncHandler(async (req, res) => {
  await notificationService.deleteNotification(req.user._id, req.params.notificationId)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Notification deleted',
    data: {},
  })
})

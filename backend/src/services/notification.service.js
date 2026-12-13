import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import Notification from '../models/notification.model.js'
import { emitToUser } from '../sockets/emitter.js'
import ApiError from '../utils/ApiError.js'

export async function createNotification({
  userId,
  type,
  title,
  message,
  relatedResource = null,
  dedupeKey = undefined,
}) {
  if (!userId) return null

  try {
    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      relatedResource: relatedResource || { resourceType: null, resourceId: null },
      dedupeKey,
    })

    const safe = notification.toSafeObject()
    emitToUser(userId, 'notification:new', safe)
    return safe
  } catch (error) {
    // Duplicate dedupeKey on retry: silently return null without crashing business operation
    if (error?.code === 11000) {
      return null
    }
    throw error
  }
}

export async function listMyNotifications(userId, query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20))
  const skip = (page - 1) * limit

  const filter = { user: userId }
  if (query.unreadOnly === 'true') {
    filter.isRead = false
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: userId, isRead: false }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))
  return {
    notifications: notifications.map(n => n.toSafeObject()),
    unreadCount,
    pagination: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }
}

export async function markNotificationRead(userId, notificationId) {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid notification ID')
  }

  const notification = await Notification.findById(notificationId)
  if (!notification) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Notification not found')
  }
  if (String(notification.user) !== String(userId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not own this notification')
  }

  if (!notification.isRead) {
    notification.isRead = true
    notification.readAt = new Date()
    await notification.save()
  }
  return notification.toSafeObject()
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany(
    { user: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  )
  return { modifiedCount: result.modifiedCount }
}

export async function deleteNotification(userId, notificationId) {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid notification ID')
  }

  const notification = await Notification.findById(notificationId)
  if (!notification) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Notification not found')
  }
  if (String(notification.user) !== String(userId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not own this notification')
  }

  await notification.deleteOne()
}

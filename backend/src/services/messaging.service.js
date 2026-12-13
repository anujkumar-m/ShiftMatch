import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { NOTIFICATION_TYPES } from '../constants/engagement.js'
import Conversation from '../models/conversation.model.js'
import Message from '../models/message.model.js'
import User from '../models/user.model.js'
import { emitToConversation } from '../sockets/emitter.js'
import ApiError from '../utils/ApiError.js'
import { createNotification } from './notification.service.js'

export async function getOrCreateConversation(userId, { recipientId, relatedJob, relatedEngagement }) {
  if (!mongoose.Types.ObjectId.isValid(recipientId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid recipientId')
  }
  if (String(userId) === String(recipientId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Cannot start a conversation with yourself')
  }

  const recipient = await User.findById(recipientId).lean()
  if (!recipient) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Recipient user not found')
  }

  const participantIds = [new mongoose.Types.ObjectId(userId), new mongoose.Types.ObjectId(recipientId)]

  const existingQuery = {
    participants: { $all: participantIds, $size: 2 },
    ...(relatedJob && mongoose.Types.ObjectId.isValid(relatedJob) ? { relatedJob } : {}),
    ...(relatedEngagement && mongoose.Types.ObjectId.isValid(relatedEngagement)
      ? { relatedEngagement }
      : {}),
  }

  let conversation = await Conversation.findOne(existingQuery).populate(
    'participants',
    'fullName activeRole'
  )

  if (!conversation) {
    conversation = await Conversation.create({
      participants: participantIds,
      relatedJob: relatedJob && mongoose.Types.ObjectId.isValid(relatedJob) ? relatedJob : null,
      relatedEngagement:
        relatedEngagement && mongoose.Types.ObjectId.isValid(relatedEngagement)
          ? relatedEngagement
          : null,
      lastActivity: new Date(),
    })
    await conversation.populate('participants', 'fullName activeRole')
  }

  return conversation.toSafeObject()
}

export async function listMyConversations(userId) {
  const conversations = await Conversation.find({ participants: userId })
    .populate('participants', 'fullName activeRole')
    .sort({ lastActivity: -1 })
  return conversations.map(c => c.toSafeObject())
}

export async function assertConversationParticipant(conversationId, userId) {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid conversation ID')
  }

  const conversation = await Conversation.findById(conversationId).populate(
    'participants',
    'fullName activeRole'
  )
  if (!conversation) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Conversation not found')
  }

  const isMember = conversation.participants.some(
    p => String(p._id || p) === String(userId)
  )
  if (!isMember) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You are not a participant in this conversation')
  }

  return conversation
}

export async function getConversationDetails(conversationId, userId) {
  const conversation = await assertConversationParticipant(conversationId, userId)
  return conversation.toSafeObject()
}

export async function listConversationMessages(conversationId, userId, query = {}) {
  await assertConversationParticipant(conversationId, userId)

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 30))
  const skip = (page - 1) * limit

  const [messages, total] = await Promise.all([
    Message.find({ conversation: conversationId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Message.countDocuments({ conversation: conversationId }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))
  return {
    messages: messages.reverse().map(m => m.toSafeObject()),
    pagination: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
  }
}

export async function sendMessageInConversation(conversationId, senderId, { content, messageType = 'text' }) {
  const trimmed = String(content || '').trim()
  if (!trimmed || trimmed.length > 2000) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Message content must be between 1 and 2000 characters')
  }

  const conversation = await assertConversationParticipant(conversationId, senderId)

  const message = await Message.create({
    conversation: conversation._id,
    sender: senderId,
    content: trimmed,
    messageType,
    readBy: [senderId],
  })

  conversation.lastMessage = {
    content: trimmed.slice(0, 200),
    sender: senderId,
    sentAt: message.createdAt,
  }
  conversation.lastActivity = message.createdAt
  await conversation.save()

  const safeMsg = message.toSafeObject()
  emitToConversation(conversation._id, 'receive_message', safeMsg)

  // Notify other participants
  const otherParticipants = conversation.participants.filter(
    p => String(p._id || p) !== String(senderId)
  )
  for (const recipient of otherParticipants) {
    const recipientId = String(recipient._id || recipient)
    await createNotification({
      userId: recipientId,
      type: NOTIFICATION_TYPES.NEW_MESSAGE,
      title: 'New message',
      message: trimmed.slice(0, 120),
      relatedResource: { resourceType: 'Conversation', resourceId: String(conversation._id) },
      dedupeKey: `msg:${safeMsg.id}:${recipientId}`,
    })
  }

  return safeMsg
}

export async function markConversationRead(conversationId, userId) {
  await assertConversationParticipant(conversationId, userId)

  const result = await Message.updateMany(
    { conversation: conversationId, readBy: { $ne: userId } },
    { $addToSet: { readBy: userId } }
  )

  emitToConversation(conversationId, 'message_read', {
    conversationId: String(conversationId),
    userId: String(userId),
    readAt: new Date().toISOString(),
  })

  return { updatedCount: result.modifiedCount }
}

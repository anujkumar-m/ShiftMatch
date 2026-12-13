import HTTP_STATUS from '../constants/httpStatus.js'
import * as messagingService from '../services/messaging.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const createConversation = asyncHandler(async (req, res) => {
  const conversation = await messagingService.getOrCreateConversation(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Conversation ready',
    data: { conversation },
  })
})

export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await messagingService.listMyConversations(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Conversations retrieved',
    data: { conversations },
  })
})

export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await messagingService.getConversationDetails(
    req.params.conversationId,
    req.user._id
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Conversation retrieved',
    data: { conversation },
  })
})

export const getMessages = asyncHandler(async (req, res) => {
  const data = await messagingService.listConversationMessages(
    req.params.conversationId,
    req.user._id,
    req.query
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Messages retrieved',
    data,
  })
})

export const markConversationRead = asyncHandler(async (req, res) => {
  const data = await messagingService.markConversationRead(
    req.params.conversationId,
    req.user._id
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Conversation marked as read',
    data,
  })
})

export const sendMessage = asyncHandler(async (req, res) => {
  const message = await messagingService.sendMessageInConversation(
    req.params.conversationId,
    req.user._id,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Message sent',
    data: { message },
  })
})

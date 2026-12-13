import { Router } from 'express'
import * as messagingController from '../controllers/messaging.controller.js'
import { authenticate, requireActiveAccount } from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { createConversationSchema, sendMessageSchema } from '../validators/engagement.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.post('/', validate(createConversationSchema), messagingController.createConversation)
router.get('/', messagingController.listConversations)
router.get('/:conversationId', messagingController.getConversation)
router.get('/:conversationId/messages', messagingController.getMessages)
router.post('/:conversationId/messages', validate(sendMessageSchema), messagingController.sendMessage)
router.patch('/:conversationId/read', messagingController.markConversationRead)

export default router

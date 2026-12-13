import { Router } from 'express'
import * as notificationController from '../controllers/notification.controller.js'
import { authenticate, requireActiveAccount } from '../middleware/auth.middleware.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.get('/', notificationController.getNotifications)
router.patch('/read-all', notificationController.markAllAsRead)
router.patch('/:notificationId/read', notificationController.markAsRead)
router.delete('/:notificationId', notificationController.deleteNotification)

export default router

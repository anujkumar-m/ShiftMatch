import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as paymentController from '../controllers/payment.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { updatePaymentStatusSchema } from '../validators/engagement.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.get('/:paymentId', paymentController.getPaymentById)
router.patch(
  '/:paymentId/status',
  authorizeRoles(ROLES.EMPLOYER),
  validate(updatePaymentStatusSchema),
  paymentController.updatePaymentStatus
)

export default router

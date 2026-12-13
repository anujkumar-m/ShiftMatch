import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as disputeController from '../controllers/dispute.controller.js'
import * as paymentController from '../controllers/payment.controller.js'
import * as reviewController from '../controllers/review.controller.js'
import * as shiftController from '../controllers/shift.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import {
  createPaymentRecordSchema,
  createReviewSchema,
} from '../validators/engagement.validator.js'
import { createDisputeSchema } from '../validators/governance.validator.js'
import { createShiftSchema } from '../validators/hiring.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.post(
  '/:engagementId/shifts',
  authorizeRoles(ROLES.EMPLOYER),
  validate(createShiftSchema),
  shiftController.createShift
)

router.get('/:engagementId/shifts', shiftController.getEngagementShifts)

router.post(
  '/:engagementId/payments',
  authorizeRoles(ROLES.EMPLOYER),
  validate(createPaymentRecordSchema),
  paymentController.createPaymentRecord
)

router.post(
  '/:engagementId/reviews',
  validate(createReviewSchema),
  reviewController.createReview
)

router.post(
  '/:engagementId/disputes',
  validate(createDisputeSchema),
  disputeController.createDispute
)

export default router

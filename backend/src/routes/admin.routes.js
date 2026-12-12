import { Router } from 'express'
import HTTP_STATUS from '../constants/httpStatus.js'
import { ROLES } from '../constants/roles.js'
import * as verificationController from '../controllers/verification.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { sendSuccess } from '../utils/apiResponse.js'
import { reviewVerificationSchema } from '../validators/verification.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount, authorizeRoles(ROLES.ADMIN))

router.get('/dashboard', (req, res) =>
  sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin dashboard access granted',
    data: { user: req.user.toSafeObject() },
  })
)

router.get('/verifications', verificationController.listAdminVerifications)
router.patch(
  '/verifications/:id/review',
  validate(reviewVerificationSchema),
  verificationController.reviewAdminVerification
)

export default router

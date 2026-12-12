import { Router } from 'express'
import * as verificationController from '../controllers/verification.controller.js'
import { authenticate, requireActiveAccount } from '../middleware/auth.middleware.js'
import { uploadDocument } from '../middleware/upload.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { submitVerificationSchema } from '../validators/verification.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.post(
  '/submit',
  uploadDocument('file'),
  validate(submitVerificationSchema),
  verificationController.submitVerification
)
router.get('/me', verificationController.getMyVerifications)
router.get('/status/:id', verificationController.getVerificationStatus)

export default router

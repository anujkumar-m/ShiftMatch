import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as interviewController from '../controllers/interview.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { updateInterviewSchema } from '../validators/hiring.validator.js'

const router = Router()

router.patch(
  '/:interviewId',
  authenticate,
  requireActiveAccount,
  authorizeRoles(ROLES.EMPLOYER),
  validate(updateInterviewSchema),
  interviewController.updateInterview
)

export default router

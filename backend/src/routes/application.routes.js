import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as applicationController from '../controllers/application.controller.js'
import * as interviewController from '../controllers/interview.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import {
  scheduleInterviewSchema,
  updateApplicationNotesSchema,
  updateApplicationStatusSchema,
} from '../validators/hiring.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.get('/:applicationId', applicationController.getApplicationById)

router.patch(
  '/:applicationId/withdraw',
  authorizeRoles(ROLES.WORKER),
  applicationController.withdrawApplication
)

router.patch(
  '/:applicationId/status',
  authorizeRoles(ROLES.EMPLOYER),
  validate(updateApplicationStatusSchema),
  applicationController.updateApplicationStatus
)

router.patch(
  '/:applicationId/notes',
  authorizeRoles(ROLES.EMPLOYER),
  validate(updateApplicationNotesSchema),
  applicationController.updateApplicationNotes
)

router.post(
  '/:applicationId/interviews',
  authorizeRoles(ROLES.EMPLOYER),
  validate(scheduleInterviewSchema),
  interviewController.scheduleInterview
)

export default router

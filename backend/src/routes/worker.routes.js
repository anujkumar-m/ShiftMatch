import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as applicationController from '../controllers/application.controller.js'
import * as attendanceController from '../controllers/attendance.controller.js'
import * as interviewController from '../controllers/interview.controller.js'
import * as paymentController from '../controllers/payment.controller.js'
import * as reviewController from '../controllers/review.controller.js'
import * as shiftController from '../controllers/shift.controller.js'
import * as workerController from '../controllers/worker.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import { uploadDocument } from '../middleware/upload.middleware.js'
import validate from '../middleware/validate.middleware.js'
import {
  addSkillSchema,
  updateAvailabilitySchema,
  updateWorkerProfileSchema,
  uploadWorkerDocumentSchema,
} from '../validators/worker.validator.js'

const router = Router()

const requireWorker = [authenticate, requireActiveAccount, authorizeRoles(ROLES.WORKER)]

router.get('/me', ...requireWorker, workerController.getMyProfile)
router.put('/me', ...requireWorker, validate(updateWorkerProfileSchema), workerController.updateMyProfile)
router.patch(
  '/me/availability',
  ...requireWorker,
  validate(updateAvailabilitySchema),
  workerController.updateAvailability
)
router.post('/me/skills', ...requireWorker, validate(addSkillSchema), workerController.addSkill)
router.delete('/me/skills/:skillId', ...requireWorker, workerController.removeSkill)
router.post(
  '/me/documents',
  ...requireWorker,
  uploadDocument('file'),
  validate(uploadWorkerDocumentSchema),
  workerController.uploadDocument
)
router.delete('/me/documents/:documentId', ...requireWorker, workerController.deleteDocument)
router.get('/me/bookmarks', ...requireWorker, workerController.getMyBookmarks)
router.get('/me/applications', ...requireWorker, applicationController.getWorkerApplications)
router.get('/me/interviews', ...requireWorker, interviewController.getWorkerInterviews)
router.get('/me/engagements', ...requireWorker, shiftController.getWorkerEngagements)
router.get('/me/shifts', ...requireWorker, shiftController.getWorkerShifts)
router.get('/me/attendance', ...requireWorker, attendanceController.getWorkerAttendance)
router.get('/me/payments', ...requireWorker, paymentController.getWorkerPayments)
router.get('/me/reviews', ...requireWorker, reviewController.getMyReviews)

// Public worker profile view (approved public fields only)
router.get('/:id', workerController.getPublicProfile)

export default router

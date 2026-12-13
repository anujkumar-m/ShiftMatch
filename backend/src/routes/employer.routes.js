import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as applicationController from '../controllers/application.controller.js'
import * as attendanceController from '../controllers/attendance.controller.js'
import * as employerController from '../controllers/employer.controller.js'
import * as interviewController from '../controllers/interview.controller.js'
import * as paymentController from '../controllers/payment.controller.js'
import * as reviewController from '../controllers/review.controller.js'
import * as shiftController from '../controllers/shift.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import { uploadDocument } from '../middleware/upload.middleware.js'
import validate from '../middleware/validate.middleware.js'
import {
  createEmployerProfileSchema,
  updateEmployerLocationSchema,
  updateEmployerProfileSchema,
  uploadEmployerDocumentSchema,
} from '../validators/employer.validator.js'

const router = Router()

const requireEmployer = [authenticate, requireActiveAccount, authorizeRoles(ROLES.EMPLOYER)]

router.post('/', ...requireEmployer, validate(createEmployerProfileSchema), employerController.createProfile)
router.get('/me', ...requireEmployer, employerController.getMyProfile)
router.put('/me', ...requireEmployer, validate(updateEmployerProfileSchema), employerController.updateMyProfile)
router.patch(
  '/me/location',
  ...requireEmployer,
  validate(updateEmployerLocationSchema),
  employerController.updateLocation
)
router.post(
  '/me/documents',
  ...requireEmployer,
  uploadDocument('file'),
  validate(uploadEmployerDocumentSchema),
  employerController.uploadDocument
)
router.get('/me/applications', ...requireEmployer, applicationController.getEmployerApplications)
router.get('/me/interviews', ...requireEmployer, interviewController.getEmployerInterviews)
router.get('/me/engagements', ...requireEmployer, shiftController.getEmployerEngagements)
router.get('/me/shifts', ...requireEmployer, shiftController.getEmployerShifts)
router.get('/me/attendance', ...requireEmployer, attendanceController.getEmployerAttendance)
router.get('/me/payments', ...requireEmployer, paymentController.getEmployerPayments)
router.get('/me/reviews', ...requireEmployer, reviewController.getMyReviews)

// Public employer profile and job listing endpoints
router.get('/:id', employerController.getPublicProfile)
router.get('/:id/jobs', employerController.getEmployerJobs)

export default router

import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as employerController from '../controllers/employer.controller.js'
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

// Public employer profile and job listing endpoints
router.get('/:id', employerController.getPublicProfile)
router.get('/:id/jobs', employerController.getEmployerJobs)

export default router

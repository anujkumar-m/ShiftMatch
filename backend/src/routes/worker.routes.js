import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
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

// Public worker profile view (approved public fields only)
router.get('/:id', workerController.getPublicProfile)

export default router

import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as applicationController from '../controllers/application.controller.js'
import * as jobController from '../controllers/job.controller.js'
import {
  authenticate,
  authorizeRoles,
  optionalAuth,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { applyToJobSchema } from '../validators/hiring.validator.js'
import {
  createJobSchema,
  updateJobSchema,
  updateJobStatusSchema,
} from '../validators/job.validator.js'

const router = Router()

const requireEmployer = [authenticate, requireActiveAccount, authorizeRoles(ROLES.EMPLOYER)]
const requireWorker = [authenticate, requireActiveAccount, authorizeRoles(ROLES.WORKER)]

// Public discovery routes (static paths must precede /:jobId)
router.get('/featured', jobController.getFeaturedJobs)
router.get('/recent', jobController.getRecentJobs)
router.get('/nearby', jobController.getNearbyJobs)
router.get('/category/:categoryId', jobController.getJobsByCategory)

// Employer's own jobs
router.get('/employer/my-jobs', ...requireEmployer, jobController.getEmployerMyJobs)

// Main discovery & creation
router.get('/', jobController.listJobs)
router.post('/', ...requireEmployer, validate(createJobSchema), jobController.createJob)

// Single job details, update, status, soft delete
router.get('/:jobId', optionalAuth, jobController.getJobById)
router.put('/:jobId', ...requireEmployer, validate(updateJobSchema), jobController.updateJob)
router.patch(
  '/:jobId/status',
  ...requireEmployer,
  validate(updateJobStatusSchema),
  jobController.updateJobStatus
)
router.delete('/:jobId', ...requireEmployer, jobController.deleteJob)

// Worker bookmarks & applications
router.post('/:jobId/bookmark', ...requireWorker, jobController.bookmarkJob)
router.delete('/:jobId/bookmark', ...requireWorker, jobController.unbookmarkJob)
router.post(
  '/:jobId/apply',
  ...requireWorker,
  validate(applyToJobSchema),
  applicationController.applyToJob
)
router.get('/:jobId/applications', ...requireEmployer, applicationController.getJobApplications)

export default router

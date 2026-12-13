import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as matchingController from '../controllers/matching.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.get('/jobs', authorizeRoles(ROLES.WORKER), matchingController.getMatchedJobs)
router.get('/workers', authorizeRoles(ROLES.EMPLOYER), matchingController.getMatchedWorkers)
router.get(
  '/recommendations',
  authorizeRoles(ROLES.WORKER, ROLES.EMPLOYER),
  matchingController.getRecommendations
)

export default router

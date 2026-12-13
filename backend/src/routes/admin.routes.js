import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as adminController from '../controllers/admin.controller.js'
import * as disputeController from '../controllers/dispute.controller.js'
import * as reportController from '../controllers/report.controller.js'
import * as verificationController from '../controllers/verification.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import {
  adminCategorySchema,
  adminCategoryStatusSchema,
  adminModerateJobSchema,
  adminModerateReviewSchema,
  adminUserStatusSchema,
  adminVerificationDecisionSchema,
  updateDisputeSchema,
  updateReportSchema,
} from '../validators/governance.validator.js'
import { reviewVerificationSchema } from '../validators/verification.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount, authorizeRoles(ROLES.ADMIN))

// Dashboard & Analytics
router.get('/dashboard', adminController.getDashboard)
router.get('/analytics', adminController.getAnalytics)

// TrustShield Verification Administration
router.get('/verifications', verificationController.listAdminVerifications)
router.get('/verifications/:verificationId', verificationController.getAdminVerificationById)
router.patch(
  '/verifications/:id/review',
  validate(reviewVerificationSchema),
  verificationController.reviewAdminVerification
)
router.patch(
  '/verifications/:verificationId/approve',
  validate(adminVerificationDecisionSchema),
  verificationController.approveAdminVerification
)
router.patch(
  '/verifications/:verificationId/reject',
  validate(adminVerificationDecisionSchema),
  verificationController.rejectAdminVerification
)

// Users, Workers & Employers
router.get('/users', adminController.listUsers)
router.get('/users/:userId', adminController.getUserById)
router.patch('/users/:userId/status', validate(adminUserStatusSchema), adminController.updateUserStatus)
router.get('/workers', adminController.listWorkers)
router.get('/employers', adminController.listEmployers)

// Jobs Moderation
router.get('/jobs', adminController.listJobs)
router.patch('/jobs/:jobId/moderate', validate(adminModerateJobSchema), adminController.moderateJob)

// Categories Management
router.post('/categories', validate(adminCategorySchema), adminController.createCategory)
router.put('/categories/:categoryId', validate(adminCategorySchema), adminController.updateCategory)
router.patch(
  '/categories/:categoryId/status',
  validate(adminCategoryStatusSchema),
  adminController.updateCategoryStatus
)

// Reviews Moderation
router.get('/reviews', adminController.listReviews)
router.patch(
  '/reviews/:reviewId/moderate',
  validate(adminModerateReviewSchema),
  adminController.moderateReview
)

// Reports & Disputes
router.get('/reports', reportController.getAdminReports)
router.get('/reports/:reportId', reportController.getAdminReportById)
router.patch('/reports/:reportId', validate(updateReportSchema), reportController.updateAdminReport)

router.get('/disputes', disputeController.getAdminDisputes)
router.patch('/disputes/:disputeId', validate(updateDisputeSchema), disputeController.updateAdminDispute)

export default router

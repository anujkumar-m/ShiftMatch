import { Router } from 'express'
import adminRoutes from './admin.routes.js'
import applicationRoutes from './application.routes.js'
import authRoutes from './auth.routes.js'
import categoryRoutes from './category.routes.js'
import conversationRoutes from './conversation.routes.js'
import disputeRoutes from './dispute.routes.js'
import employerRoutes from './employer.routes.js'
import engagementRoutes from './engagement.routes.js'
import fileRoutes from './file.routes.js'
import healthRoutes from './health.routes.js'
import interviewRoutes from './interview.routes.js'
import jobRoutes from './job.routes.js'
import locationRoutes from './location.routes.js'
import matchingRoutes from './matching.routes.js'
import notificationRoutes from './notification.routes.js'
import paymentRoutes from './payment.routes.js'
import reportRoutes from './report.routes.js'
import shiftRoutes from './shift.routes.js'
import userRoutes from './user.routes.js'
import verificationRoutes from './verification.routes.js'
import workerRoutes from './worker.routes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/workers', workerRoutes)
router.use('/employers', employerRoutes)
router.use('/categories', categoryRoutes)
router.use('/jobs', jobRoutes)
router.use('/locations', locationRoutes)
router.use('/applications', applicationRoutes)
router.use('/interviews', interviewRoutes)
router.use('/engagements', engagementRoutes)
router.use('/shifts', shiftRoutes)
router.use('/payments', paymentRoutes)
router.use('/conversations', conversationRoutes)
router.use('/notifications', notificationRoutes)
router.use('/matching', matchingRoutes)
router.use('/reports', reportRoutes)
router.use('/disputes', disputeRoutes)
router.use('/verification', verificationRoutes)
router.use('/admin', adminRoutes)
router.use('/files', fileRoutes)

export default router

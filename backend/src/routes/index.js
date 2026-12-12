import { Router } from 'express'
import adminRoutes from './admin.routes.js'
import authRoutes from './auth.routes.js'
import employerRoutes from './employer.routes.js'
import fileRoutes from './file.routes.js'
import healthRoutes from './health.routes.js'
import userRoutes from './user.routes.js'
import verificationRoutes from './verification.routes.js'
import workerRoutes from './worker.routes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/workers', workerRoutes)
router.use('/employers', employerRoutes)
router.use('/verification', verificationRoutes)
router.use('/admin', adminRoutes)
router.use('/files', fileRoutes)

export default router

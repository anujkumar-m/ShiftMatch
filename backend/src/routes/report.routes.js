import { Router } from 'express'
import * as reportController from '../controllers/report.controller.js'
import { authenticate, requireActiveAccount } from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { createReportSchema } from '../validators/governance.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.post('/', validate(createReportSchema), reportController.createReport)
router.get('/me', reportController.getMyReports)

export default router

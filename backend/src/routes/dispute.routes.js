import { Router } from 'express'
import * as disputeController from '../controllers/dispute.controller.js'
import { authenticate, requireActiveAccount } from '../middleware/auth.middleware.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.get('/:disputeId', disputeController.getDisputeById)

export default router

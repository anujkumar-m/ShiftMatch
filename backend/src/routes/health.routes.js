import { Router } from 'express'
import { checkDatabaseHealth, checkHealth } from '../controllers/health.controller.js'

const router = Router()

router.get('/', checkHealth)
router.get('/db', checkDatabaseHealth)

export default router

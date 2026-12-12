import { Router } from 'express'
import * as userController from '../controllers/user.controller.js'
import { authenticate, requireActiveAccount } from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import {
  changePasswordSchema,
  updateProfileSchema,
  updateRolesSchema,
} from '../validators/user.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.get('/me', userController.getMyProfile)
router.patch('/me', validate(updateProfileSchema), userController.updateMyProfile)
router.patch('/me/password', validate(changePasswordSchema), userController.changeMyPassword)
router.patch('/me/roles', validate(updateRolesSchema), userController.updateMyRoles)
router.delete('/me', userController.deleteMyAccount)

export default router

import { Router } from 'express'
import { ROLES } from '../constants/roles.js'
import * as attendanceController from '../controllers/attendance.controller.js'
import * as shiftController from '../controllers/shift.controller.js'
import {
  authenticate,
  authorizeRoles,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import {
  checkInSchema,
  checkOutSchema,
  updateShiftSchema,
} from '../validators/hiring.validator.js'

const router = Router()

router.use(authenticate, requireActiveAccount)

router.put(
  '/:shiftId',
  authorizeRoles(ROLES.EMPLOYER),
  validate(updateShiftSchema),
  shiftController.updateShift
)
router.delete('/:shiftId', authorizeRoles(ROLES.EMPLOYER), shiftController.deleteShift)

router.post(
  '/:shiftId/check-in',
  authorizeRoles(ROLES.WORKER),
  validate(checkInSchema),
  attendanceController.checkIn
)
router.post(
  '/:shiftId/check-out',
  authorizeRoles(ROLES.WORKER),
  validate(checkOutSchema),
  attendanceController.checkOut
)

export default router

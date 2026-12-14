import { Router } from 'express'
import * as authController from '../controllers/auth.controller.js'
import {
  authenticate,
  optionalAuth,
  requireActiveAccount,
} from '../middleware/auth.middleware.js'
import { createRateLimiter } from '../middleware/rateLimit.middleware.js'
import validate from '../middleware/validate.middleware.js'
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  sendOtpSchema,
  switchActiveRoleSchema,
  verifyEmailSchema,
  verifyOtpSchema,
} from '../validators/auth.validator.js'

const router = Router()

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Too many authentication attempts, please try again later.',
})

router.post('/register', authLimiter, validate(registerSchema), authController.register)
router.post('/login', authLimiter, validate(loginSchema), authController.login)
router.post('/logout', authController.logout)
router.post('/logout-all', authenticate, requireActiveAccount, authController.logoutAll)
router.post('/refresh', authController.refresh)
router.get('/me', authenticate, requireActiveAccount, authController.getMe)
router.get('/sessions', authenticate, requireActiveAccount, authController.getSessions)
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), authController.forgotPassword)
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword)
router.post('/verify-email', authLimiter, validate(verifyEmailSchema), authController.verifyEmail)
router.post('/resend-verification', authLimiter, validate(resendVerificationSchema), authController.resendVerification)
router.post('/otp/send', authLimiter, validate(sendOtpSchema), authController.sendOtp)
router.post('/otp/verify', authLimiter, optionalAuth, validate(verifyOtpSchema), authController.verifyOtp)
router.patch(
  '/active-role',
  authenticate,
  requireActiveAccount,
  validate(switchActiveRoleSchema),
  authController.switchActiveRole
)

export default router

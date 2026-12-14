import { z } from 'zod'
import { ALL_ROLES } from '../constants/roles.js'

const passwordSchema = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number')

export const registerSchema = z.object({
  body: z
    .object({
      fullName: z.string().trim().min(2).max(100).optional(),
      name: z.string().trim().min(2).max(100).optional(),
      email: z.string({ required_error: 'Email is required' }).trim().email('Valid email is required'),
      phone: z
        .string()
        .trim()
        .regex(/^[+\d\s()-]{7,20}$/, 'Enter a valid phone number')
        .optional(),
      mobile: z
        .string()
        .trim()
        .regex(/^[+\d\s()-]{7,20}$/, 'Enter a valid mobile number')
        .optional(),
      password: passwordSchema,
      role: z.string().trim().optional(),
      roles: z.array(z.string().trim()).optional(),
      otpVerificationToken: z.string().trim().optional(),
    })
    .refine(data => Boolean(data.fullName || data.name), {
      message: 'Full name is required',
      path: ['fullName'],
    }),
})

export const loginSchema = z.object({
  body: z
    .object({
      email: z.string().trim().optional(),
      identifier: z.string().trim().optional(),
      password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
      rememberMe: z.boolean().optional(),
    })
    .refine(data => Boolean(data.email || data.identifier), {
      message: 'Email or phone identifier is required',
      path: ['email'],
    }),
})

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string({ required_error: 'Email is required' }).trim().email('Valid email is required'),
  }),
})

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string({ required_error: 'Reset token is required' }).trim().min(10, 'Invalid reset token'),
    password: passwordSchema,
  }),
})

export const verifyEmailSchema = z.object({
  body: z.object({
    token: z.string({ required_error: 'Verification token is required' }).trim().min(10, 'Invalid verification token'),
  }),
})

export const resendVerificationSchema = z.object({
  body: z.object({
    email: z.string({ required_error: 'Email is required' }).trim().email('Valid email is required'),
  }),
})

export const sendOtpSchema = z.object({
  body: z.object({
    email: z.string({ required_error: 'Email is required' }).trim().email('Valid email is required'),
    name: z.string().trim().max(100).optional(),
    purpose: z.enum(['registration', 'verification', 'profile']).optional().default('registration'),
  }),
})

export const verifyOtpSchema = z.object({
  body: z.object({
    email: z.string({ required_error: 'Email is required' }).trim().email('Valid email is required'),
    otp: z
      .string({ required_error: 'OTP is required' })
      .trim()
      .regex(/^\d{6}$/, 'Enter the 6-digit OTP sent to your email'),
    purpose: z.enum(['registration', 'verification', 'profile']).optional().default('registration'),
  }),
})

export const switchActiveRoleSchema = z.object({
  body: z.object({
    activeRole: z.enum(ALL_ROLES, {
      errorMap: () => ({ message: 'Invalid activeRole value' }),
    }),
  }),
})

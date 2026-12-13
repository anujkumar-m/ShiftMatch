import { z } from 'zod'

const passwordSchema = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number')

export const updateProfileSchema = z.object({
  body: z
    .object({
      fullName: z.string().trim().min(2).max(100).optional(),
      phone: z
        .string()
        .trim()
        .regex(/^[+\d\s()-]{7,20}$/, 'Enter a valid phone number')
        .nullable()
        .optional(),
      profileImage: z.string().trim().url('Profile image must be a valid URL').nullable().optional(),
      preferences: z
        .object({
          applicationUpdates: z.boolean().optional(),
          shiftReminders: z.boolean().optional(),
          productNews: z.boolean().optional(),
        })
        .optional(),
    })
    .strict('Protected or unknown fields cannot be modified through profile update'),
})

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z
      .string({ required_error: 'Current password is required' })
      .min(1, 'Current password is required'),
    newPassword: passwordSchema,
  }),
})

export const updateRolesSchema = z.object({
  body: z.object({
    roles: z
      .array(z.string().trim())
      .min(1, 'At least one role is required'),
  }),
})

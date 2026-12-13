import { z } from 'zod'
import { EMPLOYMENT_TYPES, PAYMENT_TYPES } from '../constants/jobs.js'
import { DOCUMENT_TYPES, QUALIFICATION_CATEGORIES } from '../constants/profiles.js'

const skillItem = z.object({
  name: z.string().trim().min(1).max(80),
  level: z.enum(['beginner', 'intermediate', 'experienced', 'expert']).optional(),
  yearsOfExperience: z.coerce.number().min(0).max(60).optional(),
})

const qualificationItem = z.object({
  category: z.enum(QUALIFICATION_CATEGORIES),
  title: z.string().trim().min(1).max(120),
  licenceNumber: z.string().trim().max(80).nullable().optional(),
  issuingAuthority: z.string().trim().max(120).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
})

export const updateWorkerProfileSchema = z.object({
  body: z
    .object({
      headline: z.string().trim().max(140).optional(),
      description: z.string().trim().max(2000).optional(),
      profileImage: z.string().trim().url().nullable().optional(),
      skills: z.array(skillItem).optional(),
      experience: z
        .array(
          z.object({
            title: z.string().trim().min(1).max(120),
            company: z.string().trim().max(120).optional(),
            startDate: z.string().datetime().nullable().optional(),
            endDate: z.string().datetime().nullable().optional(),
            current: z.boolean().optional(),
            description: z.string().trim().max(600).optional(),
          })
        )
        .optional(),
      education: z
        .array(
          z.object({
            degree: z.string().trim().min(1).max(120),
            institution: z.string().trim().max(140).optional(),
            yearCompleted: z.coerce.number().int().min(1950).max(2100).nullable().optional(),
          })
        )
        .optional(),
      certifications: z
        .array(
          z.object({
            name: z.string().trim().min(1).max(120),
            issuer: z.string().trim().max(120).optional(),
            year: z.coerce.number().int().min(1950).max(2100).nullable().optional(),
          })
        )
        .optional(),
      languages: z.array(z.string().trim().min(1).max(50)).optional(),
      preferredCategories: z.array(z.string().trim().min(1).max(80)).optional(),
      preferredEmploymentTypes: z
        .array(z.enum(EMPLOYMENT_TYPES))
        .optional(),
      expectedPay: z
        .object({
          amount: z.coerce.number().min(0).nullable().optional(),
          basis: z.enum(PAYMENT_TYPES).optional(),
          currency: z.string().trim().max(10).optional(),
        })
        .optional(),
      preferredLocations: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(140),
          })
        )
        .optional(),
      maximumTravelDistance: z.coerce.number().min(1).max(500).optional(),
      qualifications: z.array(qualificationItem).optional(),
    })
    .strict(),
})

export const updateAvailabilitySchema = z.object({
  body: z.object({
    isAvailableNow: z.boolean().optional(),
    timezone: z.string().trim().max(80).optional(),
    unavailableDates: z
      .array(z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'))
      .max(366)
      .optional(),
    shiftPreferences: z
      .array(z.enum(['Morning shift', 'Day shift', 'Evening shift', 'Night shift', 'Flexible shift']))
      .optional(),
    weeklySchedule: z
      .record(
        z.object({
          available: z.boolean(),
          from: z.string().trim().max(10).optional(),
          to: z.string().trim().max(10).optional(),
          windows: z
            .array(
              z.object({
                start: z.string().trim().max(10),
                end: z.string().trim().max(10),
              })
            )
            .optional(),
        })
      )
      .optional(),
  }),
})

export const addSkillSchema = z.object({
  body: skillItem,
})

export const uploadWorkerDocumentSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, 'Document title is required').max(120),
    documentType: z.enum(DOCUMENT_TYPES).optional().default('other'),
    category: z.string().trim().max(60).optional(),
  }),
})

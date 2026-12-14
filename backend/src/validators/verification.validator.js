import { z } from 'zod'
import { ALL_VERIFICATION_STATUSES, VERIFICATION_LEVELS } from '../constants/profiles.js'

export const submitVerificationSchema = z.object({
  body: z.object({
    verificationType: z.enum(VERIFICATION_LEVELS).optional().default('business_evidence_reviewed'),
    documentTitle: z.string().trim().min(1).max(120).optional().default('Supporting evidence'),
    employerProfileId: z.string().trim().optional(),
    contactName: z.string().trim().max(120).optional().default(''),
    contactPhone: z.string().trim().max(30).optional().default(''),
    contactEmail: z.string().trim().max(160).optional().default(''),
    businessName: z.string().trim().max(160).optional().default(''),
    registrationOrIdType: z.string().trim().max(120).optional().default(''),
    registrationOrIdNumber: z.string().trim().max(120).optional().default(''),
    address: z.string().trim().max(300).optional().default(''),
    additionalNotes: z.string().trim().max(1000).optional().default(''),
  }),
})

export const reviewVerificationSchema = z.object({
  body: z.object({
    status: z.enum(ALL_VERIFICATION_STATUSES),
    reviewComments: z.string().trim().max(1000).optional().default(''),
  }),
})

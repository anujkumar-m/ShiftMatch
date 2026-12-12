import { z } from 'zod'
import { DOCUMENT_TYPES, EMPLOYER_TYPES } from '../constants/profiles.js'

const contactSchema = z
  .object({
    contactName: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(20).optional(),
    email: z.string().trim().email().optional().or(z.literal('')),
  })
  .optional()

const addressSchema = z
  .object({
    line1: z.string().trim().max(180).optional(),
    city: z.string().trim().max(80).optional(),
    state: z.string().trim().max(80).optional(),
    postalCode: z.string().trim().max(20).optional(),
    country: z.string().trim().max(80).optional(),
  })
  .optional()

export const createEmployerProfileSchema = z.object({
  body: z
    .object({
      employerType: z.enum(EMPLOYER_TYPES),
      employerName: z.string().trim().min(2).max(140),
      description: z.string().trim().max(2000).optional(),
      contactInformation: contactSchema,
      businessCategory: z.string().trim().max(100).optional(),
      address: addressSchema,
      website: z.string().trim().url().nullable().optional(),
      logo: z.string().trim().url().nullable().optional(),
    })
    .strict(),
})

export const updateEmployerProfileSchema = z.object({
  body: z
    .object({
      employerType: z.enum(EMPLOYER_TYPES).optional(),
      employerName: z.string().trim().min(2).max(140).optional(),
      description: z.string().trim().max(2000).optional(),
      contactInformation: contactSchema,
      businessCategory: z.string().trim().max(100).optional(),
      address: addressSchema,
      website: z.string().trim().url().nullable().optional(),
      logo: z.string().trim().url().nullable().optional(),
    })
    .strict('Protected or unknown fields cannot be updated through employer profile update'),
})

export const updateEmployerLocationSchema = z.object({
  body: z.object({
    latitude: z.coerce.number().min(-90).max(90),
    longitude: z.coerce.number().min(-180).max(180),
    label: z.string().trim().min(1).max(160).optional(),
  }),
})

export const uploadEmployerDocumentSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, 'Document title is required').max(120),
    documentType: z.enum(DOCUMENT_TYPES).optional().default('business_evidence'),
  }),
})

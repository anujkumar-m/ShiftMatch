import { z } from 'zod'
import {
  EMPLOYER_SETTABLE_JOB_STATUSES,
  EMPLOYMENT_TYPES,
  JOB_STATUSES,
  PAYMENT_TYPES,
} from '../constants/jobs.js'

const coordinatesInputSchema = z
  .object({
    latitude: z.coerce.number().min(-90).max(90),
    longitude: z.coerce.number().min(-180).max(180),
  })
  .optional()

const locationInputSchema = z
  .object({
    address: z.string().trim().max(200).optional(),
    city: z.string().trim().max(80).optional(),
    state: z.string().trim().max(80).optional(),
    country: z.string().trim().max(80).optional(),
    label: z.string().trim().max(180).optional(),
  })
  .optional()

const workScheduleSchema = z
  .object({
    daysOfWeek: z.array(z.string().trim().max(20)).optional(),
    shiftType: z
      .enum(['Morning shift', 'Day shift', 'Evening shift', 'Night shift', 'Flexible shift'])
      .optional(),
    hoursPerDay: z.coerce.number().min(1).max(24).nullable().optional(),
  })
  .optional()

const shiftTimingsSchema = z
  .object({
    startTime: z.string().trim().max(20).optional(),
    endTime: z.string().trim().max(20).optional(),
    label: z.string().trim().max(80).optional(),
  })
  .optional()

const experienceReqSchema = z
  .object({
    level: z.enum(['entry', 'intermediate', 'experienced', 'any']).optional(),
    minYears: z.coerce.number().min(0).max(50).optional(),
    description: z.string().trim().max(400).optional(),
  })
  .optional()

const qualificationReqSchema = z
  .object({
    education: z.string().trim().max(120).optional(),
    certifications: z.array(z.string().trim().max(100)).optional(),
    licenceRequired: z.boolean().optional(),
  })
  .optional()

const baseJobBody = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(5000),
  category: z.string().trim().min(1, 'Category is required'),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  requiredSkills: z.array(z.string().trim().min(1).max(60)).optional(),
  openings: z.coerce.number().int().min(1).max(1000).optional().default(1),
  paymentAmount: z.coerce.number().min(0),
  paymentType: z.enum(PAYMENT_TYPES),
  currency: z.string().trim().max(10).optional(),
  location: locationInputSchema,
  coordinates: coordinatesInputSchema,
  workSchedule: workScheduleSchema,
  shiftTimings: shiftTimingsSchema,
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
  experienceRequirements: experienceReqSchema,
  qualificationRequirements: qualificationReqSchema,
  benefits: z.array(z.string().trim().min(1).max(80)).optional(),
  applicationDeadline: z.string().datetime().nullable().optional(),
  status: z.enum([JOB_STATUSES.DRAFT, JOB_STATUSES.ACTIVE]).optional().default(JOB_STATUSES.ACTIVE),
  isFeatured: z.boolean().optional(),
})

export const createJobSchema = z.object({
  body: baseJobBody.strict().refine(
    data => {
      if (data.startDate && data.endDate) {
        return new Date(data.endDate) >= new Date(data.startDate)
      }
      return true
    },
    { message: 'End date must be on or after start date', path: ['endDate'] }
  ),
})

export const updateJobSchema = z.object({
  body: baseJobBody.partial().strict().refine(
    data => {
      if (data.startDate && data.endDate) {
        return new Date(data.endDate) >= new Date(data.startDate)
      }
      return true
    },
    { message: 'End date must be on or after start date', path: ['endDate'] }
  ),
})

export const updateJobStatusSchema = z.object({
  body: z.object({
    status: z.enum(EMPLOYER_SETTABLE_JOB_STATUSES),
  }),
})

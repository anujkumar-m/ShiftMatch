import { z } from 'zod'
import {
  ALL_APPLICATION_STATUSES,
  ALL_INTERVIEW_STATUSES,
  ALL_SHIFT_STATUSES,
  INTERVIEW_MODES,
} from '../constants/hiring.js'

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/

export const applyToJobSchema = z.object({
  body: z.object({
    applicationMessage: z.string().trim().max(2000).optional().default(''),
    relevantSkills: z.array(z.string().trim().min(1).max(80)).optional().default([]),
  }),
})

export const updateApplicationStatusSchema = z.object({
  body: z.object({
    status: z.enum(ALL_APPLICATION_STATUSES),
    note: z.string().trim().max(500).optional().default(''),
  }),
})

export const updateApplicationNotesSchema = z.object({
  body: z.object({
    employerNotes: z.string().trim().max(2000),
  }),
})

export const scheduleInterviewSchema = z.object({
  body: z.object({
    scheduledAt: z.string().datetime('scheduledAt must be a valid ISO datetime'),
    mode: z.enum(INTERVIEW_MODES),
    locationOrMeetingLink: z.string().trim().min(2).max(400),
    notes: z.string().trim().max(1000).optional().default(''),
  }),
})

export const updateInterviewSchema = z.object({
  body: z
    .object({
      scheduledAt: z.string().datetime().optional(),
      mode: z.enum(INTERVIEW_MODES).optional(),
      locationOrMeetingLink: z.string().trim().min(2).max(400).optional(),
      status: z.enum(ALL_INTERVIEW_STATUSES).optional(),
      notes: z.string().trim().max(1000).optional(),
    })
    .strict(),
})

export const createShiftSchema = z.object({
  body: z.object({
    shiftDate: z.string().datetime('shiftDate must be a valid ISO date'),
    startTime: z.string().regex(timeRegex, 'startTime must be HH:MM'),
    endTime: z.string().regex(timeRegex, 'endTime must be HH:MM'),
    breakDuration: z.coerce.number().int().min(0).max(480).optional().default(0),
    notes: z.string().trim().max(1000).optional().default(''),
  }),
})

export const updateShiftSchema = z.object({
  body: z
    .object({
      shiftDate: z.string().datetime().optional(),
      startTime: z.string().regex(timeRegex, 'startTime must be HH:MM').optional(),
      endTime: z.string().regex(timeRegex, 'endTime must be HH:MM').optional(),
      breakDuration: z.coerce.number().int().min(0).max(480).optional(),
      status: z.enum(ALL_SHIFT_STATUSES).optional(),
      notes: z.string().trim().max(1000).optional(),
    })
    .strict(),
})

export const checkInSchema = z.object({
  body: z.object({
    checkInTime: z.string().datetime().optional(),
    locationConfirmation: z
      .object({
        consented: z.boolean().default(false),
        latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
        longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
        note: z.string().trim().max(200).optional().default(''),
      })
      .optional(),
    notes: z.string().trim().max(1000).optional().default(''),
  }),
})

export const checkOutSchema = z.object({
  body: z.object({
    checkOutTime: z.string().datetime().optional(),
    notes: z.string().trim().max(1000).optional().default(''),
  }),
})

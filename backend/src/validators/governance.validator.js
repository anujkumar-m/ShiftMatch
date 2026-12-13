import { z } from 'zod'
import { REVIEW_STATUSES } from '../constants/engagement.js'
import {
  ALL_DISPUTE_STATUSES,
  ALL_REPORT_STATUSES,
  REPORT_TARGET_TYPES,
} from '../constants/governance.js'
import { ALL_JOB_STATUSES, MODERATION_STATUSES } from '../constants/jobs.js'
import { ALL_ACCOUNT_STATUSES } from '../constants/roles.js'

export const createReportSchema = z.object({
  body: z.object({
    targetType: z.enum(REPORT_TARGET_TYPES),
    targetId: z.string().trim().min(1),
    reason: z.string().trim().min(3).max(200),
    description: z.string().trim().max(2000).optional().default(''),
    evidence: z.array(z.string().trim().max(400)).optional().default([]),
  }),
})

export const updateReportSchema = z.object({
  body: z.object({
    status: z.enum(ALL_REPORT_STATUSES),
    resolution: z.string().trim().max(1000).optional().default(''),
  }),
})

export const createDisputeSchema = z.object({
  body: z.object({
    reason: z.string().trim().min(3).max(200),
    description: z.string().trim().max(2000).optional().default(''),
    evidence: z.array(z.string().trim().max(400)).optional().default([]),
  }),
})

export const updateDisputeSchema = z.object({
  body: z.object({
    status: z.enum(ALL_DISPUTE_STATUSES),
    resolution: z.string().trim().max(1000).optional().default(''),
  }),
})

export const adminUserStatusSchema = z.object({
  body: z.object({
    accountStatus: z.enum(ALL_ACCOUNT_STATUSES),
    reason: z.string().trim().max(500).optional().default(''),
  }),
})

export const adminModerateJobSchema = z.object({
  body: z.object({
    moderationStatus: z.enum(MODERATION_STATUSES),
    status: z.enum(ALL_JOB_STATUSES).optional(),
    reason: z.string().trim().max(500).optional().default(''),
  }),
})

export const adminCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(120)
      .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens')
      .optional(),
    description: z.string().trim().max(400).optional().default(''),
    icon: z.string().trim().max(60).optional().default('BriefcaseBusiness'),
  }),
})

export const adminCategoryStatusSchema = z.object({
  body: z.object({
    status: z.enum(['active', 'inactive']),
  }),
})

export const adminModerateReviewSchema = z.object({
  body: z.object({
    status: z.enum(Object.values(REVIEW_STATUSES)),
    reason: z.string().trim().max(500).optional().default(''),
  }),
})

export const adminVerificationDecisionSchema = z.object({
  body: z.object({
    reviewComments: z.string().trim().max(1000).optional().default(''),
  }),
})

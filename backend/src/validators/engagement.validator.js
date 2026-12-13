import { z } from 'zod'
import {
  ALL_PAYMENT_RECORD_STATUSES,
  MESSAGE_TYPES,
  PAYMENT_METHODS,
} from '../constants/engagement.js'
import { PAYMENT_TYPES } from '../constants/jobs.js'

export const createPaymentRecordSchema = z.object({
  body: z.object({
    amount: z.coerce.number().positive('Payment amount must be greater than zero'),
    currency: z.string().trim().max(10).optional().default('INR'),
    paymentType: z.enum(PAYMENT_TYPES).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).optional().default('other'),
    status: z.enum(ALL_PAYMENT_RECORD_STATUSES).optional().default('pending'),
    paymentDate: z.string().datetime().nullable().optional(),
    referenceNumber: z.string().trim().max(120).optional().default(''),
    notes: z.string().trim().max(1000).optional().default(''),
  }),
})

export const updatePaymentStatusSchema = z.object({
  body: z.object({
    status: z.enum(ALL_PAYMENT_RECORD_STATUSES),
    paymentDate: z.string().datetime().nullable().optional(),
    referenceNumber: z.string().trim().max(120).optional(),
    note: z.string().trim().max(500).optional().default(''),
  }),
})

export const createReviewSchema = z.object({
  body: z.object({
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().max(1500).optional().default(''),
  }),
})

export const createConversationSchema = z.object({
  body: z.object({
    recipientId: z.string().trim().min(1, 'recipientId is required'),
    relatedJob: z.string().trim().optional(),
    relatedEngagement: z.string().trim().optional(),
  }),
})

export const sendMessageSchema = z.object({
  body: z.object({
    content: z.string().trim().min(1, 'Message cannot be empty').max(2000),
    messageType: z.enum(MESSAGE_TYPES).optional().default('text'),
  }),
})

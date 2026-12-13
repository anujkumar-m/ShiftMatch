export const PAYMENT_RECORD_STATUSES = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  PARTIALLY_PAID: 'partially_paid',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
})

export const ALL_PAYMENT_RECORD_STATUSES = Object.freeze(Object.values(PAYMENT_RECORD_STATUSES))

export const PAYMENT_METHODS = Object.freeze([
  'cash',
  'upi',
  'bank_transfer',
  'cheque',
  'other',
])

export const REVIEW_STATUSES = Object.freeze({
  PUBLISHED: 'published',
  HIDDEN: 'hidden',
  FLAGGED: 'flagged',
  REMOVED: 'removed',
})

export const ALL_REVIEW_STATUSES = Object.freeze(Object.values(REVIEW_STATUSES))

export const MESSAGE_TYPES = Object.freeze(['text', 'system'])

export const NOTIFICATION_TYPES = Object.freeze({
  APPLICATION_UPDATE: 'application_update',
  NEW_APPLICANT: 'new_applicant',
  APPLICATION_ACCEPTED: 'application_accepted',
  INTERVIEW_SCHEDULED: 'interview_scheduled',
  SHIFT_REMINDER: 'shift_reminder',
  SHIFT_CHANGE: 'shift_change',
  ATTENDANCE_UPDATE: 'attendance_update',
  PAYMENT_UPDATE: 'payment_update',
  NEW_MESSAGE: 'new_message',
  VERIFICATION_UPDATE: 'verification_update',
  ACCOUNT_NOTIFICATION: 'account_notification',
})

export const ALL_NOTIFICATION_TYPES = Object.freeze(Object.values(NOTIFICATION_TYPES))

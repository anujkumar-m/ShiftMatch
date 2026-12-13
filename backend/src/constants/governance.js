export const REPORT_TARGET_TYPES = Object.freeze([
  'user',
  'job',
  'employer',
  'worker',
  'review',
  'conversation',
  'other',
])

export const REPORT_STATUSES = Object.freeze({
  OPEN: 'open',
  UNDER_REVIEW: 'under_review',
  RESOLVED: 'resolved',
  DISMISSED: 'dismissed',
})

export const ALL_REPORT_STATUSES = Object.freeze(Object.values(REPORT_STATUSES))

export const DISPUTE_STATUSES = Object.freeze({
  OPEN: 'open',
  UNDER_REVIEW: 'under_review',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
})

export const ALL_DISPUTE_STATUSES = Object.freeze(Object.values(DISPUTE_STATUSES))

export const MATCHING_WEIGHTS = Object.freeze({
  AVAILABILITY: 30,
  DISTANCE: 25,
  SKILLS: 25,
  PAY: 10,
  EXPERIENCE: 10,
})

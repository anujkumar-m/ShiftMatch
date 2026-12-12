export const EMPLOYER_TYPES = Object.freeze([
  'registered_company',
  'small_business',
  'shop',
  'restaurant',
  'household',
  'individual',
  'event_organizer',
  'contractor',
  'agency',
  'freelance_client',
])

export const QUALIFICATION_CATEGORIES = Object.freeze([
  'driving_licence',
  'electrical',
  'security',
  'trade',
  'healthcare_support',
  'other',
])

export const DOCUMENT_TYPES = Object.freeze([
  'resume',
  'certificate',
  'driving_licence',
  'identity_proof',
  'business_evidence',
  'utility_bill',
  'other',
])

export const VERIFICATION_LEVELS = Object.freeze([
  'contact_verified',
  'identity_verified',
  'business_evidence_reviewed',
  'enhanced_verified',
])

export const VERIFICATION_STATUSES = Object.freeze({
  PENDING: 'pending',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  RESUBMISSION_REQUIRED: 'resubmission_required',
})

export const ALL_VERIFICATION_STATUSES = Object.freeze(Object.values(VERIFICATION_STATUSES))

export const EMPLOYER_VERIFICATION_BADGES = Object.freeze({
  UNVERIFIED: 'unverified',
  PENDING: 'pending',
  CONTACT_VERIFIED: 'contact_verified',
  IDENTITY_VERIFIED: 'identity_verified',
  BUSINESS_EVIDENCE_REVIEWED: 'business_evidence_reviewed',
  ENHANCED_VERIFIED: 'enhanced_verified',
  REJECTED: 'rejected',
})

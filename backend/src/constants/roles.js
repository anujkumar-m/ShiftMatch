export const ROLES = Object.freeze({
  WORKER: 'worker',
  EMPLOYER: 'employer',
  ADMIN: 'admin',
})

export const ALL_ROLES = Object.freeze([ROLES.WORKER, ROLES.EMPLOYER, ROLES.ADMIN])

// Roles that a user may self-select during public registration or self-service role updates
export const SELF_ASSIGNABLE_ROLES = Object.freeze([ROLES.WORKER, ROLES.EMPLOYER])

export const ACCOUNT_STATUSES = Object.freeze({
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  DEACTIVATED: 'deactivated',
  PENDING: 'pending',
})

export const ALL_ACCOUNT_STATUSES = Object.freeze(Object.values(ACCOUNT_STATUSES))

import HTTP_STATUS from '../constants/httpStatus.js'
import { ACCOUNT_STATUSES, ROLES, SELF_ASSIGNABLE_ROLES } from '../constants/roles.js'
import Session from '../models/session.model.js'
import User from '../models/user.model.js'
import ApiError from '../utils/ApiError.js'
import { comparePassword, hashPassword } from '../utils/security.js'

export async function updateCurrentUserProfile(user, updates) {
  const allowedFields = ['fullName', 'phone', 'profileImage']
  for (const field of allowedFields) {
    if (Object.hasOwn(updates, field)) {
      user[field] = updates[field]
    }
  }
  if (updates.preferences && typeof updates.preferences === 'object') {
    user.preferences = {
      applicationUpdates:
        updates.preferences.applicationUpdates ?? user.preferences?.applicationUpdates ?? true,
      shiftReminders:
        updates.preferences.shiftReminders ?? user.preferences?.shiftReminders ?? true,
      productNews: updates.preferences.productNews ?? user.preferences?.productNews ?? false,
    }
  }
  await user.save()
  return user.toSafeObject()
}

export async function changeCurrentUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash')
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User not found')
  }

  const isMatch = await comparePassword(currentPassword, user.passwordHash)
  if (!isMatch) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Current password is incorrect')
  }

  user.passwordHash = await hashPassword(newPassword)
  user.passwordChangedAt = new Date()
  await user.save()

  await Session.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}

export async function updateCurrentUserRoles(user, requestedRoles) {
  const unique = [...new Set(requestedRoles)]
  if (unique.includes(ROLES.ADMIN)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Administrator role cannot be self-assigned')
  }

  const invalid = unique.filter(r => !SELF_ASSIGNABLE_ROLES.includes(r))
  if (invalid.length > 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Unsupported role(s): ${invalid.join(', ')}`)
  }

  // Preserve admin role only if the user already held it via administrative assignment
  const preservedAdmin = user.roles.includes(ROLES.ADMIN) ? [ROLES.ADMIN] : []
  user.roles = [...new Set([...unique, ...preservedAdmin])]
  if (!user.roles.includes(user.activeRole)) {
    user.activeRole = user.roles[0]
  }
  await user.save()
  return user.toSafeObject()
}

export async function deactivateCurrentUser(user) {
  user.accountStatus = ACCOUNT_STATUSES.DEACTIVATED
  await user.save()

  await Session.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}

import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import {
  EMPLOYER_VERIFICATION_BADGES,
  VERIFICATION_STATUSES,
} from '../constants/profiles.js'
import { ROLES } from '../constants/roles.js'
import { NOTIFICATION_TYPES } from '../constants/engagement.js'
import AuditLog from '../models/auditLog.model.js'
import EmployerProfile from '../models/employerProfile.model.js'
import Verification from '../models/verification.model.js'
import ApiError from '../utils/ApiError.js'
import { createNotification } from './notification.service.js'
import { storeFile } from './storage.service.js'

export async function submitVerificationRequest(user, file, payload) {
  let employerProfile = null
  if (payload.employerProfileId) {
    if (!mongoose.Types.ObjectId.isValid(payload.employerProfileId)) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid employerProfileId')
    }
    employerProfile = await EmployerProfile.findOne({
      _id: payload.employerProfileId,
      user: user._id,
    })
    if (!employerProfile) {
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not own this employer profile')
    }
  } else if (user.roles.includes(ROLES.EMPLOYER)) {
    employerProfile = await EmployerProfile.findOne({ user: user._id })
  }

  const submittedDocuments = []
  if (file) {
    const stored = await storeFile({
      buffer: file.buffer,
      originalname: file.originalname,
      mimetype: file.mimetype,
      folder: 'verification-documents',
      visibility: 'private',
      ownerId: String(user._id),
    })
    submittedDocuments.push({
      title: payload.documentTitle || 'Supporting evidence',
      fileKey: stored.fileKey,
      provider: stored.provider,
      mimeType: stored.mimeType,
      size: stored.size,
      originalName: stored.originalName,
    })
  }

  // Never auto-approve: always starts as pending for administrator review
  const verification = await Verification.create({
    user: user._id,
    employerProfile: employerProfile ? employerProfile._id : null,
    verificationType: payload.verificationType || 'business_evidence_reviewed',
    submissionDetails: {
      contactName: payload.contactName || '',
      contactPhone: payload.contactPhone || '',
      contactEmail: payload.contactEmail || '',
      businessName: payload.businessName || employerProfile?.employerName || '',
      registrationOrIdType: payload.registrationOrIdType || '',
      registrationOrIdNumber: payload.registrationOrIdNumber || '',
      address: payload.address || '',
      additionalNotes: payload.additionalNotes || '',
    },
    submittedDocuments,
    status: VERIFICATION_STATUSES.PENDING,
    submittedAt: new Date(),
  })

  if (employerProfile && employerProfile.verificationStatus === EMPLOYER_VERIFICATION_BADGES.UNVERIFIED) {
    employerProfile.verificationStatus = EMPLOYER_VERIFICATION_BADGES.PENDING
    await employerProfile.save()
  }

  return verification.toSafeObject()
}

export async function getMyVerifications(userId) {
  const items = await Verification.find({ user: userId }).sort({ submittedAt: -1 })
  return items.map(item => item.toSafeObject())
}

export async function getVerificationById(id, requester) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid verification ID')
  }

  const verification = await Verification.findById(id)
  if (!verification) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Verification request not found')
  }

  const isOwner = String(verification.user) === String(requester._id)
  const isAdmin = requester.roles.includes(ROLES.ADMIN)
  if (!isOwner && !isAdmin) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to view this verification request')
  }

  return verification.toSafeObject()
}

export async function listVerificationsForAdmin(status) {
  const filter = status ? { status } : {}
  const items = await Verification.find(filter)
    .populate('user', 'fullName email phone')
    .populate('employerProfile', 'employerName employerType businessCategory')
    .sort({ submittedAt: -1 })
  return items.map(item => item.toSafeObject())
}

export async function reviewVerificationByAdmin(id, adminUser, { status, reviewComments }) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid verification ID')
  }

  const verification = await Verification.findById(id)
  if (!verification) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Verification request not found')
  }

  // Prevent self-approval / self-review
  if (String(verification.user) === String(adminUser._id)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Administrators cannot review their own verification request')
  }

  const reviewedAt = new Date()
  verification.status = status
  verification.reviewer = adminUser._id
  verification.reviewComments = reviewComments || ''
  verification.reviewedAt = reviewedAt
  verification.history.push({
    status,
    reviewer: adminUser._id,
    reviewComments: reviewComments || '',
    reviewedAt,
  })
  await verification.save()

  await AuditLog.create({
    actor: adminUser._id,
    action: `verification.${status}`,
    targetType: 'Verification',
    targetId: String(verification._id),
    details: { status, reviewComments: reviewComments || '' },
  })

  if (verification.employerProfile) {
    const employerProfile = await EmployerProfile.findById(verification.employerProfile)
    if (employerProfile) {
      if (status === VERIFICATION_STATUSES.APPROVED) {
        employerProfile.verificationStatus = verification.verificationType
      } else if (status === VERIFICATION_STATUSES.REJECTED) {
        employerProfile.verificationStatus = EMPLOYER_VERIFICATION_BADGES.REJECTED
      }
      await employerProfile.save()
    }
  }

  await createNotification({
    userId: verification.user,
    type: NOTIFICATION_TYPES.VERIFICATION_UPDATE,
    title: `Verification ${status}`,
    message: `Your TrustShield verification request (${verification.verificationType}) is now ${status}.`,
    relatedResource: { resourceType: 'Verification', resourceId: String(verification._id) },
    dedupeKey: `verification:${verification._id}:${status}`,
  })

  return verification.toSafeObject()
}

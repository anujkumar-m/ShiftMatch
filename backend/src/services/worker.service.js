import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import WorkerProfile from '../models/workerProfile.model.js'
import ApiError from '../utils/ApiError.js'
import { deleteStoredFile, storeFile } from './storage.service.js'

export async function getOrCreateMyWorkerProfile(userId) {
  let profile = await WorkerProfile.findOne({ user: userId })
  if (!profile) {
    profile = await WorkerProfile.create({ user: userId })
  }
  return profile.toPrivateObject()
}

export async function updateMyWorkerProfile(userId, payload) {
  let profile = await WorkerProfile.findOne({ user: userId })
  if (!profile) {
    profile = new WorkerProfile({ user: userId })
  }

  const updatable = [
    'headline',
    'description',
    'profileImage',
    'skills',
    'experience',
    'education',
    'certifications',
    'languages',
    'preferredCategories',
    'preferredEmploymentTypes',
    'expectedPay',
    'preferredLocations',
    'maximumTravelDistance',
    'qualifications',
  ]

  for (const field of updatable) {
    if (Object.hasOwn(payload, field)) {
      profile[field] = payload[field]
    }
  }

  await profile.save()
  return profile.toPrivateObject()
}

export async function getPublicWorkerProfile(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid worker profile identifier')
  }

  const profile = await WorkerProfile.findOne({
    $or: [{ _id: id }, { user: id }],
  }).populate('user', 'fullName')

  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Worker profile not found')
  }

  return profile.toPublicObject()
}

export async function updateMyAvailability(userId, payload) {
  let profile = await WorkerProfile.findOne({ user: userId })
  if (!profile) {
    profile = new WorkerProfile({ user: userId })
  }

  if (typeof payload.isAvailableNow === 'boolean') {
    profile.availability.isAvailableNow = payload.isAvailableNow
  }
  if (typeof payload.timezone === 'string' && payload.timezone.trim()) {
    profile.availability.timezone = payload.timezone.trim()
  }
  if (Array.isArray(payload.unavailableDates)) {
    profile.availability.unavailableDates = [...new Set(payload.unavailableDates)].sort()
  }
  if (Array.isArray(payload.shiftPreferences)) {
    profile.availability.shiftPreferences = payload.shiftPreferences
  }
  if (payload.weeklySchedule) {
    profile.availability.weeklySchedule = payload.weeklySchedule
  }

  await profile.save()
  return profile.toPrivateObject()
}

export async function addMySkill(userId, skillPayload) {
  let profile = await WorkerProfile.findOne({ user: userId })
  if (!profile) {
    profile = new WorkerProfile({ user: userId })
  }

  const exists = profile.skills.some(
    s => s.name.toLowerCase() === skillPayload.name.trim().toLowerCase()
  )
  if (exists) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Skill already exists on your profile')
  }

  profile.skills.push(skillPayload)
  await profile.save()
  return profile.toPrivateObject()
}

export async function removeMySkill(userId, skillId) {
  const profile = await WorkerProfile.findOne({ user: userId })
  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Worker profile not found')
  }

  const skill = profile.skills.id(skillId)
  if (!skill) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Skill not found')
  }

  skill.deleteOne()
  await profile.save()
  return profile.toPrivateObject()
}

export async function addMyWorkerDocument(userId, file, metadata) {
  if (!file) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Document file is required')
  }

  let profile = await WorkerProfile.findOne({ user: userId })
  if (!profile) {
    profile = new WorkerProfile({ user: userId })
  }

  const stored = await storeFile({
    buffer: file.buffer,
    originalname: file.originalname,
    mimetype: file.mimetype,
    folder: 'worker-documents',
    visibility: 'private',
    ownerId: String(userId),
  })

  profile.documents.push({
    title: metadata.title,
    documentType: metadata.documentType || 'other',
    category: metadata.category || null,
    fileKey: stored.fileKey,
    provider: stored.provider,
    mimeType: stored.mimeType,
    size: stored.size,
    originalName: stored.originalName,
  })

  await profile.save()
  return profile.toPrivateObject()
}

export async function removeMyWorkerDocument(userId, documentId) {
  const profile = await WorkerProfile.findOne({ user: userId })
  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Worker profile not found')
  }

  const doc = profile.documents.id(documentId)
  if (!doc) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Document not found')
  }

  const { fileKey, provider } = doc
  doc.deleteOne()
  await profile.save()
  await deleteStoredFile(fileKey, provider)

  return profile.toPrivateObject()
}

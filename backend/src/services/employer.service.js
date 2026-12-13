import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import EmployerProfile from '../models/employerProfile.model.js'
import Job from '../models/job.model.js'
import ApiError from '../utils/ApiError.js'
import { buildPublicVisibilityFilter } from './job.service.js'
import { storeFile } from './storage.service.js'

export async function createEmployerProfile(userId, payload) {
  const existing = await EmployerProfile.findOne({ user: userId }).lean()
  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Employer profile already exists for this account')
  }

  const profile = await EmployerProfile.create({
    user: userId,
    employerType: payload.employerType,
    employerName: payload.employerName,
    description: payload.description || '',
    contactInformation: payload.contactInformation || {},
    businessCategory: payload.businessCategory || '',
    address: payload.address || {},
    website: payload.website ?? null,
    logo: payload.logo ?? null,
  })

  return profile.toPrivateObject()
}

export async function getMyEmployerProfile(userId) {
  const profile = await EmployerProfile.findOne({ user: userId })
  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Employer profile not found')
  }
  return profile.toPrivateObject()
}

export async function updateMyEmployerProfile(userId, payload) {
  const profile = await EmployerProfile.findOne({ user: userId })
  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Employer profile not found')
  }

  const updatable = [
    'employerType',
    'employerName',
    'description',
    'contactInformation',
    'businessCategory',
    'address',
    'website',
    'logo',
  ]

  for (const field of updatable) {
    if (Object.hasOwn(payload, field)) {
      profile[field] = payload[field]
    }
  }

  await profile.save()
  return profile.toPrivateObject()
}

export async function getPublicEmployerProfile(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid employer profile identifier')
  }

  const profile = await EmployerProfile.findOne({
    $or: [{ _id: id }, { user: id }],
  })

  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Employer profile not found')
  }

  return profile.toPublicObject()
}

export async function updateMyEmployerLocation(userId, { latitude, longitude, label }) {
  const profile = await EmployerProfile.findOne({ user: userId })
  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Employer profile not found')
  }

  profile.location = {
    type: 'Point',
    coordinates: [longitude, latitude],
    label: label || profile.location?.label || '',
  }

  await profile.save()
  return profile.toPrivateObject()
}

export async function addMyEmployerDocument(userId, file, metadata) {
  if (!file) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Document file is required')
  }

  const profile = await EmployerProfile.findOne({ user: userId })
  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Employer profile not found')
  }

  const stored = await storeFile({
    buffer: file.buffer,
    originalname: file.originalname,
    mimetype: file.mimetype,
    folder: 'employer-documents',
    visibility: 'private',
    ownerId: String(userId),
  })

  profile.supportingDocuments.push({
    title: metadata.title,
    documentType: metadata.documentType || 'business_evidence',
    fileKey: stored.fileKey,
    provider: stored.provider,
    mimeType: stored.mimeType,
    size: stored.size,
    originalName: stored.originalName,
  })

  await profile.save()
  return profile.toPrivateObject()
}

export async function getEmployerPublicJobs(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid employer profile identifier')
  }

  const profile = await EmployerProfile.findOne({
    $or: [{ _id: id }, { user: id }],
  }).lean()

  if (!profile) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Employer profile not found')
  }

  const jobs = await Job.find({
    employerProfile: profile._id,
    ...buildPublicVisibilityFilter(),
  })
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })

  return {
    employerId: String(profile._id),
    employerName: profile.employerName,
    jobs: jobs.map(j => j.toSafeObject()),
  }
}

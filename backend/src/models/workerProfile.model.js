import mongoose from 'mongoose'
import { EMPLOYMENT_TYPES, PAYMENT_TYPES } from '../constants/jobs.js'
import { DOCUMENT_TYPES, QUALIFICATION_CATEGORIES } from '../constants/profiles.js'
import { getPrivateFileAccessUrl } from '../services/storage.service.js'

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'experienced', 'expert'],
      default: 'intermediate',
    },
    yearsOfExperience: { type: Number, min: 0, max: 60, default: 0 },
  },
  { _id: true }
)

const qualificationSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: QUALIFICATION_CATEGORIES,
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    licenceNumber: { type: String, trim: true, maxlength: 80, default: null },
    issuingAuthority: { type: String, trim: true, maxlength: 120, default: null },
    expiresAt: { type: Date, default: null },
  },
  { _id: true }
)

const privateDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    documentType: { type: String, enum: DOCUMENT_TYPES, default: 'other' },
    category: { type: String, trim: true, maxlength: 60, default: null },
    fileKey: { type: String, required: true },
    provider: { type: String, enum: ['local', 'cloudinary', 'supabase'], default: 'local' },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    originalName: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
)

const workerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    headline: { type: String, trim: true, maxlength: 140, default: '' },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    profileImage: { type: String, trim: true, default: null },
    skills: { type: [skillSchema], default: [] },
    experience: {
      type: [
        {
          title: { type: String, trim: true, required: true, maxlength: 120 },
          company: { type: String, trim: true, maxlength: 120, default: '' },
          startDate: { type: Date, default: null },
          endDate: { type: Date, default: null },
          current: { type: Boolean, default: false },
          description: { type: String, trim: true, maxlength: 600, default: '' },
        },
      ],
      default: [],
    },
    education: {
      type: [
        {
          degree: { type: String, trim: true, required: true, maxlength: 120 },
          institution: { type: String, trim: true, maxlength: 140, default: '' },
          yearCompleted: { type: Number, min: 1950, max: 2100, default: null },
        },
      ],
      default: [],
    },
    certifications: {
      type: [
        {
          name: { type: String, trim: true, required: true, maxlength: 120 },
          issuer: { type: String, trim: true, maxlength: 120, default: '' },
          year: { type: Number, min: 1950, max: 2100, default: null },
        },
      ],
      default: [],
    },
    languages: { type: [String], default: [] },
    preferredCategories: { type: [String], default: [] },
    preferredEmploymentTypes: {
      type: [
        {
          type: String,
          enum: EMPLOYMENT_TYPES,
        },
      ],
      default: [],
    },
    expectedPay: {
      amount: { type: Number, min: 0, default: null },
      basis: {
        type: String,
        enum: PAYMENT_TYPES,
        default: 'day',
      },
      currency: { type: String, trim: true, default: 'INR' },
    },
    preferredLocations: {
      type: [
        {
          label: { type: String, trim: true, required: true, maxlength: 140 },
          coordinates: {
            type: { type: String, enum: ['Point'], default: 'Point' },
            coordinates: { type: [Number], default: undefined },
          },
        },
      ],
      default: [],
    },
    maximumTravelDistance: { type: Number, min: 1, max: 500, default: 25 },
    availability: {
      isAvailableNow: { type: Boolean, default: true },
      timezone: { type: String, trim: true, default: 'UTC' },
      unavailableDates: { type: [String], default: [] },
      shiftPreferences: {
        type: [
          {
            type: String,
            enum: ['Morning shift', 'Day shift', 'Evening shift', 'Night shift', 'Flexible shift'],
          },
        ],
        default: ['Flexible shift'],
      },
      weeklySchedule: {
        type: Map,
        of: {
          available: { type: Boolean, default: true },
          from: { type: String, default: '09:00' },
          to: { type: String, default: '17:00' },
          windows: {
            type: [
              {
                _id: false,
                start: { type: String, trim: true },
                end: { type: String, trim: true },
              },
            ],
            default: undefined,
          },
        },
        default: {},
      },
    },
    qualifications: { type: [qualificationSchema], default: [] },
    documents: { type: [privateDocumentSchema], default: [] },
    profileCompletion: { type: Number, min: 0, max: 100, default: 0 },
  },
  {
    timestamps: true,
  }
)

workerProfileSchema.index({ preferredCategories: 1 })
workerProfileSchema.index({ 'skills.name': 1 })

workerProfileSchema.methods.calculateCompletion = function calculateCompletion() {
  const checks = [
    Boolean(this.headline?.trim()),
    Boolean(this.description?.trim()),
    Boolean(this.skills?.length),
    Boolean(this.preferredCategories?.length),
    Boolean(this.preferredLocations?.length),
    Boolean(this.languages?.length),
    Boolean(this.expectedPay?.amount != null),
    Boolean(this.experience?.length || this.education?.length || this.certifications?.length),
  ]
  const score = Math.round((checks.filter(Boolean).length / checks.length) * 100)
  this.profileCompletion = score
  return score
}

workerProfileSchema.pre('save', function updateCompletion(next) {
  this.calculateCompletion()
  next()
})

workerProfileSchema.methods.toPrivateObject = function toPrivateObject() {
  return {
    id: String(this._id),
    user: String(this.user?._id || this.user),
    headline: this.headline,
    description: this.description,
    profileImage: this.profileImage,
    skills: this.skills,
    experience: this.experience,
    education: this.education,
    certifications: this.certifications,
    languages: this.languages,
    preferredCategories: this.preferredCategories,
    preferredEmploymentTypes: this.preferredEmploymentTypes,
    expectedPay: this.expectedPay,
    preferredLocations: this.preferredLocations,
    maximumTravelDistance: this.maximumTravelDistance,
    availability: this.availability,
    qualifications: this.qualifications,
    documents: (this.documents || []).map(doc => ({
      id: String(doc._id),
      title: doc.title,
      documentType: doc.documentType,
      category: doc.category,
      mimeType: doc.mimeType,
      size: doc.size,
      originalName: doc.originalName,
      uploadedAt: doc.uploadedAt,
      accessUrl: getPrivateFileAccessUrl(doc.fileKey, doc.provider, doc.mimeType),
    })),
    profileCompletion: this.profileCompletion,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

workerProfileSchema.methods.toPublicObject = function toPublicObject() {
  const populatedUser =
    this.user && typeof this.user === 'object' && this.user.fullName
      ? { id: String(this.user._id), fullName: this.user.fullName }
      : undefined

  return {
    id: String(this._id),
    ...(populatedUser ? { user: populatedUser } : {}),
    headline: this.headline,
    description: this.description,
    profileImage: this.profileImage,
    skills: this.skills,
    experience: this.experience,
    education: this.education,
    certifications: this.certifications,
    languages: this.languages,
    preferredCategories: this.preferredCategories,
    preferredEmploymentTypes: this.preferredEmploymentTypes,
    expectedPay: this.expectedPay,
    preferredLocations: (this.preferredLocations || []).map(loc => ({ label: loc.label })),
    maximumTravelDistance: this.maximumTravelDistance,
    availability: {
      isAvailableNow: this.availability?.isAvailableNow ?? true,
      shiftPreferences: this.availability?.shiftPreferences || [],
    },
    qualifications: (this.qualifications || []).map(q => ({
      category: q.category,
      title: q.title,
      issuingAuthority: q.issuingAuthority,
      expiresAt: q.expiresAt,
    })),
    profileCompletion: this.profileCompletion,
    updatedAt: this.updatedAt,
  }
}

const WorkerProfile = mongoose.model('WorkerProfile', workerProfileSchema)
export default WorkerProfile

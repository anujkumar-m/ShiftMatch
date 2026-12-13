import crypto from 'node:crypto'
import mongoose from 'mongoose'
import {
  ALL_JOB_STATUSES,
  EMPLOYMENT_TYPES,
  JOB_STATUSES,
  MODERATION_STATUSES,
  PAYMENT_TYPES,
} from '../constants/jobs.js'

const coordinatesSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: arr =>
          Array.isArray(arr) &&
          arr.length === 2 &&
          arr[0] >= -180 &&
          arr[0] <= 180 &&
          arr[1] >= -90 &&
          arr[1] <= 90,
        message: 'Coordinates must be [longitude, latitude] within valid bounds',
      },
    },
  },
  { _id: false }
)

const jobSchema = new mongoose.Schema(
  {
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    employerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmployerProfile',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [3, 'Job title must be at least 3 characters'],
      maxlength: [160, 'Job title must not exceed 160 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      minlength: [10, 'Job description must be at least 10 characters'],
      maxlength: [5000, 'Job description must not exceed 5000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobCategory',
      required: [true, 'Job category is required'],
      index: true,
    },
    employmentType: {
      type: String,
      enum: {
        values: EMPLOYMENT_TYPES,
        message: 'Invalid employment type: {VALUE}',
      },
      required: [true, 'Employment type is required'],
      index: true,
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    openings: {
      type: Number,
      required: true,
      min: [1, 'Openings must be at least 1'],
      max: [1000, 'Openings cannot exceed 1000'],
      default: 1,
    },
    paymentAmount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [0, 'Payment amount cannot be negative'],
    },
    paymentType: {
      type: String,
      enum: {
        values: PAYMENT_TYPES,
        message: 'Invalid payment type: {VALUE}',
      },
      required: [true, 'Payment type is required'],
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'INR',
      maxlength: 10,
    },
    location: {
      address: { type: String, trim: true, maxlength: 200, default: '' },
      city: { type: String, trim: true, maxlength: 80, default: '' },
      state: { type: String, trim: true, maxlength: 80, default: '' },
      country: { type: String, trim: true, maxlength: 80, default: 'India' },
      label: { type: String, trim: true, maxlength: 180, default: '' },
    },
    coordinates: {
      type: coordinatesSchema,
      default: undefined,
    },
    workSchedule: {
      daysOfWeek: { type: [String], default: [] },
      shiftType: {
        type: String,
        enum: ['Morning shift', 'Day shift', 'Evening shift', 'Night shift', 'Flexible shift'],
        default: 'Flexible shift',
      },
      hoursPerDay: { type: Number, min: 1, max: 24, default: null },
    },
    shiftTimings: {
      startTime: { type: String, trim: true, maxlength: 20, default: '' },
      endTime: { type: String, trim: true, maxlength: 20, default: '' },
      label: { type: String, trim: true, maxlength: 80, default: '' },
    },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    experienceRequirements: {
      level: {
        type: String,
        enum: ['entry', 'intermediate', 'experienced', 'any'],
        default: 'any',
      },
      minYears: { type: Number, min: 0, max: 50, default: 0 },
      description: { type: String, trim: true, maxlength: 400, default: '' },
    },
    qualificationRequirements: {
      education: { type: String, trim: true, maxlength: 120, default: '' },
      certifications: { type: [String], default: [] },
      licenceRequired: { type: Boolean, default: false },
    },
    benefits: {
      type: [String],
      default: [],
    },
    applicationDeadline: { type: Date, default: null },
    status: {
      type: String,
      enum: ALL_JOB_STATUSES,
      default: JOB_STATUSES.ACTIVE,
      index: true,
    },
    moderationStatus: {
      type: String,
      enum: MODERATION_STATUSES,
      default: 'approved',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
)

jobSchema.index({ coordinates: '2dsphere' }, { sparse: true })
jobSchema.index({ status: 1, moderationStatus: 1, isDeleted: 1, createdAt: -1 })
jobSchema.index({ 'location.city': 1, status: 1 })
jobSchema.index({ paymentAmount: -1 })
jobSchema.index({ title: 'text', description: 'text', requiredSkills: 'text' })

jobSchema.pre('validate', function prepareSlug(next) {
  if (!this.slug && this.title) {
    const base = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 70)
    this.slug = `${base || 'job'}-${crypto.randomBytes(4).toString('hex')}`
  }
  next()
})

jobSchema.methods.toSafeObject = function toSafeObject(distanceKm = null) {
  const categoryObj =
    this.category && typeof this.category === 'object' && this.category.name
      ? { id: String(this.category._id), name: this.category.name, slug: this.category.slug }
      : String(this.category)

  const employerProfileObj =
    this.employerProfile && typeof this.employerProfile === 'object' && this.employerProfile.employerName
      ? {
          id: String(this.employerProfile._id),
          employerName: this.employerProfile.employerName,
          employerType: this.employerProfile.employerType,
          verificationStatus: this.employerProfile.verificationStatus,
          logo: this.employerProfile.logo,
        }
      : String(this.employerProfile)

  return {
    id: String(this._id),
    employer: String(this.employer?._id || this.employer),
    employerProfile: employerProfileObj,
    title: this.title,
    slug: this.slug,
    description: this.description,
    category: categoryObj,
    employmentType: this.employmentType,
    requiredSkills: this.requiredSkills,
    openings: this.openings,
    paymentAmount: this.paymentAmount,
    paymentType: this.paymentType,
    currency: this.currency,
    location: this.location,
    coordinates: this.coordinates?.coordinates
      ? {
          longitude: this.coordinates.coordinates[0],
          latitude: this.coordinates.coordinates[1],
        }
      : null,
    workSchedule: this.workSchedule,
    shiftTimings: this.shiftTimings,
    startDate: this.startDate,
    endDate: this.endDate,
    experienceRequirements: this.experienceRequirements,
    qualificationRequirements: this.qualificationRequirements,
    benefits: this.benefits,
    applicationDeadline: this.applicationDeadline,
    status: this.status,
    moderationStatus: this.moderationStatus,
    isFeatured: this.isFeatured,
    ...(distanceKm !== null ? { distanceKm } : {}),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

const Job = mongoose.model('Job', jobSchema)
export default Job

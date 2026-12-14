import mongoose from 'mongoose'
import {
  DOCUMENT_TYPES,
  EMPLOYER_TYPES,
  EMPLOYER_VERIFICATION_BADGES,
} from '../constants/profiles.js'
import { getPrivateFileAccessUrl } from '../services/storage.service.js'

const supportingDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    documentType: { type: String, enum: DOCUMENT_TYPES, default: 'business_evidence' },
    fileKey: { type: String, required: true },
    provider: { type: String, enum: ['local', 'cloudinary', 'supabase'], default: 'local' },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    originalName: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
)

const employerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    employerType: {
      type: String,
      enum: {
        values: EMPLOYER_TYPES,
        message: 'Invalid employer type: {VALUE}',
      },
      required: [true, 'Employer type is required'],
    },
    employerName: {
      type: String,
      required: [true, 'Employer name is required'],
      trim: true,
      minlength: [2, 'Employer name must be at least 2 characters'],
      maxlength: [140, 'Employer name must not exceed 140 characters'],
    },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    contactInformation: {
      contactName: { type: String, trim: true, maxlength: 100, default: '' },
      phone: { type: String, trim: true, maxlength: 20, default: '' },
      email: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
    },
    businessCategory: { type: String, trim: true, maxlength: 100, default: '' },
    address: {
      line1: { type: String, trim: true, maxlength: 180, default: '' },
      city: { type: String, trim: true, maxlength: 80, default: '' },
      state: { type: String, trim: true, maxlength: 80, default: '' },
      postalCode: { type: String, trim: true, maxlength: 20, default: '' },
      country: { type: String, trim: true, maxlength: 80, default: 'India' },
    },
    location: {
      type: new mongoose.Schema(
        {
          type: {
            type: String,
            enum: ['Point'],
            default: 'Point',
          },
          coordinates: {
            type: [Number],
            required: true,
          },
          label: { type: String, trim: true, maxlength: 160 },
        },
        { _id: false }
      ),
      default: undefined,
    },
    website: { type: String, trim: true, maxlength: 200, default: null },
    logo: { type: String, trim: true, default: null },
    supportingDocuments: { type: [supportingDocumentSchema], default: [] },
    verificationStatus: {
      type: String,
      enum: Object.values(EMPLOYER_VERIFICATION_BADGES),
      default: EMPLOYER_VERIFICATION_BADGES.UNVERIFIED,
    },
  },
  {
    timestamps: true,
  }
)

employerProfileSchema.index({ location: '2dsphere' }, { sparse: true })
employerProfileSchema.index({ employerType: 1 })
employerProfileSchema.index({ businessCategory: 1 })

employerProfileSchema.methods.toPrivateObject = function toPrivateObject() {
  return {
    id: String(this._id),
    user: String(this.user?._id || this.user),
    employerType: this.employerType,
    employerName: this.employerName,
    description: this.description,
    contactInformation: this.contactInformation,
    businessCategory: this.businessCategory,
    address: this.address,
    location: this.location,
    website: this.website,
    logo: this.logo,
    supportingDocuments: (this.supportingDocuments || []).map(doc => ({
      id: String(doc._id),
      title: doc.title,
      documentType: doc.documentType,
      mimeType: doc.mimeType,
      size: doc.size,
      originalName: doc.originalName,
      uploadedAt: doc.uploadedAt,
      accessUrl: getPrivateFileAccessUrl(doc.fileKey, doc.provider, doc.mimeType),
    })),
    verificationStatus: this.verificationStatus,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

employerProfileSchema.methods.toPublicObject = function toPublicObject() {
  return {
    id: String(this._id),
    employerType: this.employerType,
    employerName: this.employerName,
    description: this.description,
    businessCategory: this.businessCategory,
    address: {
      city: this.address?.city || '',
      state: this.address?.state || '',
      country: this.address?.country || '',
    },
    location: this.location?.label ? { label: this.location.label } : undefined,
    website: this.website,
    logo: this.logo,
    verificationStatus: this.verificationStatus,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

const EmployerProfile = mongoose.model('EmployerProfile', employerProfileSchema)
export default EmployerProfile

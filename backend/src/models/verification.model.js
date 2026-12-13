import mongoose from 'mongoose'
import {
  ALL_VERIFICATION_STATUSES,
  VERIFICATION_LEVELS,
  VERIFICATION_STATUSES,
} from '../constants/profiles.js'
import { getPrivateFileAccessUrl } from '../services/storage.service.js'

const submittedDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    fileKey: { type: String, required: true },
    provider: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    originalName: { type: String, default: '' },
  },
  { _id: true }
)

const verificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    employerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmployerProfile',
      default: null,
      index: true,
    },
    verificationType: {
      type: String,
      enum: {
        values: VERIFICATION_LEVELS,
        message: 'Invalid verification type: {VALUE}',
      },
      required: true,
    },
    submittedDocuments: {
      type: [submittedDocumentSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ALL_VERIFICATION_STATUSES,
      default: VERIFICATION_STATUSES.PENDING,
      index: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewComments: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    history: {
      type: [
        {
          status: { type: String, enum: ALL_VERIFICATION_STATUSES, required: true },
          reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
          reviewComments: { type: String, default: '' },
          reviewedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
)

verificationSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    user: String(this.user?._id || this.user),
    employerProfile: this.employerProfile ? String(this.employerProfile?._id || this.employerProfile) : null,
    verificationType: this.verificationType,
    submittedDocuments: (this.submittedDocuments || []).map(doc => ({
      id: String(doc._id),
      title: doc.title,
      mimeType: doc.mimeType,
      size: doc.size,
      originalName: doc.originalName,
      accessUrl: getPrivateFileAccessUrl(doc.fileKey, doc.provider, doc.mimeType),
    })),
    status: this.status,
    reviewer: this.reviewer ? String(this.reviewer?._id || this.reviewer) : null,
    reviewComments: this.reviewComments,
    submittedAt: this.submittedAt,
    reviewedAt: this.reviewedAt,
    history: this.history || [],
    disclaimer: 'Verification is not a guarantee of safety or government endorsement.',
  }
}

const Verification = mongoose.model('Verification', verificationSchema)
export default Verification

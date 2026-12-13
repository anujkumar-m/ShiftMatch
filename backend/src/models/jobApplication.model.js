import mongoose from 'mongoose'
import { ALL_APPLICATION_STATUSES, APPLICATION_STATUSES } from '../constants/hiring.js'

const statusHistorySchema = new mongoose.Schema(
  {
    fromStatus: { type: String, enum: [...ALL_APPLICATION_STATUSES, null], default: null },
    toStatus: { type: String, enum: ALL_APPLICATION_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
)

const jobApplicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicationMessage: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    relevantSkills: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ALL_APPLICATION_STATUSES,
      default: APPLICATION_STATUSES.PENDING,
      index: true,
    },
    employerNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: { createdAt: 'appliedAt', updatedAt: 'updatedAt' },
  }
)

jobApplicationSchema.index(
  { job: 1, worker: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $ne: APPLICATION_STATUSES.WITHDRAWN },
    },
  }
)

jobApplicationSchema.methods.toSafeObject = function toSafeObject({ includeEmployerNotes = false } = {}) {
  const jobObj =
    this.job && typeof this.job === 'object' && this.job.title
      ? {
          id: String(this.job._id),
          title: this.job.title,
          paymentAmount: this.job.paymentAmount,
          paymentType: this.job.paymentType,
          currency: this.job.currency,
          location: this.job.location,
          status: this.job.status,
        }
      : String(this.job)

  const workerObj =
    this.worker && typeof this.worker === 'object' && this.worker.fullName
      ? {
          id: String(this.worker._id),
          fullName: this.worker.fullName,
          email: this.worker.email,
        }
      : String(this.worker)

  return {
    id: String(this._id),
    job: jobObj,
    worker: workerObj,
    employer: String(this.employer?._id || this.employer),
    applicationMessage: this.applicationMessage,
    relevantSkills: this.relevantSkills,
    status: this.status,
    ...(includeEmployerNotes ? { employerNotes: this.employerNotes } : {}),
    statusHistory: this.statusHistory,
    appliedAt: this.appliedAt,
    updatedAt: this.updatedAt,
  }
}

const JobApplication = mongoose.model('JobApplication', jobApplicationSchema)
export default JobApplication

import mongoose from 'mongoose'
import { ALL_ENGAGEMENT_STATUSES, ENGAGEMENT_STATUSES } from '../constants/hiring.js'
import { PAYMENT_TYPES } from '../constants/jobs.js'

const engagementSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobApplication',
      required: true,
      unique: true,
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
    agreedPayment: {
      amount: { type: Number, required: true, min: 0 },
      paymentType: { type: String, enum: PAYMENT_TYPES, required: true },
      currency: { type: String, default: 'INR', uppercase: true, trim: true },
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ALL_ENGAGEMENT_STATUSES,
      default: ENGAGEMENT_STATUSES.UPCOMING,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
)

engagementSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    job: String(this.job?._id || this.job),
    application: String(this.application?._id || this.application),
    worker: String(this.worker?._id || this.worker),
    employer: String(this.employer?._id || this.employer),
    agreedPayment: this.agreedPayment,
    startDate: this.startDate,
    endDate: this.endDate,
    status: this.status,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

const Engagement = mongoose.model('Engagement', engagementSchema)
export default Engagement

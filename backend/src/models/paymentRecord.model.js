import mongoose from 'mongoose'
import {
  ALL_PAYMENT_RECORD_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_RECORD_STATUSES,
} from '../constants/engagement.js'
import { PAYMENT_TYPES } from '../constants/jobs.js'

const paymentStatusHistorySchema = new mongoose.Schema(
  {
    fromStatus: { type: String, enum: [...ALL_PAYMENT_RECORD_STATUSES, null], default: null },
    toStatus: { type: String, enum: ALL_PAYMENT_RECORD_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
)

const paymentRecordSchema = new mongoose.Schema(
  {
    engagement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Engagement',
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
    amount: {
      type: Number,
      required: true,
      min: [0.01, 'Payment amount must be greater than zero'],
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'INR',
      maxlength: 10,
    },
    paymentType: {
      type: String,
      enum: PAYMENT_TYPES,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'other',
    },
    status: {
      type: String,
      enum: ALL_PAYMENT_RECORD_STATUSES,
      default: PAYMENT_RECORD_STATUSES.PENDING,
      index: true,
    },
    paymentDate: {
      type: Date,
      default: null,
    },
    referenceNumber: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    statusHistory: {
      type: [paymentStatusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
)

paymentRecordSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    engagement: String(this.engagement?._id || this.engagement),
    worker: String(this.worker?._id || this.worker),
    employer: String(this.employer?._id || this.employer),
    amount: this.amount,
    currency: this.currency,
    paymentType: this.paymentType,
    paymentMethod: this.paymentMethod,
    status: this.status,
    paymentDate: this.paymentDate,
    referenceNumber: this.referenceNumber,
    notes: this.notes,
    statusHistory: this.statusHistory,
    recordDisclaimer:
      'Recorded for tracking only. ShiftMatch does not process transfers or hold funds in escrow.',
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

paymentRecordSchema.index({ worker: 1, createdAt: -1 })
paymentRecordSchema.index({ employer: 1, createdAt: -1 })

const PaymentRecord = mongoose.model('PaymentRecord', paymentRecordSchema)
export default PaymentRecord

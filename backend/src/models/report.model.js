import mongoose from 'mongoose'
import {
  ALL_REPORT_STATUSES,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
} from '../constants/governance.js'

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      enum: REPORT_TARGET_TYPES,
      required: true,
      index: true,
    },
    targetId: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    evidence: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ALL_REPORT_STATUSES,
      default: REPORT_STATUSES.OPEN,
      index: true,
    },
    assignedAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolution: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
)

reportSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    reporter: String(this.reporter?._id || this.reporter),
    targetType: this.targetType,
    targetId: this.targetId,
    reason: this.reason,
    description: this.description,
    evidence: this.evidence,
    status: this.status,
    assignedAdmin: this.assignedAdmin ? String(this.assignedAdmin) : null,
    resolution: this.resolution,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

reportSchema.index({ status: 1, createdAt: -1 })

const Report = mongoose.model('Report', reportSchema)
export default Report

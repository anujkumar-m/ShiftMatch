import mongoose from 'mongoose'
import { ALL_DISPUTE_STATUSES, DISPUTE_STATUSES } from '../constants/governance.js'

const disputeSchema = new mongoose.Schema(
  {
    engagement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Engagement',
      required: true,
      index: true,
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    otherParticipant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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
      enum: ALL_DISPUTE_STATUSES,
      default: DISPUTE_STATUSES.OPEN,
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

disputeSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    engagement: String(this.engagement?._id || this.engagement),
    raisedBy: String(this.raisedBy?._id || this.raisedBy),
    otherParticipant: String(this.otherParticipant?._id || this.otherParticipant),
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

disputeSchema.index({ status: 1, createdAt: -1 })

const Dispute = mongoose.model('Dispute', disputeSchema)
export default Dispute

import mongoose from 'mongoose'
import { ALL_SHIFT_STATUSES, SHIFT_STATUSES } from '../constants/hiring.js'

const shiftSchema = new mongoose.Schema(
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
    shiftDate: {
      type: Date,
      required: true,
      index: true,
    },
    startTime: {
      type: String,
      required: true,
      trim: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'startTime must be in HH:MM 24-hour format'],
    },
    endTime: {
      type: String,
      required: true,
      trim: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'endTime must be in HH:MM 24-hour format'],
    },
    breakDuration: {
      type: Number,
      min: 0,
      max: 480,
      default: 0,
    },
    expectedHours: {
      type: Number,
      required: true,
      min: 0.25,
      max: 24,
    },
    status: {
      type: String,
      enum: ALL_SHIFT_STATUSES,
      default: SHIFT_STATUSES.SCHEDULED,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  {
    timestamps: true,
  }
)

shiftSchema.index({ worker: 1, shiftDate: 1 })

shiftSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    engagement: String(this.engagement?._id || this.engagement),
    worker: String(this.worker?._id || this.worker),
    employer: String(this.employer?._id || this.employer),
    shiftDate: this.shiftDate,
    startTime: this.startTime,
    endTime: this.endTime,
    breakDuration: this.breakDuration,
    expectedHours: this.expectedHours,
    status: this.status,
    notes: this.notes,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

const Shift = mongoose.model('Shift', shiftSchema)
export default Shift

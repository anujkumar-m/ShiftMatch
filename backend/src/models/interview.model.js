import mongoose from 'mongoose'
import {
  ALL_INTERVIEW_STATUSES,
  INTERVIEW_MODES,
  INTERVIEW_STATUSES,
} from '../constants/hiring.js'

const interviewSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobApplication',
      required: true,
      index: true,
    },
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
    scheduledAt: {
      type: Date,
      required: true,
    },
    mode: {
      type: String,
      enum: INTERVIEW_MODES,
      required: true,
    },
    locationOrMeetingLink: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    status: {
      type: String,
      enum: ALL_INTERVIEW_STATUSES,
      default: INTERVIEW_STATUSES.SCHEDULED,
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

interviewSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    application: String(this.application?._id || this.application),
    job:
      this.job && typeof this.job === 'object' && this.job.title
        ? { id: String(this.job._id), title: this.job.title }
        : String(this.job),
    worker:
      this.worker && typeof this.worker === 'object' && this.worker.fullName
        ? { id: String(this.worker._id), fullName: this.worker.fullName }
        : String(this.worker),
    employer: String(this.employer?._id || this.employer),
    scheduledAt: this.scheduledAt,
    mode: this.mode,
    locationOrMeetingLink: this.locationOrMeetingLink,
    status: this.status,
    notes: this.notes,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

const Interview = mongoose.model('Interview', interviewSchema)
export default Interview

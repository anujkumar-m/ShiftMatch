import mongoose from 'mongoose'
import { ALL_ATTENDANCE_STATUSES, ATTENDANCE_STATUSES } from '../constants/hiring.js'

const attendanceSchema = new mongoose.Schema(
  {
    shift: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shift',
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
    checkInTime: {
      type: Date,
      required: true,
    },
    checkOutTime: {
      type: Date,
      default: null,
    },
    recordedHours: {
      type: Number,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: ALL_ATTENDANCE_STATUSES,
      default: ATTENDANCE_STATUSES.CHECKED_IN,
      index: true,
    },
    locationConfirmation: {
      consented: { type: Boolean, default: false },
      latitude: { type: Number, min: -90, max: 90, default: null },
      longitude: { type: Number, min: -180, max: 180, default: null },
      note: { type: String, trim: true, maxlength: 200, default: '' },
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

attendanceSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    shift: String(this.shift?._id || this.shift),
    worker: String(this.worker?._id || this.worker),
    employer: String(this.employer?._id || this.employer),
    checkInTime: this.checkInTime,
    checkOutTime: this.checkOutTime,
    recordedHours: this.recordedHours,
    status: this.status,
    locationConfirmation: this.locationConfirmation,
    notes: this.notes,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

const Attendance = mongoose.model('Attendance', attendanceSchema)
export default Attendance

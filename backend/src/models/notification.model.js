import mongoose from 'mongoose'
import { ALL_NOTIFICATION_TYPES } from '../constants/engagement.js'

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ALL_NOTIFICATION_TYPES,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    relatedResource: {
      resourceType: { type: String, trim: true, default: null },
      resourceId: { type: String, trim: true, default: null },
    },
    dedupeKey: {
      type: String,
      trim: true,
      default: undefined,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
)

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 })
notificationSchema.index({ user: 1, dedupeKey: 1 }, { unique: true, sparse: true })

notificationSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    user: String(this.user?._id || this.user),
    type: this.type,
    title: this.title,
    message: this.message,
    relatedResource: this.relatedResource,
    isRead: this.isRead,
    readAt: this.readAt,
    createdAt: this.createdAt,
  }
}

const Notification = mongoose.model('Notification', notificationSchema)
export default Notification

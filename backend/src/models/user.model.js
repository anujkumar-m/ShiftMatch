import mongoose from 'mongoose'
import {
  ACCOUNT_STATUSES,
  ALL_ACCOUNT_STATUSES,
  ALL_ROLES,
  ROLES,
} from '../constants/roles.js'

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name must not exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: null,
      match: [/^[+\d\s()-]{7,20}$/, 'Please provide a valid phone number'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    profileImage: {
      type: String,
      trim: true,
      default: null,
    },
    roles: {
      type: [
        {
          type: String,
          enum: {
            values: ALL_ROLES,
            message: 'Invalid role: {VALUE}',
          },
        },
      ],
      default: [ROLES.WORKER],
      validate: {
        validator: arr => Array.isArray(arr) && arr.length > 0,
        message: 'User must have at least one role',
      },
    },
    activeRole: {
      type: String,
      enum: {
        values: ALL_ROLES,
        message: 'Invalid active role: {VALUE}',
      },
      default: ROLES.WORKER,
    },
    accountStatus: {
      type: String,
      enum: {
        values: ALL_ACCOUNT_STATUSES,
        message: 'Invalid account status: {VALUE}',
      },
      default: ACCOUNT_STATUSES.ACTIVE,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    phoneVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    emailVerificationExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    passwordChangedAt: {
      type: Date,
      select: false,
      default: null,
    },
    preferences: {
      applicationUpdates: { type: Boolean, default: true },
      shiftReminders: { type: Boolean, default: true },
      productNews: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
  }
)

userSchema.index({ accountStatus: 1 })
userSchema.index({ roles: 1 })
userSchema.index({ phone: 1 }, { sparse: true })

userSchema.pre('validate', function normalizeFields(next) {
  if (typeof this.email === 'string') {
    this.email = this.email.trim().toLowerCase()
  }
  if (Array.isArray(this.roles)) {
    this.roles = [...new Set(this.roles)]
  }
  if (this.roles?.length && !this.roles.includes(this.activeRole)) {
    this.activeRole = this.roles[0]
  }
  next()
})

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    fullName: this.fullName,
    name: this.fullName,
    email: this.email,
    phone: this.phone,
    profileImage: this.profileImage,
    roles: this.roles,
    activeRole: this.activeRole,
    accountStatus: this.accountStatus,
    emailVerified: this.emailVerified,
    phoneVerified: this.phoneVerified,
    preferences: {
      applicationUpdates: this.preferences?.applicationUpdates ?? true,
      shiftReminders: this.preferences?.shiftReminders ?? true,
      productNews: this.preferences?.productNews ?? false,
    },
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

const User = mongoose.model('User', userSchema)
export default User

import mongoose from 'mongoose'

const otpChallengeSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['registration', 'verification', 'profile'],
      default: 'registration',
    },
    otpHash: {
      type: String,
      required: true,
    },
    verificationTokenHash: {
      type: String,
      default: null,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: true,
  }
)

const OtpChallenge = mongoose.model('OtpChallenge', otpChallengeSchema)
export default OtpChallenge

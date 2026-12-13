import mongoose from 'mongoose'
import { ALL_REVIEW_STATUSES, REVIEW_STATUSES } from '../constants/engagement.js'

const reviewSchema = new mongoose.Schema(
  {
    engagement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Engagement',
      required: true,
      index: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    status: {
      type: String,
      enum: ALL_REVIEW_STATUSES,
      default: REVIEW_STATUSES.PUBLISHED,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
)

reviewSchema.index({ engagement: 1, reviewer: 1 }, { unique: true })

reviewSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    engagement: String(this.engagement?._id || this.engagement),
    reviewer:
      this.reviewer && typeof this.reviewer === 'object' && this.reviewer.fullName
        ? { id: String(this.reviewer._id), fullName: this.reviewer.fullName }
        : String(this.reviewer),
    reviewee:
      this.reviewee && typeof this.reviewee === 'object' && this.reviewee.fullName
        ? { id: String(this.reviewee._id), fullName: this.reviewee.fullName }
        : String(this.reviewee),
    rating: this.rating,
    comment: this.comment,
    status: this.status,
    createdAt: this.createdAt,
  }
}

const Review = mongoose.model('Review', reviewSchema)
export default Review

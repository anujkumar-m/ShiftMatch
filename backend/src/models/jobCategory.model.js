import mongoose from 'mongoose'

const jobCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    icon: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'BriefcaseBusiness',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
)

jobCategorySchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    name: this.name,
    slug: this.slug,
    description: this.description,
    icon: this.icon,
    status: this.status,
    createdAt: this.createdAt,
  }
}

const JobCategory = mongoose.model('JobCategory', jobCategorySchema)
export default JobCategory

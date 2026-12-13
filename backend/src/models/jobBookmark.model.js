import mongoose from 'mongoose'

const jobBookmarkSchema = new mongoose.Schema(
  {
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
)

jobBookmarkSchema.index({ worker: 1, job: 1 }, { unique: true })

const JobBookmark = mongoose.model('JobBookmark', jobBookmarkSchema)
export default JobBookmark

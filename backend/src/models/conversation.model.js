import mongoose from 'mongoose'

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
      validate: {
        validator: arr => Array.isArray(arr) && arr.length >= 2,
        message: 'Conversation must have at least two participants',
      },
    },
    relatedJob: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      default: null,
    },
    relatedEngagement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Engagement',
      default: null,
    },
    lastMessage: {
      content: { type: String, default: '' },
      sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      sentAt: { type: Date, default: null },
    },
    lastActivity: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
)

conversationSchema.index({ participants: 1, lastActivity: -1 })

conversationSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    participants: (this.participants || []).map(p =>
      p && typeof p === 'object' && p.fullName
        ? { id: String(p._id), fullName: p.fullName, activeRole: p.activeRole }
        : String(p)
    ),
    relatedJob: this.relatedJob ? String(this.relatedJob?._id || this.relatedJob) : null,
    relatedEngagement: this.relatedEngagement
      ? String(this.relatedEngagement?._id || this.relatedEngagement)
      : null,
    lastMessage: this.lastMessage?.sentAt
      ? {
          content: this.lastMessage.content,
          sender: String(this.lastMessage.sender),
          sentAt: this.lastMessage.sentAt,
        }
      : null,
    lastActivity: this.lastActivity,
    createdAt: this.createdAt,
  }
}

const Conversation = mongoose.model('Conversation', conversationSchema)
export default Conversation

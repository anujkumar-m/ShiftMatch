import mongoose from 'mongoose'
import { MESSAGE_TYPES } from '../constants/engagement.js'

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Message content is required'],
      trim: true,
      minlength: [1, 'Message cannot be empty'],
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    messageType: {
      type: String,
      enum: MESSAGE_TYPES,
      default: 'text',
    },
    readBy: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
)

messageSchema.index({ conversation: 1, createdAt: -1 })

messageSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: String(this._id),
    conversation: String(this.conversation?._id || this.conversation),
    sender: String(this.sender?._id || this.sender),
    content: this.content,
    messageType: this.messageType,
    readBy: (this.readBy || []).map(id => String(id)),
    createdAt: this.createdAt,
  }
}

const Message = mongoose.model('Message', messageSchema)
export default Message

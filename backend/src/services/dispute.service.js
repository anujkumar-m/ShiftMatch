import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { DISPUTE_STATUSES } from '../constants/governance.js'
import { ENGAGEMENT_STATUSES } from '../constants/hiring.js'
import { ROLES } from '../constants/roles.js'
import AuditLog from '../models/auditLog.model.js'
import Dispute from '../models/dispute.model.js'
import Engagement from '../models/engagement.model.js'
import ApiError from '../utils/ApiError.js'

export async function createDispute(userId, engagementId, payload) {
  if (!mongoose.Types.ObjectId.isValid(engagementId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid engagement ID')
  }

  const engagement = await Engagement.findById(engagementId)
  if (!engagement) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Engagement not found')
  }

  const isWorker = String(engagement.worker) === String(userId)
  const isEmployer = String(engagement.employer) === String(userId)
  if (!isWorker && !isEmployer) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only engagement participants can raise disputes')
  }

  const otherParticipant = isWorker ? engagement.employer : engagement.worker

  const dispute = await Dispute.create({
    engagement: engagement._id,
    raisedBy: userId,
    otherParticipant,
    reason: payload.reason,
    description: payload.description || '',
    evidence: payload.evidence || [],
    status: DISPUTE_STATUSES.OPEN,
  })

  engagement.status = ENGAGEMENT_STATUSES.DISPUTED
  await engagement.save()

  return dispute.toSafeObject()
}

export async function getDisputeById(disputeId, requester) {
  if (!mongoose.Types.ObjectId.isValid(disputeId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid dispute ID')
  }

  const dispute = await Dispute.findById(disputeId)
  if (!dispute) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Dispute not found')
  }

  const isParty =
    String(dispute.raisedBy) === String(requester._id) ||
    String(dispute.otherParticipant) === String(requester._id)
  const isAdmin = requester.roles?.includes(ROLES.ADMIN)

  if (!isParty && !isAdmin) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to view this dispute')
  }

  return dispute.toSafeObject()
}

export async function listDisputesForAdmin(query = {}) {
  const filter = {}
  if (query.status) filter.status = query.status
  const disputes = await Dispute.find(filter).sort({ createdAt: -1 })
  return disputes.map(d => d.toSafeObject())
}

export async function updateDisputeByAdmin(disputeId, adminId, { status, resolution }) {
  if (!mongoose.Types.ObjectId.isValid(disputeId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid dispute ID')
  }

  const dispute = await Dispute.findById(disputeId)
  if (!dispute) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Dispute not found')
  }

  dispute.status = status
  dispute.assignedAdmin = adminId
  dispute.resolution = resolution || ''
  await dispute.save()

  await AuditLog.create({
    actor: adminId,
    action: 'dispute.updated',
    targetType: 'Dispute',
    targetId: String(dispute._id),
    details: { status, resolution },
  })

  return dispute.toSafeObject()
}

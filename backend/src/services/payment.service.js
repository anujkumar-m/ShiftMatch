import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { NOTIFICATION_TYPES, PAYMENT_RECORD_STATUSES } from '../constants/engagement.js'
import { ROLES } from '../constants/roles.js'
import Engagement from '../models/engagement.model.js'
import PaymentRecord from '../models/paymentRecord.model.js'
import ApiError from '../utils/ApiError.js'
import { createNotification } from './notification.service.js'

export async function createPaymentRecord(employerId, engagementId, payload) {
  if (!mongoose.Types.ObjectId.isValid(engagementId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid engagement ID')
  }

  const engagement = await Engagement.findById(engagementId)
  if (!engagement) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Engagement not found')
  }
  if (String(engagement.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only the engagement employer can record payments')
  }

  const record = await PaymentRecord.create({
    engagement: engagement._id,
    worker: engagement.worker,
    employer: engagement.employer,
    amount: payload.amount,
    currency: payload.currency || engagement.agreedPayment?.currency || 'INR',
    paymentType: payload.paymentType || engagement.agreedPayment?.paymentType || 'day',
    paymentMethod: payload.paymentMethod || 'other',
    status: payload.status || PAYMENT_RECORD_STATUSES.PENDING,
    paymentDate: payload.paymentDate ? new Date(payload.paymentDate) : null,
    referenceNumber: payload.referenceNumber || '',
    notes: payload.notes || '',
    statusHistory: [
      {
        fromStatus: null,
        toStatus: payload.status || PAYMENT_RECORD_STATUSES.PENDING,
        changedBy: employerId,
        note: 'Payment record created',
      },
    ],
  })

  await createNotification({
    userId: engagement.worker,
    type: NOTIFICATION_TYPES.PAYMENT_UPDATE,
    title: 'New payment record',
    message: `A payment record of ${record.currency} ${record.amount} (${record.status}) was logged.`,
    relatedResource: { resourceType: 'PaymentRecord', resourceId: String(record._id) },
    dedupeKey: `payment-created:${record._id}`,
  })

  return record.toSafeObject()
}

export async function listWorkerPayments(workerId) {
  const records = await PaymentRecord.find({ worker: workerId }).sort({ createdAt: -1 })
  return records.map(r => r.toSafeObject())
}

export async function listEmployerPayments(employerId) {
  const records = await PaymentRecord.find({ employer: employerId }).sort({ createdAt: -1 })
  return records.map(r => r.toSafeObject())
}

export async function getPaymentById(paymentId, requester) {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid payment ID')
  }

  const record = await PaymentRecord.findById(paymentId)
  if (!record) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Payment record not found')
  }

  const isParticipant =
    String(record.worker) === String(requester._id) ||
    String(record.employer) === String(requester._id)
  const isAdmin = requester.roles?.includes(ROLES.ADMIN)

  if (!isParticipant && !isAdmin) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to view this payment record')
  }

  return record.toSafeObject()
}

export async function updatePaymentStatus(employerId, paymentId, payload) {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid payment ID')
  }

  const record = await PaymentRecord.findById(paymentId)
  if (!record) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Payment record not found')
  }
  if (String(record.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Only the owning employer can update payment status')
  }

  const prev = record.status
  record.status = payload.status
  if (payload.paymentDate) record.paymentDate = new Date(payload.paymentDate)
  if (Object.hasOwn(payload, 'referenceNumber')) record.referenceNumber = payload.referenceNumber
  record.statusHistory.push({
    fromStatus: prev,
    toStatus: payload.status,
    changedBy: employerId,
    note: payload.note || '',
  })
  await record.save()

  await createNotification({
    userId: record.worker,
    type: NOTIFICATION_TYPES.PAYMENT_UPDATE,
    title: 'Payment status updated',
    message: `Payment record status updated to ${record.status}.`,
    relatedResource: { resourceType: 'PaymentRecord', resourceId: String(record._id) },
    dedupeKey: `payment-status:${record._id}:${record.status}:${record.statusHistory.length}`,
  })

  return record.toSafeObject()
}

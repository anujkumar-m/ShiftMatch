import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { REPORT_STATUSES } from '../constants/governance.js'
import AuditLog from '../models/auditLog.model.js'
import Report from '../models/report.model.js'
import ApiError from '../utils/ApiError.js'

export async function createReport(reporterId, payload) {
  const report = await Report.create({
    reporter: reporterId,
    targetType: payload.targetType,
    targetId: payload.targetId,
    reason: payload.reason,
    description: payload.description || '',
    evidence: payload.evidence || [],
    status: REPORT_STATUSES.OPEN,
  })
  return report.toSafeObject()
}

export async function listMyReports(reporterId) {
  const reports = await Report.find({ reporter: reporterId }).sort({ createdAt: -1 })
  return reports.map(r => r.toSafeObject())
}

export async function listAllReportsForAdmin(query = {}) {
  const filter = {}
  if (query.status) filter.status = query.status
  if (query.targetType) filter.targetType = query.targetType
  const reports = await Report.find(filter).sort({ createdAt: -1 })
  return reports.map(r => r.toSafeObject())
}

export async function getReportByIdForAdmin(reportId) {
  if (!mongoose.Types.ObjectId.isValid(reportId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid report ID')
  }
  const report = await Report.findById(reportId)
  if (!report) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Report not found')
  }
  return report.toSafeObject()
}

export async function updateReportByAdmin(reportId, adminId, { status, resolution }) {
  if (!mongoose.Types.ObjectId.isValid(reportId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid report ID')
  }
  const report = await Report.findById(reportId)
  if (!report) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Report not found')
  }

  report.status = status
  report.assignedAdmin = adminId
  report.resolution = resolution || ''
  await report.save()

  await AuditLog.create({
    actor: adminId,
    action: 'report.updated',
    targetType: 'Report',
    targetId: String(report._id),
    details: { status, resolution },
  })

  return report.toSafeObject()
}

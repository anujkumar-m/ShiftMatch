import HTTP_STATUS from '../constants/httpStatus.js'
import * as reportService from '../services/report.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const createReport = asyncHandler(async (req, res) => {
  const report = await reportService.createReport(req.user._id, req.body)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Report submitted successfully',
    data: { report },
  })
})

export const getMyReports = asyncHandler(async (req, res) => {
  const reports = await reportService.listMyReports(req.user._id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Reports retrieved',
    data: { reports },
  })
})

export const getAdminReports = asyncHandler(async (req, res) => {
  const reports = await reportService.listAllReportsForAdmin(req.query)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin reports retrieved',
    data: { reports },
  })
})

export const getAdminReportById = asyncHandler(async (req, res) => {
  const report = await reportService.getReportByIdForAdmin(req.params.reportId)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Report retrieved',
    data: { report },
  })
})

export const updateAdminReport = asyncHandler(async (req, res) => {
  const report = await reportService.updateReportByAdmin(
    req.params.reportId,
    req.user._id,
    req.body
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Report updated',
    data: { report },
  })
})

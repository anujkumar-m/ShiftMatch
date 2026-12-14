import HTTP_STATUS from '../constants/httpStatus.js'
import * as locationService from '../services/location.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const getStates = asyncHandler(async (req, res) => {
  const states = await locationService.fetchStates(req.query.country || 'India')
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'States retrieved',
    data: { states },
  })
})

export const getDistricts = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 80))
  const districts = await locationService.searchDistrictsInState(
    req.query.state,
    req.query.q || '',
    limit
  )
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Districts retrieved',
    data: { districts },
  })
})

export const lookupPincode = asyncHandler(async (req, res) => {
  const locations = await locationService.lookupByPincode(req.params.pincode)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Pincode locations retrieved',
    data: { locations },
  })
})

export const searchLocations = asyncHandler(async (req, res) => {
  const limit = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 8))
  const locations = await locationService.searchScopedLocations({
    state: req.query.state,
    district: req.query.district,
    query: req.query.q,
    limit,
  })
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Locations retrieved',
    data: { locations },
  })
})

export const geocode = asyncHandler(async (req, res) => {
  const location = await locationService.geocodeQuery(req.query.q)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Location geocoded',
    data: { location },
  })
})

import HTTP_STATUS from '../constants/httpStatus.js'
import * as categoryService from '../services/category.service.js'
import { sendSuccess } from '../utils/apiResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const getCategories = asyncHandler(async (_req, res) => {
  const categories = await categoryService.listActiveCategories()
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Job categories retrieved',
    data: { categories },
  })
})

export const getCategoryById = asyncHandler(async (req, res) => {
  const category = await categoryService.getCategoryByIdOrSlug(req.params.id)
  return sendSuccess(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Job category retrieved',
    data: { category },
  })
})

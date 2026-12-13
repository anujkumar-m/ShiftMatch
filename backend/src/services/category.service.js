import mongoose from 'mongoose'
import HTTP_STATUS from '../constants/httpStatus.js'
import { DEFAULT_JOB_CATEGORIES } from '../constants/jobs.js'
import JobCategory from '../models/jobCategory.model.js'
import ApiError from '../utils/ApiError.js'

let seededOnce = false

export async function ensureDefaultCategories() {
  if (seededOnce) return
  const count = await JobCategory.countDocuments()
  if (count === 0) {
    await JobCategory.insertMany(DEFAULT_JOB_CATEGORIES, { ordered: false }).catch(() => {})
  }
  seededOnce = true
}

export async function listActiveCategories() {
  await ensureDefaultCategories()
  const categories = await JobCategory.find({ status: 'active' }).sort({ name: 1 })
  return categories.map(cat => cat.toSafeObject())
}

export async function getCategoryByIdOrSlug(identifier) {
  await ensureDefaultCategories()
  const query = mongoose.Types.ObjectId.isValid(identifier)
    ? { _id: identifier, status: 'active' }
    : { slug: String(identifier).trim().toLowerCase(), status: 'active' }

  const category = await JobCategory.findOne(query)
  if (!category) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job category not found')
  }
  return category.toSafeObject()
}

import { Router } from 'express'
import HTTP_STATUS from '../constants/httpStatus.js'
import { ROLES } from '../constants/roles.js'
import { authenticate, requireActiveAccount } from '../middleware/auth.middleware.js'
import { readLocalPrivateFile } from '../services/storage.service.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

const router = Router()

// Authorized private file access: owner or administrator only
router.get(
  '/private',
  authenticate,
  requireActiveAccount,
  asyncHandler(async (req, res) => {
    const fileKey = String(req.query.key || '')
    if (!fileKey.startsWith('private/')) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid private file key')
    }

    const parts = fileKey.split('/')
    const ownerId = parts[1]
    const isOwner = ownerId === String(req.user._id)
    const isAdmin = req.user.roles.includes(ROLES.ADMIN)

    if (!isOwner && !isAdmin) {
      throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to access this private document')
    }

    const buffer = await readLocalPrivateFile(fileKey)
    const ext = fileKey.split('.').pop()?.toLowerCase()
    const mimeByExt = {
      pdf: 'application/pdf',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
    }

    res.setHeader('Content-Type', mimeByExt[ext] || 'application/octet-stream')
    res.setHeader('Cache-Control', 'private, no-store')
    return res.status(HTTP_STATUS.OK).send(buffer)
  })
)

export default router

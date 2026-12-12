import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js'
import HTTP_STATUS from '../constants/httpStatus.js'
import ApiError from '../utils/ApiError.js'

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads')

function sanitizeOriginalName(name = 'file') {
  return path.basename(String(name)).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120)
}

function getSafeExtension(originalname, mimetype) {
  const extByMime = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/pdf': '.pdf',
  }
  const fromMime = extByMime[mimetype]
  if (fromMime) return fromMime
  const parsed = path.extname(originalname || '').toLowerCase()
  return ['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(parsed) ? parsed : ''
}

function resolveLocalPath(fileKey) {
  const normalized = path.normalize(fileKey).replace(/^(\.\.(\/|\\|$))+/, '')
  const fullPath = path.resolve(UPLOADS_ROOT, normalized)
  if (!fullPath.startsWith(UPLOADS_ROOT + path.sep)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid file path')
  }
  return fullPath
}

export async function storeFile({
  buffer,
  originalname,
  mimetype,
  folder = 'general',
  visibility = 'private',
  ownerId,
}) {
  if (!buffer || !buffer.length) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Empty file upload is not allowed')
  }

  const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '') || 'general'
  const safeOwner = String(ownerId || 'anonymous').replace(/[^a-zA-Z0-9_-]/g, '')
  const ext = getSafeExtension(originalname, mimetype)
  const uniqueName = `${crypto.randomBytes(16).toString('hex')}${ext}`

  if (isCloudinaryConfigured()) {
    const resourceType = mimetype === 'application/pdf' ? 'raw' : 'image'
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `shiftmatch/${safeFolder}/${safeOwner}`,
          public_id: path.basename(uniqueName, ext),
          resource_type: resourceType,
          type: visibility === 'private' ? 'authenticated' : 'upload',
        },
        (error, uploadResult) => {
          if (error) return reject(error)
          return resolve(uploadResult)
        }
      )
      stream.end(buffer)
    })

    return {
      fileKey: result.public_id,
      provider: 'cloudinary',
      visibility,
      publicUrl: visibility === 'public' ? result.secure_url : null,
      mimeType: mimetype,
      size: buffer.length,
      originalName: sanitizeOriginalName(originalname),
    }
  }

  const relativeKey =
    visibility === 'public'
      ? path.posix.join('public', safeFolder, uniqueName)
      : path.posix.join('private', safeOwner, safeFolder, uniqueName)

  const targetPath = resolveLocalPath(relativeKey)
  await fs.mkdir(path.dirname(targetPath), { recursive: true })
  await fs.writeFile(targetPath, buffer)

  return {
    fileKey: relativeKey,
    provider: 'local',
    visibility,
    publicUrl: visibility === 'public' ? `/api/files/public/${encodeURIComponent(relativeKey)}` : null,
    mimeType: mimetype,
    size: buffer.length,
    originalName: sanitizeOriginalName(originalname),
  }
}

export async function readLocalPrivateFile(fileKey) {
  const targetPath = resolveLocalPath(fileKey)
  try {
    return await fs.readFile(targetPath)
  } catch {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'File not found')
  }
}

export function getPrivateFileAccessUrl(fileKey, provider = 'local', mimeType = 'application/pdf') {
  if (provider === 'cloudinary' && isCloudinaryConfigured()) {
    const resourceType = mimeType === 'application/pdf' ? 'raw' : 'image'
    return cloudinary.url(fileKey, {
      resource_type: resourceType,
      type: 'authenticated',
      sign_url: true,
      expires_at: Math.floor(Date.now() / 1000) + 300,
    })
  }
  return `/api/files/private?key=${encodeURIComponent(fileKey)}`
}

export async function deleteStoredFile(fileKey, provider = 'local') {
  if (!fileKey) return
  if (provider === 'cloudinary' && isCloudinaryConfigured()) {
    await cloudinary.uploader.destroy(fileKey).catch(() => {})
    return
  }
  try {
    const targetPath = resolveLocalPath(fileKey)
    await fs.unlink(targetPath)
  } catch {
    // Ignore missing file on delete
  }
}

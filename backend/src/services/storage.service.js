import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js'
import env from '../config/env.js'
import HTTP_STATUS from '../constants/httpStatus.js'
import ApiError from '../utils/ApiError.js'

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads')

export function isSupabaseConfigured() {
  return Boolean(
    env.SUPABASE_URL &&
      env.SUPABASE_URL.trim() &&
      env.SUPABASE_SERVICE_ROLE_KEY &&
      env.SUPABASE_SERVICE_ROLE_KEY.trim()
  )
}

function getSupabaseHeaders(extra = {}) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY.trim()
  return {
    Authorization: `Bearer ${key}`,
    apikey: key,
    ...extra,
  }
}

function getSupabaseObjectUrl(objectKey) {
  const base = env.SUPABASE_URL.trim().replace(/\/+$/, '')
  const bucket = encodeURIComponent((env.SUPABASE_STORAGE_BUCKET || 'shiftmatch-uploads').trim())
  const encodedKey = objectKey
    .split('/')
    .map(part => encodeURIComponent(part))
    .join('/')
  return `${base}/storage/v1/object/${bucket}/${encodedKey}`
}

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
  const relativeKey =
    visibility === 'public'
      ? path.posix.join('public', safeFolder, uniqueName)
      : path.posix.join('private', safeOwner, safeFolder, uniqueName)

  if (isSupabaseConfigured()) {
    const uploadUrl = getSupabaseObjectUrl(relativeKey)
    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: getSupabaseHeaders({
        'Content-Type': mimetype,
        'x-upsert': 'true',
      }),
      body: buffer,
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      throw new ApiError(
        HTTP_STATUS.BAD_GATEWAY,
        `Supabase storage upload failed (${response.status}): ${errText || 'Upload error'}`
      )
    }

    const base = env.SUPABASE_URL.trim().replace(/\/+$/, '')
    const bucket = encodeURIComponent((env.SUPABASE_STORAGE_BUCKET || 'shiftmatch-uploads').trim())
    return {
      fileKey: relativeKey,
      provider: 'supabase',
      visibility,
      publicUrl:
        visibility === 'public'
          ? `${base}/storage/v1/object/public/${bucket}/${relativeKey}`
          : null,
      mimeType: mimetype,
      size: buffer.length,
      originalName: sanitizeOriginalName(originalname),
    }
  }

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

  if (env.NODE_ENV !== 'test') {
    throw new ApiError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'Supabase Storage is not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_STORAGE_BUCKET in backend/.env.'
    )
  }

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
  if (isSupabaseConfigured()) {
    const response = await fetch(getSupabaseObjectUrl(fileKey), {
      method: 'GET',
      headers: getSupabaseHeaders(),
    })
    if (response.ok) {
      const arrayBuf = await response.arrayBuffer()
      return Buffer.from(arrayBuf)
    }
    if (response.status !== 404 && response.status !== 400) {
      throw new ApiError(HTTP_STATUS.BAD_GATEWAY, 'Unable to retrieve file from Supabase Storage')
    }
  }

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
  if (provider === 'supabase' && isSupabaseConfigured()) {
    await fetch(getSupabaseObjectUrl(fileKey), {
      method: 'DELETE',
      headers: getSupabaseHeaders(),
    }).catch(() => {})
    return
  }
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

import path from 'node:path'
import multer from 'multer'
import HTTP_STATUS from '../constants/httpStatus.js'
import ApiError from '../utils/ApiError.js'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
])

const BLOCKED_EXTENSIONS = new Set([
  '.exe',
  '.bat',
  '.cmd',
  '.sh',
  '.ps1',
  '.js',
  '.mjs',
  '.cjs',
  '.php',
  '.py',
  '.rb',
  '.msi',
  '.dll',
  '.com',
  '.scr',
  '.vbs',
  '.html',
  '.htm',
  '.svg',
])

const ALLOWED_IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp'])
const ALLOWED_DOC_EXT = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp'])

function createUploadMiddleware({ allowedMimes, allowedExts }) {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_FILE_SIZE_BYTES,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase()
      if (BLOCKED_EXTENSIONS.has(ext)) {
        return cb(new ApiError(HTTP_STATUS.BAD_REQUEST, 'Executable or script files are not allowed'))
      }
      if (!allowedExts.has(ext) || !allowedMimes.has(file.mimetype)) {
        return cb(
          new ApiError(
            HTTP_STATUS.BAD_REQUEST,
            `Unsupported file type (${file.mimetype || ext}). Allowed: ${Array.from(allowedExts).join(', ')}`
          )
        )
      }
      return cb(null, true)
    },
  })

  return (fieldName = 'file') =>
    (req, res, next) => {
      upload.single(fieldName)(req, res, err => {
        if (!err) return next()
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(new ApiError(HTTP_STATUS.BAD_REQUEST, 'File size must not exceed 5 MB'))
          }
          return next(new ApiError(HTTP_STATUS.BAD_REQUEST, err.message))
        }
        return next(err)
      })
    }
}

export const uploadImage = createUploadMiddleware({
  allowedMimes: IMAGE_MIME_TYPES,
  allowedExts: ALLOWED_IMAGE_EXT,
})

export const uploadDocument = createUploadMiddleware({
  allowedMimes: DOCUMENT_MIME_TYPES,
  allowedExts: ALLOWED_DOC_EXT,
})

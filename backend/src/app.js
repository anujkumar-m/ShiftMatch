import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import env from './config/env.js'
import HTTP_STATUS from './constants/httpStatus.js'
import ApiError from './utils/ApiError.js'
import { apiRateLimiter } from './middleware/rateLimit.middleware.js'
import { csrfProtection } from './middleware/csrf.middleware.js'
import sanitizeInput from './middleware/sanitize.middleware.js'
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js'
import routes from './routes/index.js'

const app = express()

app.set('trust proxy', 1)

app.use(helmet())

const allowedOrigins = env.CLIENT_URL.split(',')
  .map(origin => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new ApiError(HTTP_STATUS.FORBIDDEN, 'Origin not allowed by CORS'))
    },
    credentials: true,
  })
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))
app.use(sanitizeInput)
app.use(cookieParser())

if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'))
}

app.get('/', (_req, res) => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'ShiftMatch API is running',
    data: {
      health: '/api/health',
      dbHealth: '/api/health/db',
    },
  })
})

app.use('/api', apiRateLimiter)
app.use('/api', csrfProtection)
app.use('/api', routes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app

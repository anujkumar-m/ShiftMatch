import mongoose from 'mongoose'
import env from './env.js'

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

let listenersAttached = false

function attachConnectionListeners() {
  if (listenersAttached) return
  listenersAttached = true

  mongoose.connection.on('connected', () => {
    console.info(
      `MongoDB connected successfully (host: ${mongoose.connection.host}, database: ${mongoose.connection.name})`
    )
  })

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected')
  })

  mongoose.connection.on('error', err => {
    console.error('MongoDB connection error:', err.message)
  })
}

export async function connectDB() {
  if (!env.MONGODB_URI || !env.MONGODB_URI.trim()) {
    console.warn('MONGODB_URI is not configured. Skipping database connection.')
    return null
  }

  attachConnectionListeners()

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }

  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    })
    return conn
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.message)
    throw error
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
  }
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState
  return {
    configured: Boolean(env.MONGODB_URI && env.MONGODB_URI.trim()),
    status: READY_STATES[readyState] || 'unknown',
    readyState,
    host: readyState === 1 ? mongoose.connection.host : null,
    database: readyState === 1 ? mongoose.connection.name : null,
  }
}

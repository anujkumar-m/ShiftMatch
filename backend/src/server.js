import http from 'node:http'
import env from './config/env.js'
import { connectDB, disconnectDB } from './config/db.js'
import app from './app.js'
import { initSocketIO } from './sockets/index.js'

let server

async function startServer() {
  try {
    const conn = await connectDB()
    if (conn) {
      console.info(
        `Database ready: MongoDB connected to "${conn.connection.name}" at ${conn.connection.host}`
      )
    }
  } catch (error) {
    if (env.NODE_ENV === 'production') {
      console.error('Exiting due to database connection failure in production.')
      process.exit(1)
    }
    console.warn('Starting server without an active MongoDB connection in development mode.')
  }

  server = http.createServer(app)
  initSocketIO(server)

  server.listen(env.PORT, () => {
    console.info(`ShiftMatch backend listening on port ${env.PORT} (${env.NODE_ENV})`)
  })
}

async function shutdown(signal) {
  console.info(`Received ${signal}. Shutting down gracefully...`)
  if (server) {
    server.close(async () => {
      await disconnectDB()
      process.exit(0)
    })
  } else {
    await disconnectDB()
    process.exit(0)
  }
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

process.on('unhandledRejection', reason => {
  console.error('Unhandled promise rejection:', reason)
})

startServer()

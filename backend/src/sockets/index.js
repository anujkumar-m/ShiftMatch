import { Server } from 'socket.io'
import env from '../config/env.js'
import { ACCOUNT_STATUSES } from '../constants/roles.js'
import User from '../models/user.model.js'
import {
  assertConversationParticipant,
  markConversationRead,
  sendMessageInConversation,
} from '../services/messaging.service.js'
import { COOKIE_NAMES } from '../utils/cookies.js'
import { verifyAccessToken } from '../utils/security.js'
import { setSocketIO } from './emitter.js'

function parseCookieHeader(cookieHeader = '') {
  const map = {}
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = decodeURIComponent(part.slice(idx + 1).trim())
    map[key] = val
  }
  return map
}

function extractSocketToken(socket) {
  if (socket.handshake.auth?.token) {
    return String(socket.handshake.auth.token)
  }
  const authHeader = socket.handshake.headers?.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  const cookies = parseCookieHeader(socket.handshake.headers?.cookie || '')
  return cookies[COOKIE_NAMES.ACCESS_TOKEN] || null
}

export function initSocketIO(httpServer) {
  const allowedOrigins = env.CLIENT_URL.split(',')
    .map(origin => origin.trim())
    .filter(Boolean)

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  })

  io.use(async (socket, next) => {
    try {
      const token = extractSocketToken(socket)
      if (!token) {
        return next(new Error('Authentication required'))
      }

      const decoded = verifyAccessToken(token)
      if (!decoded?.sub) {
        return next(new Error('Invalid authentication token'))
      }

      const user = await User.findById(decoded.sub)
      if (!user || user.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
        return next(new Error('Account unavailable or inactive'))
      }

      socket.user = user
      return next()
    } catch {
      return next(new Error('Invalid or expired authentication token'))
    }
  })

  io.on('connection', socket => {
    const userId = String(socket.user._id)
    socket.join(`user:${userId}`)

    socket.on('join_conversation', async ({ conversationId } = {}, ack) => {
      try {
        await assertConversationParticipant(conversationId, userId)
        socket.join(`conversation:${String(conversationId)}`)
        if (typeof ack === 'function') ack({ ok: true })
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, message: err.message })
      }
    })

    socket.on('send_message', async ({ conversationId, content, messageType } = {}, ack) => {
      try {
        // Sender identity is always derived from authenticated socket.user._id
        const msg = await sendMessageInConversation(conversationId, userId, {
          content,
          messageType,
        })
        if (typeof ack === 'function') ack({ ok: true, data: msg })
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, message: err.message })
      }
    })

    socket.on('message_read', async ({ conversationId } = {}, ack) => {
      try {
        const res = await markConversationRead(conversationId, userId)
        if (typeof ack === 'function') ack({ ok: true, data: res })
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, message: err.message })
      }
    })

    socket.on('typing', async ({ conversationId } = {}) => {
      try {
        await assertConversationParticipant(conversationId, userId)
        socket.to(`conversation:${String(conversationId)}`).emit('typing', {
          conversationId: String(conversationId),
          userId,
        })
      } catch {
        // Ignore unauthorized typing events
      }
    })

    socket.on('stop_typing', async ({ conversationId } = {}) => {
      try {
        await assertConversationParticipant(conversationId, userId)
        socket.to(`conversation:${String(conversationId)}`).emit('stop_typing', {
          conversationId: String(conversationId),
          userId,
        })
      } catch {
        // Ignore unauthorized stop_typing events
      }
    })
  })

  setSocketIO(io)
  return io
}

import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import env from '../config/env.js'
import HTTP_STATUS from '../constants/httpStatus.js'
import ApiError from './ApiError.js'

const BCRYPT_ROUNDS = env.NODE_ENV === 'test' ? 10 : 12

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS)
}

export async function comparePassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash)
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex')
}

export function generateRandomToken(byteLength = 32) {
  return crypto.randomBytes(byteLength).toString('hex')
}

export function signAccessToken(payload) {
  if (!env.JWT_ACCESS_SECRET) {
    throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'JWT access secret is not configured')
  }
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  })
}

export function verifyAccessToken(token) {
  if (!env.JWT_ACCESS_SECRET) {
    throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'JWT access secret is not configured')
  }
  return jwt.verify(token, env.JWT_ACCESS_SECRET)
}

export function signRefreshToken(payload) {
  if (!env.JWT_REFRESH_SECRET) {
    throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'JWT refresh secret is not configured')
  }
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  })
}

export function verifyRefreshToken(token) {
  if (!env.JWT_REFRESH_SECRET) {
    throw new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'JWT refresh secret is not configured')
  }
  return jwt.verify(token, env.JWT_REFRESH_SECRET)
}

export function parseDurationToMs(durationStr, fallbackMs) {
  const match = String(durationStr || '').trim().match(/^(\d+)([smhd])$/i)
  if (!match) return fallbackMs
  const value = Number(match[1])
  const unit = match[2].toLowerCase()
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 }
  return value * multipliers[unit]
}

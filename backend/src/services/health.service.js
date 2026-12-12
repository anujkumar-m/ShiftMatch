import env from '../config/env.js'
import { getDatabaseStatus } from '../config/db.js'

export function getApiHealth() {
  return {
    api: 'ok',
    server: 'running',
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  }
}

export function getDatabaseHealth() {
  return getDatabaseStatus()
}

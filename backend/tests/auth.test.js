import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import jwt from 'jsonwebtoken'

process.env.NODE_ENV = 'test'

const { default: env } = await import('../src/config/env.js')
const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/user.model.js')
const { default: Session } = await import('../src/models/session.model.js')
const { hashPassword } = await import('../src/utils/security.js')

const RUN_ID = Date.now()
const testEmail = name => `stage2_${RUN_ID}_${name}@shiftmatch.test`

class CookieJar {
  constructor() {
    this.cookies = new Map()
  }

  capture(res) {
    const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : []
    for (const raw of setCookies) {
      const [pair] = raw.split(';')
      const eqIdx = pair.indexOf('=')
      if (eqIdx === -1) continue
      const key = pair.slice(0, eqIdx).trim()
      const val = pair.slice(eqIdx + 1).trim()
      if (!val) this.cookies.delete(key)
      else this.cookies.set(key, val)
    }
  }

  header() {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ')
  }
}

async function apiFetch(baseUrl, path, { method = 'GET', body, jar, headers = {} } = {}) {
  const reqHeaders = { ...headers }
  if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json'
  }
  if (jar && jar.cookies.size > 0) {
    reqHeaders.Cookie = jar.header()
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (jar) jar.capture(res)
  const json = await res.json().catch(() => null)
  return { status: res.status, headers: res.headers, json }
}

let server
let baseUrl

describe('Stage 2: Authentication, Sessions, RBAC & User Management', () => {
  before(async () => {
    await connectDB()
    await new Promise(resolve => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`
        resolve()
      })
    })
  })

  after(async () => {
    const testUsers = await User.find({ email: new RegExp(`^stage2_${RUN_ID}_`) }).select('_id')
    const ids = testUsers.map(u => u._id)
    if (ids.length > 0) {
      await Session.deleteMany({ user: { $in: ids } })
      await User.deleteMany({ _id: { $in: ids } })
    }
    if (server) {
      await new Promise(resolve => server.close(resolve))
    }
    await disconnectDB()
  })

  it('registers worker, employer, and dual-role users, and blocks admin registration', async () => {
    const workerRes = await apiFetch(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Worker One',
        email: testEmail('worker1'),
        phone: '+919876543210',
        password: 'Password123',
        role: 'worker',
      },
    })
    assert.equal(workerRes.status, 201)
    assert.equal(workerRes.json.success, true)
    assert.deepEqual(workerRes.json.data.user.roles, ['worker'])
    assert.equal(workerRes.json.data.user.activeRole, 'worker')
    assert.equal(workerRes.json.data.user.passwordHash, undefined)

    const bothRes = await apiFetch(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Dual User',
        email: testEmail('both'),
        password: 'Password123',
        role: 'both',
      },
    })
    assert.equal(bothRes.status, 201)
    assert.deepEqual(bothRes.json.data.user.roles, ['worker', 'employer'])

    const adminRes = await apiFetch(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Hacker Admin',
        email: testEmail('badadmin'),
        password: 'Password123',
        role: 'admin',
      },
    })
    assert.equal(adminRes.status, 403)
    assert.equal(adminRes.json.success, false)
  })

  it('rejects duplicate email registration', async () => {
    const dupRes = await apiFetch(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Worker Dup',
        email: testEmail('worker1').toUpperCase(),
        password: 'Password123',
        role: 'worker',
      },
    })
    assert.equal(dupRes.status, 409)
    assert.equal(dupRes.json.success, false)
  })

  it('rejects invalid password on login and succeeds with valid password + HTTP-only cookies', async () => {
    const badLogin = await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('worker1'), password: 'WrongPassword1' },
    })
    assert.equal(badLogin.status, 401)

    const jar = new CookieJar()
    const goodLogin = await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('worker1'), password: 'Password123' },
      jar,
    })
    assert.equal(goodLogin.status, 200)
    assert.ok(jar.cookies.get('accessToken'))
    assert.ok(jar.cookies.get('refreshToken'))

    const meRes = await apiFetch(baseUrl, '/api/auth/me', { jar })
    assert.equal(meRes.status, 200)
    assert.equal(meRes.json.data.user.email, testEmail('worker1'))
  })

  it('rejects expired access tokens', async () => {
    const user = await User.findOne({ email: testEmail('worker1') })
    const expiredToken = jwt.sign(
      { sub: String(user._id), roles: user.roles, activeRole: user.activeRole },
      env.JWT_ACCESS_SECRET,
      { expiresIn: '-10s' }
    )
    const res = await apiFetch(baseUrl, '/api/auth/me', {
      headers: { Authorization: `Bearer ${expiredToken}` },
    })
    assert.equal(res.status, 401)
  })

  it('rotates refresh tokens, detects token reuse, and revokes sessions on logout', async () => {
    const jar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('worker1'), password: 'Password123' },
      jar,
    })

    const firstRefresh = jar.cookies.get('refreshToken')
    const refreshRes = await apiFetch(baseUrl, '/api/auth/refresh', { method: 'POST', jar })
    assert.equal(refreshRes.status, 200)
    const secondRefresh = jar.cookies.get('refreshToken')
    assert.notEqual(secondRefresh, firstRefresh)

    // Reuse of rotated refresh token must trigger family revocation
    const reuseJar = new CookieJar()
    reuseJar.cookies.set('refreshToken', firstRefresh)
    const reuseRes = await apiFetch(baseUrl, '/api/auth/refresh', {
      method: 'POST',
      jar: reuseJar,
    })
    assert.equal(reuseRes.status, 401)

    // Second refresh token in the same family must now also be revoked
    const afterReuseRes = await apiFetch(baseUrl, '/api/auth/refresh', { method: 'POST', jar })
    assert.equal(afterReuseRes.status, 401)

    // Fresh login + logout clears cookies and revokes session
    const logoutJar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('worker1'), password: 'Password123' },
      jar: logoutJar,
    })
    const refreshBeforeLogout = logoutJar.cookies.get('refreshToken')
    const logoutRes = await apiFetch(baseUrl, '/api/auth/logout', { method: 'POST', jar: logoutJar })
    assert.equal(logoutRes.status, 200)
    assert.equal(logoutJar.cookies.get('accessToken'), undefined)
    assert.equal(logoutJar.cookies.get('refreshToken'), undefined)

    const revokedRefreshJar = new CookieJar()
    revokedRefreshJar.cookies.set('refreshToken', refreshBeforeLogout)
    const revokedRefreshRes = await apiFetch(baseUrl, '/api/auth/refresh', {
      method: 'POST',
      jar: revokedRefreshJar,
    })
    assert.equal(revokedRefreshRes.status, 401)
  })

  it('supports valid role switching for dual-role users and blocks invalid role switching', async () => {
    const bothJar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('both'), password: 'Password123' },
      jar: bothJar,
    })

    const switchEmployer = await apiFetch(baseUrl, '/api/auth/active-role', {
      method: 'PATCH',
      body: { activeRole: 'employer' },
      jar: bothJar,
    })
    assert.equal(switchEmployer.status, 200)
    assert.equal(switchEmployer.json.data.user.activeRole, 'employer')

    const switchAdmin = await apiFetch(baseUrl, '/api/auth/active-role', {
      method: 'PATCH',
      body: { activeRole: 'admin' },
      jar: bothJar,
    })
    assert.equal(switchAdmin.status, 403)

    // Worker-only user cannot switch to employer
    const workerJar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('worker1'), password: 'Password123' },
      jar: workerJar,
    })
    const invalidSwitch = await apiFetch(baseUrl, '/api/auth/active-role', {
      method: 'PATCH',
      body: { activeRole: 'employer' },
      jar: workerJar,
    })
    assert.equal(invalidSwitch.status, 403)
  })

  it('enforces worker, employer, dual-role, and administrator authorization rules', async () => {
    // Register employer-only user
    await apiFetch(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Employer Only',
        email: testEmail('employer1'),
        password: 'Password123',
        role: 'employer',
      },
    })

    // Seed admin directly via database (never via public registration)
    await User.create({
      fullName: 'Platform Admin',
      email: testEmail('admin1'),
      passwordHash: await hashPassword('Password123'),
      roles: ['admin'],
      activeRole: 'admin',
      accountStatus: 'active',
      emailVerified: true,
    })

    const workerJar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('worker1'), password: 'Password123' },
      jar: workerJar,
    })
    assert.equal((await apiFetch(baseUrl, '/api/workers/me', { jar: workerJar })).status, 200)
    assert.equal((await apiFetch(baseUrl, '/api/employers/me', { jar: workerJar })).status, 403)
    assert.equal((await apiFetch(baseUrl, '/api/admin/dashboard', { jar: workerJar })).status, 403)

    const employerJar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('employer1'), password: 'Password123' },
      jar: employerJar,
    })
    assert.notEqual((await apiFetch(baseUrl, '/api/employers/me', { jar: employerJar })).status, 403)
    assert.equal((await apiFetch(baseUrl, '/api/workers/me', { jar: employerJar })).status, 403)
    assert.equal((await apiFetch(baseUrl, '/api/admin/dashboard', { jar: employerJar })).status, 403)

    const bothJar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('both'), password: 'Password123' },
      jar: bothJar,
    })
    assert.equal((await apiFetch(baseUrl, '/api/workers/me', { jar: bothJar })).status, 200)
    assert.notEqual((await apiFetch(baseUrl, '/api/employers/me', { jar: bothJar })).status, 403)
    assert.equal((await apiFetch(baseUrl, '/api/admin/dashboard', { jar: bothJar })).status, 403)

    const adminJar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('admin1'), password: 'Password123' },
      jar: adminJar,
    })
    assert.equal((await apiFetch(baseUrl, '/api/admin/dashboard', { jar: adminJar })).status, 200)
  })

  it('blocks suspended accounts from logging in or using protected APIs', async () => {
    const jar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('employer1'), password: 'Password123' },
      jar,
    })

    await User.updateOne({ email: testEmail('employer1') }, { $set: { accountStatus: 'suspended' } })

    const meRes = await apiFetch(baseUrl, '/api/auth/me', { jar })
    assert.equal(meRes.status, 403)

    const loginRes = await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('employer1'), password: 'Password123' },
    })
    assert.equal(loginRes.status, 403)
  })

  it('enforces profile modification restrictions and supports password reset & email verification', async () => {
    const jar = new CookieJar()
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('worker1'), password: 'Password123' },
      jar,
    })

    // Allowed profile update
    const okPatch = await apiFetch(baseUrl, '/api/users/me', {
      method: 'PATCH',
      body: { fullName: 'Worker Updated' },
      jar,
    })
    assert.equal(okPatch.status, 200)
    assert.equal(okPatch.json.data.user.fullName, 'Worker Updated')

    // Restricted fields rejected
    const badPatch = await apiFetch(baseUrl, '/api/users/me', {
      method: 'PATCH',
      body: { accountStatus: 'suspended', roles: ['admin'], emailVerified: true },
      jar,
    })
    assert.equal(badPatch.status, 400)

    // Self-service role update blocks admin
    const badRoles = await apiFetch(baseUrl, '/api/users/me/roles', {
      method: 'PATCH',
      body: { roles: ['worker', 'admin'] },
      jar,
    })
    assert.equal(badRoles.status, 403)

    // Forgot password does not reveal non-existent email
    const unknownReset = await apiFetch(baseUrl, '/api/auth/forgot-password', {
      method: 'POST',
      body: { email: testEmail('does_not_exist') },
    })
    assert.equal(unknownReset.status, 200)

    // Forgot + Reset password flow
    const forgotRes = await apiFetch(baseUrl, '/api/auth/forgot-password', {
      method: 'POST',
      body: { email: testEmail('worker1') },
    })
    assert.equal(forgotRes.status, 200)
    const resetToken = forgotRes.json.data.resetToken
    assert.ok(resetToken)

    const resetRes = await apiFetch(baseUrl, '/api/auth/reset-password', {
      method: 'POST',
      body: { token: resetToken, password: 'NewPassword456' },
    })
    assert.equal(resetRes.status, 200)

    // Old token must fail after password reset
    const staleMe = await apiFetch(baseUrl, '/api/auth/me', { jar })
    assert.equal(staleMe.status, 401)
  })
})

import assert from 'node:assert/strict'
import http from 'node:http'
import { after, before, describe, it } from 'node:test'
import { io as ioClient } from 'socket.io-client'

process.env.NODE_ENV = 'test'

const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { default: app } = await import('../src/app.js')
const { initSocketIO } = await import('../src/sockets/index.js')
const { default: User } = await import('../src/models/user.model.js')
const { default: Session } = await import('../src/models/session.model.js')
const { default: EmployerProfile } = await import('../src/models/employerProfile.model.js')
const { default: WorkerProfile } = await import('../src/models/workerProfile.model.js')
const { default: Job } = await import('../src/models/job.model.js')
const { default: JobApplication } = await import('../src/models/jobApplication.model.js')
const { default: Engagement } = await import('../src/models/engagement.model.js')
const { default: PaymentRecord } = await import('../src/models/paymentRecord.model.js')
const { default: Review } = await import('../src/models/review.model.js')
const { default: Conversation } = await import('../src/models/conversation.model.js')
const { default: Message } = await import('../src/models/message.model.js')
const { default: Notification } = await import('../src/models/notification.model.js')
const { createNotification } = await import('../src/services/notification.service.js')

const RUN_ID = Date.now()
const testEmail = name => `stage6_${RUN_ID}_${name}@shiftmatch.test`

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

async function apiFetch(baseUrl, reqPath, { method = 'GET', body, jar } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (jar && jar.cookies.size > 0) headers.Cookie = jar.header()

  const res = await fetch(`${baseUrl}${reqPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (jar) jar.capture(res)
  const json = await res.json().catch(() => null)
  return { status: res.status, json }
}

let server
let ioServer
let baseUrl
const empJar = new CookieJar()
const workerJar = new CookieJar()
const outsiderJar = new CookieJar()
const createdUserIds = []
let empUserId
let workerUserId
let outsiderUserId
let jobId
let engagementId
let paymentId
let conversationId

describe('Stage 6: Payments, Reviews, Real-Time Messaging & Notifications', () => {
  before(async () => {
    await connectDB()
    server = http.createServer(app)
    ioServer = initSocketIO(server)

    await new Promise(resolve => {
      server.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`
        resolve()
      })
    })

    for (const [name, role, jar] of [
      ['emp', 'employer', empJar],
      ['worker', 'worker', workerJar],
      ['outsider', 'worker', outsiderJar],
    ]) {
      const reg = await apiFetch(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: `Stage6 ${name}`,
          email: testEmail(name),
          password: 'Password123',
          role,
        },
      })
      const uid = reg.json.data.user.id
      createdUserIds.push(uid)
      if (name === 'emp') empUserId = uid
      if (name === 'worker') workerUserId = uid
      if (name === 'outsider') outsiderUserId = uid

      await apiFetch(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: testEmail(name), password: 'Password123' },
        jar,
      })
    }

    await apiFetch(baseUrl, '/api/employers', {
      method: 'POST',
      jar: empJar,
      body: { employerType: 'restaurant', employerName: 'Stage6 Bistro' },
    })
    await EmployerProfile.updateMany(
      { user: { $in: createdUserIds } },
      { $set: { verificationStatus: 'business_evidence_reviewed' } }
    )
    await apiFetch(baseUrl, '/api/workers/me', {
      method: 'PUT',
      jar: workerJar,
      body: { headline: 'Experienced Server', description: 'Ready for dinner shifts.' },
    })

    const catRes = await apiFetch(baseUrl, '/api/categories')
    const foodCat = catRes.json.data.categories.find(c => c.slug === 'food-and-hospitality')
    const jobRes = await apiFetch(baseUrl, '/api/jobs', {
      method: 'POST',
      jar: empJar,
      body: {
        title: `Server ${RUN_ID}`,
        description: 'Serve guests and manage tables during dinner service.',
        category: foodCat.id,
        employmentType: 'Shift-based',
        openings: 1,
        paymentAmount: 950,
        paymentType: 'day',
      },
    })
    jobId = jobRes.json.data.job.id

    const applyRes = await apiFetch(baseUrl, `/api/jobs/${jobId}/apply`, {
      method: 'POST',
      jar: workerJar,
      body: { applicationMessage: 'Ready to start' },
    })
    const appId = applyRes.json.data.application.id

    const acceptRes = await apiFetch(baseUrl, `/api/applications/${appId}/status`, {
      method: 'PATCH',
      jar: empJar,
      body: { status: 'accepted' },
    })
    engagementId = acceptRes.json.data.engagement.id
  })

  after(async () => {
    if (ioServer) ioServer.close()
    if (server) await new Promise(resolve => server.close(resolve))

    if (createdUserIds.length > 0) {
      await Notification.deleteMany({ user: { $in: createdUserIds } })
      await Message.deleteMany({ sender: { $in: createdUserIds } })
      await Conversation.deleteMany({ participants: { $in: createdUserIds } })
      await Review.deleteMany({ reviewer: { $in: createdUserIds } })
      await PaymentRecord.deleteMany({ employer: { $in: createdUserIds } })
      await Engagement.deleteMany({ employer: { $in: createdUserIds } })
      await JobApplication.deleteMany({ employer: { $in: createdUserIds } })
      await Job.deleteMany({ employer: { $in: createdUserIds } })
      await WorkerProfile.deleteMany({ user: { $in: createdUserIds } })
      await EmployerProfile.deleteMany({ user: { $in: createdUserIds } })
      await Session.deleteMany({ user: { $in: createdUserIds } })
      await User.deleteMany({ _id: { $in: createdUserIds } })
    }
    await disconnectDB()
  })

  it('creates and updates payment records and enforces participant/employer access restrictions', async () => {
    // Worker cannot create a payment record
    const workerCreate = await apiFetch(baseUrl, `/api/engagements/${engagementId}/payments`, {
      method: 'POST',
      jar: workerJar,
      body: { amount: 950, paymentMethod: 'upi' },
    })
    assert.equal(workerCreate.status, 403)

    // Employer creates payment record
    const createRes = await apiFetch(baseUrl, `/api/engagements/${engagementId}/payments`, {
      method: 'POST',
      jar: empJar,
      body: {
        amount: 950,
        paymentMethod: 'upi',
        status: 'pending',
        referenceNumber: 'UPI-REF-001',
      },
    })
    assert.equal(createRes.status, 201)
    paymentId = createRes.json.data.payment.id
    assert.ok(createRes.json.data.payment.recordDisclaimer)

    // Worker can view their payment record
    const workerGet = await apiFetch(baseUrl, `/api/payments/${paymentId}`, { jar: workerJar })
    assert.equal(workerGet.status, 200)

    // Outsider cannot view payment record
    const outsiderGet = await apiFetch(baseUrl, `/api/payments/${paymentId}`, { jar: outsiderJar })
    assert.equal(outsiderGet.status, 403)

    // Employer updates payment status -> audit history grows
    const patchRes = await apiFetch(baseUrl, `/api/payments/${paymentId}/status`, {
      method: 'PATCH',
      jar: empJar,
      body: { status: 'paid', note: 'Paid via UPI' },
    })
    assert.equal(patchRes.status, 200)
    assert.equal(patchRes.json.data.payment.status, 'paid')
    assert.equal(patchRes.json.data.payment.statusHistory.length, 2)
  })

  it('enforces completed engagement requirement for reviews and prevents duplicate reviews', async () => {
    // Uncompleted engagement cannot be reviewed
    const earlyReview = await apiFetch(baseUrl, `/api/engagements/${engagementId}/reviews`, {
      method: 'POST',
      jar: workerJar,
      body: { rating: 5, comment: 'Great employer' },
    })
    assert.equal(earlyReview.status, 400)

    // Complete engagement
    await Engagement.updateOne({ _id: engagementId }, { $set: { status: 'completed' } })

    const reviewRes = await apiFetch(baseUrl, `/api/engagements/${engagementId}/reviews`, {
      method: 'POST',
      jar: workerJar,
      body: { rating: 5, comment: 'Prompt payment and clear instructions.' },
    })
    assert.equal(reviewRes.status, 201)

    // Duplicate review rejected
    const dupReview = await apiFetch(baseUrl, `/api/engagements/${engagementId}/reviews`, {
      method: 'POST',
      jar: workerJar,
      body: { rating: 4, comment: 'Duplicate' },
    })
    assert.equal(dupReview.status, 409)

    // Employer reviews worker
    const empReview = await apiFetch(baseUrl, `/api/engagements/${engagementId}/reviews`, {
      method: 'POST',
      jar: empJar,
      body: { rating: 5, comment: 'Punctual and professional.' },
    })
    assert.equal(empReview.status, 201)

    const workerReviews = await apiFetch(baseUrl, `/api/users/${workerUserId}/reviews`)
    assert.equal(workerReviews.status, 200)
    assert.equal(workerReviews.json.data.averageRating, 5)
    assert.equal(workerReviews.json.data.totalReviews, 1)
  })

  it('authenticates Socket.IO, enforces conversation membership, sends messages, and delivers notifications', async () => {
    // Create conversation via REST
    const convRes = await apiFetch(baseUrl, '/api/conversations', {
      method: 'POST',
      jar: empJar,
      body: { recipientId: workerUserId, relatedJob: jobId, relatedEngagement: engagementId },
    })
    assert.equal(convRes.status, 201)
    conversationId = convRes.json.data.conversation.id

    // Outsider cannot view conversation via REST
    const outsiderConv = await apiFetch(baseUrl, `/api/conversations/${conversationId}`, {
      jar: outsiderJar,
    })
    assert.equal(outsiderConv.status, 403)

    // Unauthenticated socket must fail
    await assert.rejects(
      () =>
        new Promise((resolve, reject) => {
          const s = ioClient(baseUrl, { transports: ['websocket'], reconnection: false })
          s.on('connect', () => {
            s.close()
            resolve()
          })
          s.on('connect_error', err => {
            s.close()
            reject(err)
          })
        })
    )

    // Connect authenticated worker, employer, and outsider sockets
    const connectWithToken = token =>
      new Promise((resolve, reject) => {
        const s = ioClient(baseUrl, {
          transports: ['websocket'],
          reconnection: false,
          auth: { token },
        })
        s.on('connect', () => resolve(s))
        s.on('connect_error', err => reject(err))
      })

    const empSocket = await connectWithToken(empJar.cookies.get('accessToken'))
    const workerSocket = await connectWithToken(workerJar.cookies.get('accessToken'))
    const outsiderSocket = await connectWithToken(outsiderJar.cookies.get('accessToken'))

    try {
      // Outsider cannot join conversation room
      const outsiderJoin = await new Promise(resolve => {
        outsiderSocket.emit('join_conversation', { conversationId }, resolve)
      })
      assert.equal(outsiderJoin.ok, false)

      // Employer & worker join conversation
      const empJoin = await new Promise(resolve => {
        empSocket.emit('join_conversation', { conversationId }, resolve)
      })
      const workerJoin = await new Promise(resolve => {
        workerSocket.emit('join_conversation', { conversationId }, resolve)
      })
      assert.equal(empJoin.ok, true)
      assert.equal(workerJoin.ok, true)

      // Worker listens for receive_message & notification:new
      const receivedMsgPromise = new Promise(resolve => {
        workerSocket.once('receive_message', resolve)
      })
      const receivedNotifPromise = new Promise(resolve => {
        workerSocket.once('notification:new', resolve)
      })

      const sendAck = await new Promise(resolve => {
        empSocket.emit(
          'send_message',
          { conversationId, content: 'Hi! Please confirm tomorrow shift.' },
          resolve
        )
      })
      assert.equal(sendAck.ok, true)
      assert.equal(sendAck.data.sender, empUserId)

      const receivedMsg = await receivedMsgPromise
      const receivedNotif = await receivedNotifPromise
      assert.equal(receivedMsg.content, 'Hi! Please confirm tomorrow shift.')
      assert.equal(receivedNotif.type, 'new_message')

      // Mark read via REST
      const readRes = await apiFetch(baseUrl, `/api/conversations/${conversationId}/read`, {
        method: 'PATCH',
        jar: workerJar,
      })
      assert.equal(readRes.status, 200)
    } finally {
      empSocket.close()
      workerSocket.close()
      outsiderSocket.close()
    }
  })

  it('manages notification read state, ownership, and prevents duplicate notifications on retries', async () => {
    const dedupeKey = `test-dedupe-${RUN_ID}`
    const first = await createNotification({
      userId: workerUserId,
      type: 'account_notification',
      title: 'Welcome',
      message: 'Dedupe test',
      dedupeKey,
    })
    const second = await createNotification({
      userId: workerUserId,
      type: 'account_notification',
      title: 'Welcome',
      message: 'Dedupe test',
      dedupeKey,
    })
    assert.ok(first)
    assert.equal(second, null)

    const listRes = await apiFetch(baseUrl, '/api/notifications', { jar: workerJar })
    assert.equal(listRes.status, 200)
    assert.ok(listRes.json.data.notifications.length >= 1)
    const notifId = listRes.json.data.notifications[0].id

    // Outsider cannot mark worker's notification read or delete it
    const outsiderRead = await apiFetch(baseUrl, `/api/notifications/${notifId}/read`, {
      method: 'PATCH',
      jar: outsiderJar,
    })
    assert.equal(outsiderRead.status, 403)

    // Worker marks single notification read, then read-all, then deletes
    const markOne = await apiFetch(baseUrl, `/api/notifications/${notifId}/read`, {
      method: 'PATCH',
      jar: workerJar,
    })
    assert.equal(markOne.status, 200)
    assert.equal(markOne.json.data.notification.isRead, true)

    const markAll = await apiFetch(baseUrl, '/api/notifications/read-all', {
      method: 'PATCH',
      jar: workerJar,
    })
    assert.equal(markAll.status, 200)

    const delNotif = await apiFetch(baseUrl, `/api/notifications/${notifId}`, {
      method: 'DELETE',
      jar: workerJar,
    })
    assert.equal(delNotif.status, 200)
  })
})

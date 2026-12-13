import dotenv from 'dotenv'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

dotenv.config()
process.env.NODE_ENV = 'test'
if (process.env.MONGODB_URI) {
  process.env.MONGODB_URI = process.env.MONGODB_URI.replace(/\/shiftmatch(\?|$)/, '/shiftmatch_test$1')
}

const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { default: app } = await import('../src/app.js')
const { default: mongoose } = await import('mongoose')
const { default: User } = await import('../src/models/user.model.js')
const { default: EmployerProfile } = await import('../src/models/employerProfile.model.js')
const { default: Engagement } = await import('../src/models/engagement.model.js')
const { hashPassword } = await import('../src/utils/security.js')

const RUN_ID = Date.now()
const emailFor = name => `s8_${RUN_ID}_${name}@shiftmatch.test`

describe('Stage 8: Full Integration, RBAC, IDOR & Security Audit (Vitest + Supertest)', () => {
  let workerA
  let workerB
  let empA
  let empB
  let dualAgent
  let adminAgent

  let workerAId
  let empAId
  let empBId
  let jobAId
  let appAId
  let engagementAId
  let shiftAId
  let paymentAId
  let convAId
  let workerADocUrl

  beforeAll(async () => {
    await connectDB()

    workerA = request.agent(app)
    workerB = request.agent(app)
    empA = request.agent(app)
    empB = request.agent(app)
    dualAgent = request.agent(app)
    adminAgent = request.agent(app)

    for (const [name, role, agent] of [
      ['workerA', 'worker', workerA],
      ['workerB', 'worker', workerB],
      ['empA', 'employer', empA],
      ['empB', 'employer', empB],
      ['dual', 'both', dualAgent],
    ]) {
      const reg = await agent.post('/api/auth/register').send({
        fullName: `S8 ${name}`,
        email: emailFor(name),
        password: 'Password123',
        role,
      })
      expect(reg.status).toBe(201)
      if (name === 'workerA') workerAId = reg.body.data.user.id
      if (name === 'empA') empAId = reg.body.data.user.id
      if (name === 'empB') empBId = reg.body.data.user.id

      const login = await agent.post('/api/auth/login').send({
        email: emailFor(name),
        password: 'Password123',
      })
      expect(login.status).toBe(200)
    }

    await User.create({
      fullName: 'S8 Admin',
      email: emailFor('admin'),
      passwordHash: await hashPassword('Password123'),
      roles: ['admin'],
      activeRole: 'admin',
      accountStatus: 'active',
      emailVerified: true,
    })
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: emailFor('admin'),
      password: 'Password123',
    })
    expect(adminLogin.status).toBe(200)

    await empA.post('/api/employers').send({ employerType: 'restaurant', employerName: 'EmpA Cafe' })
    await empB.post('/api/employers').send({ employerType: 'shop', employerName: 'EmpB Shop' })

    const cats = await request(app).get('/api/categories')
    const foodCat = cats.body.data.categories.find(c => c.slug === 'food-and-hospitality')

    // Unverified employer cannot post jobs
    const unverifiedPost = await empA.post('/api/jobs').send({
      title: `Unverified Job ${RUN_ID}`,
      description: 'Should be blocked until verified.',
      category: foodCat.id,
      employmentType: 'Shift-based',
      paymentAmount: 900,
      paymentType: 'day',
    })
    expect(unverifiedPost.status).toBe(403)

    await EmployerProfile.updateMany(
      { user: { $in: [empAId, empBId] } },
      { $set: { verificationStatus: 'business_evidence_reviewed' } }
    )

    const jRes = await empA.post('/api/jobs').send({
      title: `S8 Server ${RUN_ID}`,
      description: 'Evening restaurant service role.',
      category: foodCat.id,
      employmentType: 'Shift-based',
      openings: 1,
      paymentAmount: 900,
      paymentType: 'day',
      location: { city: 'Mumbai', label: 'Bandra, Mumbai' },
      coordinates: { latitude: 19.0596, longitude: 72.8295 },
    })
    expect(jRes.status).toBe(201)
    jobAId = jRes.body.data.job.id

    // Worker with incomplete profile cannot apply
    const incompleteApply = await workerA.post(`/api/jobs/${jobAId}/apply`).send({
      applicationMessage: 'Incomplete profile',
    })
    expect(incompleteApply.status).toBe(403)

    await workerA.put('/api/workers/me').send({
      headline: 'Experienced Server',
      description: '3 years in restaurant dining service.',
    })

    const applyRes = await workerA.post(`/api/jobs/${jobAId}/apply`).send({
      applicationMessage: 'Experienced server',
    })
    expect(applyRes.status).toBe(201)
    appAId = applyRes.body.data.application.id

    const acceptRes = await empA.patch(`/api/applications/${appAId}/status`).send({
      status: 'accepted',
    })
    expect(acceptRes.status).toBe(200)
    engagementAId = acceptRes.body.data.engagement.id
  }, 30000)

  afterAll(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === 'shiftmatch_test') {
      const collections = await mongoose.connection.db.collections()
      for (const col of collections) {
        await col.deleteMany({}).catch(() => {})
      }
    }
    await disconnectDB()
  }, 30000)

  it('Part B: enforces Guest, Worker, Employer, Dual-role, and Admin access rules', async () => {
    // Guest can access public listings & details
    expect((await request(app).get('/api/jobs')).status).toBe(200)
    expect((await request(app).get(`/api/jobs/${jobAId}`)).status).toBe(200)
    // Guest cannot apply or access dashboards
    expect((await request(app).post(`/api/jobs/${jobAId}/apply`).send({})).status).toBe(401)
    expect((await request(app).get('/api/workers/me')).status).toBe(401)
    expect((await request(app).get('/api/admin/dashboard')).status).toBe(401)

    // Worker cannot access employer or admin APIs
    expect((await workerA.get('/api/employers/me')).status).toBe(403)
    expect((await workerA.get('/api/admin/dashboard')).status).toBe(403)

    // Employer cannot access worker or admin APIs
    expect((await empA.get('/api/workers/me')).status).toBe(403)
    expect((await empA.get('/api/admin/dashboard')).status).toBe(403)

    // Dual role switches activeRole without losing session
    const sw = await dualAgent.patch('/api/auth/active-role').send({ activeRole: 'employer' })
    expect(sw.status).toBe(200)
    expect(sw.body.data.user.activeRole).toBe('employer')
    expect((await dualAgent.get('/api/auth/me')).status).toBe(200)

    // Admin accesses admin dashboard
    expect((await adminAgent.get('/api/admin/dashboard')).status).toBe(200)
  }, 15000)

  it('Part C: blocks all 8 IDOR & ownership violation scenarios', async () => {
    // 1. Worker B tries to view Worker A's private application
    expect((await workerB.get(`/api/applications/${appAId}`)).status).toBe(403)

    // 2. Worker B tries to withdraw Worker A's application / modify Worker A's state
    expect((await workerB.patch(`/api/applications/${appAId}/withdraw`)).status).toBe(403)

    // 3. Employer B tries to edit Employer A's job
    expect((await empB.put(`/api/jobs/${jobAId}`).send({ title: 'Stolen' })).status).toBe(403)

    // 4. Employer B tries to view Employer A's applicants
    expect((await empB.get(`/api/jobs/${jobAId}/applications`)).status).toBe(403)

    // 5. Worker A uploads private doc -> Worker B cannot access it
    const up = await workerA
      .post('/api/workers/me/documents')
      .field('title', 'ID Proof')
      .field('documentType', 'identity_proof')
      .attach('file', Buffer.from('%PDF-1.4 test'), 'id.pdf')
    expect(up.status).toBe(201)
    workerADocUrl = up.body.data.profile.documents[0].accessUrl
    expect((await workerB.get(workerADocUrl)).status).toBe(403)

    // 6. Worker A & Emp A create conversation -> Worker B cannot access it
    const conv = await empA.post('/api/conversations').send({ recipientId: workerAId })
    expect(conv.status).toBe(201)
    convAId = conv.body.data.conversation.id
    expect((await workerB.get(`/api/conversations/${convAId}`)).status).toBe(403)

    // 7. Emp A creates payment record -> Emp B cannot update it
    const pay = await empA.post(`/api/engagements/${engagementAId}/payments`).send({ amount: 900 })
    expect(pay.status).toBe(201)
    paymentAId = pay.body.data.payment.id
    expect((await empB.patch(`/api/payments/${paymentAId}/status`).send({ status: 'paid' })).status).toBe(403)

    // 8. User attempts to grant themselves admin role
    expect((await workerA.patch('/api/users/me/roles').send({ roles: ['worker', 'admin'] })).status).toBe(403)
    expect((await workerA.patch('/api/auth/active-role').send({ activeRole: 'admin' })).status).toBe(403)
  }, 15000)

  it('Part E & F: strips NoSQL injection operators and verifies shifts, attendance, reviews, reports, disputes, and matching', async () => {
    // NoSQL injection payload in login is sanitized and rejected cleanly (400/401, never 200 or 500)
    const nosqlLogin = await request(app).post('/api/auth/login').send({
      email: { $gt: '' },
      password: { $ne: '' },
    })
    expect([400, 401]).toContain(nosqlLogin.status)

    // Schedule shift, check in, check out
    const shiftRes = await empA.post(`/api/engagements/${engagementAId}/shifts`).send({
      shiftDate: new Date(Date.now() + 86400000).toISOString(),
      startTime: '10:00',
      endTime: '14:00',
    })
    expect(shiftRes.status).toBe(201)
    shiftAId = shiftRes.body.data.shift.id

    const inRes = await workerA.post(`/api/shifts/${shiftAId}/check-in`).send({
      checkInTime: new Date(Date.now() - 2 * 3600000).toISOString(),
    })
    expect(inRes.status).toBe(201)

    const outRes = await workerA.post(`/api/shifts/${shiftAId}/check-out`).send({
      checkOutTime: new Date().toISOString(),
    })
    expect(outRes.status).toBe(200)
    expect(outRes.body.data.attendance.recordedHours).toBeGreaterThan(1.5)

    // Complete engagement -> Review -> Report -> Dispute -> Matching -> Admin Analytics
    await Engagement.updateOne({ _id: engagementAId }, { $set: { status: 'completed' } })
    expect((await workerA.post(`/api/engagements/${engagementAId}/reviews`).send({ rating: 5 })).status).toBe(201)
    expect((await workerA.post('/api/reports').send({ targetType: 'job', targetId: jobAId, reason: 'Test report' })).status).toBe(201)
    expect((await workerA.post(`/api/engagements/${engagementAId}/disputes`).send({ reason: 'Test dispute' })).status).toBe(201)
    expect((await workerA.get('/api/matching/jobs')).status).toBe(200)
    expect((await adminAgent.get('/api/admin/analytics')).status).toBe(200)
  }, 15000)
})

import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'

process.env.NODE_ENV = 'test'

const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/user.model.js')
const { default: Session } = await import('../src/models/session.model.js')
const { default: WorkerProfile } = await import('../src/models/workerProfile.model.js')
const { default: EmployerProfile } = await import('../src/models/employerProfile.model.js')
const { default: Job } = await import('../src/models/job.model.js')
const { default: JobCategory } = await import('../src/models/jobCategory.model.js')
const { default: JobApplication } = await import('../src/models/jobApplication.model.js')
const { default: Engagement } = await import('../src/models/engagement.model.js')
const { default: Verification } = await import('../src/models/verification.model.js')
const { default: Report } = await import('../src/models/report.model.js')
const { default: Dispute } = await import('../src/models/dispute.model.js')
const { default: AuditLog } = await import('../src/models/auditLog.model.js')
const { hashPassword } = await import('../src/utils/security.js')

const RUN_ID = Date.now()
const testEmail = name => `stage7_${RUN_ID}_${name}@shiftmatch.test`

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
let baseUrl
const empJar = new CookieJar()
const workerJar = new CookieJar()
const outsiderJar = new CookieJar()
const adminJar = new CookieJar()
const createdUserIds = []
let adminUserId
let workerUserId
let normalJobId
let licenceJobId
let engagementId
let createdCategoryId

describe('Stage 7: Smart Matching, Geolocation, Reports, Disputes & Admin Management', () => {
  before(async () => {
    await connectDB()
    await new Promise(resolve => {
      server = app.listen(0, '127.0.0.1', () => {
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
          fullName: `Stage7 ${name}`,
          email: testEmail(name),
          password: 'Password123',
          role,
        },
      })
      const uid = reg.json.data.user.id
      createdUserIds.push(uid)
      if (name === 'worker') workerUserId = uid

      await apiFetch(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: testEmail(name), password: 'Password123' },
        jar,
      })
    }

    const adminUser = await User.create({
      fullName: 'Stage7 Admin',
      email: testEmail('admin'),
      passwordHash: await hashPassword('Password123'),
      roles: ['admin'],
      activeRole: 'admin',
      accountStatus: 'active',
      emailVerified: true,
    })
    adminUserId = String(adminUser._id)
    createdUserIds.push(adminUserId)
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('admin'), password: 'Password123' },
      jar: adminJar,
    })

    await apiFetch(baseUrl, '/api/employers', {
      method: 'POST',
      jar: empJar,
      body: { employerType: 'restaurant', employerName: 'Stage7 Cafe' },
    })
    await EmployerProfile.updateMany(
      { user: { $in: createdUserIds } },
      { $set: { verificationStatus: 'business_evidence_reviewed' } }
    )

    await apiFetch(baseUrl, '/api/workers/me', {
      method: 'PUT',
      jar: workerJar,
      body: {
        headline: 'Barista & Cashier',
        description: 'Experienced barista and POS cashier.',
        skills: [{ name: 'Customer Service', level: 'expert', yearsOfExperience: 2 }],
        expectedPay: { amount: 800, basis: 'day', currency: 'INR' },
        preferredLocations: [{ label: 'Bandra, Mumbai' }],
        maximumTravelDistance: 15,
      },
    })

    const catRes = await apiFetch(baseUrl, '/api/categories')
    const foodCat = catRes.json.data.categories.find(c => c.slug === 'food-and-hospitality')

    const j1 = await apiFetch(baseUrl, '/api/jobs', {
      method: 'POST',
      jar: empJar,
      body: {
        title: `Counter Barista ${RUN_ID}`,
        description: 'Serve coffee and handle POS counter.',
        category: foodCat.id,
        employmentType: 'Shift-based',
        requiredSkills: ['Customer Service'],
        openings: 1,
        paymentAmount: 900,
        paymentType: 'day',
        location: { city: 'Mumbai', label: 'Bandra, Mumbai' },
        coordinates: { latitude: 19.0596, longitude: 72.8295 },
      },
    })
    normalJobId = j1.json.data.job.id

    const j2 = await apiFetch(baseUrl, '/api/jobs', {
      method: 'POST',
      jar: empJar,
      body: {
        title: `Licensed Fleet Driver ${RUN_ID}`,
        description: 'Requires valid commercial driving licence.',
        category: foodCat.id,
        employmentType: 'Full-time',
        requiredSkills: ['Driving'],
        openings: 1,
        paymentAmount: 1500,
        paymentType: 'day',
        qualificationRequirements: { licenceRequired: true },
        coordinates: { latitude: 19.0596, longitude: 72.8295 },
      },
    })
    licenceJobId = j2.json.data.job.id

    const appRes = await apiFetch(baseUrl, `/api/jobs/${normalJobId}/apply`, {
      method: 'POST',
      jar: workerJar,
      body: { applicationMessage: 'Interested' },
    })
    const acceptRes = await apiFetch(baseUrl, `/api/applications/${appRes.json.data.application.id}/status`, {
      method: 'PATCH',
      jar: empJar,
      body: { status: 'accepted' },
    })
    engagementId = acceptRes.json.data.engagement.id
  })

  after(async () => {
    if (createdUserIds.length > 0) {
      await AuditLog.deleteMany({ actor: { $in: createdUserIds } })
      await Dispute.deleteMany({ raisedBy: { $in: createdUserIds } })
      await Report.deleteMany({ reporter: { $in: createdUserIds } })
      await Verification.deleteMany({ user: { $in: createdUserIds } })
      await Engagement.deleteMany({ employer: { $in: createdUserIds } })
      await JobApplication.deleteMany({ employer: { $in: createdUserIds } })
      await Job.deleteMany({ employer: { $in: createdUserIds } })
      await WorkerProfile.deleteMany({ user: { $in: createdUserIds } })
      await EmployerProfile.deleteMany({ user: { $in: createdUserIds } })
      await Session.deleteMany({ user: { $in: createdUserIds } })
      await User.deleteMany({ _id: { $in: createdUserIds } })
    }
    if (createdCategoryId) {
      await JobCategory.deleteMany({ _id: createdCategoryId })
    }
    if (server) await new Promise(resolve => server.close(resolve))
    await disconnectDB()
  })

  it('computes backend match scores, excludes jobs missing mandatory licences, and validates radius/privacy', async () => {
    // Invalid radius > 200 km rejected
    const badRadius = await apiFetch(baseUrl, '/api/matching/jobs?lat=19.0596&lng=72.8295&radius=500', {
      jar: workerJar,
    })
    assert.equal(badRadius.status, 400)

    const matchJobs = await apiFetch(baseUrl, '/api/matching/jobs?lat=19.0596&lng=72.8295&radius=10', {
      jar: workerJar,
    })
    assert.equal(matchJobs.status, 200)
    const ids = matchJobs.json.data.recommendations.map(r => r.job.id)
    assert.ok(ids.includes(normalJobId))
    // Worker lacks driving licence -> mandatory requirement exclusion
    assert.ok(!ids.includes(licenceJobId))

    const topMatch = matchJobs.json.data.recommendations.find(r => r.job.id === normalJobId)
    assert.ok(topMatch.matchScore >= 80 && topMatch.matchScore <= 100)
    assert.ok(Array.isArray(topMatch.matchBreakdown.explanation))

    // Employer gets matched workers without exposing private documents
    const matchWorkers = await apiFetch(baseUrl, `/api/matching/workers?jobId=${normalJobId}`, {
      jar: empJar,
    })
    assert.equal(matchWorkers.status, 200)
    assert.ok(matchWorkers.json.data.recommendations.length >= 1)
    assert.equal(matchWorkers.json.data.recommendations[0].worker.documents, undefined)

    // Unified recommendations endpoint
    const recRes = await apiFetch(baseUrl, '/api/matching/recommendations', { jar: empJar })
    assert.equal(recRes.status, 200)
    assert.equal(recRes.json.data.role, 'employer')
  })

  it('enforces admin verification approval/rejection, history, and self-approval prevention', async () => {
    const submitRes = await apiFetch(baseUrl, '/api/verification/submit', {
      method: 'POST',
      jar: empJar,
      body: { verificationType: 'contact_verified', documentTitle: 'Phone Confirmation' },
    })
    assert.equal(submitRes.status, 201)
    const verificationId = submitRes.json.data.verification.id

    const approveRes = await apiFetch(baseUrl, `/api/admin/verifications/${verificationId}/approve`, {
      method: 'PATCH',
      jar: adminJar,
      body: { reviewComments: 'Contact verified by admin' },
    })
    assert.equal(approveRes.status, 200)
    assert.equal(approveRes.json.data.verification.status, 'approved')
    assert.equal(approveRes.json.data.verification.history.length, 1)

    // Admin cannot approve their own verification request
    const selfSubmit = await apiFetch(baseUrl, '/api/verification/submit', {
      method: 'POST',
      jar: adminJar,
      body: { verificationType: 'identity_verified', documentTitle: 'Self ID' },
    })
    const selfApprove = await apiFetch(
      baseUrl,
      `/api/admin/verifications/${selfSubmit.json.data.verification.id}/approve`,
      { method: 'PATCH', jar: adminJar, body: {} }
    )
    assert.equal(selfApprove.status, 403)
  })

  it('creates and resolves reports and disputes with participant & admin access control', async () => {
    const reportRes = await apiFetch(baseUrl, '/api/reports', {
      method: 'POST',
      jar: workerJar,
      body: {
        targetType: 'job',
        targetId: normalJobId,
        reason: 'Misleading shift timing',
        description: 'Shift hours differ from description',
      },
    })
    assert.equal(reportRes.status, 201)
    const reportId = reportRes.json.data.report.id

    const myReports = await apiFetch(baseUrl, '/api/reports/me', { jar: workerJar })
    assert.equal(myReports.status, 200)
    assert.equal(myReports.json.data.reports.length, 1)

    const resolveReport = await apiFetch(baseUrl, `/api/admin/reports/${reportId}`, {
      method: 'PATCH',
      jar: adminJar,
      body: { status: 'resolved', resolution: 'Reviewed with employer' },
    })
    assert.equal(resolveReport.status, 200)
    assert.equal(resolveReport.json.data.report.status, 'resolved')

    // Outsider cannot raise dispute on engagement
    const outsiderDispute = await apiFetch(baseUrl, `/api/engagements/${engagementId}/disputes`, {
      method: 'POST',
      jar: outsiderJar,
      body: { reason: 'Unauthorized dispute' },
    })
    assert.equal(outsiderDispute.status, 403)

    const disputeRes = await apiFetch(baseUrl, `/api/engagements/${engagementId}/disputes`, {
      method: 'POST',
      jar: workerJar,
      body: { reason: 'Unpaid overtime', description: 'Worked 2 extra hours' },
    })
    assert.equal(disputeRes.status, 201)
    const disputeId = disputeRes.json.data.dispute.id

    const resolveDispute = await apiFetch(baseUrl, `/api/admin/disputes/${disputeId}`, {
      method: 'PATCH',
      jar: adminJar,
      body: { status: 'resolved', resolution: 'Employer agreed to pay overtime' },
    })
    assert.equal(resolveDispute.status, 200)
    assert.equal(resolveDispute.json.data.dispute.status, 'resolved')
  })

  it('enforces admin-only access, user suspension, job moderation, category CRUD, and analytics', async () => {
    // Non-admin blocked from admin routes
    const workerAnalytics = await apiFetch(baseUrl, '/api/admin/analytics', { jar: workerJar })
    assert.equal(workerAnalytics.status, 403)

    // Analytics aggregation
    const analyticsRes = await apiFetch(baseUrl, '/api/admin/analytics', { jar: adminJar })
    assert.equal(analyticsRes.status, 200)
    assert.ok(analyticsRes.json.data.analytics.totalUsers >= 4)
    assert.ok(analyticsRes.json.data.analytics.activeJobs >= 1)

    // Category creation, update, and deactivation
    const catCreate = await apiFetch(baseUrl, '/api/admin/categories', {
      method: 'POST',
      jar: adminJar,
      body: { name: `Stage7 Cat ${RUN_ID}`, description: 'Temporary test category' },
    })
    assert.equal(catCreate.status, 201)
    createdCategoryId = catCreate.json.data.category.id

    const catUpdate = await apiFetch(baseUrl, `/api/admin/categories/${createdCategoryId}`, {
      method: 'PUT',
      jar: adminJar,
      body: { name: `Stage7 Cat Updated ${RUN_ID}`, description: 'Updated desc' },
    })
    assert.equal(catUpdate.status, 200)

    const catDeactivate = await apiFetch(baseUrl, `/api/admin/categories/${createdCategoryId}/status`, {
      method: 'PATCH',
      jar: adminJar,
      body: { status: 'inactive' },
    })
    assert.equal(catDeactivate.status, 200)
    assert.equal(catDeactivate.json.data.category.status, 'inactive')

    // Job moderation: reject licenceJobId -> hidden from public discovery
    const modJob = await apiFetch(baseUrl, `/api/admin/jobs/${licenceJobId}/moderate`, {
      method: 'PATCH',
      jar: adminJar,
      body: { moderationStatus: 'rejected', reason: 'Incomplete description' },
    })
    assert.equal(modJob.status, 200)
    assert.equal(modJob.json.data.job.status, 'rejected')

    const pubJobs = await apiFetch(baseUrl, `/api/jobs?q=${RUN_ID}`)
    assert.ok(!pubJobs.json.data.jobs.some(j => j.id === licenceJobId))

    // Admin cannot suspend themselves
    const selfSuspend = await apiFetch(baseUrl, `/api/admin/users/${adminUserId}/status`, {
      method: 'PATCH',
      jar: adminJar,
      body: { accountStatus: 'suspended' },
    })
    assert.equal(selfSuspend.status, 400)

    // Admin suspends worker -> worker's existing session is immediately rejected
    const suspendWorker = await apiFetch(baseUrl, `/api/admin/users/${workerUserId}/status`, {
      method: 'PATCH',
      jar: adminJar,
      body: { accountStatus: 'suspended', reason: 'Policy violation' },
    })
    assert.equal(suspendWorker.status, 200)

    const workerMeAfterSuspend = await apiFetch(baseUrl, '/api/auth/me', { jar: workerJar })
    assert.equal(workerMeAfterSuspend.status, 403)
  })
})

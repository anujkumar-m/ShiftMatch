import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'

process.env.NODE_ENV = 'test'

const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/user.model.js')
const { default: Session } = await import('../src/models/session.model.js')
const { default: EmployerProfile } = await import('../src/models/employerProfile.model.js')
const { default: WorkerProfile } = await import('../src/models/workerProfile.model.js')
const { default: Job } = await import('../src/models/job.model.js')
const { default: JobApplication } = await import('../src/models/jobApplication.model.js')
const { default: Interview } = await import('../src/models/interview.model.js')
const { default: Engagement } = await import('../src/models/engagement.model.js')
const { default: Shift } = await import('../src/models/shift.model.js')
const { default: Attendance } = await import('../src/models/attendance.model.js')

const RUN_ID = Date.now()
const testEmail = name => `stage5_${RUN_ID}_${name}@shiftmatch.test`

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
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (jar && jar.cookies.size > 0) {
    headers.Cookie = jar.header()
  }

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
const emp1Jar = new CookieJar()
const emp2Jar = new CookieJar()
const worker1Jar = new CookieJar()
const worker2Jar = new CookieJar()
const createdUserIds = []
let jobId
let applicationId
let application2Id
let interviewId
let engagementId
let shiftId

describe('Stage 5: Complete Hiring, Shifts & Attendance Workflow', () => {
  before(async () => {
    await connectDB()
    await new Promise(resolve => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`
        resolve()
      })
    })

    for (const [name, role, jar] of [
      ['emp1', 'employer', emp1Jar],
      ['emp2', 'employer', emp2Jar],
      ['w1', 'worker', worker1Jar],
      ['w2', 'worker', worker2Jar],
    ]) {
      const reg = await apiFetch(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: `Stage5 ${name}`,
          email: testEmail(name),
          password: 'Password123',
          role,
        },
      })
      createdUserIds.push(reg.json.data.user.id)
      await apiFetch(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: testEmail(name), password: 'Password123' },
        jar,
      })
    }

    await apiFetch(baseUrl, '/api/employers', {
      method: 'POST',
      jar: emp1Jar,
      body: { employerType: 'restaurant', employerName: 'Stage5 Kitchen' },
    })
    await EmployerProfile.updateMany(
      { user: { $in: createdUserIds } },
      { $set: { verificationStatus: 'business_evidence_reviewed' } }
    )

    for (const wJar of [worker1Jar, worker2Jar]) {
      await apiFetch(baseUrl, '/api/workers/me', {
        method: 'PUT',
        jar: wJar,
        body: {
          headline: 'Experienced Kitchen Staff',
          description: 'Reliable worker ready for evening shifts.',
        },
      })
    }

    const catRes = await apiFetch(baseUrl, '/api/categories')
    const foodCat = catRes.json.data.categories.find(c => c.slug === 'food-and-hospitality')

    const jobRes = await apiFetch(baseUrl, '/api/jobs', {
      method: 'POST',
      jar: emp1Jar,
      body: {
        title: `Line Cook ${RUN_ID}`,
        description: 'Assist head chef with prep and service during evening shifts.',
        category: foodCat.id,
        employmentType: 'Shift-based',
        requiredSkills: ['Food Prep', 'Hygiene'],
        openings: 1,
        paymentAmount: 1000,
        paymentType: 'day',
        location: { city: 'Mumbai', label: 'Bandra, Mumbai' },
      },
    })
    assert.equal(jobRes.status, 201)
    jobId = jobRes.json.data.job.id
  })

  after(async () => {
    if (jobId) {
      await Attendance.deleteMany({ employer: { $in: createdUserIds } })
      await Shift.deleteMany({ employer: { $in: createdUserIds } })
      await Engagement.deleteMany({ job: jobId })
      await Interview.deleteMany({ job: jobId })
      await JobApplication.deleteMany({ job: jobId })
      await Job.deleteMany({ _id: jobId })
    }
    if (createdUserIds.length > 0) {
      await WorkerProfile.deleteMany({ user: { $in: createdUserIds } })
      await EmployerProfile.deleteMany({ user: { $in: createdUserIds } })
      await Session.deleteMany({ user: { $in: createdUserIds } })
      await User.deleteMany({ _id: { $in: createdUserIds } })
    }
    if (server) {
      await new Promise(resolve => server.close(resolve))
    }
    await disconnectDB()
  })

  it('executes the 12-step hiring, shift, and attendance workflow end-to-end', async () => {
    // 1. Worker views job
    const viewJob = await apiFetch(baseUrl, `/api/jobs/${jobId}`, { jar: worker1Jar })
    assert.equal(viewJob.status, 200)
    assert.equal(viewJob.json.data.job.id, jobId)

    // 2. Worker applies
    const applyRes = await apiFetch(baseUrl, `/api/jobs/${jobId}/apply`, {
      method: 'POST',
      jar: worker1Jar,
      body: {
        applicationMessage: 'I have 3 years of kitchen prep experience.',
        relevantSkills: ['Food Prep'],
      },
    })
    assert.equal(applyRes.status, 201)
    applicationId = applyRes.json.data.application.id
    assert.equal(applyRes.json.data.application.status, 'pending')

    // Duplicate application rejected
    const dupApply = await apiFetch(baseUrl, `/api/jobs/${jobId}/apply`, {
      method: 'POST',
      jar: worker1Jar,
      body: { applicationMessage: 'Duplicate' },
    })
    assert.equal(dupApply.status, 409)

    // Worker 2 also applies (for testing openings limit later)
    const apply2Res = await apiFetch(baseUrl, `/api/jobs/${jobId}/apply`, {
      method: 'POST',
      jar: worker2Jar,
      body: { applicationMessage: 'Backup candidate' },
    })
    assert.equal(apply2Res.status, 201)
    application2Id = apply2Res.json.data.application.id

    // 3. Employer views application
    const empApps = await apiFetch(baseUrl, `/api/jobs/${jobId}/applications`, { jar: emp1Jar })
    assert.equal(empApps.status, 200)
    assert.equal(empApps.json.data.applications.length, 2)

    // Another employer cannot view emp1's applicants
    const otherEmpApps = await apiFetch(baseUrl, `/api/jobs/${jobId}/applications`, { jar: emp2Jar })
    assert.equal(otherEmpApps.status, 403)

    // 4. Employer shortlists worker
    const shortlistRes = await apiFetch(baseUrl, `/api/applications/${applicationId}/status`, {
      method: 'PATCH',
      jar: emp1Jar,
      body: { status: 'shortlisted', note: 'Strong kitchen experience' },
    })
    assert.equal(shortlistRes.status, 200)
    assert.equal(shortlistRes.json.data.application.status, 'shortlisted')

    // 5. Employer schedules an interview
    const futureTime = new Date(Date.now() + 86400000).toISOString()
    const interviewRes = await apiFetch(baseUrl, `/api/applications/${applicationId}/interviews`, {
      method: 'POST',
      jar: emp1Jar,
      body: {
        scheduledAt: futureTime,
        mode: 'in_person',
        locationOrMeetingLink: 'Stage5 Kitchen, Bandra West',
        notes: 'Bring ID proof',
      },
    })
    assert.equal(interviewRes.status, 201)
    interviewId = interviewRes.json.data.interview.id

    const workerInterviews = await apiFetch(baseUrl, '/api/workers/me/interviews', { jar: worker1Jar })
    assert.equal(workerInterviews.status, 200)
    assert.equal(workerInterviews.json.data.interviews.length, 1)

    // Complete interview
    const completeInt = await apiFetch(baseUrl, `/api/interviews/${interviewId}`, {
      method: 'PATCH',
      jar: emp1Jar,
      body: { status: 'completed' },
    })
    assert.equal(completeInt.status, 200)

    // 6 & 7. Employer accepts application -> Engagement created automatically
    const acceptRes = await apiFetch(baseUrl, `/api/applications/${applicationId}/status`, {
      method: 'PATCH',
      jar: emp1Jar,
      body: { status: 'accepted', note: 'Welcome aboard' },
    })
    assert.equal(acceptRes.status, 200)
    assert.equal(acceptRes.json.data.application.status, 'accepted')
    assert.ok(acceptRes.json.data.engagement)
    engagementId = acceptRes.json.data.engagement.id
    assert.equal(acceptRes.json.data.engagement.status, 'upcoming')

    // Accepting a second worker beyond openings (openings = 1) must fail
    const overAccept = await apiFetch(baseUrl, `/api/applications/${application2Id}/status`, {
      method: 'PATCH',
      jar: emp1Jar,
      body: { status: 'accepted' },
    })
    assert.equal(overAccept.status, 400)

    // Accepted application cannot be withdrawn
    const badWithdraw = await apiFetch(baseUrl, `/api/applications/${applicationId}/withdraw`, {
      method: 'PATCH',
      jar: worker1Jar,
    })
    assert.equal(badWithdraw.status, 400)

    // 8. Employer schedules a shift
    const shiftDate = new Date(Date.now() + 2 * 86400000).toISOString()
    const shiftRes = await apiFetch(baseUrl, `/api/engagements/${engagementId}/shifts`, {
      method: 'POST',
      jar: emp1Jar,
      body: {
        shiftDate,
        startTime: '09:00',
        endTime: '17:30',
        breakDuration: 30,
        notes: 'Evening prep shift',
      },
    })
    assert.equal(shiftRes.status, 201)
    shiftId = shiftRes.json.data.shift.id
    assert.equal(shiftRes.json.data.shift.expectedHours, 8)

    // Overlapping shift on same day rejected
    const overlapShift = await apiFetch(baseUrl, `/api/engagements/${engagementId}/shifts`, {
      method: 'POST',
      jar: emp1Jar,
      body: {
        shiftDate,
        startTime: '12:00',
        endTime: '16:00',
      },
    })
    assert.equal(overlapShift.status, 409)

    // 9. Worker views shifts
    const workerShifts = await apiFetch(baseUrl, '/api/workers/me/shifts', { jar: worker1Jar })
    assert.equal(workerShifts.status, 200)
    assert.equal(workerShifts.json.data.shifts.length, 1)

    // 10. Worker checks in (unassigned worker2 cannot check in)
    const wrongWorkerCheckIn = await apiFetch(baseUrl, `/api/shifts/${shiftId}/check-in`, {
      method: 'POST',
      jar: worker2Jar,
      body: {},
    })
    assert.equal(wrongWorkerCheckIn.status, 403)

    const checkInTime = new Date(Date.now() - 4.5 * 3600000).toISOString()
    const checkInRes = await apiFetch(baseUrl, `/api/shifts/${shiftId}/check-in`, {
      method: 'POST',
      jar: worker1Jar,
      body: {
        checkInTime,
        locationConfirmation: { consented: false, latitude: 19.05, longitude: 72.82 },
      },
    })
    assert.equal(checkInRes.status, 201)
    // Coordinates must NOT be stored when consented is false
    assert.equal(checkInRes.json.data.attendance.locationConfirmation.latitude, null)

    // Duplicate check-in rejected
    const dupCheckIn = await apiFetch(baseUrl, `/api/shifts/${shiftId}/check-in`, {
      method: 'POST',
      jar: worker1Jar,
      body: {},
    })
    assert.equal(dupCheckIn.status, 409)

    // 11 & 12. Worker checks out -> recordedHours calculated on backend (4.5h - 0.5h break = 4h)
    const checkOutTime = new Date().toISOString()
    const checkOutRes = await apiFetch(baseUrl, `/api/shifts/${shiftId}/check-out`, {
      method: 'POST',
      jar: worker1Jar,
      body: { checkOutTime, notes: 'Shift completed smoothly' },
    })
    assert.equal(checkOutRes.status, 200)
    assert.equal(checkOutRes.json.data.attendance.status, 'checked_out')
    assert.ok(
      checkOutRes.json.data.attendance.recordedHours >= 3.9 &&
        checkOutRes.json.data.attendance.recordedHours <= 4.1
    )

    // Verify attendance records visible to both worker and employer
    const workerAtt = await apiFetch(baseUrl, '/api/workers/me/attendance', { jar: worker1Jar })
    assert.equal(workerAtt.status, 200)
    assert.equal(workerAtt.json.data.attendance.length, 1)

    const empAtt = await apiFetch(baseUrl, '/api/employers/me/attendance', { jar: emp1Jar })
    assert.equal(empAtt.status, 200)
    assert.equal(empAtt.json.data.attendance.length, 1)
  })
})

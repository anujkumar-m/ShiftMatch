import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'

process.env.NODE_ENV = 'test'

const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/user.model.js')
const { default: Session } = await import('../src/models/session.model.js')
const { default: WorkerProfile } = await import('../src/models/workerProfile.model.js')
const { default: EmployerProfile } = await import('../src/models/employerProfile.model.js')
const { default: Verification } = await import('../src/models/verification.model.js')
const { hashPassword } = await import('../src/utils/security.js')

const RUN_ID = Date.now()
const testEmail = name => `stage3_${RUN_ID}_${name}@shiftmatch.test`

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

async function apiFetch(baseUrl, reqPath, { method = 'GET', body, jar, formData } = {}) {
  const headers = {}
  let finalBody
  if (formData) {
    finalBody = formData
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    finalBody = JSON.stringify(body)
  }
  if (jar && jar.cookies.size > 0) {
    headers.Cookie = jar.header()
  }

  const res = await fetch(`${baseUrl}${reqPath}`, {
    method,
    headers,
    body: finalBody,
  })

  if (jar) jar.capture(res)
  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await res.json().catch(() => null)
    : await res.arrayBuffer()
  return { status: res.status, headers: res.headers, json: contentType.includes('application/json') ? data : null, buffer: contentType.includes('application/json') ? null : data }
}

let server
let baseUrl
const workerJar = new CookieJar()
const worker2Jar = new CookieJar()
const employerJar = new CookieJar()
const adminJar = new CookieJar()
let workerProfileId
let employerProfileId
let workerDocAccessUrl
let verificationId
const createdUserIds = []

describe('Stage 3: Worker, Employer, File Storage & TrustShield Verification', () => {
  before(async () => {
    await connectDB()
    await new Promise(resolve => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`
        resolve()
      })
    })

    // Register two workers and one employer
    for (const [name, role, jar] of [
      ['w1', 'worker', workerJar],
      ['w2', 'worker', worker2Jar],
      ['emp1', 'employer', employerJar],
    ]) {
      const reg = await apiFetch(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: `Test ${name}`,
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

    // Seed admin directly
    const adminUser = await User.create({
      fullName: 'Stage3 Admin',
      email: testEmail('admin'),
      passwordHash: await hashPassword('Password123'),
      roles: ['admin'],
      activeRole: 'admin',
      accountStatus: 'active',
      emailVerified: true,
    })
    createdUserIds.push(String(adminUser._id))
    await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: testEmail('admin'), password: 'Password123' },
      jar: adminJar,
    })
  })

  after(async () => {
    if (createdUserIds.length > 0) {
      await WorkerProfile.deleteMany({ user: { $in: createdUserIds } })
      await EmployerProfile.deleteMany({ user: { $in: createdUserIds } })
      await Verification.deleteMany({ user: { $in: createdUserIds } })
      await Session.deleteMany({ user: { $in: createdUserIds } })
      await User.deleteMany({ _id: { $in: createdUserIds } })
      for (const uid of createdUserIds) {
        await fs.rm(path.resolve(process.cwd(), 'uploads', 'private', uid), {
          recursive: true,
          force: true,
        })
      }
    }
    if (server) {
      await new Promise(resolve => server.close(resolve))
    }
    await disconnectDB()
  })

  it('creates and updates a WorkerProfile with optional category-specific qualifications', async () => {
    const getRes = await apiFetch(baseUrl, '/api/workers/me', { jar: workerJar })
    assert.equal(getRes.status, 200)
    workerProfileId = getRes.json.data.profile.id

    const putRes = await apiFetch(baseUrl, '/api/workers/me', {
      method: 'PUT',
      jar: workerJar,
      body: {
        headline: 'Experienced Delivery Partner',
        description: 'Reliable local delivery and warehouse specialist.',
        preferredCategories: ['Delivery & Transport'],
        preferredEmploymentTypes: ['Full-time', 'Part-time'],
        expectedPay: { amount: 850, basis: 'day', currency: 'INR' },
        preferredLocations: [{ label: 'Bandra, Mumbai' }],
        maximumTravelDistance: 20,
        languages: ['English', 'Hindi'],
        qualifications: [
          {
            category: 'driving_licence',
            title: 'LMV Commercial Driving Licence',
            licenceNumber: 'MH02-2026-9988',
          },
        ],
      },
    })
    assert.equal(putRes.status, 200)
    assert.equal(putRes.json.data.profile.headline, 'Experienced Delivery Partner')
    assert.ok(putRes.json.data.profile.profileCompletion > 50)

    const availRes = await apiFetch(baseUrl, '/api/workers/me/availability', {
      method: 'PATCH',
      jar: workerJar,
      body: { isAvailableNow: true, shiftPreferences: ['Morning shift', 'Day shift'] },
    })
    assert.equal(availRes.status, 200)

    const skillRes = await apiFetch(baseUrl, '/api/workers/me/skills', {
      method: 'POST',
      jar: workerJar,
      body: { name: 'Route Navigation', level: 'expert', yearsOfExperience: 3 },
    })
    assert.equal(skillRes.status, 201)
    const skillId = skillRes.json.data.profile.skills[0]._id

    const delSkill = await apiFetch(baseUrl, `/api/workers/me/skills/${skillId}`, {
      method: 'DELETE',
      jar: workerJar,
    })
    assert.equal(delSkill.status, 200)
    assert.equal(delSkill.json.data.profile.skills.length, 0)
  })

  it('creates and updates an EmployerProfile without forcing GSTIN for informal employers', async () => {
    const createRes = await apiFetch(baseUrl, '/api/employers', {
      method: 'POST',
      jar: employerJar,
      body: {
        employerType: 'restaurant',
        employerName: 'The Daily Table Cafe',
        description: 'Neighborhood cafe hiring kitchen and service staff.',
        businessCategory: 'Hotel & Restaurant',
        address: { city: 'Mumbai', state: 'Maharashtra' },
      },
    })
    assert.equal(createRes.status, 201)
    employerProfileId = createRes.json.data.profile.id
    assert.equal(createRes.json.data.profile.verificationStatus, 'unverified')

    const updateRes = await apiFetch(baseUrl, '/api/employers/me', {
      method: 'PUT',
      jar: employerJar,
      body: { description: 'Neighborhood cafe and bakery in Bandra.' },
    })
    assert.equal(updateRes.status, 200)
    assert.equal(updateRes.json.data.profile.description, 'Neighborhood cafe and bakery in Bandra.')

    const locRes = await apiFetch(baseUrl, '/api/employers/me/location', {
      method: 'PATCH',
      jar: employerJar,
      body: { latitude: 19.0596, longitude: 72.8295, label: 'Bandra West, Mumbai' },
    })
    assert.equal(locRes.status, 200)
    assert.deepEqual(locRes.json.data.profile.location.coordinates, [72.8295, 19.0596])

    const jobsRes = await apiFetch(baseUrl, `/api/employers/${employerProfileId}/jobs`)
    assert.equal(jobsRes.status, 200)
    assert.deepEqual(jobsRes.json.data.jobs, [])
  })

  it('uploads private documents, blocks invalid executables, and enforces private access ownership', async () => {
    // Reject executable upload
    const badForm = new FormData()
    badForm.append('title', 'Malware')
    badForm.append('file', new Blob(['MZ...'], { type: 'application/x-msdownload' }), 'virus.exe')
    const badUpload = await apiFetch(baseUrl, '/api/workers/me/documents', {
      method: 'POST',
      jar: workerJar,
      formData: badForm,
    })
    assert.equal(badUpload.status, 400)

    // Valid PDF upload
    const pdfForm = new FormData()
    pdfForm.append('title', 'Driving Licence Scan')
    pdfForm.append('documentType', 'driving_licence')
    pdfForm.append('file', new Blob(['%PDF-1.4 demo'], { type: 'application/pdf' }), 'licence.pdf')
    const goodUpload = await apiFetch(baseUrl, '/api/workers/me/documents', {
      method: 'POST',
      jar: workerJar,
      formData: pdfForm,
    })
    assert.equal(goodUpload.status, 201)
    workerDocAccessUrl = goodUpload.json.data.profile.documents[0].accessUrl
    assert.ok(workerDocAccessUrl.startsWith('/api/files/private?key='))

    // Public worker profile must NOT expose private documents or licenceNumber
    const publicWorker = await apiFetch(baseUrl, `/api/workers/${workerProfileId}`)
    assert.equal(publicWorker.status, 200)
    assert.equal(publicWorker.json.data.profile.documents, undefined)
    assert.equal(publicWorker.json.data.profile.qualifications[0].licenceNumber, undefined)

    // Owner can access private document
    const ownerFetch = await apiFetch(baseUrl, workerDocAccessUrl, { jar: workerJar })
    assert.equal(ownerFetch.status, 200)

    // Another worker is forbidden from accessing the private document
    const otherFetch = await apiFetch(baseUrl, workerDocAccessUrl, { jar: worker2Jar })
    assert.equal(otherFetch.status, 403)

    // Unauthenticated request is rejected
    const anonFetch = await apiFetch(baseUrl, workerDocAccessUrl)
    assert.equal(anonFetch.status, 401)
  })

  it('enforces role restrictions across worker and employer APIs', async () => {
    const workerOnEmployer = await apiFetch(baseUrl, '/api/employers/me', { jar: workerJar })
    assert.equal(workerOnEmployer.status, 403)

    const employerOnWorker = await apiFetch(baseUrl, '/api/workers/me', { jar: employerJar })
    assert.equal(employerOnWorker.status, 403)
  })

  it('submits TrustShield verification as pending (never auto-approved) and requires admin to review', async () => {
    const form = new FormData()
    form.append('verificationType', 'business_evidence_reviewed')
    form.append('documentTitle', 'Shop Utility Bill')
    form.append('file', new Blob(['%PDF-1.4 bill'], { type: 'application/pdf' }), 'bill.pdf')

    const submitRes = await apiFetch(baseUrl, '/api/verification/submit', {
      method: 'POST',
      jar: employerJar,
      formData: form,
    })
    assert.equal(submitRes.status, 201)
    verificationId = submitRes.json.data.verification.id
    assert.equal(submitRes.json.data.verification.status, 'pending')

    // Non-owner worker cannot view employer's verification status
    const otherStatus = await apiFetch(baseUrl, `/api/verification/status/${verificationId}`, {
      jar: workerJar,
    })
    assert.equal(otherStatus.status, 403)

    // Non-admin cannot approve verification
    const nonAdminReview = await apiFetch(baseUrl, `/api/admin/verifications/${verificationId}/review`, {
      method: 'PATCH',
      jar: employerJar,
      body: { status: 'approved', reviewComments: 'Self approve attempt' },
    })
    assert.equal(nonAdminReview.status, 403)

    // Admin approves verification and updates employer profile status
    const adminReview = await apiFetch(baseUrl, `/api/admin/verifications/${verificationId}/review`, {
      method: 'PATCH',
      jar: adminJar,
      body: { status: 'approved', reviewComments: 'Utility bill verified' },
    })
    assert.equal(adminReview.status, 200)
    assert.equal(adminReview.json.data.verification.status, 'approved')

    const publicEmp = await apiFetch(baseUrl, `/api/employers/${employerProfileId}`)
    assert.equal(publicEmp.status, 200)
    assert.equal(publicEmp.json.data.profile.verificationStatus, 'business_evidence_reviewed')
    assert.equal(publicEmp.json.data.profile.supportingDocuments, undefined)
  })
})

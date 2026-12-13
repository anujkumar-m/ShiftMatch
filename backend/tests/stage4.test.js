import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'

process.env.NODE_ENV = 'test'

const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/user.model.js')
const { default: Session } = await import('../src/models/session.model.js')
const { default: EmployerProfile } = await import('../src/models/employerProfile.model.js')
const { default: Job } = await import('../src/models/job.model.js')
const { default: JobBookmark } = await import('../src/models/jobBookmark.model.js')

const RUN_ID = Date.now()
const testEmail = name => `stage4_${RUN_ID}_${name}@shiftmatch.test`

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
const workerJar = new CookieJar()
const createdUserIds = []
const createdJobIds = []
let categories = []
let job1Id
let job2Id
let draftJobId

describe('Stage 4: Job Categories, Posting, Discovery & Bookmarks', () => {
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
      ['worker1', 'worker', workerJar],
    ]) {
      const reg = await apiFetch(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          fullName: `Stage4 ${name}`,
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
      body: { employerType: 'restaurant', employerName: 'Bandra Bistro' },
    })
    await apiFetch(baseUrl, '/api/employers', {
      method: 'POST',
      jar: emp2Jar,
      body: { employerType: 'shop', employerName: 'Andheri Mart' },
    })
    await EmployerProfile.updateMany(
      { user: { $in: createdUserIds } },
      { $set: { verificationStatus: 'business_evidence_reviewed' } }
    )

    const catRes = await apiFetch(baseUrl, '/api/categories')
    assert.equal(catRes.status, 200)
    categories = catRes.json.data.categories
    assert.ok(categories.length >= 16)
  })

  after(async () => {
    if (createdJobIds.length > 0) {
      await JobBookmark.deleteMany({ job: { $in: createdJobIds } })
      await Job.deleteMany({ _id: { $in: createdJobIds } })
    }
    if (createdUserIds.length > 0) {
      await EmployerProfile.deleteMany({ user: { $in: createdUserIds } })
      await Session.deleteMany({ user: { $in: createdUserIds } })
      await User.deleteMany({ _id: { $in: createdUserIds } })
    }
    if (server) {
      await new Promise(resolve => server.close(resolve))
    }
    await disconnectDB()
  })

  it('creates jobs as employer, blocks worker job creation, and rejects invalid categories', async () => {
    const foodCat = categories.find(c => c.slug === 'food-and-hospitality')
    const deliveryCat = categories.find(c => c.slug === 'delivery-and-logistics')

    // Worker cannot create jobs
    const workerAttempt = await apiFetch(baseUrl, '/api/jobs', {
      method: 'POST',
      jar: workerJar,
      body: {
        title: 'Unauthorized Job',
        description: 'Workers cannot create job postings.',
        category: foodCat.id,
        employmentType: 'Daily wage',
        paymentAmount: 700,
        paymentType: 'day',
      },
    })
    assert.equal(workerAttempt.status, 403)

    // Invalid arbitrary category rejected
    const badCat = await apiFetch(baseUrl, '/api/jobs', {
      method: 'POST',
      jar: emp1Jar,
      body: {
        title: 'Arbitrary Category Job',
        description: 'Testing category validation.',
        category: 'non-existent-category',
        employmentType: 'Daily wage',
        paymentAmount: 700,
        paymentType: 'day',
      },
    })
    assert.equal(badCat.status, 400)

    // Create active featured geo-located job 1
    const res1 = await apiFetch(baseUrl, '/api/jobs', {
      method: 'POST',
      jar: emp1Jar,
      body: {
        title: `Cafe Barista ${RUN_ID}`,
        description: 'Prepare coffee and assist customers during morning shifts.',
        category: foodCat.id,
        employmentType: 'Shift-based',
        requiredSkills: ['Customer Service', 'Espresso'],
        openings: 2,
        paymentAmount: 900,
        paymentType: 'day',
        location: { city: 'Mumbai', state: 'Maharashtra', label: 'Bandra West, Mumbai' },
        coordinates: { latitude: 19.0596, longitude: 72.8295 },
        workSchedule: { shiftType: 'Morning shift', hoursPerDay: 8 },
        isFeatured: true,
      },
    })
    assert.equal(res1.status, 201)
    job1Id = res1.json.data.job.id
    createdJobIds.push(job1Id)

    // Create active geo-located job 2 (higher pay, different category & location)
    const res2 = await apiFetch(baseUrl, '/api/jobs', {
      method: 'POST',
      jar: emp2Jar,
      body: {
        title: `Express Rider ${RUN_ID}`,
        description: 'Deliver local parcels within Andheri and nearby areas.',
        category: deliveryCat.id,
        employmentType: 'Daily wage',
        requiredSkills: ['Two-Wheeler', 'Navigation'],
        openings: 3,
        paymentAmount: 1400,
        paymentType: 'day',
        location: { city: 'Mumbai', state: 'Maharashtra', label: 'Andheri East, Mumbai' },
        coordinates: { latitude: 19.1136, longitude: 72.8697 },
        workSchedule: { shiftType: 'Day shift', hoursPerDay: 8 },
      },
    })
    assert.equal(res2.status, 201)
    job2Id = res2.json.data.job.id
    createdJobIds.push(job2Id)

    // Create draft job
    const draftRes = await apiFetch(baseUrl, '/api/jobs', {
      method: 'POST',
      jar: emp1Jar,
      body: {
        title: `Draft Kitchen Helper ${RUN_ID}`,
        description: 'Draft job that should stay hidden from public discovery.',
        category: foodCat.id,
        employmentType: 'Part-time',
        paymentAmount: 600,
        paymentType: 'day',
        status: 'draft',
      },
    })
    assert.equal(draftRes.status, 201)
    draftJobId = draftRes.json.data.job.id
    createdJobIds.push(draftJobId)
  })

  it('edits job, enforces employer ownership, and updates status', async () => {
    // Emp2 cannot edit Emp1's job
    const unauthorizedEdit = await apiFetch(baseUrl, `/api/jobs/${job1Id}`, {
      method: 'PUT',
      jar: emp2Jar,
      body: { title: 'Hijacked Job' },
    })
    assert.equal(unauthorizedEdit.status, 403)

    // Emp1 edits job1
    const editRes = await apiFetch(baseUrl, `/api/jobs/${job1Id}`, {
      method: 'PUT',
      jar: emp1Jar,
      body: { openings: 4 },
    })
    assert.equal(editRes.status, 200)
    assert.equal(editRes.json.data.job.openings, 4)

    // Emp1 pauses and reactivates job1
    const pauseRes = await apiFetch(baseUrl, `/api/jobs/${job1Id}/status`, {
      method: 'PATCH',
      jar: emp1Jar,
      body: { status: 'paused' },
    })
    assert.equal(pauseRes.status, 200)
    assert.equal(pauseRes.json.data.job.status, 'paused')

    // Paused job must not appear in public search
    const pausedSearch = await apiFetch(baseUrl, `/api/jobs?q=${RUN_ID}`)
    assert.ok(!pausedSearch.json.data.jobs.some(j => j.id === job1Id))

    // Reactivate job1
    const activeRes = await apiFetch(baseUrl, `/api/jobs/${job1Id}/status`, {
      method: 'PATCH',
      jar: emp1Jar,
      body: { status: 'active' },
    })
    assert.equal(activeRes.status, 200)
  })

  it('supports category, location, payment filtering, sorting, geospatial nearby, and pagination', async () => {
    const foodCat = categories.find(c => c.slug === 'food-and-hospitality')

    // Category filter
    const catFilter = await apiFetch(baseUrl, `/api/jobs/category/${foodCat.id}?q=${RUN_ID}`)
    assert.equal(catFilter.status, 200)
    assert.equal(catFilter.json.data.jobs.length, 1)
    assert.equal(catFilter.json.data.jobs[0].id, job1Id)

    // Location & payment range filter
    const payFilter = await apiFetch(
      baseUrl,
      `/api/jobs?q=${RUN_ID}&location=Andheri&minPay=1200&maxPay=1600`
    )
    assert.equal(payFilter.status, 200)
    assert.equal(payFilter.json.data.jobs.length, 1)
    assert.equal(payFilter.json.data.jobs[0].id, job2Id)

    // Sorting by payment descending
    const sortRes = await apiFetch(baseUrl, `/api/jobs?q=${RUN_ID}&sort=payment_desc`)
    assert.equal(sortRes.status, 200)
    assert.equal(sortRes.json.data.jobs[0].id, job2Id)

    // Pagination metadata
    const page1 = await apiFetch(baseUrl, `/api/jobs?q=${RUN_ID}&limit=1&page=1`)
    assert.equal(page1.status, 200)
    assert.equal(page1.json.data.jobs.length, 1)
    assert.equal(page1.json.data.pagination.total, 2)
    assert.equal(page1.json.data.pagination.totalPages, 2)
    assert.equal(page1.json.data.pagination.hasNextPage, true)

    // Geospatial nearby search near Bandra (19.0596, 72.8295)
    const nearby = await apiFetch(
      baseUrl,
      `/api/jobs/nearby?lat=19.0596&lng=72.8295&distanceKm=3&q=${RUN_ID}`
    )
    assert.equal(nearby.status, 200)
    assert.equal(nearby.json.data.jobs.length, 1)
    assert.equal(nearby.json.data.jobs[0].id, job1Id)
    assert.equal(typeof nearby.json.data.jobs[0].distanceKm, 'number')

    // Featured & Recent
    const featured = await apiFetch(baseUrl, `/api/jobs/featured?q=${RUN_ID}`)
    assert.equal(featured.status, 200)
    assert.equal(featured.json.data.jobs.length, 1)
    assert.equal(featured.json.data.jobs[0].id, job1Id)
  })

  it('hides draft, expired, and soft-deleted jobs from public views while keeping employer my-jobs access', async () => {
    // Public cannot view draft job
    const pubDraft = await apiFetch(baseUrl, `/api/jobs/${draftJobId}`)
    assert.equal(pubDraft.status, 404)

    // Owner employer can view their draft job in my-jobs and by ID
    const empDraft = await apiFetch(baseUrl, `/api/jobs/${draftJobId}`, { jar: emp1Jar })
    assert.equal(empDraft.status, 200)
    const myJobs = await apiFetch(baseUrl, '/api/jobs/employer/my-jobs', { jar: emp1Jar })
    assert.equal(myJobs.status, 200)
    assert.ok(myJobs.json.data.jobs.some(j => j.id === draftJobId))

    // Expired job hidden from public
    await Job.updateOne(
      { _id: draftJobId },
      { $set: { status: 'active', applicationDeadline: new Date(Date.now() - 86400000) } }
    )
    const expiredSearch = await apiFetch(baseUrl, `/api/jobs?q=${RUN_ID}`)
    assert.ok(!expiredSearch.json.data.jobs.some(j => j.id === draftJobId))

    // Invalid job ID returns 400
    const badId = await apiFetch(baseUrl, '/api/jobs/not-a-valid-id')
    assert.equal(badId.status, 400)

    // Soft delete draftJobId by emp1
    const delRes = await apiFetch(baseUrl, `/api/jobs/${draftJobId}`, {
      method: 'DELETE',
      jar: emp1Jar,
    })
    assert.equal(delRes.status, 200)
    const afterDel = await apiFetch(baseUrl, `/api/jobs/${draftJobId}`, { jar: emp1Jar })
    assert.equal(afterDel.status, 404)
  })

  it('allows workers to bookmark and unbookmark jobs, prevents duplicates, and blocks employers', async () => {
    // Employer cannot bookmark
    const empBookmark = await apiFetch(baseUrl, `/api/jobs/${job1Id}/bookmark`, {
      method: 'POST',
      jar: emp1Jar,
    })
    assert.equal(empBookmark.status, 403)

    // Worker bookmarks job1
    const bmRes = await apiFetch(baseUrl, `/api/jobs/${job1Id}/bookmark`, {
      method: 'POST',
      jar: workerJar,
    })
    assert.equal(bmRes.status, 201)

    // Duplicate bookmark prevented
    const dupBm = await apiFetch(baseUrl, `/api/jobs/${job1Id}/bookmark`, {
      method: 'POST',
      jar: workerJar,
    })
    assert.equal(dupBm.status, 409)

    // List worker bookmarks
    const listBm = await apiFetch(baseUrl, '/api/workers/me/bookmarks', { jar: workerJar })
    assert.equal(listBm.status, 200)
    assert.equal(listBm.json.data.bookmarks.length, 1)
    assert.equal(listBm.json.data.bookmarks[0].job.id, job1Id)

    // Remove bookmark
    const delBm = await apiFetch(baseUrl, `/api/jobs/${job1Id}/bookmark`, {
      method: 'DELETE',
      jar: workerJar,
    })
    assert.equal(delBm.status, 200)
  })
})

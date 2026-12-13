import mongoose from 'mongoose'
import { MATCHING_WEIGHTS } from '../constants/governance.js'
import HTTP_STATUS from '../constants/httpStatus.js'
import { ROLES } from '../constants/roles.js'
import Job from '../models/job.model.js'
import WorkerProfile from '../models/workerProfile.model.js'
import ApiError from '../utils/ApiError.js'
import { buildPublicVisibilityFilter } from './job.service.js'

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = deg => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10
}

function validateCoordinatesAndRadius({ lat, lng, radius }) {
  const parsedRadius = radius !== undefined && radius !== '' ? Number(radius) : 25
  if (!Number.isFinite(parsedRadius) || parsedRadius < 1 || parsedRadius > 200) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Radius must be between 1 and 200 km')
  }

  const hasLat = lat !== undefined && lat !== ''
  const hasLng = lng !== undefined && lng !== ''
  if (hasLat !== hasLng) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Both lat and lng are required for coordinate search')
  }

  if (hasLat && hasLng) {
    const nLat = Number(lat)
    const nLng = Number(lng)
    if (!Number.isFinite(nLat) || nLat < -90 || nLat > 90 || !Number.isFinite(nLng) || nLng < -180 || nLng > 180) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid latitude or longitude')
    }
    return { coords: { latitude: nLat, longitude: nLng }, radiusKm: parsedRadius }
  }

  return { coords: null, radiusKm: parsedRadius }
}

export function satisfiesMandatoryRequirements(workerProfile, job) {
  const qualReq = job.qualificationRequirements || {}
  if (qualReq.licenceRequired && !(workerProfile?.qualifications?.length > 0)) {
    return { ok: false, reason: 'Missing mandatory licence/qualification' }
  }

  if (Array.isArray(qualReq.certifications) && qualReq.certifications.length > 0) {
    const workerCerts = new Set([
      ...(workerProfile?.certifications || []).map(c => String(c.name).toLowerCase()),
      ...(workerProfile?.qualifications || []).map(q => String(q.title).toLowerCase()),
    ])
    const missing = qualReq.certifications.filter(c => !workerCerts.has(String(c).toLowerCase()))
    if (missing.length > 0) {
      return { ok: false, reason: `Missing required certification(s): ${missing.join(', ')}` }
    }
  }

  return { ok: true }
}

export function computeMatchScore(workerProfile, job, overrideCoords = null) {
  const reasons = []

  // 1. Availability (30%)
  let availabilityScore = 0
  const isAvailableNow = workerProfile?.availability?.isAvailableNow ?? true
  const workerShifts = workerProfile?.availability?.shiftPreferences || []
  const jobShift = job.workSchedule?.shiftType || 'Flexible shift'

  if (!isAvailableNow) {
    availabilityScore = 0
    reasons.push('Worker is currently marked unavailable')
  } else if (
    jobShift === 'Flexible shift' ||
    workerShifts.includes('Flexible shift') ||
    workerShifts.includes(jobShift)
  ) {
    availabilityScore = MATCHING_WEIGHTS.AVAILABILITY
    reasons.push(`Shift availability matches (${jobShift})`)
  } else {
    availabilityScore = Math.round(MATCHING_WEIGHTS.AVAILABILITY * 0.6)
    reasons.push('Available for work with different shift preference')
  }

  // 2. Distance (25%)
  let distanceScore = 0
  let distanceKm = null
  const workerLocCoords =
    overrideCoords ||
    (workerProfile?.preferredLocations?.[0]?.coordinates?.coordinates?.length === 2
      ? {
          longitude: workerProfile.preferredLocations[0].coordinates.coordinates[0],
          latitude: workerProfile.preferredLocations[0].coordinates.coordinates[1],
        }
      : null)

  const jobCoords =
    job.coordinates?.coordinates?.length === 2
      ? { longitude: job.coordinates.coordinates[0], latitude: job.coordinates.coordinates[1] }
      : null

  const maxTravel = workerProfile?.maximumTravelDistance || 25

  if (workerLocCoords && jobCoords) {
    distanceKm = haversineKm(
      workerLocCoords.latitude,
      workerLocCoords.longitude,
      jobCoords.latitude,
      jobCoords.longitude
    )
    if (distanceKm <= maxTravel) {
      distanceScore = Math.max(
        5,
        Math.round(MATCHING_WEIGHTS.DISTANCE * (1 - distanceKm / (maxTravel * 1.25)))
      )
      reasons.push(`Within travel radius (${distanceKm} km)`)
    } else if (distanceKm <= maxTravel * 2) {
      distanceScore = 8
      reasons.push(`Slightly outside preferred radius (${distanceKm} km)`)
    } else {
      distanceScore = 0
      reasons.push(`Far from preferred location (${distanceKm} km)`)
    }
  } else {
    const jobCity = (job.location?.city || job.location?.label || '').toLowerCase()
    const workerCityMatch = (workerProfile?.preferredLocations || []).some(loc =>
      jobCity && String(loc.label || '').toLowerCase().includes(jobCity)
    )
    distanceScore = workerCityMatch ? 20 : 12
    reasons.push(workerCityMatch ? 'Preferred city matches job location' : 'Approximate location match')
  }

  // 3. Skills (25%)
  let skillsScore = 0
  const reqSkills = (job.requiredSkills || []).map(s => String(s).toLowerCase())
  const workerSkills = (workerProfile?.skills || []).map(s => String(s.name).toLowerCase())

  if (reqSkills.length === 0) {
    skillsScore = MATCHING_WEIGHTS.SKILLS
    reasons.push('No mandatory skills specified')
  } else {
    const matched = reqSkills.filter(rs => workerSkills.includes(rs))
    skillsScore = Math.round((matched.length / reqSkills.length) * MATCHING_WEIGHTS.SKILLS)
    reasons.push(`Matched ${matched.length} of ${reqSkills.length} required skills`)
  }

  // 4. Pay Preference (10%)
  let payScore = 0
  const expectedAmount = workerProfile?.expectedPay?.amount
  if (expectedAmount == null) {
    payScore = 7
  } else if (job.paymentAmount >= expectedAmount) {
    payScore = MATCHING_WEIGHTS.PAY
    reasons.push('Meets or exceeds expected pay')
  } else if (job.paymentAmount >= expectedAmount * 0.8) {
    payScore = 6
  } else {
    payScore = 2
  }

  // 5. Experience (10%)
  let experienceScore = 0
  const jobLevel = job.experienceRequirements?.level || 'any'
  const minYears = job.experienceRequirements?.minYears || 0
  const maxSkillYears = Math.max(0, ...(workerProfile?.skills || []).map(s => s.yearsOfExperience || 0))
  const workerYears = Math.max(maxSkillYears, (workerProfile?.experience || []).length)

  if (jobLevel === 'any' || jobLevel === 'entry' || workerYears >= minYears) {
    experienceScore = MATCHING_WEIGHTS.EXPERIENCE
    reasons.push('Experience level compatible')
  } else if (workerYears > 0) {
    experienceScore = 5
  } else {
    experienceScore = 2
  }

  const totalScore = availabilityScore + distanceScore + skillsScore + payScore + experienceScore

  return {
    matchScore: Math.min(100, Math.max(0, totalScore)),
    distanceKm,
    matchBreakdown: {
      availability: availabilityScore,
      distance: distanceScore,
      skills: skillsScore,
      payPreference: payScore,
      experience: experienceScore,
      explanation: reasons,
    },
  }
}

export async function getMatchedJobsForWorker(workerId, query = {}) {
  const { coords, radiusKm } = validateCoordinatesAndRadius({
    lat: query.lat,
    lng: query.lng,
    radius: query.radius || query.distanceKm,
  })
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20))

  const workerProfile = await WorkerProfile.findOne({ user: workerId }).lean()
  const activeJobs = await Job.find(buildPublicVisibilityFilter())
    .populate('category', 'name slug')
    .populate('employerProfile', 'employerName employerType verificationStatus logo')

  const scored = []
  for (const job of activeJobs) {
    const check = satisfiesMandatoryRequirements(workerProfile, job)
    if (!check.ok) continue

    const match = computeMatchScore(workerProfile, job, coords)
    if (coords && match.distanceKm !== null && match.distanceKm > radiusKm) {
      continue
    }

    scored.push({
      job: job.toSafeObject(match.distanceKm),
      matchScore: match.matchScore,
      matchBreakdown: match.matchBreakdown,
    })
  }

  scored.sort((a, b) => b.matchScore - a.matchScore)
  return { recommendations: scored.slice(0, limit) }
}

export async function getMatchedWorkersForEmployerJob(employerId, jobId, query = {}) {
  if (!jobId || !mongoose.Types.ObjectId.isValid(jobId)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'A valid jobId query parameter is required')
  }

  const job = await Job.findById(jobId)
  if (!job || job.isDeleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Job not found')
  }
  if (String(job.employer) !== String(employerId)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You can only view worker matches for your own jobs')
  }

  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20))
  const workerProfiles = await WorkerProfile.find({}).populate('user', 'fullName')

  const scored = []
  for (const profile of workerProfiles) {
    const check = satisfiesMandatoryRequirements(profile, job)
    if (!check.ok) continue

    const match = computeMatchScore(profile, job)
    // Privacy: expose only public profile fields + approximate distance, never home address or private docs
    scored.push({
      worker: profile.toPublicObject(),
      distanceKm: match.distanceKm,
      matchScore: match.matchScore,
      matchBreakdown: match.matchBreakdown,
    })
  }

  scored.sort((a, b) => b.matchScore - a.matchScore)
  return { jobId: String(job._id), recommendations: scored.slice(0, limit) }
}

export async function getUnifiedRecommendations(user, query = {}) {
  const effectiveRole = user.activeRole || user.roles?.[0]
  if (effectiveRole === ROLES.EMPLOYER && user.roles.includes(ROLES.EMPLOYER)) {
    let targetJobId = query.jobId
    if (!targetJobId) {
      const latestJob = await Job.findOne({
        employer: user._id,
        isDeleted: false,
        status: 'active',
      }).sort({ createdAt: -1 })
      if (!latestJob) {
        return { role: ROLES.EMPLOYER, recommendations: [] }
      }
      targetJobId = String(latestJob._id)
    }
    const result = await getMatchedWorkersForEmployerJob(user._id, targetJobId, query)
    return { role: ROLES.EMPLOYER, ...result }
  }

  const result = await getMatchedJobsForWorker(user._id, query)
  return { role: ROLES.WORKER, ...result }
}

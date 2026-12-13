import { connectDB, disconnectDB } from '../config/db.js'
import { ensureDefaultCategories } from '../services/category.service.js'
import { hashPassword } from '../utils/security.js'
import User from '../models/user.model.js'
import WorkerProfile from '../models/workerProfile.model.js'
import EmployerProfile from '../models/employerProfile.model.js'
import JobCategory from '../models/jobCategory.model.js'
import Job from '../models/job.model.js'
import JobApplication from '../models/jobApplication.model.js'
import Engagement from '../models/engagement.model.js'
import Shift from '../models/shift.model.js'
import PaymentRecord from '../models/paymentRecord.model.js'
import Conversation from '../models/conversation.model.js'
import Message from '../models/message.model.js'
import Notification from '../models/notification.model.js'

async function upsertUser({ fullName, email, phone, roles, activeRole, passwordHash }) {
  let user = await User.findOne({ email })
  if (!user) {
    user = await User.create({
      fullName,
      email,
      phone,
      passwordHash,
      roles,
      activeRole,
      accountStatus: 'active',
      emailVerified: true,
      phoneVerified: true,
    })
  }
  return user
}

async function seed() {
  await connectDB()
  await ensureDefaultCategories()

  const passwordHash = await hashPassword('Password123')

  const workerUser = await upsertUser({
    fullName: 'Aarav Sharma',
    email: 'worker@shiftmatch.demo',
    phone: '+919820011223',
    roles: ['worker'],
    activeRole: 'worker',
    passwordHash,
  })

  const employerUser = await upsertUser({
    fullName: 'The Daily Table',
    email: 'employer@shiftmatch.demo',
    phone: '+919820044556',
    roles: ['employer'],
    activeRole: 'employer',
    passwordHash,
  })

  await upsertUser({
    fullName: 'Riya Patel',
    email: 'both@shiftmatch.demo',
    phone: '+919820077889',
    roles: ['worker', 'employer'],
    activeRole: 'worker',
    passwordHash,
  })

  await upsertUser({
    fullName: 'ShiftMatch Admin',
    email: 'admin@shiftmatch.demo',
    phone: '+919820099000',
    roles: ['admin'],
    activeRole: 'admin',
    passwordHash,
  })

  // Worker profile
  await WorkerProfile.findOneAndUpdate(
    { user: workerUser._id },
    {
      $setOnInsert: {
        user: workerUser._id,
        headline: 'Hospitality & Delivery Specialist',
        description: '3+ years of experience in cafe service, counter operations, and local delivery.',
        skills: [
          { name: 'Customer Service', level: 'expert', yearsOfExperience: 3 },
          { name: 'POS Billing', level: 'experienced', yearsOfExperience: 2 },
          { name: 'Two-Wheeler Delivery', level: 'expert', yearsOfExperience: 3 },
        ],
        languages: ['English', 'Hindi', 'Marathi'],
        preferredCategories: ['Food and Hospitality', 'Delivery and Logistics', 'Retail and Sales'],
        preferredEmploymentTypes: ['Shift-based', 'Part-time', 'Full-time'],
        expectedPay: { amount: 800, basis: 'day', currency: 'INR' },
        preferredLocations: [{ label: 'Bandra, Mumbai' }],
        maximumTravelDistance: 25,
        qualifications: [
          {
            category: 'driving_licence',
            title: 'LMV & Two-Wheeler Driving Licence',
            issuingAuthority: 'RTO Mumbai',
          },
        ],
      },
    },
    { upsert: true, new: true }
  )

  // Employer profile
  const employerProfile = await EmployerProfile.findOneAndUpdate(
    { user: employerUser._id },
    {
      $setOnInsert: {
        user: employerUser._id,
        employerType: 'restaurant',
        employerName: 'The Daily Table',
        description: 'Neighborhood cafe & kitchen in Bandra West serving fresh meals all day.',
        businessCategory: 'Food and Hospitality',
        address: { line1: '14 Chapel Road, Bandra West', city: 'Mumbai', state: 'Maharashtra', country: 'India' },
        location: { type: 'Point', coordinates: [72.8295, 19.0596], label: 'Bandra West, Mumbai' },
        verificationStatus: 'business_evidence_reviewed',
      },
    },
    { upsert: true, new: true }
  )

  const categories = await JobCategory.find({ status: 'active' }).lean()
  const bySlug = Object.fromEntries(categories.map(c => [c.slug, c]))

  const existingJobsCount = await Job.countDocuments({ employer: employerUser._id, isDeleted: false })
  let primaryJob = await Job.findOne({ employer: employerUser._id, isDeleted: false })

  if (existingJobsCount === 0) {
    const sampleJobs = [
      {
        title: 'Cafe Barista & Counter Associate',
        description: 'Prepare specialty coffee, assist dine-in guests, and manage POS counter during morning shifts.',
        category: bySlug['food-and-hospitality']?._id,
        employmentType: 'Shift-based',
        requiredSkills: ['Customer Service', 'POS Billing'],
        openings: 3,
        paymentAmount: 900,
        paymentType: 'day',
        location: { city: 'Mumbai', state: 'Maharashtra', label: 'Bandra West, Mumbai' },
        coordinates: { type: 'Point', coordinates: [72.8295, 19.0596] },
        workSchedule: { shiftType: 'Morning shift', hoursPerDay: 8 },
        isFeatured: true,
      },
      {
        title: 'Local Express Delivery Partner',
        description: 'Deliver food and grocery parcels within a 5 km radius of Andheri and Bandra.',
        category: bySlug['delivery-and-logistics']?._id,
        employmentType: 'Daily wage',
        requiredSkills: ['Two-Wheeler Delivery', 'Navigation'],
        openings: 5,
        paymentAmount: 1200,
        paymentType: 'day',
        location: { city: 'Mumbai', state: 'Maharashtra', label: 'Andheri West, Mumbai' },
        coordinates: { type: 'Point', coordinates: [72.8362, 19.1364] },
        workSchedule: { shiftType: 'Flexible shift', hoursPerDay: 8 },
        isFeatured: true,
      },
      {
        title: 'Weekend Retail Floor Associate',
        description: 'Assist shoppers, restock shelves, and handle checkout during weekend peak hours.',
        category: bySlug['retail-and-sales']?._id,
        employmentType: 'Weekend',
        requiredSkills: ['Customer Service', 'Inventory'],
        openings: 2,
        paymentAmount: 850,
        paymentType: 'day',
        location: { city: 'Mumbai', state: 'Maharashtra', label: 'Lower Parel, Mumbai' },
        coordinates: { type: 'Point', coordinates: [72.8304, 18.9977] },
        workSchedule: { shiftType: 'Day shift', hoursPerDay: 8 },
      },
      {
        title: 'Certified Electrician (Maintenance)',
        description: 'Handle commercial wiring inspections, lighting maintenance, and panel checks.',
        category: bySlug['home-services']?._id,
        employmentType: 'Contract',
        requiredSkills: ['Electrical Wiring', 'Troubleshooting'],
        openings: 2,
        paymentAmount: 1500,
        paymentType: 'day',
        location: { city: 'Mumbai', state: 'Maharashtra', label: 'Powai, Mumbai' },
        coordinates: { type: 'Point', coordinates: [72.9051, 19.1176] },
        workSchedule: { shiftType: 'Day shift', hoursPerDay: 8 },
      },
      {
        title: 'Commercial Housekeeping Associate',
        description: 'Maintain cleanliness and hygiene across dining and kitchen prep areas.',
        category: bySlug['cleaning-and-housekeeping']?._id,
        employmentType: 'Part-time',
        requiredSkills: ['Sanitation', 'Housekeeping'],
        openings: 4,
        paymentAmount: 700,
        paymentType: 'day',
        location: { city: 'Mumbai', state: 'Maharashtra', label: 'Dadar, Mumbai' },
        coordinates: { type: 'Point', coordinates: [72.8432, 19.0178] },
        workSchedule: { shiftType: 'Evening shift', hoursPerDay: 6 },
      },
      {
        title: 'Event Security Guard',
        description: 'Manage guest entry, badge checks, and venue safety for weekend events.',
        category: bySlug['security']?._id,
        employmentType: 'Temporary',
        requiredSkills: ['Access Control', 'Crowd Management'],
        openings: 3,
        paymentAmount: 1100,
        paymentType: 'day',
        location: { city: 'Mumbai', state: 'Maharashtra', label: 'BKC, Mumbai' },
        coordinates: { type: 'Point', coordinates: [72.8656, 19.0653] },
        workSchedule: { shiftType: 'Evening shift', hoursPerDay: 8 },
      },
    ]

    const createdJobs = []
    for (const item of sampleJobs) {
      if (!item.category) continue
      const job = await Job.create({
        ...item,
        employer: employerUser._id,
        employerProfile: employerProfile._id,
        status: 'active',
        moderationStatus: 'approved',
      })
      createdJobs.push(job)
    }
    primaryJob = createdJobs[0]
  }

  if (primaryJob) {
    let app = await JobApplication.findOne({ job: primaryJob._id, worker: workerUser._id })
    if (!app) {
      app = await JobApplication.create({
        job: primaryJob._id,
        worker: workerUser._id,
        employer: employerUser._id,
        applicationMessage: 'I have 3 years of cafe and POS experience and live nearby in Bandra.',
        relevantSkills: ['Customer Service', 'POS Billing'],
        status: 'accepted',
        statusHistory: [
          { fromStatus: null, toStatus: 'pending', changedBy: workerUser._id, note: 'Applied' },
          { fromStatus: 'pending', toStatus: 'accepted', changedBy: employerUser._id, note: 'Hired' },
        ],
      })
    }

    let engagement = await Engagement.findOne({ application: app._id })
    if (!engagement) {
      engagement = await Engagement.create({
        job: primaryJob._id,
        application: app._id,
        worker: workerUser._id,
        employer: employerUser._id,
        agreedPayment: { amount: 900, paymentType: 'day', currency: 'INR' },
        status: 'active',
      })
    }

    const shiftCount = await Shift.countDocuments({ engagement: engagement._id })
    if (shiftCount === 0) {
      await Shift.create({
        engagement: engagement._id,
        worker: workerUser._id,
        employer: employerUser._id,
        shiftDate: new Date(Date.now() + 86400000),
        startTime: '09:00',
        endTime: '17:00',
        breakDuration: 30,
        expectedHours: 7.5,
        status: 'scheduled',
        notes: 'Morning cafe shift',
      })
    }

    const payCount = await PaymentRecord.countDocuments({ engagement: engagement._id })
    if (payCount === 0) {
      await PaymentRecord.create({
        engagement: engagement._id,
        worker: workerUser._id,
        employer: employerUser._id,
        amount: 900,
        currency: 'INR',
        paymentType: 'day',
        paymentMethod: 'upi',
        status: 'paid',
        paymentDate: new Date(),
        referenceNumber: 'UPI-SM-1001',
        notes: 'First shift payout recorded',
        statusHistory: [
          { fromStatus: null, toStatus: 'paid', changedBy: employerUser._id, note: 'Settled via UPI' },
        ],
      })
    }

    let conv = await Conversation.findOne({
      participants: { $all: [workerUser._id, employerUser._id] },
    })
    if (!conv) {
      conv = await Conversation.create({
        participants: [workerUser._id, employerUser._id],
        relatedJob: primaryJob._id,
        relatedEngagement: engagement._id,
        lastMessage: {
          content: 'Looking forward to seeing you for the 9:00 AM shift!',
          sender: employerUser._id,
          sentAt: new Date(),
        },
        lastActivity: new Date(),
      })
      await Message.create([
        {
          conversation: conv._id,
          sender: workerUser._id,
          content: 'Hello! Thank you for accepting my application.',
          readBy: [workerUser._id, employerUser._id],
        },
        {
          conversation: conv._id,
          sender: employerUser._id,
          content: 'Looking forward to seeing you for the 9:00 AM shift!',
          readBy: [employerUser._id],
        },
      ])
    }

    await Notification.updateOne(
      { user: workerUser._id, dedupeKey: `seed-welcome-${workerUser._id}` },
      {
        $setOnInsert: {
          user: workerUser._id,
          type: 'application_accepted',
          title: 'Application accepted',
          message: `You were hired for ${primaryJob.title} at The Daily Table.`,
          relatedResource: { resourceType: 'JobApplication', resourceId: String(app._id) },
          dedupeKey: `seed-welcome-${workerUser._id}`,
        },
      },
      { upsert: true }
    )
  }

  console.info('Sample data seeded successfully!')
  console.info('Demo login accounts (password: Password123):')
  console.info(' - Worker:   worker@shiftmatch.demo')
  console.info(' - Employer: employer@shiftmatch.demo')
  console.info(' - Both:     both@shiftmatch.demo')
  console.info(' - Admin:    admin@shiftmatch.demo')

  await disconnectDB()
}

seed().catch(async err => {
  console.error('Seed failed:', err)
  await disconnectDB()
  process.exit(1)
})

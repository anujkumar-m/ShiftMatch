import { api } from './api'

const unwrap = res => res.data?.data || res.data || {}

export async function fetchWorkspaceOverview(role) {
  if (role === 'worker') {
    const [apps, shifts, payments] = await Promise.all([
      api.get('/api/workers/me/applications').then(unwrap).catch(() => ({ applications: [] })),
      api.get('/api/workers/me/shifts').then(unwrap).catch(() => ({ shifts: [] })),
      api.get('/api/workers/me/payments').then(unwrap).catch(() => ({ payments: [] })),
    ])
    const appList = apps.applications || []
    const shiftList = shifts.shifts || []
    const payList = payments.payments || []
    const shortlisted = appList.filter(a => a.status === 'shortlisted').length
    const upcomingShifts = shiftList.filter(s => s.status === 'scheduled').length
    const pendingTotal = payList
      .filter(p => p.status === 'pending')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0)

    return {
      metrics: [
        ['Applications', String(appList.length), 'Submitted applications'],
        ['Shortlisted', String(shortlisted), 'Employers interested'],
        ['Upcoming shifts', String(upcomingShifts), 'Scheduled shifts'],
        ['Pending payments', `₹${pendingTotal}`, 'Awaiting payment'],
      ],
      activity: appList.slice(0, 5).map(a => [
        a.job?.title || 'Job application',
        a.job?.location?.label || 'ShiftMatch',
        a.status,
        a.appliedAt ? new Date(a.appliedAt).toLocaleDateString() : '',
      ]),
    }
  }

  if (role === 'employer') {
    const [jobs, apps, interviews] = await Promise.all([
      api.get('/api/jobs/employer/my-jobs').then(unwrap).catch(() => ({ jobs: [] })),
      api.get('/api/employers/me/applications').then(unwrap).catch(() => ({ applications: [] })),
      api.get('/api/employers/me/interviews').then(unwrap).catch(() => ({ interviews: [] })),
    ])
    const jobList = jobs.jobs || []
    const appList = apps.applications || []
    const intList = interviews.interviews || []
    const activeJobs = jobList.filter(j => j.status === 'active').length
    const scheduledInterviews = intList.filter(i => i.status === 'scheduled').length

    return {
      metrics: [
        ['Jobs posted', String(jobList.length), 'Across all listings'],
        ['Active jobs', String(activeJobs), 'Currently accepting'],
        ['Applicants', String(appList.length), 'Across your jobs'],
        ['Upcoming interviews', String(scheduledInterviews), 'Scheduled'],
      ],
      activity: jobList.slice(0, 5).map(j => [
        j.title,
        j.location?.label || j.employmentType,
        j.status,
        j.createdAt ? new Date(j.createdAt).toLocaleDateString() : '',
      ]),
    }
  }

  const { analytics = {} } = await api.get('/api/admin/analytics').then(unwrap).catch(() => ({}))
  return {
    metrics: [
      ['Total users', String(analytics.totalUsers ?? 0), 'Workers and employers'],
      ['Active jobs', String(analytics.activeJobs ?? 0), 'Across all categories'],
      ['Applications', String(analytics.applications ?? 0), 'On the marketplace'],
      ['Pending reviews', String(analytics.pendingVerifications ?? 0), 'Verification requests'],
    ],
    activity: [
      ['Open reports', 'Moderation queue', String(analytics.reports ?? 0), 'Active'],
      ['Open disputes', 'Engagement resolution', String(analytics.disputes ?? 0), 'Active'],
      ['Engagements', 'Confirmed hires', String(analytics.engagements ?? 0), 'Total'],
    ],
  }
}

export async function fetchSectionTable(role, section) {
  if (role === 'worker') {
    if (section === 'My Applications') {
      const { applications = [] } = await api.get('/api/workers/me/applications').then(unwrap)
      return {
        columns: ['Opportunity', 'Location', 'Applied', 'Status'],
        rows: applications.map(a => [
          a.job?.title || a.id,
          a.job?.location?.label || '—',
          a.appliedAt ? new Date(a.appliedAt).toLocaleDateString() : '—',
          a.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Upcoming Shifts') {
      const { shifts = [] } = await api.get('/api/workers/me/shifts').then(unwrap)
      return {
        columns: ['Date', 'Time', 'Hours', 'Status'],
        rows: shifts.map(s => [
          s.shiftDate ? new Date(s.shiftDate).toLocaleDateString() : '—',
          `${s.startTime} – ${s.endTime}`,
          String(s.expectedHours),
          s.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Attendance') {
      const { attendance = [] } = await api.get('/api/workers/me/attendance').then(unwrap)
      return {
        columns: ['Check-in', 'Check-out', 'Recorded Hours', 'Status'],
        rows: attendance.map(a => [
          a.checkInTime ? new Date(a.checkInTime).toLocaleString() : '—',
          a.checkOutTime ? new Date(a.checkOutTime).toLocaleString() : '—',
          String(a.recordedHours ?? 0),
          a.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Earnings') {
      const { payments = [] } = await api.get('/api/workers/me/payments').then(unwrap)
      return {
        columns: ['Amount', 'Method', 'Reference', 'Status'],
        rows: payments.map(p => [
          `${p.currency || 'INR'} ${p.amount}`,
          p.paymentMethod,
          p.referenceNumber || '—',
          p.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Reviews') {
      const { reviews = [] } = await api.get('/api/workers/me/reviews').then(unwrap)
      return {
        columns: ['From', 'Rating', 'Comment', 'Status'],
        rows: reviews.map(r => [
          r.reviewer?.fullName || 'Employer',
          `${r.rating} / 5`,
          r.comment || '—',
          r.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Notifications') {
      const { notifications = [] } = await api.get('/api/notifications').then(unwrap)
      return {
        columns: ['Title', 'Message', 'Date', 'Status'],
        rows: notifications.map(n => [
          n.title,
          n.message,
          n.createdAt ? new Date(n.createdAt).toLocaleDateString() : '—',
          n.isRead ? 'Read' : 'Unread',
        ]),
        actions: ['View'],
      }
    }
  }

  if (role === 'employer') {
    if (section === 'Manage Jobs') {
      const { jobs = [] } = await api.get('/api/jobs/employer/my-jobs').then(unwrap)
      return {
        columns: ['Job title', 'Category', 'Openings', 'Pay', 'Status'],
        rows: jobs.map(j => [
          j.title,
          j.category?.name || '—',
          String(j.openings),
          `${j.currency || 'INR'} ${j.paymentAmount} / ${j.paymentType}`,
          j.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Applicants' || section === 'Shortlisted Candidates') {
      const { applications = [] } = await api.get('/api/employers/me/applications').then(unwrap)
      const list =
        section === 'Shortlisted Candidates'
          ? applications.filter(a => ['shortlisted', 'interview_scheduled', 'accepted'].includes(a.status))
          : applications
      return {
        columns: ['Candidate', 'Opportunity', 'Applied', 'Status'],
        rows: list.map(a => [
          a.worker?.fullName || a.worker?.email || 'Worker',
          a.job?.title || '—',
          a.appliedAt ? new Date(a.appliedAt).toLocaleDateString() : '—',
          a.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Interviews') {
      const { interviews = [] } = await api.get('/api/employers/me/interviews').then(unwrap)
      return {
        columns: ['Candidate', 'Opportunity', 'Scheduled', 'Mode', 'Status'],
        rows: interviews.map(i => [
          i.worker?.fullName || 'Worker',
          i.job?.title || '—',
          i.scheduledAt ? new Date(i.scheduledAt).toLocaleString() : '—',
          i.mode,
          i.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Shift Management') {
      const { shifts = [] } = await api.get('/api/employers/me/shifts').then(unwrap)
      return {
        columns: ['Date', 'Time', 'Hours', 'Status'],
        rows: shifts.map(s => [
          s.shiftDate ? new Date(s.shiftDate).toLocaleDateString() : '—',
          `${s.startTime} – ${s.endTime}`,
          String(s.expectedHours),
          s.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Attendance') {
      const { attendance = [] } = await api.get('/api/employers/me/attendance').then(unwrap)
      return {
        columns: ['Check-in', 'Check-out', 'Hours', 'Status'],
        rows: attendance.map(a => [
          a.checkInTime ? new Date(a.checkInTime).toLocaleString() : '—',
          a.checkOutTime ? new Date(a.checkOutTime).toLocaleString() : '—',
          String(a.recordedHours ?? 0),
          a.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Payment Records') {
      const { payments = [] } = await api.get('/api/employers/me/payments').then(unwrap)
      return {
        columns: ['Amount', 'Method', 'Reference', 'Status'],
        rows: payments.map(p => [
          `${p.currency || 'INR'} ${p.amount}`,
          p.paymentMethod,
          p.referenceNumber || '—',
          p.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Notifications') {
      const { notifications = [] } = await api.get('/api/notifications').then(unwrap)
      return {
        columns: ['Title', 'Message', 'Date', 'Status'],
        rows: notifications.map(n => [
          n.title,
          n.message,
          n.createdAt ? new Date(n.createdAt).toLocaleDateString() : '—',
          n.isRead ? 'Read' : 'Unread',
        ]),
        actions: ['View'],
      }
    }
  }

  if (role === 'admin') {
    if (section === 'User Management') {
      const { users = [] } = await api.get('/api/admin/users').then(unwrap)
      return {
        columns: ['Name', 'Email', 'Roles', 'Status'],
        rows: users.map(u => [u.fullName, u.email, (u.roles || []).join(', '), u.accountStatus]),
        actions: ['View'],
      }
    }
    if (section === 'Employer Management') {
      const { employers = [] } = await api.get('/api/admin/employers').then(unwrap)
      return {
        columns: ['Employer', 'Type', 'Category', 'Verification'],
        rows: employers.map(e => [
          e.employerName,
          e.employerType,
          e.businessCategory || '—',
          e.verificationStatus,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Verification Requests') {
      const { verifications = [] } = await api.get('/api/admin/verifications').then(unwrap)
      return {
        columns: ['Type', 'Submitted', 'Status'],
        rows: verifications.map(v => [
          v.verificationType,
          v.submittedAt ? new Date(v.submittedAt).toLocaleDateString() : '—',
          v.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Job Management') {
      const { jobs = [] } = await api.get('/api/admin/jobs').then(unwrap)
      return {
        columns: ['Title', 'Employer', 'Moderation', 'Status'],
        rows: jobs.map(j => [
          j.title,
          j.employerProfile?.employerName || '—',
          j.moderationStatus,
          j.status,
        ]),
        actions: ['View'],
      }
    }
    if (section === 'Category Management') {
      const { categories = [] } = await api.get('/api/categories').then(unwrap)
      return {
        columns: ['Category', 'Slug', 'Status'],
        rows: categories.map(c => [c.name, c.slug, c.status]),
        actions: ['View'],
      }
    }
    if (section === 'Reports') {
      const { reports = [] } = await api.get('/api/admin/reports').then(unwrap)
      return {
        columns: ['Target', 'Reason', 'Status'],
        rows: reports.map(r => [`${r.targetType}:${r.targetId}`, r.reason, r.status]),
        actions: ['View'],
      }
    }
    if (section === 'Disputes') {
      const { disputes = [] } = await api.get('/api/admin/disputes').then(unwrap)
      return {
        columns: ['Engagement', 'Reason', 'Status'],
        rows: disputes.map(d => [d.engagement, d.reason, d.status]),
        actions: ['View'],
      }
    }
    if (section === 'Reviews') {
      const { reviews = [] } = await api.get('/api/admin/reviews').then(unwrap)
      return {
        columns: ['Reviewer', 'Reviewee', 'Rating', 'Status'],
        rows: reviews.map(r => [
          r.reviewer?.fullName || 'User',
          r.reviewee?.fullName || 'User',
          `${r.rating} / 5`,
          r.status,
        ]),
        actions: ['View'],
      }
    }
  }

  return null
}

export async function fetchCategories() {
  const { categories = [] } = await api.get('/api/categories').then(unwrap)
  return categories
}

export async function fetchConversations() {
  const { conversations = [] } = await api.get('/api/conversations').then(unwrap)
  return conversations
}

export async function fetchConversationMessages(conversationId) {
  const { messages = [] } = await api
    .get(`/api/conversations/${encodeURIComponent(conversationId)}/messages`)
    .then(unwrap)
  return messages
}

export async function fetchSavedBookmarks() {
  const { bookmarks = [] } = await api.get('/api/workers/me/bookmarks').then(unwrap)
  return bookmarks
}

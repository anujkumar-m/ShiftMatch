export const EMPLOYMENT_TYPES = Object.freeze([
  'Daily wage',
  'Temporary',
  'Hourly',
  'Shift-based',
  'Part-time',
  'Weekend',
  'Full-time',
  'Contract',
  'Freelance',
  'On-demand',
  'Remote',
  'Seasonal',
])

export const PAYMENT_TYPES = Object.freeze([
  'hour',
  'day',
  'week',
  'month',
  'project',
  'fixed',
])

export const JOB_STATUSES = Object.freeze({
  DRAFT: 'draft',
  ACTIVE: 'active',
  PAUSED: 'paused',
  FILLED: 'filled',
  CLOSED: 'closed',
  EXPIRED: 'expired',
  REJECTED: 'rejected',
})

export const ALL_JOB_STATUSES = Object.freeze(Object.values(JOB_STATUSES))

// Statuses an employer can set directly (rejected is reserved for moderation/admin)
export const EMPLOYER_SETTABLE_JOB_STATUSES = Object.freeze([
  JOB_STATUSES.DRAFT,
  JOB_STATUSES.ACTIVE,
  JOB_STATUSES.PAUSED,
  JOB_STATUSES.FILLED,
  JOB_STATUSES.CLOSED,
])

export const MODERATION_STATUSES = Object.freeze(['pending', 'approved', 'flagged', 'rejected'])

export const DEFAULT_JOB_CATEGORIES = Object.freeze([
  { name: 'Delivery and Logistics', slug: 'delivery-and-logistics', icon: 'Package', description: 'Courier, parcel, and last-mile delivery roles.' },
  { name: 'Driving and Transportation', slug: 'driving-and-transportation', icon: 'Car', description: 'Commercial, passenger, and fleet driving opportunities.' },
  { name: 'Construction and Labour', slug: 'construction-and-labour', icon: 'HardHat', description: 'Site labour, masonry, carpentry, and skilled trades.' },
  { name: 'Retail and Sales', slug: 'retail-and-sales', icon: 'ShoppingBag', description: 'Store associates, cashiers, and field sales.' },
  { name: 'Food and Hospitality', slug: 'food-and-hospitality', icon: 'UtensilsCrossed', description: 'Kitchen, cafe, restaurant, and catering roles.' },
  { name: 'Cleaning and Housekeeping', slug: 'cleaning-and-housekeeping', icon: 'Sparkles', description: 'Commercial, residential, and facility housekeeping.' },
  { name: 'Security', slug: 'security', icon: 'ShieldCheck', description: 'Site guards, event security, and patrol staff.' },
  { name: 'Healthcare Support', slug: 'healthcare-support', icon: 'Heart', description: 'Caregivers, clinic assistants, and support staff.' },
  { name: 'Education and Tutoring', slug: 'education-and-tutoring', icon: 'GraduationCap', description: 'Tutors, trainers, and classroom support.' },
  { name: 'Office and Administration', slug: 'office-and-administration', icon: 'BriefcaseBusiness', description: 'Front desk, data entry, and office coordination.' },
  { name: 'IT and Technology', slug: 'it-and-technology', icon: 'Laptop', description: 'Technical support, web, and software roles.' },
  { name: 'Freelance and Creative', slug: 'freelance-and-creative', icon: 'PenTool', description: 'Design, photography, content, and project work.' },
  { name: 'Events and Promotions', slug: 'events-and-promotions', icon: 'CalendarDays', description: 'Event crew, brand ambassadors, and hospitality.' },
  { name: 'Manufacturing', slug: 'manufacturing', icon: 'Factory', description: 'Assembly, packaging, and factory floor operations.' },
  { name: 'Agriculture', slug: 'agriculture', icon: 'Sprout', description: 'Farm, nursery, and agricultural support work.' },
  { name: 'Home Services', slug: 'home-services', icon: 'Wrench', description: 'Electrical, plumbing, appliance repair, and maintenance.' },
])

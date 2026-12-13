import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  MoveUpRight,
  X,
  Menu,
  ArrowRight,
  Search,
  MapPin,
  BriefcaseBusiness,
  ArrowUpRight,
  Clock3,
  Car,
  Sparkles,
  Wrench,
  HardHat,
  UtensilsCrossed,
  ShoppingBag,
  Package,
  ShieldCheck,
  GraduationCap,
  CalendarDays,
  House,
  Laptop,
  Sprout,
  Heart,
  PawPrint,
  Bookmark,
  LogOut,
  LogIn,
  UserPlus,
  Home,
  Info,
  Mail,
  HelpCircle,
  LayoutDashboard,
  UserRound,
  FileText,
  CircleCheck,
  Wallet,
  Star,
  MessageSquare,
  Bell,
  Settings,
  Building2,
  PlusCircle,
  Users,
  UserCheck,
  CalendarClock,
  CreditCard,
  Flag,
  Scale,
  BarChart3,
  Layers,
  Repeat,
} from 'lucide-react'
import { categories } from '../data/marketplace'
import { workspaces } from '../data/workspaces'
import { useAuth } from '../context/AuthContext'
import { getHomeRouteForRoles } from '../routes/ProtectedRoute'

const Icons = {
  MoveUpRight,
  X,
  Menu,
  ArrowRight,
  Search,
  MapPin,
  BriefcaseBusiness,
  ArrowUpRight,
  Clock3,
  Car,
  Sparkles,
  Wrench,
  HardHat,
  UtensilsCrossed,
  ShoppingBag,
  Package,
  ShieldCheck,
  GraduationCap,
  CalendarDays,
  House,
  Laptop,
  Sprout,
  Heart,
  PawPrint,
  Bookmark,
  LogOut,
  LogIn,
  UserPlus,
  Home,
  Info,
  Mail,
  HelpCircle,
  LayoutDashboard,
  UserRound,
  FileText,
  CircleCheck,
  Wallet,
  Star,
  MessageSquare,
  Bell,
  Settings,
  Building2,
  PlusCircle,
  Users,
  UserCheck,
  CalendarClock,
  CreditCard,
  Flag,
  Scale,
  BarChart3,
  Layers,
  Repeat,
}

const workspaceIcons = {
  Dashboard: LayoutDashboard,
  'My Profile': UserRound,
  'Find Jobs': Search,
  Categories: Layers,
  'Saved Jobs': Bookmark,
  'My Applications': FileText,
  Availability: CalendarDays,
  'Upcoming Shifts': CalendarClock,
  Attendance: CircleCheck,
  Earnings: Wallet,
  Reviews: Star,
  Messages: MessageSquare,
  Notifications: Bell,
  Settings,
  'Business Profile': Building2,
  Verification: ShieldCheck,
  'Post a Job': PlusCircle,
  'Manage Jobs': BriefcaseBusiness,
  Applicants: Users,
  'Shortlisted Candidates': UserCheck,
  Interviews: CalendarClock,
  'Shift Management': Clock3,
  'Payment Records': CreditCard,
  'User Management': Users,
  'Employer Management': Building2,
  'Verification Requests': ShieldCheck,
  'Job Management': BriefcaseBusiness,
  'Category Management': Layers,
  Reports: Flag,
  Disputes: Scale,
  Analytics: BarChart3,
}

const slug = value => value.toLowerCase().replaceAll(' ', '-')

function getRoleNavItems(role) {
  const ws = workspaces[role]
  if (!ws) return []
  const items = ws.navigation.map(label => {
    if (role === 'worker' && label === 'Find Jobs') {
      return { label, to: '/jobs', icon: workspaceIcons[label] || Search }
    }
    if (label === 'Dashboard') {
      return { label, to: `/workspace/${role}`, end: true, icon: LayoutDashboard }
    }
    return { label, to: `/workspace/${role}/${slug(label)}`, icon: workspaceIcons[label] || FileText }
  })
  if (role === 'worker') {
    const findIdx = items.findIndex(i => i.label === 'Find Jobs')
    items.splice(findIdx + 1, 0, { label: 'Categories', to: '/categories', icon: Layers })
  }
  return items
}

export function Logo({ light = false, to = '/' }) {
  return (
    <Link className={`logo ${light ? 'logo-light' : ''}`} to={to}>
      <span className="logo-mark">
        <Icons.MoveUpRight size={23} strokeWidth={3} />
      </span>
      <span>
        Shift<span>Match</span>
        <small>WORK THAT FITS</small>
      </span>
    </Link>
  )
}

export function Sidebar() {
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const { user, roles, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const isAuthenticated = Boolean(user && roles.length > 0)
  const pathMatch = location.pathname.match(/^\/workspace\/(worker|employer|admin)/)
  const activeRole =
    isAuthenticated && pathMatch && roles.includes(pathMatch[1]) ? pathMatch[1] : roles[0]
  const homeTo = isAuthenticated ? getHomeRouteForRoles(roles) : '/'
  const navItems = isAuthenticated && activeRole ? getRoleNavItems(activeRole) : []

  async function handleLogout() {
    setOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <div className="mobile-topbar">
        <Logo to={homeTo} />
        <button
          className="mobile-toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
        >
          {open ? <Icons.X /> : <Icons.Menu />}
        </button>
      </div>

      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}

      <aside
        className={`app-sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}
        aria-label="Sidebar navigation"
      >
        <div className="app-sidebar-head">
          {!collapsed && <Logo to={homeTo} />}
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed(c => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icons.Menu size={18} />
          </button>
        </div>

        {isAuthenticated && (
          <div className="app-sidebar-user">
            <span className="ws-avatar" aria-hidden="true">
              {(user.name || user.email || activeRole)[0].toUpperCase()}
            </span>
            <div>
              <strong>{user.name || user.email}</strong>
              <small>{workspaces[activeRole]?.label || activeRole}</small>
            </div>
          </div>
        )}

        <div className="app-sidebar-caption">
          {isAuthenticated ? `${workspaces[activeRole]?.label || activeRole} Menu` : 'Navigation'}
        </div>

        <nav className="app-sidebar-nav" aria-label="Main navigation" onClick={() => setOpen(false)}>
          {isAuthenticated ? (
            navItems.map(item => {
              const Icon = item.icon
              const isDashboardActive =
                item.end &&
                (location.pathname === `/workspace/${activeRole}` ||
                  location.pathname === `/workspace/${activeRole}/dashboard`)
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={Boolean(item.end)}
                  title={item.label}
                  className={({ isActive }) => (isActive || isDashboardActive ? 'active' : '')}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })
          ) : (
            <>
              <NavLink to="/" end>
                <Icons.Home size={17} />
                <span>Home</span>
              </NavLink>
              <Link to="/#how-it-works">
                <Icons.HelpCircle size={17} />
                <span>How it Works</span>
              </Link>
              <NavLink to="/about">
                <Icons.Info size={17} />
                <span>About Us</span>
              </NavLink>
              <NavLink to="/trust">
                <Icons.ShieldCheck size={17} />
                <span>TrustShield</span>
              </NavLink>
              <NavLink to="/contact">
                <Icons.Mail size={17} />
                <span>Contact</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="app-sidebar-footer" onClick={() => setOpen(false)}>
          {isAuthenticated ? (
            <>
              {roles.length > 1 && (
                <Link className="button secondary app-sidebar-btn" to="/choose-role" title="Switch Role">
                  <Icons.Repeat size={16} /> <span>Switch Role</span>
                </Link>
              )}
              <button
                type="button"
                className="button secondary app-sidebar-btn"
                onClick={handleLogout}
                title="Log out"
              >
                <Icons.LogOut size={16} /> <span>Log out</span>
              </button>
            </>
          ) : (
            <>
              <Link className="button primary app-sidebar-btn" to="/login">
                <Icons.LogIn size={16} /> Log in
              </Link>
              <Link className="button secondary app-sidebar-btn" to="/register">
                <Icons.UserPlus size={16} /> Get Started
              </Link>
            </>
          )}
        </div>
      </aside>
    </>
  )
}

export function Header() {
  const [open, setOpen] = useState(false)
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo to="/" />
        <button
          className="mobile-toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
        >
          {open ? <Icons.X /> : <Icons.Menu />}
        </button>
        <nav
          className={open ? 'main-nav open' : 'main-nav'}
          aria-label="Main navigation"
          onClick={() => setOpen(false)}
        >
          <NavLink to="/" end>
            Home
          </NavLink>
          <Link to="/#how-it-works">How it Works</Link>
          <NavLink to="/about">About Us</NavLink>
          <NavLink to="/trust">TrustShield</NavLink>
          <NavLink to="/contact">Contact</NavLink>
          <div className="mobile-auth">
            <Link to="/login">Log in</Link>
            <Link className="button primary" to="/register">
              Get Started <Icons.ArrowRight size={16} />
            </Link>
          </div>
        </nav>
        <div className="header-actions">
          <Link className="login-link" to="/login">
            Log in
          </Link>
          <Link className="button primary" to="/register">
            Get Started <Icons.ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  const { user, roles } = useAuth()
  const isAuthenticated = Boolean(user && roles.length > 0)
  const primaryRole = roles[0]
  const homeTo = isAuthenticated ? getHomeRouteForRoles(roles) : '/'

  return (
    <footer>
      <div className="container footer-grid">
        <div>
          <Logo light to={homeTo} />
          <p>
            Every skill. Every worker.
            <br />
            Every opportunity.
          </p>
          <p>Connecting people with work that fits their lives.</p>
        </div>

        {isAuthenticated ? (
          <>
            <div>
              <strong>Your workspace</strong>
              <Link to={`/workspace/${primaryRole}`}>Dashboard</Link>
              {primaryRole === 'worker' && <Link to="/jobs">Find jobs</Link>}
              {primaryRole === 'employer' && <Link to="/workspace/employer/post-a-job">Post a job</Link>}
              {primaryRole === 'admin' && <Link to="/workspace/admin/verification-requests">Verifications</Link>}
            </div>
            <div>
              <strong>ShiftMatch</strong>
              <Link to="/about">About us</Link>
              <Link to="/contact">Contact us</Link>
              <Link to="/trust">TrustShield</Link>
            </div>
            <div>
              <strong>Account</strong>
              <Link to={`/workspace/${primaryRole}/settings`}>Settings</Link>
              {roles.length > 1 && <Link to="/choose-role">Switch role</Link>}
            </div>
          </>
        ) : (
          <>
            <div>
              <strong>Platform</strong>
              <Link to="/">Overview</Link>
              <Link to="/#how-it-works">How it works</Link>
            </div>
            <div>
              <strong>ShiftMatch</strong>
              <Link to="/about">About us</Link>
              <Link to="/contact">Contact us</Link>
              <Link to="/trust">TrustShield</Link>
            </div>
            <div>
              <strong>Get started</strong>
              <Link to="/login">Log in</Link>
              <Link to="/register">Create account</Link>
            </div>
          </>
        )}
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} ShiftMatch. All rights reserved.</span>
        <span>Made for every kind of work.</span>
      </div>
    </footer>
  )
}

export function SearchBar({
  initialKeyword = '',
  initialLocation = '',
  initialRadius = '25',
  compact = false,
}) {
  const [keyword, setKeyword] = useState(initialKeyword)
  const [location, setLocation] = useState(initialLocation)
  const [radius, setRadius] = useState(initialRadius)
  const navigate = useNavigate()

  function submit(e) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (keyword.trim()) params.set('q', keyword.trim())
    if (location.trim()) {
      params.set('location', location.trim())
      params.set('radius', radius)
    }
    navigate(`/jobs?${params}`)
  }

  return (
    <form className={`search-bar ${compact ? 'compact' : ''}`} onSubmit={submit}>
      <label>
        <Icons.Search size={20} />
        <span className="sr-only">Job title or keyword</span>
        <input
          value={keyword}
          onChange={e => setKeyword(e.target.value)}
          placeholder="Job title, keyword or company"
        />
      </label>
      <label>
        <Icons.MapPin size={20} />
        <span className="sr-only">Location</span>
        <input
          value={location}
          onChange={e => setLocation(e.target.value)}
          placeholder="City or location"
          aria-describedby="location-search-note"
        />
      </label>
      <label className="radius-control">
        <span className="sr-only">Search radius in kilometres</span>
        <select
          value={radius}
          onChange={e => setRadius(e.target.value)}
          aria-label="Search radius in kilometres"
        >
          <option value="5">5 km</option>
          <option value="10">10 km</option>
          <option value="25">25 km</option>
          <option value="50">50 km</option>
          <option value="100">100 km</option>
        </select>
      </label>
      <button className="button primary" type="submit">
        <Icons.Search size={18} /> Search Jobs
      </button>
    </form>
  )
}

export function CategoryCard({ category }) {
  const Icon = Icons[category.icon] || Icons.BriefcaseBusiness
  return (
    <Link className="category-card" to={`/jobs?category=${encodeURIComponent(category.name)}`}>
      <span className="category-icon">
        <Icon size={21} />
      </span>
      <span className="category-copy">
        <strong>{category.name}</strong>
        <small>{category.count}</small>
      </span>
      <Icons.ArrowUpRight className="category-arrow" size={17} />
    </Link>
  )
}

export function JobCard({ job, saved = false, onToggleSave }) {
  const jobId = job.id || job._id
  return (
    <article className="job-card">
      <div className="job-card-top">
        <span className="company-icon">{job.initials || job.company?.[0] || 'J'}</span>
        <div className="job-top-actions">
          <span className="job-type">{job.type}</span>
          {onToggleSave ? (
            <button
              type="button"
              className={`job-save ${saved ? 'saved' : ''}`}
              onClick={() => onToggleSave(jobId)}
              aria-label={saved ? `Remove ${job.title} from saved` : `Save ${job.title}`}
              aria-pressed={saved}
            >
              <Icons.Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
            </button>
          ) : (
            <Link
              className="job-save"
              to="/workspace/worker/saved-jobs"
              aria-label={`Save ${job.title}`}
            >
              <Icons.Bookmark size={17} />
            </Link>
          )}
        </div>
      </div>
      <Link className="job-title" to={`/jobs/${jobId}`}>
        {job.title}
      </Link>
      <div className="company-name">{job.company}</div>
      <div className="job-card-category">
        {job.category}
        {job.posted && ` · ${job.posted}`}
      </div>
      <div className="job-meta">
        <span>
          <Icons.MapPin size={15} />
          {job.location}
          {Number.isFinite(job.distanceKm) &&
            ` · ${job.distanceKm < 1 ? '<1' : Math.round(job.distanceKm)} km away`}
        </span>
        <span>
          <Icons.Clock3 size={15} />
          {job.shift}
        </span>
      </div>
      <div className="job-card-bottom">
        <span>
          <strong>{job.pay}</strong>
          <small> / {job.basis}</small>
        </span>
        <Link aria-label={`View ${job.title} details`} to={`/jobs/${jobId}`}>
          <Icons.ArrowUpRight size={19} />
        </Link>
      </div>
    </article>
  )
}

export function SectionHeading({ eyebrow, title, text, link, linkText }) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {link && (
        <Link className="text-link" to={link}>
          {linkText} <Icons.ArrowRight size={17} />
        </Link>
      )}
    </div>
  )
}

export function CategoryGrid({ limit }) {
  return (
    <div className="category-grid">
      {categories.slice(0, limit || categories.length).map(category => (
        <CategoryCard key={category.name} category={category} />
      ))}
    </div>
  )
}

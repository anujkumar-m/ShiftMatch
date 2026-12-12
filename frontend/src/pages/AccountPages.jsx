import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Bell, PlusCircle } from 'lucide-react'
import { workspaces } from '../data/workspaces'
import { BackendBanner, Notice } from '../components/workspace/Widgets'
import { WorkspaceSection } from '../components/workspace/Sections'
import { useAuth } from '../context/AuthContext'

const slug = value => value.toLowerCase().replaceAll(' ', '-')

export function Workspace() {
  const { role = 'worker', section: sectionSlug = 'dashboard' } = useParams()
  const [notice, setNotice] = useState(false)
  const { user, roles } = useAuth()
  const navigate = useNavigate()

  const data = workspaces[role]
  if (!data || !roles.includes(role)) {
    return (
      <div className="container section empty-state">
        <h1>Access denied</h1>
        <p>You do not have permission to access this workspace.</p>
        <Link className="button primary" to={roles[0] ? `/workspace/${roles[0]}` : '/login'}>
          Go to my workspace
        </Link>
      </div>
    )
  }

  const section = data.navigation.find(item => slug(item) === sectionSlug)
  if (!section) {
    return (
      <div className="container section empty-state">
        <h1>Workspace module not found</h1>
        <Link className="button primary" to={`/workspace/${role}`}>
          Back to {data.label} workspace
        </Link>
      </div>
    )
  }

  return (
    <div className="ws-shell">
      <div className="ws-main">
        <div className="ws-top">
          <div>
            <span className="ws-crumb">
              {data.label} workspace <span>/</span> {section}
            </span>
          </div>
          <div className="ws-top-actions">
            {roles.length > 1 && (
              <label>
                <span className="sr-only">Switch role workspace</span>
                <select
                  aria-label="Switch role workspace"
                  value={role}
                  onChange={e => navigate(`/workspace/${e.target.value}`)}
                >
                  {roles.map(r => (
                    <option key={r} value={r}>
                      {workspaces[r]?.label || r} workspace
                    </option>
                  ))}
                </select>
              </label>
            )}
            {role !== 'admin' && (
              <Link
                className="ws-icon-button"
                to={`/workspace/${role}/notifications`}
                aria-label="Notifications"
              >
                <Bell size={19} />
              </Link>
            )}
            <span className="ws-avatar" aria-label={user?.name || data.label}>
              {(user?.name || data.label)[0].toUpperCase()}
            </span>
          </div>
        </div>

        <div className="ws-body">
          <BackendBanner />
          <div className="ws-page-heading">
            <div>
              <div className="eyebrow">
                {section === 'Dashboard'
                  ? `${data.label.toUpperCase()} OVERVIEW`
                  : `${data.label.toUpperCase()} WORKSPACE`}
              </div>
              <h1>{section === 'Dashboard' ? data.title : section}</h1>
              <p>
                {section === 'Dashboard'
                  ? data.subtitle
                  : `Manage your ${section.toLowerCase()} module.`}
              </p>
            </div>
            {section === 'Dashboard' && (
              <Link
                className="button primary"
                to={
                  role === 'worker'
                    ? '/jobs'
                    : role === 'employer'
                      ? '/workspace/employer/post-a-job'
                      : '/workspace/admin/verification-requests'
                }
              >
                {role === 'worker'
                  ? 'Find a job'
                  : role === 'employer'
                    ? 'Post a job'
                    : 'Review requests'}{' '}
                <PlusCircle size={16} />
              </Link>
            )}
          </div>
          <WorkspaceSection
            key={`${role}-${section}`}
            role={role}
            section={section}
            data={data}
            onUnavailable={() => setNotice(true)}
          />
        </div>
      </div>
      {notice && <Notice onClose={() => setNotice(false)} />}
    </div>
  )
}

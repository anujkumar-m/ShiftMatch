import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/workspace/Skeleton'

export function ChooseRole() {
  const { user, roles, isLoading } = useAuth()
  if (isLoading) {
    return (
      <div className="container section">
        <Spinner label="Verifying your session..." centered />
      </div>
    )
  }
  if (!user) {
    return (
      <div className="container section empty-state">
        <h1>Sign in to continue</h1>
        <Link className="button primary" to="/login">
          Log in
        </Link>
      </div>
    )
  }
  return (
    <div className="container section empty-state">
      <h1>Choose your workspace</h1>
      <p>Choose from the roles available on your account.</p>
      {roles.length ? (
        roles.map(role => (
          <Link key={role} className="button secondary role-choice" to={`/workspace/${role}`}>
            {role.charAt(0).toUpperCase() + role.slice(1)} workspace
          </Link>
        ))
      ) : (
        <p>No supported role was returned by the account service.</p>
      )}
    </div>
  )
}

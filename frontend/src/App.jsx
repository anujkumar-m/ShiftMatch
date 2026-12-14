import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Footer, Header, Sidebar } from './components/Marketplace'
import { Categories, Home, InfoPage, JobDetails, Jobs } from './pages/PublicPages'
import AuthPages from './pages/AuthPages'
import { ChooseRole } from './pages/RolePages'
import ProtectedRoute, { GuestOnlyRoute, WorkspaceProtectedRoute } from './routes/ProtectedRoute'
import { Spinner } from './components/workspace/Skeleton'
import { useAuth } from './context/AuthContext'
import OnboardingGate from './components/OnboardingGate'

const Workspace = lazy(() =>
  import('./pages/AccountPages').then(module => ({ default: module.Workspace }))
)

function AppRoutes() {
  return (
    <Suspense fallback={<div className="container section"><Spinner label="Loading workspace..." centered /></div>}>
      <Routes>
        <Route path="/" element={<GuestOnlyRoute><Home /></GuestOnlyRoute>} />
        <Route path="/about" element={<InfoPage kind="about" />} />
        <Route path="/contact" element={<InfoPage kind="contact" />} />
        <Route path="/trust" element={<InfoPage kind="trust" />} />

        {['login', 'register'].map(mode => (
          <Route
            key={mode}
            path={`/${mode}`}
            element={<GuestOnlyRoute><AuthPages key={mode} mode={mode} /></GuestOnlyRoute>}
          />
        ))}
        {['verify-otp', 'forgot-password', 'reset-password'].map(mode => (
          <Route key={mode} path={`/${mode}`} element={<AuthPages key={mode} mode={mode} />} />
        ))}

        <Route path="/choose-role" element={<ProtectedRoute><ChooseRole /></ProtectedRoute>} />

        <Route path="/jobs" element={<ProtectedRoute allowedRoles={['worker', 'admin']}><Jobs /></ProtectedRoute>} />
        <Route path="/jobs/:id" element={<ProtectedRoute allowedRoles={['worker', 'admin']}><JobDetails /></ProtectedRoute>} />
        <Route path="/categories" element={<ProtectedRoute allowedRoles={['worker', 'admin']}><Categories /></ProtectedRoute>} />

        {['worker', 'employer', 'admin'].map(role => (
          <Route
            key={role}
            path={`/${role}/dashboard`}
            element={<ProtectedRoute role={role}><Navigate to={`/workspace/${role}`} replace /></ProtectedRoute>}
          />
        ))}

        <Route
          path="/workspace/:role"
          element={<WorkspaceProtectedRoute><Workspace /></WorkspaceProtectedRoute>}
        />
        <Route
          path="/workspace/:role/:section"
          element={<WorkspaceProtectedRoute><Workspace /></WorkspaceProtectedRoute>}
        />

        <Route
          path="*"
          element={
            <div className="container section empty-state">
              <h1>Page not found</h1>
              <p>The page you requested does not exist.</p>
              <a className="button primary" href="/">Return</a>
            </div>
          }
        />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  const { user, roles } = useAuth()
  const isAuthenticated = Boolean(user && roles.length > 0)

  if (isAuthenticated) {
    return (
      <OnboardingGate>
        <div className="app-shell">
          <Sidebar />
          <div className="app-content">
            <main>
              <AppRoutes />
            </main>
            <Footer />
          </div>
        </div>
      </OnboardingGate>
    )
  }

  return (
    <>
      <Header />
      <main>
        <AppRoutes />
      </main>
      <Footer />
    </>
  )
}

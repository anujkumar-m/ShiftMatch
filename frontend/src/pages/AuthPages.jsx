import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { authRequest, DUMMY_ACCOUNTS } from '../services/authService'
import { isExampleMode } from '../services/api'
import { getHomeRouteForRoles } from '../routes/ProtectedRoute'
import EmailOtpVerification from '../components/EmailOtpVerification'

const content = {
  login: ['WELCOME BACK', 'Good to see you again.', 'Log in to continue to your ShiftMatch workspace.', 'Log in'],
  register: ['LET’S GET STARTED', 'Create your ShiftMatch account.', 'Sign up to access your role workspace.', 'Create account'],
  'verify-otp': ['VERIFY YOUR ACCOUNT', 'Enter your verification code.', 'Enter the email and code provided by your account service.', 'Verify code'],
  'forgot-password': ['ACCOUNT RECOVERY', 'Forgot your password?', 'Enter your email to request a password reset.', 'Send reset request'],
  'reset-password': ['ACCOUNT RECOVERY', 'Choose a new password.', 'Enter your reset token and a new password.', 'Reset password'],
}

const safeError = error => {
  const status = error?.response?.status
  const apiMessage = error?.response?.data?.errors?.[0]?.message || error?.response?.data?.message
  if (status === 401) return 'Invalid credentials. Please check your email and password.'
  if (apiMessage) return apiMessage
  if (isExampleMode) return error?.message || 'Unable to complete demo request.'
  return 'We could not complete your request. Please try again.'
}

export default function AuthPages({ mode }) {
  const config = content[mode]
  const isRegister = mode === 'register'
  const isLogin = mode === 'login'
  const isReset = mode === 'reset-password'
  const [visible, setVisible] = useState(false)
  const [message, setMessage] = useState('')
  const [otpToken, setOtpToken] = useState('')
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm()
  const { login, demoLogin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [search] = useSearchParams()
  const password = watch('password', '')

  function redirectAfterAuth(user) {
    const roles = (Array.isArray(user?.roles) ? user.roles : [user?.role]).filter(role =>
      ['worker', 'employer', 'admin'].includes(role)
    )
    const desired = location.state?.from
    if (desired && roles.some(role => desired.startsWith(`/workspace/${role}`) || desired.startsWith(`/${role}/`))) {
      navigate(desired, { replace: true })
    } else {
      navigate(getHomeRouteForRoles(roles), { replace: true })
    }
  }

  async function handleDemoLogin(role) {
    setMessage('')
    try {
      const account = DUMMY_ACCOUNTS.find(acc => acc.roles.includes(role))
      const user = isExampleMode
        ? await demoLogin(role)
        : await login({
            identifier: account.email,
            password: 'Password123',
            rememberMe: true,
          })
      redirectAfterAuth(user)
    } catch (error) {
      setMessage(safeError(error))
    }
  }

  async function submit(values) {
    setMessage('')
    try {
      if (isLogin) {
        const user = await login({
          identifier: values.identifier.trim(),
          password: values.password,
          rememberMe: Boolean(values.rememberMe),
        })
        redirectAfterAuth(user)
      } else if (isRegister) {
        if (!isExampleMode && !otpToken) {
          setMessage('Please verify your email with the OTP sent via Brevo before submitting.')
          return
        }
        const res = await authRequest('register', {
          name: values.name.trim(),
          email: values.email.trim(),
          mobile: values.mobile.trim(),
          password: values.password,
          role: values.role,
          ...(otpToken ? { otpVerificationToken: otpToken } : {}),
        })
        if (isExampleMode && res?.user) {
          redirectAfterAuth(res.user)
          return
        }
        const loggedInUser = await login({
          identifier: values.email.trim(),
          password: values.password,
          rememberMe: true,
        })
        redirectAfterAuth(loggedInUser)
      } else if (mode === 'verify-otp') {
        await authRequest('verify-otp', { email: values.email.trim(), otp: values.otp.trim() })
        setMessage('Your verification request was accepted. You can now try logging in.')
      } else if (mode === 'forgot-password') {
        await authRequest('forgot-password', { email: values.email.trim() })
        setMessage('If an account exists, reset instructions will be sent.')
      } else {
        await authRequest('reset-password', { token: values.token.trim(), password: values.password })
        setMessage('Your password reset request was accepted. You can now try logging in.')
      }
    } catch (error) {
      setMessage(safeError(error))
    }
  }

  return (
    <section className="auth-section">
      <div className="auth-card">
        <Link className="back-link" to="/">
          <ArrowLeft size={16} /> Back to home
        </Link>
        <div className="eyebrow">{config[0]}</div>
        <h1>{config[1]}</h1>
        <p>{config[2]}</p>

        {isLogin && search.get('expired') === '1' && !message && (
          <p className="form-message" role="alert" style={{ marginBottom: '14px' }}>
            Your session has expired. Please log in again.
          </p>
        )}

        {isLogin && (isExampleMode || import.meta.env.DEV) && (
          <div className="demo-login-box" style={{ marginBottom: '20px', padding: '14px', borderRadius: '12px', background: '#f6f8fa', border: '1px solid #e2e8f0' }}>
            <strong style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem' }}>
              Quick Seeded Account Login
            </strong>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
              {DUMMY_ACCOUNTS.map(account => (
                <button
                  key={account.id}
                  type="button"
                  className="button secondary"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                  onClick={() => handleDemoLogin(account.roles[0])}
                >
                  {account.label}
                </button>
              ))}
            </div>
            <small style={{ color: '#475569', display: 'block' }}>
              Or sign in below with <code>worker@shiftmatch.demo</code>, <code>employer@shiftmatch.demo</code>, or <code>admin@shiftmatch.demo</code> (password: <code>{isExampleMode ? 'demo1234' : 'Password123'}</code>).
            </small>
          </div>
        )}

        <form onSubmit={handleSubmit(submit)} className="auth-form" noValidate>
          {isRegister && (
            <label>
              Full name
              <input autoComplete="name" {...register('name', { required: 'Full name is required', maxLength: 100 })} />
              {errors.name && <small>{errors.name.message || 'Name is too long.'}</small>}
            </label>
          )}
          {isLogin ? (
            <label>
              Email or mobile number
              <input autoComplete="username" {...register('identifier', { required: 'Email or mobile number is required' })} />
              {errors.identifier && <small>{errors.identifier.message}</small>}
            </label>
          ) : (
            !isReset && (
              <label>
                Email address
                <input
                  type="email"
                  autoComplete="email"
                  defaultValue={location.state?.email || ''}
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
                  })}
                />
                {errors.email && <small>{errors.email.message}</small>}
              </label>
            )
          )}
          {isRegister && (
            <label>
              Mobile number
              <input
                type="tel"
                autoComplete="tel"
                {...register('mobile', {
                  required: 'Mobile number is required',
                  pattern: { value: /^[+\d\s()-]{7,20}$/, message: 'Enter a valid mobile number' },
                })}
              />
              {errors.mobile && <small>{errors.mobile.message}</small>}
            </label>
          )}
          {mode === 'verify-otp' && (
            <label>
              Verification code
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                {...register('otp', {
                  required: 'Verification code is required',
                  minLength: { value: 4, message: 'Enter at least 4 characters' },
                  maxLength: 12,
                })}
              />
              {errors.otp && <small>{errors.otp.message || 'Code is too long.'}</small>}
            </label>
          )}
          {isReset && (
            <label>
              Reset token
              <input defaultValue={search.get('token') || ''} autoComplete="off" {...register('token', { required: 'Reset token is required' })} />
              {errors.token && <small>{errors.token.message}</small>}
            </label>
          )}
          {(isRegister || isLogin || isReset) && (
            <label>
              Password
              <div className="password-field">
                <input
                  type={visible ? 'text' : 'password'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  {...register('password', {
                    required: 'Password is required',
                    ...(isLogin
                      ? {}
                      : {
                          minLength: { value: 8, message: 'Use at least 8 characters' },
                          validate: val =>
                            (/[A-Za-z]/.test(val) && /\d/.test(val)) ||
                            'Password must contain at least one letter and one number',
                        }),
                  })}
                />
                <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <small>{errors.password.message}</small>}
              {(isRegister || isReset) && password && (
                <span className="password-hint">
                  {password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)
                    ? 'Use at least 8 characters with at least 1 letter and 1 number.'
                    : 'Password strength requirement met.'}
                </span>
              )}
            </label>
          )}
          {(isRegister || isReset) && (
            <label>
              Confirm password
              <input
                type="password"
                autoComplete="new-password"
                {...register('confirmPassword', {
                  required: 'Please confirm your password',
                  validate: value => value === password || 'Passwords do not match',
                })}
              />
              {errors.confirmPassword && <small>{errors.confirmPassword.message}</small>}
            </label>
          )}
          {isRegister && (
            <>
              <EmailOtpVerification
                email={watch('email', '')}
                name={watch('name', '')}
                purpose="registration"
                verified={Boolean(otpToken)}
                onVerified={setOtpToken}
              />
              <label>
                I want to
                <select {...register('role')}>
                  <option value="worker">Find work (Worker)</option>
                  <option value="employer">Hire workers (Employer)</option>
                  <option value="both">Both</option>
                </select>
              </label>
            </>
          )}
          {isLogin && (
            <div className="auth-options">
              <label>
                <input type="checkbox" {...register('rememberMe')} /> Remember me
              </label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
          )}
          <button
            className="button primary auth-submit"
            disabled={isSubmitting || (isRegister && !isExampleMode && !otpToken)}
          >
            {isSubmitting ? 'Please wait...' : config[3]} <ArrowRight size={17} />
          </button>
          {message && (
            <p className="form-message" role="status">
              {message}
            </p>
          )}
        </form>

        <div className="auth-switch">
          {isLogin ? (
            <>
              New to ShiftMatch? <Link to="/register">Create an account</Link>
            </>
          ) : (
            <>
              Already have an account? <Link to="/login">Log in</Link>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Button from '../components/Button'
import { getAuthErrorMessage } from '../services/authService'
import useAuth from '../hooks/useAuth'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const Login = () => {
  const { isAuthenticated, isInitializing, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const successMessage = location.state?.successMessage

  if (isInitializing) {
    return <div className="auth-check" role="status"><span className="spinner" /> Checking authentication...</div>
  }

  if (isAuthenticated) {
    return <Navigate replace to="/dashboard" />
  }

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const email = form.email.trim()

    if (!emailPattern.test(email)) {
      setError('Please enter a valid email address.')
      return
    }

    if (!form.password) {
      setError('Please enter your password.')
      return
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      await login({ email, password: form.password })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError, 'Unable to sign in right now. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      description="Continue your career journey from one focused workspace."
      eyebrow="Welcome back"
      footer={<p>Don&apos;t have an account? <Link to="/register">Create account</Link></p>}
      title="Sign in to CareerPilot"
    >
      {successMessage && <div className="form-alert form-alert--success" role="status">{successMessage}</div>}
      {error && <div className="form-alert form-alert--error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="auth-field" htmlFor="login-email">
          <span>Email address</span>
          <input autoComplete="email" id="login-email" name="email" onChange={handleChange} placeholder="you@example.com" type="email" value={form.email} />
        </label>
        <label className="auth-field" htmlFor="login-password">
          <span>Password</span>
          <span className="password-control">
            <input autoComplete="current-password" id="login-password" name="password" onChange={handleChange} placeholder="Enter your password" type={showPassword ? 'text' : 'password'} value={form.password} />
            <button aria-label={showPassword ? 'Hide password' : 'Show password'} className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} type="button">{showPassword ? 'Hide' : 'Show'}</button>
          </span>
        </label>
        <Button fullWidth loading={isSubmitting} loadingLabel="Signing in..." size="lg" type="submit">Sign In</Button>
      </form>
    </AuthLayout>
  )
}

export default Login
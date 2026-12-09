import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Button from '../components/Button'
import { getAuthErrorMessage } from '../services/authService'
import useAuth from '../hooks/useAuth'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const Register = () => {
  const { isAuthenticated, isInitializing, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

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
    const name = form.name.trim()
    const email = form.email.trim()

    if (!name) {
      setError('Please enter your full name.')
      return
    }

    if (!emailPattern.test(email)) {
      setError('Please enter a valid email address.')
      return
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      await register({ name, email, password: form.password })
      navigate('/login', { replace: true, state: { successMessage: 'Account created successfully. Please sign in.' } })
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError, 'Unable to create your account right now. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      description="Start managing your career in one focused workspace."
      eyebrow="Get started"
      footer={<p>Already have an account? <Link to="/login">Sign in</Link></p>}
      title="Create your account"
    >
      {error && <div className="form-alert form-alert--error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="auth-field" htmlFor="register-name">
          <span>Full name</span>
          <input autoComplete="name" id="register-name" name="name" onChange={handleChange} placeholder="Jordan Davis" type="text" value={form.name} />
        </label>
        <label className="auth-field" htmlFor="register-email">
          <span>Email address</span>
          <input autoComplete="email" id="register-email" name="email" onChange={handleChange} placeholder="you@example.com" type="email" value={form.email} />
        </label>
        <label className="auth-field" htmlFor="register-password">
          <span>Password</span>
          <span className="password-control">
            <input autoComplete="new-password" id="register-password" name="password" onChange={handleChange} placeholder="At least 6 characters" type={showPassword ? 'text' : 'password'} value={form.password} />
            <button aria-label={showPassword ? 'Hide password' : 'Show password'} className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} type="button">{showPassword ? 'Hide' : 'Show'}</button>
          </span>
        </label>
        <label className="auth-field" htmlFor="register-confirm-password">
          <span>Confirm password</span>
          <input autoComplete="new-password" id="register-confirm-password" name="confirmPassword" onChange={handleChange} placeholder="Repeat your password" type={showPassword ? 'text' : 'password'} value={form.confirmPassword} />
        </label>
        <Button fullWidth loading={isSubmitting} loadingLabel="Creating account..." size="lg" type="submit">Create Account</Button>
      </form>
    </AuthLayout>
  )
}

export default Register
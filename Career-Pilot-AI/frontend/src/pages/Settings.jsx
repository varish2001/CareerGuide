import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import useAuth from '../hooks/useAuth'
import { changePassword, getProfile, updatePreferences } from '../services/authService'

const defaultPreferences = {
  applicationReminders: true,
  interviewReminders: true,
  careerActivity: true,
  productUpdates: false
}

const preferenceItems = [
  ['applicationReminders', 'Job application reminders', 'Saved preferences for future application reminders.'],
  ['interviewReminders', 'Interview reminders', 'Saved preferences for interview-related reminders.'],
  ['careerActivity', 'Career activity notifications', 'Saved preferences for career progress activity.'],
  ['productUpdates', 'Product updates', 'Saved preferences for CareerPilot AI updates.']
]

const Settings = () => {
  const navigate = useNavigate()
  const { user, logout, updateUser } = useAuth()
  const [account, setAccount] = useState(user)
  const [preferences, setPreferences] = useState(user?.preferences || defaultPreferences)
  const [isLoading, setIsLoading] = useState(true)
  const [savingPreference, setSavingPreference] = useState('')
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [showPasswords, setShowPasswords] = useState(false)
  const [passwordErrors, setPasswordErrors] = useState({})
  const [passwordFeedback, setPasswordFeedback] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [pageFeedback, setPageFeedback] = useState('')

  useEffect(() => {
    let active = true
    getProfile()
      .then(({ user: profile }) => {
        if (!active) return
        setAccount(profile)
        setPreferences(profile.preferences || defaultPreferences)
        updateUser(profile)
      })
      .catch((error) => setPageFeedback(error.response?.data?.message || 'Unable to load account settings.'))
      .finally(() => active && setIsLoading(false))
    return () => { active = false }
  }, [updateUser])

  const handlePreference = async (field) => {
    const nextValue = !preferences[field]
    const nextPreferences = { ...preferences, [field]: nextValue }
    setPreferences(nextPreferences)
    setSavingPreference(field)
    setPageFeedback('')
    try {
      const { preferences: savedPreferences } = await updatePreferences({ [field]: nextValue })
      setPreferences(savedPreferences)
      updateUser({ preferences: savedPreferences })
      setPageFeedback('Preference saved.')
    } catch (error) {
      setPreferences(preferences)
      setPageFeedback(error.response?.data?.message || 'Unable to save preference.')
    } finally {
      setSavingPreference('')
    }
  }

  const handlePasswordChange = (event) => {
    const { name, value } = event.target
    setPasswordForm((current) => ({ ...current, [name]: value }))
    setPasswordErrors((current) => ({ ...current, [name]: '' }))
    setPasswordFeedback('')
  }

  const submitPassword = async (event) => {
    event.preventDefault()
    const errors = {}
    if (!passwordForm.currentPassword) errors.currentPassword = 'Enter your current password.'
    if (passwordForm.newPassword.length < 6) errors.newPassword = 'Use at least 6 characters.'
    else if (passwordForm.newPassword.length > 128) errors.newPassword = 'Use 128 characters or fewer.'
    if (passwordForm.newPassword !== passwordForm.confirmPassword) errors.confirmPassword = 'Passwords do not match.'
    setPasswordErrors(errors)
    if (Object.keys(errors).length) return

    setIsChangingPassword(true)
    setPasswordFeedback('')
    try {
      const { message } = await changePassword(passwordForm)
      setPasswordFeedback(message)
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (error) {
      setPasswordFeedback(error.response?.data?.message || 'Unable to change password.')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const accountCreated = account?.createdAt
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(account.createdAt))
    : 'Not available'

  if (isLoading) {
    return <div className="page-loading" role="status"><span className="spinner" /> Loading settings...</div>
  }

  return (
    <div className="settings-page">
      <div className="page-heading-row">
        <div>
          <span className="eyebrow">Account workspace</span>
          <h2>Settings</h2>
          <p>Review account details and manage preferences securely.</p>
        </div>
      </div>

      {pageFeedback && <div className={`form-alert ${pageFeedback.includes('saved') || pageFeedback.includes('successfully') ? 'form-alert--success' : 'form-alert--error'}`} role="status">{pageFeedback}</div>}

      <section className="settings-card">
        <div className="settings-card-heading">
          <div><span className="settings-card-icon">A</span><div><h3>Account preferences</h3><p>Account information from your signed-in profile.</p></div></div>
        </div>
        <dl className="account-details">
          <div><dt>Name</dt><dd>{account?.name || 'Not available'}</dd></div>
          <div><dt>Email</dt><dd>{account?.email || 'Not available'}</dd></div>
          <div><dt>Account created</dt><dd>{accountCreated}</dd></div>
        </dl>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div><span className="settings-card-icon">N</span><div><h3>Notification preferences</h3><p>Preferences are saved to your account. Delivery services are not enabled here.</p></div></div>
        </div>
        <div className="preference-list">
          {preferenceItems.map(([field, title, description]) => (
            <div className="preference-row" key={field}>
              <div><strong>{title}</strong><p>{description}</p></div>
              <button
                className={`toggle ${preferences[field] ? 'toggle--on' : ''}`}
                type="button"
                role="switch"
                aria-checked={Boolean(preferences[field])}
                aria-label={title}
                disabled={savingPreference === field}
                onClick={() => handlePreference(field)}
              ><span /></button>
            </div>
          ))}
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div><span className="settings-card-icon">D</span><div><h3>Appearance</h3><p>Current application appearance.</p></div></div>
        </div>
        <div className="appearance-note"><span className="appearance-swatch" /><div><strong>Light theme</strong><p>The application currently uses one consistent light appearance. No theme override is stored.</p></div></div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div><span className="settings-card-icon">S</span><div><h3>Security</h3><p>Change the password used to sign in.</p></div></div>
        </div>
        {passwordFeedback && <div className={`form-alert ${passwordFeedback.includes('successfully') ? 'form-alert--success' : 'form-alert--error'}`} role="status">{passwordFeedback}</div>}
        <form className="password-form" onSubmit={submitPassword} noValidate>
          <label className="settings-field"><span>Current password</span><div className="password-control"><input name="currentPassword" type={showPasswords ? 'text' : 'password'} value={passwordForm.currentPassword} onChange={handlePasswordChange} autoComplete="current-password" /><button type="button" className="password-toggle" onClick={() => setShowPasswords((visible) => !visible)}>{showPasswords ? 'Hide' : 'Show'}</button></div><small className="field-error">{passwordErrors.currentPassword}</small></label>
          <label className="settings-field"><span>New password</span><input name="newPassword" type={showPasswords ? 'text' : 'password'} value={passwordForm.newPassword} onChange={handlePasswordChange} autoComplete="new-password" /><small className="field-error">{passwordErrors.newPassword}</small></label>
          <label className="settings-field"><span>Confirm new password</span><input name="confirmPassword" type={showPasswords ? 'text' : 'password'} value={passwordForm.confirmPassword} onChange={handlePasswordChange} autoComplete="new-password" /><small className="field-error">{passwordErrors.confirmPassword}</small></label>
          <div className="password-action"><Button type="submit" loading={isChangingPassword} loadingLabel="Changing...">Change password</Button></div>
        </form>
      </section>

      <section className="settings-card signout-card">
        <div><h3>Sign out</h3><p>End this session on this device.</p></div>
        <Button variant="secondary" type="button" onClick={handleLogout}>Sign out</Button>
      </section>
    </div>
  )
}

export default Settings

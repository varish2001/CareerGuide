import { useEffect, useMemo, useState } from 'react'
import Button from '../components/Button'
import useAuth from '../hooks/useAuth'
import { getProfile, updateProfile } from '../services/authService'

const emptyProfile = {
  name: '', email: '', phone: '', location: '', headline: '', about: '',
  careerStatus: '', targetRole: '', skills: [], linkedinUrl: '', githubUrl: '', portfolioUrl: ''
}

const careerStatuses = ['Student', 'Fresher', 'Actively looking for a job', 'Working professional', 'Other']
const urlPattern = /^https?:\/\/\S+/i

const Profile = () => {
  const { updateUser } = useAuth()
  const [profile, setProfile] = useState(emptyProfile)
  const [savedProfile, setSavedProfile] = useState(emptyProfile)
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [skillInput, setSkillInput] = useState('')
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    let active = true
    getProfile()
      .then(({ user }) => {
        if (!active) return
        const next = { ...emptyProfile, ...user, skills: Array.isArray(user.skills) ? user.skills : [] }
        setProfile(next)
        setSavedProfile(next)
      })
      .catch((error) => setFeedback(error.response?.data?.message || 'Unable to load your profile.'))
      .finally(() => active && setIsLoading(false))
    return () => { active = false }
  }, [])

  const isDirty = JSON.stringify(profile) !== JSON.stringify(savedProfile)

  useEffect(() => {
    if (!isDirty) return undefined
    const protectUnsavedChanges = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', protectUnsavedChanges)
    return () => window.removeEventListener('beforeunload', protectUnsavedChanges)
  }, [isDirty])

  const completion = useMemo(() => {
    const fields = ['name', 'phone', 'location', 'headline', 'about', 'careerStatus', 'targetRole', 'linkedinUrl', 'githubUrl', 'portfolioUrl']
    const completed = fields.filter((field) => String(profile[field] || '').trim()).length
    return Math.round(((completed + (profile.skills?.length ? 1 : 0)) / (fields.length + 1)) * 100)
  }, [profile])

  const initials = profile.name
    ? profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
    : 'CP'

  const handleChange = (event) => {
    const { name, value } = event.target
    setProfile((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setFeedback('')
  }

  const addSkill = () => {
    const skill = skillInput.trim()
    if (!skill || profile.skills.length >= 20) return
    if (!profile.skills.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      setProfile((current) => ({ ...current, skills: [...current.skills, skill] }))
    }
    setSkillInput('')
  }

  const validate = () => {
    const nextErrors = {}
    if (!profile.name.trim()) nextErrors.name = 'Full name is required.'
    else if (profile.name.trim().length > 100) nextErrors.name = 'Name must be at most 100 characters.'
    if (profile.about.length > 1500) nextErrors.about = 'About must be at most 1500 characters.'
    ;['linkedinUrl', 'githubUrl', 'portfolioUrl'].forEach((field) => {
      if (profile[field] && !urlPattern.test(profile[field])) nextErrors[field] = 'Enter a valid HTTP or HTTPS URL.'
    })
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!validate()) return
    setIsSaving(true)
    setFeedback('')
    try {
      const { user } = await updateProfile(profile)
      const next = { ...emptyProfile, ...user, skills: Array.isArray(user.skills) ? user.skills : [] }
      setProfile(next)
      setSavedProfile(next)
      updateUser(next)
      setIsEditing(false)
      setFeedback('Profile updated successfully.')
    } catch (error) {
      setFeedback(error.response?.data?.message || 'Unable to save your profile.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setProfile(savedProfile)
    setErrors({})
    setSkillInput('')
    setIsEditing(false)
    setFeedback('')
  }

  if (isLoading) {
    return <div className="page-loading" role="status"><span className="spinner" /> Loading profile...</div>
  }

  return (
    <div className="settings-page profile-page">
      <div className="page-heading-row">
        <div>
          <span className="eyebrow">Personal workspace</span>
          <h2>Profile</h2>
          <p>Manage the professional details used across CareerPilot AI.</p>
        </div>
        {!isEditing && <Button onClick={() => setIsEditing(true)} type="button">Edit profile</Button>}
      </div>

      {feedback && <div className={`form-alert ${feedback.includes('successfully') ? 'form-alert--success' : 'form-alert--error'}`} role="status">{feedback}</div>}

      <section className="profile-hero-card">
        <div className="profile-hero-main">
          <div className="profile-page-avatar" aria-label={`${profile.name || 'User'} avatar`}>{initials}</div>
          <div>
            <h3>{profile.name || 'CareerPilot member'}</h3>
            <p className="profile-email">{profile.email}</p>
            <p className="profile-headline">{profile.headline || 'Add a professional headline'}</p>
          </div>
        </div>
        <div className="completion-block" aria-label={`Profile ${completion}% complete`}>
          <div className="completion-copy"><span>Profile completion</span><strong>{completion}%</strong></div>
          <div className="completion-track"><span style={{ width: `${completion}%` }} /></div>
        </div>
      </section>

      <form onSubmit={handleSave} noValidate>
        <section className="settings-card">
          <div className="settings-card-heading">
            <div><span className="settings-card-icon">P</span><div><h3>Professional information</h3><p>Your core career profile details.</p></div></div>
          </div>
          <div className="profile-form-grid">
            <label className="settings-field"><span>Full name</span><input name="name" value={profile.name} onChange={handleChange} disabled={!isEditing} autoComplete="name" /><small className="field-error">{errors.name}</small></label>
            <label className="settings-field"><span>Email address</span><input value={profile.email} disabled /><small>Managed by account security.</small></label>
            <label className="settings-field"><span>Phone number</span><input name="phone" value={profile.phone} onChange={handleChange} disabled={!isEditing} autoComplete="tel" /></label>
            <label className="settings-field"><span>Location</span><input name="location" value={profile.location} onChange={handleChange} disabled={!isEditing} placeholder="City, Country" /></label>
            <label className="settings-field settings-field--wide"><span>Professional headline</span><input name="headline" value={profile.headline} onChange={handleChange} disabled={!isEditing} maxLength={160} placeholder="e.g. Frontend developer focused on accessible products" /></label>
            <label className="settings-field settings-field--wide"><span>About</span><textarea name="about" value={profile.about} onChange={handleChange} disabled={!isEditing} maxLength={1500} rows={5} placeholder="Summarize your experience, interests, and career goals." /><small className="field-meta">{profile.about.length}/1500</small><small className="field-error">{errors.about}</small></label>
            <label className="settings-field"><span>Current career status</span><select name="careerStatus" value={profile.careerStatus} onChange={handleChange} disabled={!isEditing}><option value="">Select status</option>{careerStatuses.map((status) => <option key={status}>{status}</option>)}</select></label>
            <label className="settings-field"><span>Target job role</span><input name="targetRole" value={profile.targetRole} onChange={handleChange} disabled={!isEditing} placeholder="e.g. Product Designer" /></label>
          </div>

          <div className="skills-field settings-field settings-field--wide">
            <span>Skills</span>
            <div className="skill-input-row">
              <input value={skillInput} onChange={(event) => setSkillInput(event.target.value)} disabled={!isEditing} onKeyDown={(event) => {               if (event.key === 'Enter') { event.preventDefault(); addSkill() } }} placeholder="Add a skill" />
              {isEditing && <button className="chip-add-button" type="button" onClick={addSkill} disabled={!skillInput.trim() || profile.skills.length >= 20}>Add</button>}
            </div>
            <div className="skill-chips">{profile.skills.length ? profile.skills.map((skill) => <span className="skill-chip" key={skill}>{skill}{isEditing && <button type="button" aria-label={`Remove ${skill}`} onClick={() => setProfile((current) => ({ ...current, skills: current.skills.filter((item) => item !== skill) }))}>×</button>}</span>) : <small>No skills added yet.</small>}</div>
          </div>

          <div className="profile-form-grid profile-links">
            <label className="settings-field"><span>LinkedIn URL</span><input name="linkedinUrl" value={profile.linkedinUrl} onChange={handleChange} disabled={!isEditing} placeholder="https://linkedin.com/in/..." /><small className="field-error">{errors.linkedinUrl}</small></label>
            <label className="settings-field"><span>GitHub URL</span><input name="githubUrl" value={profile.githubUrl} onChange={handleChange} disabled={!isEditing} placeholder="https://github.com/..." /><small className="field-error">{errors.githubUrl}</small></label>
            <label className="settings-field"><span>Portfolio website</span><input name="portfolioUrl" value={profile.portfolioUrl} onChange={handleChange} disabled={!isEditing} placeholder="https://yourportfolio.com" /><small className="field-error">{errors.portfolioUrl}</small></label>
          </div>

          {isEditing && <div className="form-actions"><Button variant="secondary" type="button" onClick={handleCancel} disabled={isSaving}>Cancel</Button><Button type="submit" loading={isSaving} loadingLabel="Saving...">Save changes</Button></div>}
        </section>
      </form>
    </div>
  )
}

export default Profile

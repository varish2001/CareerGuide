import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../components/Sidebar'
import Button from '../components/Button'
import { createJob, deleteJob, getJobs, updateJob } from '../services/jobService'

const initialForm = () => ({
  company: '',
  position: '',
  location: '',
  jobType: 'Full-time',
  status: 'Applied',
  applicationDate: new Date().toISOString().slice(0, 10),
  jobUrl: '',
  notes: '',
})

const statuses = ['Applied', 'Interview', 'Offer', 'Rejected', 'Withdrawn']
const jobTypes = ['Full-time', 'Part-time', 'Internship', 'Contract']

const formatDate = (date) => {
  if (!date) return 'Date unavailable'
  const parsedDate = String(date).includes('T') ? new Date(date) : new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(parsedDate)
}

const getSafeJobUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

const getErrorMessage = (error, subject = 'applications') => {
  if (!error.response) return `Unable to connect to the server. Please try again.`
  if (error.response.status === 401) return 'Your session has expired. Please sign in again.'
  if (error.response.data?.message) return error.response.data.message
  if (subject.startsWith('add')) return 'Unable to add this application. Please try again.'
  if (subject.startsWith('update')) return 'Unable to update this application. Please try again.'
  return `Unable to load ${subject}. Please try again.`
}

const StatusBadge = ({ status }) => <span className={`dashboard-status dashboard-status--${status.toLowerCase()}`}>{status}</span>

const JobForm = ({ form, isEditing, isSubmitting, error, onChange, onCancel, onSubmit }) => (
  <div className="tracker-modal-backdrop" role="presentation">
    <section className="tracker-modal" role="dialog" aria-modal="true" aria-labelledby="job-form-title">
      <div className="tracker-modal-heading">
        <div><span className="dashboard-section-kicker">Application details</span><h2 id="job-form-title">{isEditing ? 'Edit Application' : 'Add Application'}</h2></div>
        <button className="tracker-close-button" type="button" aria-label="Close application form" onClick={onCancel}>×</button>
      </div>
      {error && <div className="form-alert form-alert--error" role="alert">{error}</div>}
      <form className="tracker-form" onSubmit={onSubmit} noValidate>
        <label className="tracker-field"><span>Company <b>*</b></span><input name="company" value={form.company} onChange={onChange} placeholder="Company name" autoComplete="organization" /></label>
        <label className="tracker-field"><span>Position <b>*</b></span><input name="position" value={form.position} onChange={onChange} placeholder="Role or job title" /></label>
        <label className="tracker-field"><span>Location</span><input name="location" value={form.location} onChange={onChange} placeholder="Remote, city, or region" /></label>
        <label className="tracker-field"><span>Job type</span><select name="jobType" value={form.jobType} onChange={onChange}>{jobTypes.map((jobType) => <option key={jobType}>{jobType}</option>)}</select></label>
        <label className="tracker-field"><span>Status</span><select name="status" value={form.status} onChange={onChange}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
        <label className="tracker-field"><span>Application date</span><input name="applicationDate" value={form.applicationDate} onChange={onChange} type="date" /></label>
        <label className="tracker-field tracker-field--wide"><span>Job URL</span><input name="jobUrl" value={form.jobUrl} onChange={onChange} placeholder="https://company.com/job" type="url" /></label>
        <label className="tracker-field tracker-field--wide"><span>Notes</span><textarea name="notes" value={form.notes} onChange={onChange} placeholder="Add useful context for this opportunity" rows="3" /></label>
        <div className="tracker-modal-actions"><Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button><Button loading={isSubmitting} loadingLabel={isEditing ? 'Saving...' : 'Adding...'} type="submit">{isEditing ? 'Save changes' : 'Add Application'}</Button></div>
      </form>
    </section>
  </div>
)

const ApplicationTracker = () => {
  const [jobs, setJobs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [jobTypeFilter, setJobTypeFilter] = useState('')
  const [form, setForm] = useState(initialForm)
  const [editingJob, setEditingJob] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [deletingJob, setDeletingJob] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const loadJobs = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      setJobs(await getJobs())
    } catch (error) {
      setLoadError(getErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadJobs()
  }, [])

  useEffect(() => {
    if (!feedback) return undefined
    const timer = window.setTimeout(() => setFeedback(''), 3500)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase()
    return jobs.filter((job) => {
      const matchesSearch = !query || String(job.company || '').toLowerCase().includes(query) || String(job.position || '').toLowerCase().includes(query)
      const matchesStatus = !statusFilter || job.status === statusFilter
      const matchesJobType = !jobTypeFilter || job.jobType === jobTypeFilter
      return matchesSearch && matchesStatus && matchesJobType
    })
  }, [jobs, search, statusFilter, jobTypeFilter])

  const counts = statuses.reduce((result, status) => ({ ...result, [status]: jobs.filter((job) => job.status === status).length }), {})
  const hasFilters = Boolean(search || statusFilter || jobTypeFilter)

  const openCreate = () => {
    setEditingJob(null)
    setForm(initialForm())
    setFormError('')
    setIsFormOpen(true)
  }

  const openEdit = (job) => {
    setEditingJob(job)
    setForm({ ...initialForm(), ...job, applicationDate: job.applicationDate ? new Date(job.applicationDate).toISOString().slice(0, 10) : initialForm().applicationDate })
    setFormError('')
    setIsFormOpen(true)
  }

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return
    const payload = { ...form, company: form.company.trim(), position: form.position.trim(), location: form.location.trim(), jobUrl: form.jobUrl.trim(), notes: form.notes.trim() }
    if (!payload.company) return setFormError('Company name is required.')
    if (!payload.position) return setFormError('Position is required.')
    if (payload.jobUrl) {
      try { new URL(payload.jobUrl) } catch { return setFormError('Please enter a valid URL.') }
    }

    setIsSubmitting(true)
    setFormError('')
    try {
      if (editingJob) {
        await updateJob(editingJob._id, payload)
        setFeedback('Application updated successfully.')
      } else {
        await createJob(payload)
        setFeedback('Application added successfully.')
      }
      setIsFormOpen(false)
      setForm(initialForm())
      await loadJobs()
    } catch (error) {
      setFormError(getErrorMessage(error, editingJob ? 'update this application' : 'add this application'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingJob || isDeleting) return
    setIsDeleting(true)
    setDeleteError('')
    try {
      await deleteJob(deletingJob._id)
      setDeletingJob(null)
      setFeedback('Application deleted successfully.')
      await loadJobs()
    } catch (error) {
      setDeleteError(getErrorMessage(error, 'delete this application'))
    } finally {
      setIsDeleting(false)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('')
    setJobTypeFilter('')
  }

  return (
    <div className="tracker-page">
      <section className="tracker-header"><div><span className="eyebrow">Career progress</span><h2>Application Tracker</h2><p>Keep every opportunity organized and track your progress from application to offer.</p></div><Button size="lg" onClick={openCreate}>Add Application</Button></section>
      {feedback && <div className="tracker-feedback" role="status">{feedback}</div>}
      <section className="tracker-summary" aria-label="Application summary">{[['Total Applications', jobs.length, 'All tracked applications'], ['Applied', counts.Applied, 'Active applications'], ['Interviews', counts.Interview, 'Conversations started'], ['Offers', counts.Offer, 'Opportunities received']].map(([label, value, supporting]) => <article key={label}><span>{label}</span><strong>{value}</strong><small>{supporting}</small></article>)}</section>
      <section className="tracker-panel" aria-labelledby="applications-title">
        <div className="tracker-toolbar"><div><span className="dashboard-section-kicker">Your pipeline</span><h3 id="applications-title">All applications</h3></div><div className="tracker-controls"><label className="tracker-search"><span className="visually-hidden">Search company or position</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company or position..." /></label><label className="tracker-select"><span className="visually-hidden">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label><label className="tracker-select"><span className="visually-hidden">Filter by job type</span><select value={jobTypeFilter} onChange={(event) => setJobTypeFilter(event.target.value)}><option value="">All job types</option>{jobTypes.map((jobType) => <option key={jobType}>{jobType}</option>)}</select></label>{hasFilters && <button className="tracker-clear" type="button" onClick={clearFilters}>Clear filters</button>}</div></div>
        {loadError ? <div className="tracker-state tracker-state--error" role="alert"><h3>Unable to load applications.</h3><p>{loadError}</p><Button variant="secondary" onClick={loadJobs}>Try again</Button></div> : isLoading ? <div className="tracker-loading" role="status"><span className="spinner" /> Loading applications...</div> : filteredJobs.length === 0 ? <div className="tracker-state"><span className="dashboard-empty-icon"><Icon name="briefcase" /></span><h3>{hasFilters ? 'No applications found' : 'No applications yet'}</h3><p>{hasFilters ? 'Try changing your search or filters.' : 'Start tracking your job search so you can see your progress in one place.'}</p><Button variant="secondary" onClick={hasFilters ? clearFilters : openCreate}>{hasFilters ? 'Clear filters' : 'Add Application'}</Button></div> : <div className="tracker-table-wrap"><table className="tracker-table"><caption className="visually-hidden">Application tracker</caption><thead><tr><th>Company</th><th>Position</th><th>Location</th><th>Job type</th><th>Status</th><th>Applied</th><th>Actions</th></tr></thead><tbody>{filteredJobs.map((job) => <tr key={job._id}><td><strong>{job.company}</strong>{getSafeJobUrl(job.jobUrl) && <a href={getSafeJobUrl(job.jobUrl)} target="_blank" rel="noopener noreferrer">View job</a>}</td><td>{job.position}</td><td>{job.location || '—'}</td><td>{job.jobType || 'Full-time'}</td><td><StatusBadge status={job.status} /></td><td>{formatDate(job.applicationDate)}</td><td><div className="tracker-row-actions"><button type="button" onClick={() => openEdit(job)}>Edit</button><button className="tracker-danger-action" type="button" onClick={() => { setDeleteError(''); setDeletingJob(job) }}>Delete</button></div></td></tr>)}</tbody></table></div>}
      </section>
      {isFormOpen && <JobForm form={form} isEditing={Boolean(editingJob)} isSubmitting={isSubmitting} error={formError} onChange={handleChange} onCancel={() => setIsFormOpen(false)} onSubmit={handleSubmit} />}
      {deletingJob && <div className="tracker-modal-backdrop" role="presentation"><section className="tracker-modal tracker-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title"><span className="tracker-confirm-icon">!</span><h2 id="delete-title">Delete application?</h2><p>Are you sure you want to remove this application? This action cannot be undone.</p>{deleteError && <div className="form-alert form-alert--error" role="alert">{deleteError}</div>}<div className="tracker-modal-actions"><Button variant="ghost" type="button" disabled={isDeleting} onClick={() => { setDeletingJob(null); setDeleteError('') }}>Cancel</Button><Button variant="danger" loading={isDeleting} loadingLabel="Deleting..." onClick={handleDelete}>Delete</Button></div></section></div>}
    </div>
  )
}

export default ApplicationTracker

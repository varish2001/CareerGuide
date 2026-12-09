import { useEffect, useState } from 'react'
import { Doughnut } from 'react-chartjs-2'
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from 'chart.js'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Sidebar'
import useAuth from '../hooks/useAuth'
import { getDashboardStats } from '../services/dashboardService'
import { getJobs } from '../services/jobService'

ChartJS.register(ArcElement, Tooltip, Legend)

const statusItems = [
  { key: 'applied', label: 'Applied', icon: 'briefcase', tone: 'neutral' },
  { key: 'interviews', label: 'Interview', icon: 'message', tone: 'warning' },
  { key: 'offers', label: 'Offers', icon: 'spark', tone: 'success' },
  { key: 'rejected', label: 'Rejected', icon: 'file', tone: 'danger' },
  { key: 'withdrawn', label: 'Withdrawn', icon: 'file', tone: 'muted' },
]

const statItems = [
  { key: 'totalApplications', label: 'Total applications', supporting: 'All tracked applications', icon: 'grid', tone: 'primary' },
  { key: 'applied', label: 'Applied', supporting: 'Active applications', icon: 'briefcase', tone: 'neutral' },
  { key: 'interviews', label: 'Interviews', supporting: 'Conversations started', icon: 'message', tone: 'warning' },
  { key: 'offers', label: 'Offers', supporting: 'Opportunities received', icon: 'spark', tone: 'success' },
  { key: 'rejected', label: 'Rejected', supporting: 'Closed applications', icon: 'file', tone: 'danger' },
  { key: 'withdrawn', label: 'Withdrawn', supporting: 'Applications withdrawn', icon: 'file', tone: 'muted' },
]

const formatDate = (date) => {
  if (!date) return 'Date unavailable'

  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date))
}

const getErrorMessage = (error) => {
  if (!error.response) return 'Unable to connect to the server. Please try again.'
  return 'Unable to load your dashboard. Please try again.'
}

const StatusBadge = ({ status }) => {
  const tone = status.toLowerCase()
  return <span className={`dashboard-status dashboard-status--${tone}`}>{status}</span>
}

const StatCard = ({ item, value }) => (
  <article className={`dashboard-stat dashboard-stat--${item.tone}`}>
    <div className="dashboard-stat-heading">
      <span>{item.label}</span>
      <span className="dashboard-stat-icon"><Icon name={item.icon} /></span>
    </div>
    <strong>{value}</strong>
    <small>{item.supporting}</small>
  </article>
)

const Dashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [jobs, setJobs] = useState([])
  const [statsError, setStatsError] = useState('')
  const [jobsError, setJobsError] = useState('')
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [isLoadingJobs, setIsLoadingJobs] = useState(true)

  const loadStats = async () => {
    setIsLoadingStats(true)
    setStatsError('')

    try {
      setStats(await getDashboardStats())
    } catch (error) {
      setStatsError(getErrorMessage(error))
    } finally {
      setIsLoadingStats(false)
    }
  }

  const loadJobs = async () => {
    setIsLoadingJobs(true)
    setJobsError('')

    try {
      setJobs(await getJobs())
    } catch (error) {
      setJobsError(getErrorMessage(error).replace('dashboard', 'applications'))
    } finally {
      setIsLoadingJobs(false)
    }
  }

  useEffect(() => {
    loadStats()
    loadJobs()
  }, [])

  const recentJobs = [...jobs]
    .sort((firstJob, secondJob) => new Date(secondJob.createdAt || secondJob.applicationDate) - new Date(firstJob.createdAt || firstJob.applicationDate))
    .slice(0, 5)
  const hasApplications = Boolean(stats?.totalApplications)
  const chartValues = statusItems.map((item) => stats?.[item.key] || 0)
  const chartData = {
    labels: statusItems.map((item) => item.label),
    datasets: [{
      data: chartValues,
      backgroundColor: ['#147d78', '#f59e0b', '#10b981', '#ef4444', '#9aa9a8'],
      borderColor: '#ffffff',
      borderWidth: 3,
      hoverOffset: 5,
    }],
  }
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { color: '#617272', usePointStyle: true, padding: 18 } },
      tooltip: { callbacks: { label: (context) => ` ${context.label}: ${context.raw}` } },
    },
  }

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <span className="eyebrow">Overview</span>
          <h2>{user?.name ? `Welcome back, ${user.name.split(' ')[0]}` : 'Welcome back'}</h2>
          <p>Track your applications, improve your resume, and prepare for your next opportunity.</p>
        </div>
        <button className="dashboard-primary-action" type="button" onClick={() => navigate('/applications')}>Add application</button>
      </section>

      <section aria-labelledby="dashboard-stats-title">
        <div className="dashboard-section-heading"><div><span className="dashboard-section-kicker">Your progress</span><h3 id="dashboard-stats-title">Application overview</h3></div></div>
        {statsError ? (
          <div className="dashboard-feedback dashboard-feedback--error" role="alert"><strong>Unable to load your dashboard.</strong><span>{statsError}</span><button type="button" onClick={loadStats}>Try again</button></div>
        ) : isLoadingStats ? (
          <div className="dashboard-stat-grid" aria-label="Loading dashboard statistics" aria-busy="true">{statItems.map((item) => <div className="dashboard-stat-skeleton" key={item.key} />)}</div>
        ) : (
          <div className="dashboard-stat-grid">{statItems.map((item) => <StatCard item={item} key={item.key} value={stats[item.key] || 0} />)}</div>
        )}
      </section>

      {!isLoadingStats && !statsError && !hasApplications && (
        <section className="dashboard-empty-state">
          <span className="dashboard-empty-icon"><Icon name="briefcase" /></span>
          <div><h3>No applications yet</h3><p>Start tracking your job applications and your career progress will appear here.</p></div>
          <button className="dashboard-secondary-action" type="button" onClick={() => navigate('/applications')}>Add your first application</button>
        </section>
      )}

      <div className="dashboard-content-grid">
        <section className="dashboard-panel pipeline-panel" aria-labelledby="pipeline-title">
          <div className="dashboard-panel-heading"><div><span className="dashboard-section-kicker">At a glance</span><h3 id="pipeline-title">Application pipeline</h3></div><span className="dashboard-panel-meta">{stats?.totalApplications || 0} total</span></div>
          {isLoadingStats ? <div className="dashboard-chart-skeleton" aria-label="Loading application pipeline" /> : statsError ? <p className="dashboard-muted-copy">Pipeline data is unavailable right now.</p> : hasApplications ? <div className="dashboard-chart"><Doughnut aria-label="Application status distribution" data={chartData} options={chartOptions} /></div> : <p className="dashboard-muted-copy">Your pipeline will appear after you add an application.</p>}
        </section>

        <section className="dashboard-panel quick-actions-panel" aria-labelledby="actions-title">
          <div className="dashboard-panel-heading"><div><span className="dashboard-section-kicker">Keep moving</span><h3 id="actions-title">Quick actions</h3></div></div>
          <div className="dashboard-actions-list">
            <button type="button" onClick={() => navigate('/applications')}><span className="action-icon action-icon--primary"><Icon name="briefcase" /></span><span><strong>Add application</strong><small>Keep your pipeline current</small></span><span className="action-arrow">→</span></button>
            <button type="button" onClick={() => navigate('/resumes')}><span className="action-icon action-icon--success"><Icon name="file" /></span><span><strong>Review resumes</strong><small>Manage your career materials</small></span><span className="action-arrow">→</span></button>
            <button type="button" onClick={() => navigate('/ai-tools')}><span className="action-icon action-icon--warning"><Icon name="spark" /></span><span><strong>Explore AI tools</strong><small>Prepare your next application</small></span><span className="action-arrow">→</span></button>
          </div>
        </section>
      </div>

      <section className="dashboard-panel recent-panel" aria-labelledby="recent-title">
        <div className="dashboard-panel-heading"><div><span className="dashboard-section-kicker">Latest activity</span><h3 id="recent-title">Recent applications</h3></div><button className="dashboard-text-action" type="button" onClick={() => navigate('/applications')}>View all</button></div>
        {isLoadingJobs ? <div className="recent-loading" aria-label="Loading recent applications" aria-busy="true"><span className="spinner" /> Loading recent applications...</div> : jobsError ? <div className="dashboard-feedback dashboard-feedback--compact" role="alert"><span>{jobsError}</span><button type="button" onClick={loadJobs}>Try again</button></div> : recentJobs.length === 0 ? <div className="recent-empty"><p>No applications yet.</p><span>Start tracking your applications to see them here.</span><button className="dashboard-secondary-action" type="button" onClick={() => navigate('/applications')}>Add application</button></div> : <div className="recent-table-wrap"><table className="recent-table"><caption className="visually-hidden">Your five most recent job applications</caption><thead><tr><th>Company</th><th>Position</th><th>Status</th><th>Date</th></tr></thead><tbody>{recentJobs.map((job) => <tr key={job._id}><td>{job.company}</td><td>{job.position}</td><td><StatusBadge status={job.status} /></td><td>{formatDate(job.applicationDate || job.createdAt)}</td></tr>)}</tbody></table></div>}
      </section>

      <section className="dashboard-ai-callout"><span className="dashboard-ai-icon"><Icon name="spark" /></span><div><span className="dashboard-section-kicker">CareerPilot AI</span><h3>Prepare smarter for what comes next.</h3><p>Use your career workspace to strengthen applications, refine resumes, and prepare with more confidence.</p></div><button type="button" onClick={() => navigate('/ai-tools')}>Explore AI tools</button></section>
    </div>
  )
}

export default Dashboard
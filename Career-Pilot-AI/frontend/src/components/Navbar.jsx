import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from './Sidebar'
import useAuth from '../hooks/useAuth'

const pageNames = {
	'/dashboard': 'Dashboard',
	'/applications': 'Applications',
	'/resumes': 'Resumes',
	'/ai-tools': 'AI Tools',
	'/interview-prep': 'Interview Prep',
	'/settings': 'Settings',
	'/profile': 'Profile',
}

const Navbar = ({ onMenuClick }) => {
	const { pathname } = useLocation()
	const navigate = useNavigate()
	const { user, logout } = useAuth()
	const pageName = pageNames[pathname] || 'Workspace'

	const handleLogout = () => {
		logout()
		navigate('/login', { replace: true })
	}

	return (
		<header className="app-navbar">
			<div className="navbar-context">
				<button className="menu-button" type="button" onClick={onMenuClick} aria-label="Open navigation menu">
					<span /><span /><span />
				</button>
				<div>
					<p className="navbar-kicker">Career workspace</p>
					<h1>{pageName}</h1>
				</div>
			</div>

			<div className="navbar-actions">
				<span className="navbar-status"><span className="status-dot" /> All systems operational</span>
				<Link className="profile-chip" to="/profile" aria-label="Open profile">
					<span className="profile-avatar">{user?.name?.slice(0, 2).toUpperCase() || 'CP'}</span>
					<span className="profile-copy"><strong>{user?.name || 'Career builder'}</strong><small>{user?.email || 'CareerPilot AI'}</small></span>
					<Icon name="user" />
				</Link>
				<button className="logout-button" type="button" onClick={handleLogout}>Sign out</button>
			</div>
		</header>
	)
}

export default Navbar

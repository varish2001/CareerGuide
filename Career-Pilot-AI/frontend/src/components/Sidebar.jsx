import { NavLink } from 'react-router-dom'

const navigationGroups = [
	{
		label: 'Main',
		items: [
			{ label: 'Dashboard', to: '/dashboard', icon: 'grid' },
			{ label: 'Applications', to: '/applications', icon: 'briefcase' },
			{ label: 'Resumes', to: '/resumes', icon: 'file' },
			{ label: 'AI Tools', to: '/ai-tools', icon: 'spark', badge: 'AI' },
			{ label: 'Cover Letter', to: '/ai/cover-letter', icon: 'spark' },
			{ label: 'Interview Prep', to: '/interview-prep', icon: 'message' },
		],
	},
	{
		label: 'Workspace',
		items: [
			{ label: 'Settings', to: '/settings', icon: 'settings' },
			{ label: 'Profile', to: '/profile', icon: 'user' },
		],
	},
]

const Icon = ({ name }) => {
	const paths = {
		grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
		briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
		file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
		spark: <><path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z" /><path d="m19 16 .6 2.4L22 19l-2.4.6L19 22l-.6-2.4L16 19l2.4-.6z" /></>,
		message: <><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.6 8.6 0 0 1-3-.5L4 20l1.5-4A7.2 7.2 0 0 1 4 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z" /><path d="M9 11h.01M12 11h.01M15 11h.01" /></>,
		settings: <><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" /><path d="m19.4 15 .1.1a2 2 0 0 1-2.8 2.8l-.1-.1a2 2 0 0 0-3.4 1.4v.3a2 2 0 0 1-4 0v-.2a2 2 0 0 0-3.4-1.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A2 2 0 0 0 3.7 12a2 2 0 0 0-.1-.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A2 2 0 0 0 9.8 7a2 2 0 0 0 .7-.1h.1a2 2 0 1 1 2.8-2.8l.1.1A2 2 0 0 0 16.9 7a2 2 0 0 0 .7.1h.1a2 2 0 1 1 2.8 2.8l-.1.1A2 2 0 0 0 19.3 12a2 2 0 0 0 .1.7Z" /></>,
		user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
	}

	return <svg aria-hidden="true" className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

const Sidebar = ({ isOpen, onNavigate }) => (
	<aside className={`app-sidebar ${isOpen ? 'app-sidebar--open' : ''}`} aria-label="Primary navigation">
		<div className="sidebar-brand">
			<span className="brand-mark" aria-hidden="true">C</span>
			<span className="brand-name">CareerPilot <strong>AI</strong></span>
		</div>

		<nav className="sidebar-nav">
			{navigationGroups.map((group) => (
				<div className="nav-group" key={group.label}>
					<p className="nav-group-label">{group.label}</p>
					<div className="nav-items">
						{group.items.map((item) => (
							<NavLink
								className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}
								end
								key={item.to}
								onClick={onNavigate}
								to={item.to}
							>
								<Icon name={item.icon} />
								<span>{item.label}</span>
								{item.badge && <span className="nav-badge">{item.badge}</span>}
							</NavLink>
						))}
					</div>
				</div>
			))}
		</nav>

		<div className="sidebar-footer">
			<div className="sidebar-status"><span className="status-dot" /> Workspace ready</div>
			<p>Build your next career move.</p>
		</div>
	</aside>
)

export { Icon }
export default Sidebar

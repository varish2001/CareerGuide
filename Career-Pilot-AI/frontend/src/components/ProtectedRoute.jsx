import { Navigate, Outlet, useLocation } from 'react-router-dom'
import useAuth from '../hooks/useAuth'

const ProtectedRoute = () => {
	const { isAuthenticated, isInitializing } = useAuth()
	const location = useLocation()

	if (isInitializing) {
		return <div className="auth-check" role="status"><span className="spinner" /> Checking authentication...</div>
	}

	if (!isAuthenticated) {
		return <Navigate replace state={{ from: location }} to="/login" />
	}

	return <Outlet />
}

export default ProtectedRoute
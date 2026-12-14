import { useCallback, useEffect, useState } from 'react'
import AuthContext from './authContext'
import { clearToken, getProfile, getToken, login as loginRequest, register as registerRequest, setToken } from '../services/authService'

export const AuthProvider = ({ children }) => {
	const [user, setUser] = useState(null)
	const [isInitializing, setIsInitializing] = useState(true)

	useEffect(() => {
		const restoreSession = async () => {
			if (!getToken()) {
				setIsInitializing(false)
				return
			}

			try {
				const response = await getProfile()
				setUser(response.user)
			} catch {
				clearToken()
				setUser(null)
			} finally {
				setIsInitializing(false)
			}
		}

		restoreSession()
	}, [])

	useEffect(() => {
		const handleUnauthorized = () => {
			clearToken()
			setUser(null)
		}
		window.addEventListener('career-pilot:unauthorized', handleUnauthorized)
		return () => window.removeEventListener('career-pilot:unauthorized', handleUnauthorized)
	}, [])

	const login = async (credentials) => {
		const response = await loginRequest(credentials)
		if (response?.token) {
			setToken(response.token)
		}
		setUser(response.user)
		return response
	}

	const updateUser = useCallback((nextUser) => {
		setUser((current) => ({ ...current, ...nextUser }))
	}, [])

	const register = (details) => registerRequest(details)

	const logout = () => {
		clearToken()
		setUser(null)
	}

	return (
		<AuthContext.Provider value={{ user, isInitializing, isAuthenticated: Boolean(user), login, register, logout, updateUser }}>
			{children}
		</AuthContext.Provider>
	)
}

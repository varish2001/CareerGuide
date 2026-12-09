import api from '../utils/api'

export const TOKEN_KEY = 'careerPilotToken'

export const getToken = () => localStorage.getItem(TOKEN_KEY)

export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)

export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export const login = async (credentials) => {
	const { data } = await api.post('/auth/login', credentials)
	return data
}

export const register = async (details) => {
	const { data } = await api.post('/auth/register', details)
	return data
}

export const getProfile = async () => {
	const { data } = await api.get('/auth/profile')
	return data
}

export const updateProfile = async (profile) => {
	const { data } = await api.patch('/auth/profile', profile)
	return data
}

export const updatePreferences = async (preferences) => {
	const { data } = await api.patch('/auth/preferences', preferences)
	return data
}

export const changePassword = async (passwordDetails) => {
	const { data } = await api.patch('/auth/password', passwordDetails)
	return data
}

export const getAuthErrorMessage = (error, fallback) => {
	if (!error.response) {
		return 'Unable to connect to the server. Please try again.'
	}

	if (error.response.status === 401) {
		return 'Invalid email or password.'
	}

	if (error.response.status === 400 && error.response.data?.message === 'User already exists') {
		return 'An account with this email already exists.'
	}

	return fallback
}

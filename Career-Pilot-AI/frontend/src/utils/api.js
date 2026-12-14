import axios from 'axios'

const PUBLIC_AUTH_PATHS = new Set(['/auth/login', '/auth/register'])

export const normalizeApiBaseUrl = (rawUrl) => {
	const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : ''
	if (!trimmed) return '/api'

	const withoutTrailingSlashes = trimmed.replace(/\/+$/, '')
	if (!withoutTrailingSlashes) return '/api'

	if (/^https?:\/\//i.test(withoutTrailingSlashes)) {
		try {
			const parsed = new URL(withoutTrailingSlashes)
			const cleanPath = parsed.pathname.replace(/\/+$/, '')
			parsed.pathname = cleanPath || '/api'
			return parsed.toString().replace(/\/+$/, '')
		} catch {
			return withoutTrailingSlashes
		}
	}

	return withoutTrailingSlashes
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env?.VITE_API_URL)

const isPublicAuthRequest = (url = '') => {
	const cleanPath = String(url).split('?')[0]
	return PUBLIC_AUTH_PATHS.has(cleanPath)
}

const getStoredToken = () => {
	const raw = localStorage.getItem('careerPilotToken')?.trim()
	if (!raw || raw === 'undefined' || raw === 'null') {
		if (raw) localStorage.removeItem('careerPilotToken')
		return null
	}
	return raw
}

const api = axios.create({
	baseURL: API_BASE_URL,
	headers: {
		'Content-Type': 'application/json',
	},
})

api.interceptors.request.use((config) => {
	if (isPublicAuthRequest(config.url)) {
		if (config.headers?.Authorization) {
			delete config.headers.Authorization
		}
		return config
	}

	const token = getStoredToken()

	if (token) {
		config.headers.Authorization = 'Bearer ' + token
	} else if (config.headers?.Authorization) {
		delete config.headers.Authorization
	}

	return config
})

api.interceptors.response.use(
	(response) => response,
	(error) => {
		if (error.response?.status === 401 && !isPublicAuthRequest(error.config?.url)) {
			localStorage.removeItem('careerPilotToken')
			window.dispatchEvent(new CustomEvent('career-pilot:unauthorized'))
		}

		return Promise.reject(error)
	}
)

export default api

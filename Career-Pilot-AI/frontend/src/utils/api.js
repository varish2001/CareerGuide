import axios from 'axios'

const api = axios.create({
	baseURL: import.meta.env.VITE_API_URL || '/api',
	headers: {
		'Content-Type': 'application/json',
	},
})

api.interceptors.request.use((config) => {
	const token = localStorage.getItem('careerPilotToken')?.trim()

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
		if (error.response?.status === 401) {
			localStorage.removeItem('careerPilotToken')
			window.dispatchEvent(new CustomEvent('career-pilot:unauthorized'))
		}

		return Promise.reject(error)
	}
)

export default api

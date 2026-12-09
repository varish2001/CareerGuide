import api from '../utils/api'

export const getJobs = async (filters = {}) => {
	const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
	const { data } = await api.get('/jobs', { params })
	return data.jobs
}

export const createJob = async (job) => {
	const { data } = await api.post('/jobs', job)
	return data.job
}

export const updateJob = async (id, job) => {
	const editableFields = ['company', 'position', 'location', 'jobType', 'status', 'applicationDate', 'jobUrl', 'notes']
	const updates = Object.fromEntries(editableFields
		.filter((field) => Object.prototype.hasOwnProperty.call(job, field))
		.map((field) => [field, job[field]]))
	const { data } = await api.put(`/jobs/${id}`, updates)
	return data.job
}

export const deleteJob = async (id) => {
	const { data } = await api.delete(`/jobs/${id}`)
	return data
}

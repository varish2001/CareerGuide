import api from '../utils/api'

export const getResumes = async () => {
	const { data } = await api.get('/resumes')
	return data.resumes
}

export const deleteResume = async (resumeId) => {
	const { data } = await api.delete(`/resumes/${resumeId}`)
	return data
}

export const uploadResume = async (file) => {
	const formData = new FormData()
	formData.append('resume', file)

	const { data } = await api.post('/resumes/upload', formData, {
		headers: { 'Content-Type': 'multipart/form-data' },
	})

	return data.resume
}

const requestResumePdf = (resumeId, download = false) => api.get(
	`/resumes/${resumeId}/file`,
	{
		params: download ? { download: 'true' } : undefined,
		responseType: 'blob',
	}
)

export const openResumePdf = async (resumeId) => {
	const tab = window.open('about:blank', '_blank')
	if (!tab) throw new Error('POPUP_BLOCKED')
	tab.opener = null

	try {
		const { data } = await requestResumePdf(resumeId)
		if (data.type !== 'application/pdf') throw new Error('INVALID_PDF_RESPONSE')

		const fileUrl = URL.createObjectURL(data)
		tab.location.replace(fileUrl)
		window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60_000)
	} catch (error) {
		tab.close()
		throw error
	}
}

export const downloadResumePdf = async (resumeId, fileName) => {
	const { data } = await requestResumePdf(resumeId, true)
	if (data.type !== 'application/pdf') throw new Error('INVALID_PDF_RESPONSE')

	const safeName = String(fileName || 'resume.pdf').replace(/[\\/\r\n\0]/g, '_').trim() || 'resume.pdf'
	const downloadName = /\.pdf$/i.test(safeName) ? safeName : `${safeName}.pdf`
	const fileUrl = URL.createObjectURL(data)
	const link = document.createElement('a')
	link.href = fileUrl
	link.download = downloadName
	document.body.appendChild(link)
	link.click()
	link.remove()
	window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60_000)
}

export const analyzeResume = async (resumeId, jobDescription = '') => {
	const { data } = await api.post(`/ai/analyze-resume/${resumeId}`, { jobDescription })
	return data.analysis
}

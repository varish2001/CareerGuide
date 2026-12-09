import api from '../utils/api'

export const generateCoverLetter = async ({ resumeId, company, position, jobDescription, relevantSkills, relevantExperience }) => {
	const { data } = await api.post('/ai/generate-cover-letter', {
		resumeId,
		company,
		position,
		jobDescription,
		relevantSkills,
		relevantExperience,
	})

	return data.coverLetter
}

import api from '../utils/api'

export const createInterviewSession = async (payload) => {
  const { data } = await api.post('/interview/sessions', payload)
  return data.session
}

export const getInterviewSessions = async () => {
  const { data } = await api.get('/interview/sessions')
  return data.sessions || []
}

export const getInterviewSession = async (sessionId) => {
  const { data } = await api.get(`/interview/sessions/${sessionId}`)
  return data.session
}

export const saveInterviewAnswers = async (sessionId, answers) => {
  const { data } = await api.put(`/interview/sessions/${sessionId}/answers`, { answers })
  return data.session
}

export const evaluateInterviewSession = async (sessionId, answers) => {
  const { data } = await api.post(`/interview/sessions/${sessionId}/evaluate`, { answers })
  return data.session
}

export const deleteInterviewSession = async (sessionId) => {
  const { data } = await api.delete(`/interview/sessions/${sessionId}`)
  return data
}

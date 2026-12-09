import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import { Icon } from '../components/Sidebar'
import { getResumes } from '../services/resumeService'
import { createInterviewSession, deleteInterviewSession, getInterviewSessions, saveInterviewAnswers, evaluateInterviewSession } from '../services/interviewService'

const defaultForm = {
  role: '',
  experienceLevel: 'Entry-level',
  interviewType: 'Mixed',
  difficulty: 'Medium',
  questionCount: 5,
  jobDescription: '',
  resumeId: '',
}

const STATUS_LABELS = {
  draft: 'Practice session',
  completed: 'Completed session',
}

const formatDate = (date) => {
  if (!date) return 'Recently'
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

const getSetupErrorMessage = (error) => {
  if (error.response?.status === 401) return 'Your session has expired. Please sign in again.'
  if (error.response?.data?.message) return error.response.data.message
  return 'Unable to build your interview session right now. Please try again.'
}

const InterviewPreparation = () => {
  const navigate = useNavigate()
  const [resumes, setResumes] = useState([])
  const [form, setForm] = useState(defaultForm)
  const [session, setSession] = useState(null)
  const [savedSessions, setSavedSessions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loadingResumes, setLoadingResumes] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [error, setError] = useState('')
  const [validation, setValidation] = useState({})

  useEffect(() => {
    let mounted = true

    Promise.all([getResumes(), getInterviewSessions()])
      .then(([resumeList, sessions]) => {
        if (!mounted) return
        setResumes(Array.isArray(resumeList) ? resumeList : [])
        setSavedSessions(Array.isArray(sessions) ? sessions : [])
      })
      .catch(() => {
        if (mounted) setError('Unable to load your resumes and saved sessions right now.')
      })
      .finally(() => {
        if (mounted) setLoadingResumes(false)
      })

    return () => { mounted = false }
  }, [])

  const currentQuestion = useMemo(() => {
    if (!session?.questions?.length) return null
    return session.questions[currentIndex] || null
  }, [session, currentIndex])

  const answeredCount = useMemo(() => {
    if (!session?.questions?.length) return 0
    return session.questions.filter((question) => String(question.answer || '').trim().length > 0).length
  }, [session])

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setValidation((current) => ({ ...current, [name]: '' }))
    setError('')
  }

  const validateForm = () => {
    const nextValidation = {}
    if (!form.role.trim()) nextValidation.role = 'Add a role or job title.'
    if (!form.experienceLevel) nextValidation.experienceLevel = 'Select an experience level.'
    if (!form.interviewType) nextValidation.interviewType = 'Choose an interview type.'
    if (!form.difficulty) nextValidation.difficulty = 'Choose a difficulty level.'
    if (!form.questionCount) nextValidation.questionCount = 'Pick a question count.'
    setValidation(nextValidation)
    return Object.keys(nextValidation).length === 0
  }

  const handleCreateSession = async (event) => {
    event.preventDefault()
    if (!validateForm() || isGenerating) return

    setIsGenerating(true)
    setError('')

    try {
      const createdSession = await createInterviewSession({
        role: form.role.trim(),
        experienceLevel: form.experienceLevel,
        interviewType: form.interviewType,
        difficulty: form.difficulty,
        questionCount: Number(form.questionCount),
        jobDescription: form.jobDescription.trim(),
        resumeId: form.resumeId || undefined,
      })

      setSession(createdSession)
      setCurrentIndex(0)
      setSavedSessions((current) => [createdSession, ...current])
      setForm(defaultForm)
    } catch (requestError) {
      setError(getSetupErrorMessage(requestError))
    } finally {
      setIsGenerating(false)
    }
  }

  const handleAnswerChange = (questionId, value) => {
    if (!session) return
    setSession((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.questionId === questionId ? { ...question, answer: value } : question,
      ),
    }))
  }

  const handleSaveAnswers = async () => {
    if (!session || isSaving) return
    setIsSaving(true)
    setError('')

    try {
      const answerPayload = session.questions.map((question) => ({
        questionId: question.questionId,
        answer: question.answer || '',
      }))
      const savedSession = await saveInterviewAnswers(session._id, answerPayload)
      setSession(savedSession)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save your answers right now.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleEvaluate = async () => {
    if (!session || isEvaluating || isSaving) return
    setIsEvaluating(true)
    setError('')

    try {
      const answerPayload = session.questions.map((question) => ({
        questionId: question.questionId,
        answer: question.answer || '',
      }))
      const evaluatedSession = await evaluateInterviewSession(session._id, answerPayload)
      setSession(evaluatedSession)
      setSavedSessions((current) => [evaluatedSession, ...current.filter((item) => item._id !== evaluatedSession._id)])
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to evaluate your interview answers.')
    } finally {
      setIsEvaluating(false)
    }
  }

  const handleDeleteSession = async (sessionId) => {
    if (!sessionId) return
    try {
      await deleteInterviewSession(sessionId)
      setSavedSessions((current) => current.filter((item) => item._id !== sessionId))
      if (session?._id === sessionId) {
        setSession(null)
        setCurrentIndex(0)
      }
    } catch {
      setError('Unable to delete this session right now.')
    }
  }

  const loadSavedSession = (selectedSession) => {
    setSession(selectedSession)
    setCurrentIndex(0)
    setError('')
  }

  if (!session) {
    return (
      <div className="interview-page">
        <header className="interview-header">
          <div>
            <span className="eyebrow">Offline practice</span>
            <h1>Interview Preparation</h1>
            <p>Practice curated role-related questions and review your answers with transparent heuristic feedback.</p>
          </div>
          <Button variant="secondary" onClick={() => navigate('/dashboard')}>Back to dashboard</Button>
        </header>

        <div className="interview-layout">
          <section className="interview-panel" aria-labelledby="interview-setup-title">
            <div className="interview-panel-header">
              <span className="interview-panel-icon"><Icon name="message" /></span>
              <div>
                <h2 id="interview-setup-title">Interview setup</h2>
              </div>
            </div>

            <form className="interview-form" onSubmit={handleCreateSession} noValidate>
              <label className="interview-field" htmlFor="role">
                <span>Target role</span>
                <input id="role" name="role" value={form.role} onChange={updateField} placeholder="Frontend Engineer" />
                {validation.role && <small>{validation.role}</small>}
              </label>

              <label className="interview-field" htmlFor="experienceLevel">
                <span>Experience level</span>
                <select id="experienceLevel" name="experienceLevel" value={form.experienceLevel} onChange={updateField}>
                  <option value="Fresher">Fresher</option>
                  <option value="Entry-level">Entry-level</option>
                  <option value="Intermediate">Intermediate</option>
                </select>
              </label>

              <label className="interview-field" htmlFor="interviewType">
                <span>Interview type</span>
                <select id="interviewType" name="interviewType" value={form.interviewType} onChange={updateField}>
                  <option value="Technical">Technical</option>
                  <option value="HR/Behavioral">HR/Behavioral</option>
                  <option value="Mixed">Mixed</option>
                </select>
              </label>

              <label className="interview-field" htmlFor="difficulty">
                <span>Difficulty</span>
                <select id="difficulty" name="difficulty" value={form.difficulty} onChange={updateField}>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </label>

              <label className="interview-field" htmlFor="questionCount">
                <span>Number of questions</span>
                <select id="questionCount" name="questionCount" value={form.questionCount} onChange={updateField}>
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                </select>
              </label>

              <label className="interview-field" htmlFor="resumeId">
                <span>Resume (optional)</span>
                <select id="resumeId" name="resumeId" value={form.resumeId} onChange={updateField}>
                  <option value="">No resume selected</option>
                  {resumes.map((resume) => (
                    <option key={resume._id} value={resume._id}>{resume.title || resume.fileName || 'Untitled resume'}</option>
                  ))}
                </select>
              </label>

              <label className="interview-field" htmlFor="jobDescription">
                <span>Job description</span>
                <textarea id="jobDescription" name="jobDescription" value={form.jobDescription} onChange={updateField} placeholder="Paste the target role description or key responsibilities" rows="6" />
              </label>

              {error && <div className="alert alert-danger" role="alert">{error}</div>}

              <Button type="submit" fullWidth loading={isGenerating} loadingLabel="Building interview...">
                Generate interview questions
              </Button>
            </form>
          </section>

          <section className="interview-panel" aria-labelledby="session-queue-title">
            <div className="interview-panel-header">
              <span className="interview-panel-icon"><Icon name="file" /></span>
              <div>
                <h2 id="session-queue-title">Recent sessions</h2>
              </div>
            </div>

            {loadingResumes ? (
              <div className="interview-empty">Loading saved sessions...</div>
            ) : savedSessions.length > 0 ? (
              <div className="session-list">
                {savedSessions.map((item) => (
                  <div className="interview-queue-item" key={item._id}>
                    <div>
                      <strong>{item.role}</strong>
                      <span className="indicator">{item.interviewType} · {item.difficulty} · {item.questionCount} questions</span>
                    </div>
                    <div className="interview-actions">
                      <span className="badge badge--secondary">{STATUS_LABELS[item.status] || 'Session'}</span>
                      <Button variant="secondary" size="sm" onClick={() => loadSavedSession(item)}>Open</Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteSession(item._id)}>Delete</Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="interview-empty">No saved interview sessions yet. Create one to start practice.</div>
            )}
          </section>
        </div>
      </div>
    )
  }

  return (
    <div className="interview-page">
      <header className="interview-header">
        <div>
          <span className="eyebrow">Practice mode</span>
          <h1>{session.role}</h1>
          <p>Interview type: {session.interviewType} · Experience: {session.experienceLevel} · Difficulty: {session.difficulty}</p>
        </div>
        <div className="interview-actions">
          <Button variant="secondary" onClick={() => setSession(null)}>New session</Button>
        </div>
      </header>

      <div className="interview-layout">
        <section className="interview-panel" aria-labelledby="practice-overview-title">
          <div className="interview-panel-header">
            <span className="interview-panel-icon"><Icon name="spark" /></span>
            <div>
              <h2 id="practice-overview-title">Interview overview</h2>
            </div>
          </div>

          <div className="interview-status-box">
            <div className="interview-badges">
              <span className="badge">{session.questionCount} Qs</span>
              <span className="badge badge--secondary">{answeredCount}/{session.questions.length} answered</span>
            </div>
            <div className="interview-progress">
              <span>Progress</span>
              <div className="interview-progress-bar" aria-hidden="true"><div className="interview-progress-fill" style={{ width: `${((currentIndex + 1) / Math.max(session.questions.length, 1)) * 100}%` }} /></div>
            </div>
          </div>

          <div className="interview-questions-list">
            {session.questions.map((question, index) => (
              <button
                key={question.questionId || index}
                type="button"
                onClick={() => setCurrentIndex(index)}
                className="interview-queue-item"
                style={{ textAlign: 'left', cursor: 'pointer' }}
              >
                <div>
                  <strong>Q{index + 1}</strong>
                  <span className="indicator">{question.category}</span>
                </div>
                <span className={`badge ${index === currentIndex ? '' : 'badge--secondary'}`}>
                  {String(question.answer || '').trim() ? 'Answered' : 'Pending'}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="interview-panel interview-practice-panel" aria-labelledby="practice-question-title">
          <div className="practice-header">
            <div>
              <span className="eyebrow">Question {currentIndex + 1}</span>
              <h3 id="practice-question-title">{currentQuestion?.category || 'Question'}</h3>
            </div>
            <div className="interview-actions">
              <Button variant="ghost" size="sm" onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))} disabled={currentIndex === 0}>Previous</Button>
              <Button variant="ghost" size="sm" onClick={() => setCurrentIndex(Math.min(session.questions.length - 1, currentIndex + 1))} disabled={currentIndex === session.questions.length - 1}>Next</Button>
            </div>
          </div>

          {currentQuestion && (
            <div className="interview-question-card">
              <div className="question-body">
                <div className="interview-badges">
                  <span className="badge">{currentQuestion.difficulty}</span>
                  <span className="badge badge--secondary">{currentQuestion.category}</span>
                </div>
                <h3>{currentQuestion.question}</h3>
                <p><strong>Why this matters:</strong> {currentQuestion.relevance}</p>
                <p><strong>Skills evaluated:</strong> {currentQuestion.skills.join(', ') || 'General communication and role alignment'}</p>
                <p><strong>Suggested answer structure:</strong> {currentQuestion.answerStructure}</p>
                <p><strong>Answer outline:</strong> {currentQuestion.explanation}</p>
              </div>

              <label className="interview-field" htmlFor="answer-box">
                <span>Your answer</span>
                <textarea
                  id="answer-box"
                  className="interview-answer-box"
                  value={currentQuestion.answer || ''}
                  onChange={(event) => handleAnswerChange(currentQuestion.questionId, event.target.value)}
                  placeholder="Write your answer here. Use structured examples and reflect on your experience honestly."
                />
              </label>

              <div className="question-footer">
                <span className="indicator">Changes are saved when you save progress or submit for feedback.</span>
                <Button size="sm" loading={isSaving} loadingLabel="Saving..." onClick={handleSaveAnswers}>Save answer</Button>
              </div>
            </div>
          )}

          {error && <div className="alert alert-danger" role="alert">{error}</div>}

          <div className="interview-actions">
            <Button variant="secondary" onClick={handleSaveAnswers} loading={isSaving} loadingLabel="Saving...">Save progress</Button>
            <Button loading={isEvaluating} loadingLabel="Reviewing..." onClick={handleEvaluate}>Submit for rubric feedback</Button>
          </div>
        </section>
      </div>

      {session.status === 'completed' && session.summary && (
        <section className="interview-panel interview-results-panel" aria-labelledby="results-title">
          <div className="interview-panel-header">
            <span className="interview-panel-icon"><Icon name="spark" /></span>
            <div>
              <h2 id="results-title">Practice review</h2>
            </div>
          </div>
          <p className="analysis-disclaimer">This is heuristic rubric feedback based on answer length, question-related terms, and explanation structure. It does not verify whether an answer is technically correct.</p>

          <div className="summary-grid">
            <div className="interview-score-pill">{session.overallScore ?? '--'}</div>
            <div className="interview-insight-card">
              <h3>Overall summary</h3>
              <p>{session.summary}</p>
            </div>
          </div>

          <div className="results-grid">
            <div className="interview-insight-card">
              <h3>Strengths</h3>
              <ul className="interview-list">{(session.strengths || []).length ? session.strengths.map((item) => <li key={item}>{item}</li>) : <li>No strengths were captured.</li>}</ul>
            </div>
            <div className="interview-insight-card">
              <h3>Improvement areas</h3>
              <ul className="interview-list">{(session.improvementAreas || []).length ? session.improvementAreas.map((item) => <li key={item}>{item}</li>) : <li>No improvement areas were captured.</li>}</ul>
            </div>
            <div className="interview-insight-card">
              <h3>Recommendations</h3>
              <ul className="interview-list">{(session.recommendations || []).length ? session.recommendations.map((item) => <li key={item}>{item}</li>) : <li>No recommendations were captured.</li>}</ul>
            </div>
          </div>

          {session.questions.filter((question) => question.feedback || question.score !== null).map((question, index) => (
            <div className="interview-insight-card" key={question.questionId || index}>
              <h3>Q{index + 1}. {question.question}</h3>
              <p><strong>Score:</strong> {String(question.answer || '').trim() ? `${question.score ?? '--'} / 100 (heuristic)` : 'Unanswered — not scored'}</p>
              <p>{question.feedback || 'No feedback available yet.'}</p>
              {Array.isArray(question.strengths) && question.strengths.length > 0 && (
                <p><strong>Strengths:</strong> {question.strengths.join(', ')}</p>
              )}
              {Array.isArray(question.improvementAreas) && question.improvementAreas.length > 0 && (
                <p><strong>Key improvements:</strong> {question.improvementAreas.join(', ')}</p>
              )}
            </div>
          ))}
        </section>
      )}

      {session.createdAt && (
        <div className="interview-status-box">
          <strong>Session started:</strong> {formatDate(session.createdAt)}
        </div>
      )}
    </div>
  )
}

export default InterviewPreparation

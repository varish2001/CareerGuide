import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Sidebar'
import Button from '../components/Button'
import { analyzeResume, deleteResume, downloadResumePdf, getResumes, openResumePdf, uploadResume } from '../services/resumeService'

const MAX_FILE_SIZE = 5 * 1024 * 1024

const formatDate = (date) => {
	if (!date) return 'Date unavailable'
	const parsedDate = String(date).includes('T') ? new Date(date) : new Date(`${date}T00:00:00`)
	if (Number.isNaN(parsedDate.getTime())) return 'Date unavailable'
	return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(parsedDate)
}

const formatFileSize = (bytes) => {
	if (!bytes) return ''
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const getErrorMessage = (error) => {
	if (error.response?.status === 400 && error.response.data?.message === 'Resume must be smaller than 5MB') return 'Your resume must be smaller than 5 MB.'
	if (error.response?.status === 400 && error.response.data?.message) return error.response.data.message
	if (!error.response) return 'Unable to connect to the server. Please try again.'
	return 'Unable to upload your resume. Please try again.'
}

const getAnalysisError = (error) => {
	if (error.response?.status === 404) return 'We could not find this resume.'
	if (error.response?.status === 400 && error.response.data?.message) return error.response.data.message
	if (!error.response) return 'Unable to connect to the server. Please try again.'
	return 'Unable to review this resume right now. Please try again.'
}

const getResumeFileError = (error) => {
	if (error.message === 'POPUP_BLOCKED') return 'Allow pop-ups to open your resume in a new tab.'
	if (error.response?.status === 401) return 'Your session has expired. Sign in again to access this resume.'
	if (error.response?.status === 404) return 'This resume file is no longer available.'
	if (!error.response) return 'Unable to connect to the server. Please try again.'
	return 'Unable to open this resume. Please try again.'
}

const ScoreCard = ({ score }) => {
	const numericScore = typeof score === 'number' && Number.isFinite(score) ? score : null
	const ringScore = numericScore === null ? null : Math.max(0, Math.min(100, numericScore))
	const scoreLabel = numericScore === null ? 'Score unavailable' : numericScore >= 80 ? 'Strong' : numericScore >= 60 ? 'Good' : numericScore >= 40 ? 'Developing' : 'Needs improvement'

	return <section className="analysis-score-card" aria-labelledby="resume-score-title">
		<span className="dashboard-section-kicker">Overall assessment</span>
		<h2 id="resume-score-title">Heuristic score</h2>
		<div className="score-ring" style={ringScore === null ? undefined : { '--score': `${ringScore * 3.6}deg` }}><div className="score-ring-inner"><strong>{numericScore === null ? '--' : numericScore}</strong><span>/100</span></div></div>
		<p className="score-label">{scoreLabel}</p>
	</section>
}

const AnalysisList = ({ title, items, emptyMessage, variant, numbered = false }) => <section className={`analysis-section analysis-section--${variant}`} aria-labelledby={`analysis-${variant}-title`}>
	<div className="analysis-section-heading"><span className="analysis-section-icon" aria-hidden="true"><Icon name={variant === 'strengths' ? 'check' : variant === 'weaknesses' ? 'arrow' : 'spark'} /></span><h2 id={`analysis-${variant}-title`}>{title}</h2></div>
	{items.length ? <ol className={`analysis-list${numbered ? ' analysis-list--numbered' : ''}`}>{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ol> : <p className="analysis-empty">{emptyMessage}</p>}
</section>

const AnalysisResults = ({ analysis }) => {
	const safeAnalysis = analysis || {}
	const strengths = Array.isArray(safeAnalysis.strengths) ? safeAnalysis.strengths : []
	const weaknesses = Array.isArray(safeAnalysis.weaknesses) ? safeAnalysis.weaknesses : []
	const suggestions = Array.isArray(safeAnalysis.suggestions) ? safeAnalysis.suggestions : []
	const sectionsDetected = Array.isArray(safeAnalysis.sectionsDetected) ? safeAnalysis.sectionsDetected : []
	const resumeSkills = Array.isArray(safeAnalysis.resumeSkills) ? safeAnalysis.resumeSkills : []
	const matchedSkills = Array.isArray(safeAnalysis.matchedSkills) ? safeAnalysis.matchedSkills : []
	const matchedKeywords = Array.isArray(safeAnalysis.matchedKeywords) ? safeAnalysis.matchedKeywords : []
	const missingKeywords = Array.isArray(safeAnalysis.missingKeywords) ? safeAnalysis.missingKeywords : []
	const scoreCriteria = Array.isArray(safeAnalysis.scoreCriteria) ? safeAnalysis.scoreCriteria : []

	return <div className="analysis-results">
		<div className="analysis-top-grid"><ScoreCard score={safeAnalysis.score} /><section className="analysis-summary" aria-labelledby="analysis-summary-title"><div className="analysis-section-heading"><span className="analysis-section-icon analysis-section-icon--summary" aria-hidden="true"><Icon name="spark" /></span><h2 id="analysis-summary-title">Analysis summary</h2></div><p>{safeAnalysis.summary || 'No summary available.'}</p><h3 className="analysis-detail-heading">Score criteria (100 points total)</h3>{scoreCriteria.length ? <ul className="analysis-criteria-list">{scoreCriteria.map((criterion) => <li key={criterion.criterion}><strong>{criterion.criterion}: {criterion.points}/{criterion.maxPoints}</strong><span>{criterion.rationale}</span></li>)}</ul> : <p>Score criteria are unavailable for this saved analysis.</p>}</section></div>
		<div className="analysis-columns"><AnalysisList emptyMessage="No strengths were returned." items={strengths} title="What You're Doing Well" variant="strengths" /><AnalysisList emptyMessage="No weaknesses were identified." items={weaknesses} title="Areas to Improve" variant="weaknesses" /></div>
		<div className="analysis-columns"><AnalysisList emptyMessage="No common sections were detected." items={sectionsDetected} title="Detected sections" variant="sections" /><AnalysisList emptyMessage="No known skills were detected in the resume text." items={resumeSkills} title="Recognized skills" variant="resume-skills" /></div>
		{(matchedKeywords.length > 0 || missingKeywords.length > 0 || matchedSkills.length > 0) && <div className="analysis-columns"><AnalysisList emptyMessage="No matching target skills identified." items={matchedSkills} title="Matched skills" variant="matched-skills" /><AnalysisList emptyMessage="No missing job-description terms identified." items={missingKeywords} title="Job-description terms to consider" variant="missing-terms" /></div>}
		{matchedKeywords.length > 0 && <AnalysisList emptyMessage="No terms matched." items={matchedKeywords} title="Matched job-description terms" variant="matched-terms" />}
		<AnalysisList emptyMessage="No additional suggestions available." items={suggestions} numbered title="Recommended Improvements" variant="suggestions" />
		<p className="analysis-disclaimer">{safeAnalysis.methodology || 'This saved analysis predates the current rule-based review. Run the analysis again to see its criteria and heuristic results.'}</p>
	</div>
}

const ResumeAnalysisView = ({ resumeId }) => {
	const navigate = useNavigate()
	const [resume, setResume] = useState(null)
	const [isLoading, setIsLoading] = useState(true)
	const [isAnalyzing, setIsAnalyzing] = useState(false)
	const [error, setError] = useState('')
	const [fileError, setFileError] = useState('')
	const [jobDescription, setJobDescription] = useState('')

	useEffect(() => {
		let isCurrent = true
		getResumes().then((resumes) => {
			if (!isCurrent) return
			const match = resumes.find((item) => item._id === resumeId)
			if (match) setResume(match)
			else setError('We could not find this resume.')
		}).catch(() => {
			if (isCurrent) setError('Unable to load this resume. Please try again.')
		}).finally(() => {
			if (isCurrent) setIsLoading(false)
		})
		return () => { isCurrent = false }
	}, [resumeId])

	const handleAnalyze = async () => {
		if (!resumeId || isAnalyzing) return
		setIsAnalyzing(true)
		setError('')
		try {
			const analysis = await analyzeResume(resumeId, jobDescription)
			setResume((current) => ({ ...current, analysis }))
		} catch (requestError) {
			setError(getAnalysisError(requestError))
		} finally {
			setIsAnalyzing(false)
		}
	}

	const handleOpenResume = async () => {
		setFileError('')
		try {
			await openResumePdf(resumeId)
		} catch (fileRequestError) {
			setFileError(getResumeFileError(fileRequestError))
		}
	}

	const handleDownloadResume = async () => {
		setFileError('')
		try {
			await downloadResumePdf(resumeId, resume?.fileName)
		} catch (fileRequestError) {
			setFileError(getResumeFileError(fileRequestError))
		}
	}

	if (isLoading) return <div className="analysis-page"><div className="resume-state" aria-busy="true"><span className="analysis-spinner" aria-hidden="true" /><h2>Loading resume...</h2></div></div>
	if (error && !resume) return <div className="analysis-page"><div className="resume-state resume-state--error" role="alert"><h2>{error}</h2><Button variant="secondary" onClick={() => navigate('/resumes')}>Back to Resumes</Button></div></div>

	const analysis = resume?.analysis
	return <div className="analysis-page">
		<button className="analysis-back-link" type="button" onClick={() => navigate('/resumes')}>&larr; Back to Resumes</button>
		<header className="analysis-header"><div><div className="analysis-title-row"><span className="eyebrow">Rule-based review</span><span className="analysis-status"><span className="resume-status-dot resume-status-dot--success" /> {analysis?.methodology ? 'Reviewed with heuristics' : analysis ? 'Previous analysis saved' : 'Ready for review'}</span></div><h1>Resume Review</h1><p>Review extracted resume text with transparent, deterministic checks. No paid AI service is used.</p></div><Button loading={isAnalyzing} loadingLabel="Reviewing..." onClick={handleAnalyze}>{analysis ? 'Review Again' : 'Review Resume'}</Button></header>
		<section className="analysis-resume-bar" aria-label="Selected resume"><span className="resume-file-icon"><Icon name="file" /></span><div><strong>{resume?.title || resume?.fileName || 'Untitled resume'}</strong><span>{resume?.fileName || 'PDF resume'}</span></div>{resume?.fileUrl && <div className="resume-file-actions"><button className="resume-link-action" type="button" onClick={handleOpenResume}>Open PDF</button><button className="resume-link-action" type="button" onClick={handleDownloadResume}>Download PDF</button></div>}</section>
		<label className="analysis-job-description" htmlFor="analysis-job-description"><strong>Optional job description</strong><span>Paste a target job description to compare extracted skills and keywords. Up to 15,000 characters.</span><textarea id="analysis-job-description" value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} maxLength={15000} rows={5} placeholder="Paste the role description here..." disabled={isAnalyzing} /></label>
		{fileError && <div className="form-alert form-alert--error" role="alert">{fileError}</div>}
		{error && <div className="form-alert form-alert--error" role="alert">{error}</div>}
		{isAnalyzing ? <section className="analysis-processing" role="status" aria-live="polite"><span className="analysis-processing-icon"><Icon name="spark" /></span><span className="analysis-spinner" aria-hidden="true" /><h2>Reviewing your resume<span className="loading-dots" aria-hidden="true">...</span></h2><p>Checking sections, recognized skills, and measurable outcomes using local rules.</p></section> : analysis ? <AnalysisResults analysis={analysis} /> : <section className="analysis-empty-state"><span className="analysis-processing-icon"><Icon name="spark" /></span><h2>Ready when you are</h2><p>Run a local rule-based review of your resume, with optional job-description keyword matching.</p><Button size="lg" onClick={handleAnalyze}>Review Resume</Button></section>}
	</div>
}

const ResumeCard = ({ resume, onOpen, onDownload, onDelete, isDeleting }) => {
	const navigate = useNavigate()
	const analysisScore = resume.analysis?.score

	return (
		<article className="resume-card">
			<div className="resume-card-heading">
				<span className="resume-file-icon"><Icon name="file" /></span>
				<div><h3>{resume.title || resume.fileName || 'Untitled resume'}</h3><p>{resume.fileName || 'PDF resume'}</p></div>
			</div>
			<div className="resume-card-meta"><span>Uploaded {formatDate(resume.createdAt || resume.updatedAt)}</span><span className="resume-pdf-label">PDF</span></div>
			<div className="resume-analysis-status">
				{typeof analysisScore === 'number' ? <><span className="resume-status-dot resume-status-dot--success" /> Analyzed <strong>{analysisScore}/100</strong></> : <><span className="resume-status-dot" /> Not analyzed yet</>}
			</div>
			<div className="resume-card-actions">
				{resume.fileUrl ? <><button className="resume-link-action" type="button" onClick={() => onOpen(resume._id)}>Open PDF</button><button className="resume-link-action" type="button" onClick={() => onDownload(resume._id, resume.fileName)}>Download</button></> : <span className="resume-unavailable">PDF unavailable</span>}
				<button className="resume-ai-action" type="button" onClick={() => navigate(`/resumes/analyze/${resume._id}`)}><Icon name="spark" /> {typeof analysisScore === 'number' ? 'Review Analysis' : 'Analyze Resume'}</button>
				<button className="resume-link-action" type="button" disabled={isDeleting} onClick={() => onDelete(resume)}>Delete</button>
			</div>
		</article>
	)
}

const ResumeManager = () => {
	const fileInputRef = useRef(null)
	const [resumes, setResumes] = useState([])
	const [selectedFile, setSelectedFile] = useState(null)
	const [isLoading, setIsLoading] = useState(true)
	const [isUploading, setIsUploading] = useState(false)
	const [isUploadOpen, setIsUploadOpen] = useState(false)
	const [loadError, setLoadError] = useState('')
	const [uploadError, setUploadError] = useState('')
	const [feedback, setFeedback] = useState('')
	const [fileError, setFileError] = useState('')
	const [resumeToDelete, setResumeToDelete] = useState(null)
	const [isDeleting, setIsDeleting] = useState(false)
	const [deleteError, setDeleteError] = useState('')

	const loadResumes = async () => {
		setIsLoading(true)
		setLoadError('')
		try {
			setResumes(await getResumes())
		} catch {
			setLoadError('Unable to load your resumes. Please try again.')
		} finally {
			setIsLoading(false)
		}
	}

	useEffect(() => {
		loadResumes()
	}, [])

	useEffect(() => {
		if (!feedback) return undefined
		const timer = window.setTimeout(() => setFeedback(''), 3500)
		return () => window.clearTimeout(timer)
	}, [feedback])

	const validateFile = (file) => {
		if (!file || (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'))) return 'Please upload a PDF file.'
		if (file.size > MAX_FILE_SIZE) return 'Your resume must be smaller than 5 MB.'
		return ''
	}

	const handleFileChange = (event) => {
		const file = event.target.files?.[0]
		const error = validateFile(file)
		setUploadError(error)
		setSelectedFile(error ? null : file)
	}

	const handleUpload = async (event) => {
		event.preventDefault()
		const error = validateFile(selectedFile)
		if (error) {
			setUploadError(error)
			return
		}

		setIsUploading(true)
		setUploadError('')
		try {
			await uploadResume(selectedFile)
			setFeedback('Resume uploaded successfully.')
			setSelectedFile(null)
			setIsUploadOpen(false)
			if (fileInputRef.current) fileInputRef.current.value = ''
			await loadResumes()
		} catch (requestError) {
			setUploadError(getErrorMessage(requestError))
		} finally {
			setIsUploading(false)
		}
	}

	const closeUpload = () => {
		if (isUploading) return
		setIsUploadOpen(false)
		setSelectedFile(null)
		setUploadError('')
		if (fileInputRef.current) fileInputRef.current.value = ''
	}

	const handleOpenResume = async (resumeId) => {
		setFileError('')
		try {
			await openResumePdf(resumeId)
		} catch (fileRequestError) {
			setFileError(getResumeFileError(fileRequestError))
		}
	}

	const handleDownloadResume = async (resumeId, fileName) => {
		setFileError('')
		try {
			await downloadResumePdf(resumeId, fileName)
		} catch (fileRequestError) {
			setFileError(getResumeFileError(fileRequestError))
		}
	}

	const handleDeleteResume = async () => {
		if (!resumeToDelete || isDeleting) return

		setIsDeleting(true)
		setDeleteError('')
		try {
			await deleteResume(resumeToDelete._id)
			setResumeToDelete(null)
			setFeedback('Resume deleted successfully.')
			await loadResumes()
		} catch (requestError) {
			setDeleteError(requestError.response?.data?.message || 'Unable to delete this resume. Please try again.')
		} finally {
			setIsDeleting(false)
		}
	}

	return (
		<div className="resume-page">
			<section className="resume-header"><div><span className="eyebrow">Career materials</span><h2>Resume Manager</h2><p>Store, manage, and analyze your resumes in one place.</p></div><Button size="lg" onClick={() => setIsUploadOpen(true)}>Upload Resume</Button></section>
			{feedback && <div className="tracker-feedback" role="status">{feedback}</div>}
			{fileError && <div className="form-alert form-alert--error" role="alert">{fileError}</div>}
			{loadError ? <div className="resume-state resume-state--error" role="alert"><h3>Unable to load your resumes.</h3><p>Please try again.</p><Button variant="secondary" onClick={loadResumes}>Retry</Button></div> : isLoading ? <div className="resume-grid" aria-label="Loading resumes" aria-busy="true">{[1, 2, 3].map((item) => <div className="resume-card-skeleton" key={item} />)}</div> : resumes.length === 0 ? <div className="resume-state"><span className="dashboard-empty-icon"><Icon name="file" /></span><h3>No resumes yet</h3><p>Upload your resume to start using CareerPilot AI&apos;s resume tools.</p><Button variant="secondary" onClick={() => setIsUploadOpen(true)}>Upload Resume</Button></div> : <section aria-labelledby="resume-list-title"><div className="resume-list-heading"><div><span className="dashboard-section-kicker">Your files</span><h3 id="resume-list-title">Saved resumes</h3></div><span>{resumes.length} {resumes.length === 1 ? 'resume' : 'resumes'}</span></div><div className="resume-grid">{resumes.map((resume) => <ResumeCard key={resume._id} resume={resume} onOpen={handleOpenResume} onDownload={handleDownloadResume} onDelete={(item) => { setDeleteError(''); setResumeToDelete(item) }} isDeleting={isDeleting} />)}</div></section>}
			{resumeToDelete && <div className="tracker-modal-backdrop" role="presentation"><section className="tracker-modal resume-upload-modal" role="dialog" aria-modal="true" aria-labelledby="delete-resume-title"><div className="tracker-modal-heading"><div><span className="dashboard-section-kicker">Resume Manager</span><h2 id="delete-resume-title">Delete resume?</h2></div><button className="tracker-close-button" type="button" aria-label="Close delete confirmation" disabled={isDeleting} onClick={() => { setResumeToDelete(null); setDeleteError('') }}>×</button></div><p>This permanently deletes <strong>{resumeToDelete.fileName || resumeToDelete.title || 'this resume'}</strong> and its stored PDF.</p>{deleteError && <div className="form-alert form-alert--error" role="alert">{deleteError}</div>}<div className="tracker-modal-actions"><Button variant="ghost" type="button" disabled={isDeleting} onClick={() => { setResumeToDelete(null); setDeleteError('') }}>Cancel</Button><Button loading={isDeleting} loadingLabel="Deleting..." type="button" onClick={handleDeleteResume}>Delete Resume</Button></div></section></div>}
			{isUploadOpen && <div className="tracker-modal-backdrop" role="presentation"><section className="tracker-modal resume-upload-modal" role="dialog" aria-modal="true" aria-labelledby="upload-resume-title"><div className="tracker-modal-heading"><div><span className="dashboard-section-kicker">PDF workspace</span><h2 id="upload-resume-title">Upload Resume</h2></div><button className="tracker-close-button" type="button" aria-label="Close upload form" onClick={closeUpload}>×</button></div>{uploadError && <div className="form-alert form-alert--error" role="alert">{uploadError}</div>}<form onSubmit={handleUpload}><label className={`resume-drop-zone ${selectedFile ? 'resume-drop-zone--selected' : ''}`} htmlFor="resume-file"><span className="resume-upload-icon"><Icon name="file" /></span><strong>{selectedFile ? 'Selected file' : 'Choose a PDF resume'}</strong><span>{selectedFile ? selectedFile.name : 'PDF only · Maximum 5 MB'}</span>{selectedFile && <small>{formatFileSize(selectedFile.size)}</small>}<input ref={fileInputRef} id="resume-file" type="file" accept="application/pdf,.pdf" onChange={handleFileChange} /></label>{selectedFile && <button className="resume-change-file" type="button" onClick={() => fileInputRef.current?.click()}>Change file</button>}<div className="tracker-modal-actions"><Button variant="ghost" type="button" onClick={closeUpload}>Cancel</Button><Button loading={isUploading} loadingLabel="Uploading..." type="submit">Upload Resume</Button></div></form></section></div>}
		</div>
	)
}

const ResumeAnalyzer = () => {
	const { resumeId } = useParams()
	return resumeId ? <ResumeAnalysisView resumeId={resumeId} /> : <ResumeManager />
}

export default ResumeAnalyzer

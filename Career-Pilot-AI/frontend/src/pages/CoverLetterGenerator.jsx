import { useEffect, useState } from 'react'
import Button from '../components/Button'
import { Icon } from '../components/Sidebar'
import { generateCoverLetter } from '../services/aiService'
import { getResumes } from '../services/resumeService'

const initialForm = {
	resumeId: '',
	company: '',
	position: '',
	jobDescription: '',
	relevantSkills: '',
	relevantExperience: '',
}

const getGenerationError = (error) => {
	if (error.response?.status === 401) return 'Your session has expired. Please sign in again.'
	if (error.response?.status === 404) return 'We could not find the selected resume.'
	if (error.response?.status === 400 && error.response.data?.message) return error.response.data.message
	if (!error.response) return 'Unable to connect to the server. Please try again.'
	return 'Unable to generate the cover letter right now. Please try again.'
}

const CoverLetterGenerator = () => {
	const [resumes, setResumes] = useState([])
	const [form, setForm] = useState(initialForm)
	const [letter, setLetter] = useState('')
	const [isLoadingResumes, setIsLoadingResumes] = useState(true)
	const [isGenerating, setIsGenerating] = useState(false)
	const [loadError, setLoadError] = useState('')
	const [error, setError] = useState('')
	const [validation, setValidation] = useState({})
	const [copyLabel, setCopyLabel] = useState('Copy')

	useEffect(() => {
		let isCurrent = true
		getResumes().then((loadedResumes) => {
			if (isCurrent) setResumes(Array.isArray(loadedResumes) ? loadedResumes : [])
		}).catch(() => {
			if (isCurrent) setLoadError('Unable to load your resumes. Please try again.')
		}).finally(() => {
			if (isCurrent) setIsLoadingResumes(false)
		})
		return () => { isCurrent = false }
	}, [])

	useEffect(() => {
		if (!copyLabel.startsWith('Copied')) return undefined
		const timer = window.setTimeout(() => setCopyLabel('Copy'), 2200)
		return () => window.clearTimeout(timer)
	}, [copyLabel])

	const updateField = (event) => {
		const { name, value } = event.target
		setForm((current) => ({ ...current, [name]: value }))
		setValidation((current) => ({ ...current, [name]: '' }))
		setError('')
	}

	const validate = () => {
		const nextValidation = {}
		if (!form.company.trim()) nextValidation.company = 'Enter the company name.'
		if (!form.position.trim()) nextValidation.position = 'Enter the job title.'
		setValidation(nextValidation)
		return Object.keys(nextValidation).length === 0
	}

	const handleGenerate = async (event) => {
		event?.preventDefault()
		if (isGenerating || !validate()) return
		setIsGenerating(true)
		setError('')
		try {
			const generatedLetter = await generateCoverLetter({
				resumeId: form.resumeId,
				company: form.company.trim(),
				position: form.position.trim(),
				jobDescription: form.jobDescription.trim(),
				relevantSkills: form.relevantSkills.trim(),
				relevantExperience: form.relevantExperience.trim(),
			})
			if (typeof generatedLetter !== 'string' || !generatedLetter.trim()) throw new Error('Empty cover letter')
			setLetter(generatedLetter)
			setCopyLabel('Copy')
		} catch (requestError) {
			setError(getGenerationError(requestError))
		} finally {
			setIsGenerating(false)
		}
	}

	const handleCopy = async () => {
		if (!letter || !navigator.clipboard) {
			setCopyLabel('Copy unavailable')
			return
		}
		try {
			await navigator.clipboard.writeText(letter)
			setCopyLabel('Copied')
		} catch {
			setCopyLabel('Copy unavailable')
		}
	}

	return <div className="cover-letter-page">
		<header className="cover-letter-header">
			<div>
				<div className="cover-letter-kicker"><span className="eyebrow">Template-based</span><span>Career materials</span></div>
				<h1>Cover Letter Generator</h1>
				<p>Create an editable cover letter draft from your resume and the details you provide. No paid AI service is used.</p>
			</div>
		</header>

		{loadError && <div className="form-alert form-alert--error" role="alert">{loadError}</div>}
		<div className="cover-letter-layout">
			<section className="cover-letter-panel" aria-labelledby="cover-letter-form-title">
				<div className="cover-letter-panel-heading"><span className="cover-letter-panel-icon"><Icon name="file" /></span><div><h2 id="cover-letter-form-title">Job details</h2><p>Tell us where you are applying.</p></div></div>
				<form className="cover-letter-form" onSubmit={handleGenerate} noValidate>
					<label className="cover-letter-field" htmlFor="cover-letter-resume"><span>Resume (optional)</span><select id="cover-letter-resume" name="resumeId" value={form.resumeId} onChange={updateField} disabled={isLoadingResumes || isGenerating}><option value="">{isLoadingResumes ? 'Loading resumes...' : 'No resume selected'}</option>{resumes.map((resume) => <option key={resume._id} value={resume._id}>{resume.title || resume.fileName || 'Untitled resume'}</option>)}</select><small>When selected, only your own saved resume text is used. You can also generate a draft without a saved resume.</small></label>
					<label className="cover-letter-field" htmlFor="cover-letter-company"><span>Company Name</span><input id="cover-letter-company" name="company" maxLength="120" value={form.company} onChange={updateField} placeholder="Enter company name" disabled={isGenerating} aria-invalid={Boolean(validation.company)} />{validation.company && <small>{validation.company}</small>}</label>
					<label className="cover-letter-field" htmlFor="cover-letter-position"><span>Target Job Title</span><input id="cover-letter-position" name="position" maxLength="120" value={form.position} onChange={updateField} placeholder="Enter job title" disabled={isGenerating} aria-invalid={Boolean(validation.position)} />{validation.position && <small>{validation.position}</small>}</label>
					<label className="cover-letter-field" htmlFor="cover-letter-skills"><span>Relevant Skills (optional)</span><textarea id="cover-letter-skills" name="relevantSkills" maxLength="1500" value={form.relevantSkills} onChange={updateField} placeholder="Add skills supported by your background, separated by commas..." rows="3" disabled={isGenerating} /></label>
					<label className="cover-letter-field" htmlFor="cover-letter-experience"><span>Relevant Projects or Experience (optional)</span><textarea id="cover-letter-experience" name="relevantExperience" maxLength="3000" value={form.relevantExperience} onChange={updateField} placeholder="Add accurate project or experience details. Do not include claims you cannot support..." rows="4" disabled={isGenerating} /></label>
					<label className="cover-letter-field" htmlFor="cover-letter-description"><span>Job Description (optional)</span><textarea id="cover-letter-description" name="jobDescription" maxLength="15000" value={form.jobDescription} onChange={updateField} placeholder="Paste the job description or key responsibilities here..." rows="6" disabled={isGenerating} /></label>
					{error && <div className="form-alert form-alert--error" role="alert">{error}</div>}
					<Button size="lg" type="submit" loading={isGenerating} loadingLabel="Generating draft..." fullWidth>Generate Cover Letter</Button>
				</form>
			</section>

			<section className="cover-letter-panel cover-letter-result" aria-labelledby="generated-cover-letter-title">
				<div className="cover-letter-result-heading"><div className="cover-letter-panel-heading"><span className="cover-letter-panel-icon"><Icon name="spark" /></span><div><h2 id="generated-cover-letter-title">Generated Cover Letter</h2><p>Review and personalize this letter before sending.</p></div></div>{letter && <div className="cover-letter-actions"><Button variant="secondary" onClick={handleCopy} aria-label="Copy cover letter">{copyLabel}</Button><Button variant="ghost" onClick={handleGenerate} disabled={isGenerating}>Regenerate</Button></div>}</div>
				{isGenerating ? <div className="cover-letter-processing" role="status" aria-live="polite"><span className="analysis-processing-icon"><Icon name="spark" /></span><span className="analysis-spinner" aria-hidden="true" /><h3>Creating your cover letter draft...</h3><p>Using only the resume text and job details you supplied.</p></div> : letter ? <textarea className="cover-letter-editor" value={letter} onChange={(event) => setLetter(event.target.value)} aria-label="Generated cover letter" /> : <div className="cover-letter-empty"><span className="analysis-processing-icon"><Icon name="spark" /></span><h3>Your cover letter will appear here</h3><p>Provide a company and job title. Resume, skills, project details, and job description are optional.</p></div>}
				<p className="cover-letter-disclaimer">This is a template-based draft, not AI-generated. Review and personalize all details before submitting your application.</p>
			</section>
		</div>
	</div>
}

export default CoverLetterGenerator

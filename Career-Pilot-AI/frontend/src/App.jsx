import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import MainLayout from './layouts/MainLayout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import ApplicationTracker from './pages/ApplicationTracker'
import ResumeAnalyzer from './pages/ResumeAnalyzer'
import CoverLetterGenerator from './pages/CoverLetterGenerator'
import InterviewPreparation from './pages/InterviewPreparation'
import Profile from './pages/Profile'
import Settings from './pages/Settings'

const workspacePages = {
  '/ai-tools': ['AI Tools', 'Your career intelligence tools will live here.'],
}

const WorkspacePlaceholder = ({ title, description }) => (
  <section className="workspace-placeholder" aria-labelledby="workspace-page-title">
    <span className="eyebrow">Workspace</span>
    <h2 id="workspace-page-title">{title}</h2>
    <p>{description}</p>
  </section>
)

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate replace to="/login" />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route element={<Dashboard />} path="dashboard" />
          <Route element={<ApplicationTracker />} path="applications" />
          <Route element={<ResumeAnalyzer />} path="resumes" />
          <Route element={<ResumeAnalyzer />} path="resumes/analyze/:resumeId" />
          <Route element={<CoverLetterGenerator />} path="ai/cover-letter" />
          <Route element={<InterviewPreparation />} path="interview-prep" />
          <Route element={<Profile />} path="profile" />
          <Route element={<Settings />} path="settings" />
          {Object.entries(workspacePages).map(([path, [title, description]]) => (
            <Route
              element={<WorkspacePlaceholder title={title} description={description} />}
              key={path}
              path={path.slice(1)}
            />
          ))}
        </Route>
      </Route>
      <Route path="*" element={<Navigate replace to="/login" />} />
    </Routes>
  )
}

export default App

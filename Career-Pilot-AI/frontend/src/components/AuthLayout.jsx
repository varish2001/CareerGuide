import { Link } from 'react-router-dom'

const AuthLayout = ({ children, eyebrow, title, description, footer }) => (
  <main className="auth-page">
    <section className="auth-intro" aria-label="CareerPilot AI introduction">
      <Link className="auth-brand" to="/">
        <span className="brand-mark" aria-hidden="true">C</span>
        <span>CareerPilot <strong>AI</strong></span>
      </Link>
      <div className="auth-intro-copy">
        <span className="auth-kicker">Your career operating system</span>
        <h1>Make your next move with more clarity.</h1>
        <p>Track applications, improve your materials, and prepare with an AI-powered career companion.</p>
      </div>
      <div className="auth-intro-note"><span className="status-dot" /> Built for focused progress</div>
    </section>

    <section className="auth-panel" aria-labelledby="auth-title">
      <div className="auth-form-wrap">
        <span className="eyebrow">{eyebrow}</span>
        <h2 id="auth-title">{title}</h2>
        <p className="auth-description">{description}</p>
        {children}
        <div className="auth-footer">{footer}</div>
      </div>
    </section>
  </main>
)

export default AuthLayout
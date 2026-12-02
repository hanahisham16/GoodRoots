import { ArrowRight, Check, Clock3, Leaf, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

function DashboardPlaceholder({ role, description, highlights }) {
  return (
    <div className="placeholder-page">
      <div className="dashboard-welcome">
        <div>
          <span className="section-kicker">YOUR GOODROOTS SPACE</span>
          <h1>Welcome, <em>{role}.</em></h1>
          <p>{description}</p>
        </div>
        <span className="welcome-illustration"><Leaf size={30} /></span>
      </div>
      <div className="preview-banner">
        <span className="preview-icon"><Sparkles size={19} /></span>
        <div><strong>Your workspace is taking root</strong><p>This dashboard is a preview. Role tools and account features will be added in a later project step.</p></div>
        <span className="preview-status"><Clock3 size={14} /> Coming soon</span>
      </div>
      <div className="dashboard-placeholder-grid">
        {highlights.map((item, index) => (
          <article className="placeholder-card" key={item}>
            <span className="placeholder-number">0{index + 1}</span>
            <span className="placeholder-check"><Check size={15} /></span>
            <h2>{item}</h2>
            <p>Tools and updates for your {role.toLowerCase()} workspace will appear here.</p>
            <span className="placeholder-card-footer">A GOOD THING IN THE MAKING</span>
          </article>
        ))}
      </div>
      <div className="dashboard-next-step">
        <div><strong>Looking for another view?</strong><span>Explore the different project roles.</span></div>
        <Link to="/"><span>Visit the GoodRoots homepage</span><ArrowRight size={17} /></Link>
      </div>
    </div>
  )
}

export default DashboardPlaceholder

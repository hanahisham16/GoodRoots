function DashboardPageHeader({ eyebrow = 'GOODROOTS COMMUNITY', title, description, action }) {
  return (
    <div className="dashboard-page-header">
      <div>
        <span className="section-kicker">{eyebrow}</span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  )
}

export default DashboardPageHeader

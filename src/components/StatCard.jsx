function StatCard({ icon: Icon, label, value, note, tone = 'green' }) {
  return (
    <article className={`stat-card stat-card-${tone}`}>
      <span className="stat-card-icon"><Icon size={20} /></span>
      <span className="stat-card-label">{label}</span>
      <strong className="stat-card-value">{value}</strong>
      {note && <span className="stat-card-note">{note}</span>}
    </article>
  )
}

export default StatCard

function StatusBadge({ status }) {
  const label = status || 'Unknown'
  const className = label.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')
  const displayLabel = {
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  }[label.toLowerCase()] || label

  return <span className={`status-badge status-${className}`}>{displayLabel}</span>
}

export default StatusBadge

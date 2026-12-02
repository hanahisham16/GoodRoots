import { ArrowUpRight, MapPin, Package } from 'lucide-react'
import { formatDate } from '../utils/format.js'
import StatusBadge from './StatusBadge.jsx'

function DonationCard({ donation, recommendation, requestState, onView, onRequest }) {
  return (
    <article className="donation-card">
      <div className="donation-card-image">
        {donation.image
          ? <img alt="" loading="lazy" src={donation.image} />
          : <Package size={28} aria-hidden="true" />}
        {recommendation && <span className={`recommendation-label recommendation-${recommendation.label.toLowerCase().replaceAll(' ', '-')}`}>{recommendation.label}</span>}
      </div>
      <div className="donation-card-content">
        <div className="donation-card-overline"><span>{donation.category}</span><StatusBadge status={donation.status} /></div>
        <h3>{donation.name}</h3>
        <p className="donation-card-description">{donation.description}</p>
        <div className="donation-card-meta">
          <span><Package size={15} /> {donation.quantity} {donation.unit}</span>
          <span><MapPin size={15} /> {donation.location}</span>
          <span>Pickup by {formatDate(donation.pickupDeadline)}</span>
        </div>
        {recommendation && <p className="recommendation-reason">{recommendation.reason}</p>}
        <div className="donation-card-actions">
          <button className="button button-muted" onClick={() => onView(donation)} type="button">View details <ArrowUpRight size={15} /></button>
          {onRequest && (
            <button className="button button-green" disabled={requestState !== 'ready'} onClick={() => onRequest(donation)} type="button">
              {requestState === 'requested' ? 'Requested' : requestState === 'expired' ? 'Unavailable' : 'Request food'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default DonationCard

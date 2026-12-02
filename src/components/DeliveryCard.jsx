import { ArrowRight, MapPin, Package } from 'lucide-react'
import { formatDate } from '../utils/format.js'
import StatusBadge from './StatusBadge.jsx'

function DeliveryCard({ delivery, donation, charity, donor, action }) {
  return (
    <article className="delivery-card">
      <div className="delivery-card-header">
        <div><span className="delivery-id">DELIVERY · {delivery.id.slice(-6).toUpperCase()}</span><h3>{donation.name}</h3></div>
        <StatusBadge status={delivery.status} />
      </div>
      <p className="delivery-description">{donation.quantity} {donation.unit} · {donation.category}</p>
      <div className="route-summary">
        <div><span className="route-dot route-pickup" /><span><small>Pickup from</small><strong>{donation.location}</strong>{donor && <em>{donor.organization}</em>}</span></div>
        <ArrowRight className="route-arrow" size={18} />
        <div><span className="route-dot route-dropoff" /><span><small>Deliver to</small><strong>{charity?.organization || 'Community organization'}</strong>{charity && <em>{charity.location}</em>}</span></div>
      </div>
      <div className="delivery-card-footer">
        <span><MapPin size={15} /> Pickup by {formatDate(donation.pickupDeadline)}</span>
        <span><Package size={15} /> Expires {formatDate(donation.expirationDate)}</span>
      </div>
      {action && <div className="delivery-card-action">{action}</div>}
    </article>
  )
}

export default DeliveryCard

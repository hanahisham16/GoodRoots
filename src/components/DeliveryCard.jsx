
import { ArrowRight, MapPin, Package, Navigation } from 'lucide-react'
import { formatDate } from '../utils/format.js'
import StatusBadge from './StatusBadge.jsx'

function DeliveryCard({ delivery, donation, charity, donor, action }) {
  // Use the saved delivery addresses as the primary source.
  const pickupAddress =
    delivery.pickupLocation || donation.location || ''

  const dropoffAddress =
    delivery.deliveryLocation || charity?.location || ''

  // Google Maps directions URL
  const hasCoordinates =
    Number.isFinite(delivery.pickupLatitude) &&
    Number.isFinite(delivery.pickupLongitude) &&
    Number.isFinite(delivery.deliveryLatitude) &&
    Number.isFinite(delivery.deliveryLongitude)

  const origin = hasCoordinates
    ? `${delivery.pickupLatitude},${delivery.pickupLongitude}`
    : pickupAddress

  const destination = hasCoordinates
    ? `${delivery.deliveryLatitude},${delivery.deliveryLongitude}`
    : dropoffAddress

  const directionsUrl =
    origin && destination
      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
          origin
        )}&destination=${encodeURIComponent(
          destination
        )}&travelmode=driving`
      : null

  return (
    <article className="delivery-card">
      <div className="delivery-card-header">
        <div>
          <span className="delivery-id">
            DELIVERY · {delivery.id.slice(-6).toUpperCase()}
          </span>
          <h3>{donation.name}</h3>
        </div>

        <StatusBadge status={delivery.status} />
      </div>

      <p className="delivery-description">
        {donation.quantity} {donation.unit} · {donation.category}
      </p>

      <div className="route-summary">
        <div>
          <span className="route-dot route-pickup" />

          <span>
            <small>Pickup from</small>
            <strong>
              {pickupAddress || 'Pickup address not available'}
            </strong>
            {donor && <em>{donor.organization}</em>}
          </span>
        </div>

        <ArrowRight className="route-arrow" size={18} />

        <div>
          <span className="route-dot route-dropoff" />

          <span>
            <small>Deliver to</small>
            <strong>
              {charity?.organization || 'Community organization'}
            </strong>
            <em>
              {dropoffAddress || 'Delivery address not available'}
            </em>
          </span>
        </div>
      </div>

      {directionsUrl && (
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="delivery-directions"
        >
          <Navigation size={17} />
          Open directions in Google Maps
        </a>
      )}

      <div className="delivery-card-footer">
        <span>
          <MapPin size={15} />
          Pickup by {formatDate(donation.pickupDeadline)}
        </span>

        <span>
          <Package size={15} />
          Expires {formatDate(donation.expirationDate)}
        </span>
      </div>

      {action && (
        <div className="delivery-card-action">
          {action}
        </div>
      )}
    </article>
  )
}

export default DeliveryCard

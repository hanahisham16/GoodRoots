import { CalendarDays, MapPin, Package, Store } from 'lucide-react'
import { useState } from 'react'
import { formatDate } from '../utils/format.js'
import Modal from './Modal.jsx'
import StatusBadge from './StatusBadge.jsx'

function DonationDetailsModal({ donation, donor, recommendation, onClose, onRequest, requestState }) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const handleRequest = () => {
    setError('')
    try {
      onRequest(note)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (!donation) return null

  return (
    <Modal title={donation.name} description="Donation details" onClose={onClose} size="medium">
      {donation.image && <img className="donation-detail-image" src={donation.image} alt={`Food donation: ${donation.name}`} />}
      <div className="donation-detail-content">
        <div className="donation-detail-badges"><StatusBadge status={donation.status} /><span className="category-chip">{donation.category}</span></div>
        <p className="donation-detail-description">{donation.description}</p>
        <div className="donation-detail-grid">
          <div><Package size={17} /><span><small>Quantity</small><strong>{donation.quantity} {donation.unit}</strong></span></div>
<div>
  <MapPin size={17} />
  <span>
    <small>Pickup address</small>
    <strong>
      {[
        donation.pickupStreet,
        donation.pickupCity,
        donation.pickupGovernorate,
      ]
        .filter(Boolean)
        .join(", ") || donation.location || "Address not available"}
    </strong>
  </span>
</div>          <div><CalendarDays size={17} /><span><small>Pickup deadline</small><strong>{formatDate(donation.pickupDeadline)}</strong></span></div>
          <div><CalendarDays size={17} /><span><small>Expires</small><strong>{formatDate(donation.expirationDate)}</strong></span></div>
          {donor && <div><Store size={17} /><span><small>Donor</small><strong>{donor.organization}</strong></span></div>}
        </div>
        {recommendation && (
          <div className="recommendation-detail">
            <strong>{recommendation.label} · {recommendation.score}% match</strong>
            <p>{recommendation.reason}</p>
          </div>
        )}
        {onRequest && requestState === 'ready' && (
          <label className="form-field request-note-field">
            <span>Message to the donor <small>Optional</small></span>
            <textarea maxLength={240} onChange={(event) => setNote(event.target.value)} placeholder="Tell the donor how your organization will use this food." rows="3" value={note} />
          </label>
        )}
        {requestState === 'requested' && <p className="inline-notice">Your organization has already requested this donation.</p>}
        {requestState === 'expired' && <p className="inline-notice">This listing is no longer available for requests.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-form-actions">
          <button className="button button-muted" onClick={onClose} type="button">Close</button>
          {onRequest && requestState === 'ready' && <button className="button button-green" onClick={handleRequest} type="button">Send request</button>}
        </div>
      </div>
    </Modal>
  )
}

export default DonationDetailsModal

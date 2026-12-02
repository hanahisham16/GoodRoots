
import { CalendarClock, MapPin, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useApp } from '../context/useApp.js'
import { supabase } from '../lib/supabase.js'
import { formatDate, formatDateTime } from '../utils/format.js'

function CharityRequests() {
  const { user, notify } = useApp()

  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(null)

  const fetchRequests = useCallback(async () => {
    if (!user?.id) return

    setLoading(true)
    setError('')

    try {
      // Get charity requests
      const { data: requestData, error: requestError } = await supabase
        .from('donation_requests')
        .select('*')
        .eq('charity_id', user.id)
        .order('created_at', { ascending: false })

      if (requestError) throw requestError

      if (!requestData?.length) {
        setRequests([])
        return
      }

      // Get related donations
      const donationIds = [
        ...new Set(requestData.map((request) => request.donation_id)),
      ]

      const { data: donationData, error: donationError } = await supabase
        .from('donations')
        .select('*')
        .in('id', donationIds)

      if (donationError) throw donationError

      // Get related deliveries
      const requestIds = requestData.map((request) => request.id)

      const { data: deliveryData, error: deliveryError } = await supabase
        .from('deliveries')
        .select('*')
        .in('request_id', requestIds)

      if (deliveryError) throw deliveryError

      // Connect requests with donations and deliveries
      const formattedRequests = requestData.map((request) => {
        const donation = donationData?.find(
          (item) => item.id === request.donation_id
        )

        const delivery = deliveryData?.find(
          (item) => item.request_id === request.id
        )

        return {
          ...request,
          createdAt: request.created_at,
          note: request.message,
          donation: donation
            ? {
                id: donation.id,
                name: donation.food_name,
                quantity: Number(donation.quantity),
                unit: donation.unit,
                category: donation.category,
                location: donation.location,
                pickupDeadline: donation.pickup_deadline,
              }
            : null,
          delivery: delivery
            ? {
                status: delivery.status,
                volunteerId: delivery.volunteer_id,
              }
            : null,
        }
      })

      setRequests(formattedRequests)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  
const confirmCancel = async () => {
  if (!cancelling) return

  try {
    const { error } = await supabase.rpc('cancel_donation_request', {
      p_request_id: cancelling.id,
    })

    if (error) throw error

    setCancelling(null)
    notify('Your request was cancelled. The donation is available again.')
    await fetchRequests()
  } catch (err) {
    notify(err.message, 'error')
  }
}


  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="My food requests"
        description="Follow your requests and coordinate each pickup with a donor and volunteer."
      />

      {loading ? (
        <div className="py-10 text-center text-slate-500">
          Loading your requests...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            onClick={fetchRequests}
            className="ml-2 font-semibold underline"
            type="button"
          >
            Try again
          </button>
        </div>
      ) : requests.length ? (
        <div className="request-list">
          {requests.map((request) => {
            const donation = request.donation
            const delivery = request.delivery

            const displayedStatus =
              request.status === 'approved' && delivery
                ? delivery.status
                : request.status

            return (
              <article className="charity-request-card" key={request.id}>
                <div className="charity-request-heading">
                  <div>
                    <span className="request-kicker">
                      REQUEST · {formatDateTime(request.createdAt)}
                    </span>
                    <h2>{donation?.name || 'Donation details unavailable'}</h2>
                  </div>

                  <StatusBadge status={displayedStatus} />
                </div>

                {donation && (
                  <div className="charity-request-details">
                    <span>
                      <strong>
                        {donation.quantity} {donation.unit}
                      </strong>{' '}
                      · {donation.category}
                    </span>

                    <span>
                      <MapPin size={15} /> {donation.location}
                    </span>

                    <span>
                      <CalendarClock size={15} /> Collect by{' '}
                      {formatDate(donation.pickupDeadline)}
                    </span>
                  </div>
                )}

                {request.note && (
                  <p className="request-note">
                    Your message: “{request.note}”
                  </p>
                )}

                <div className="charity-request-footer">
                  <span>
                    {request.status === 'pending'
                      ? 'Waiting for the donor to review your request.'
                      : request.status === 'approved'
                        ? `Delivery ${delivery?.status?.toLowerCase() || 'approved'}${
                            delivery?.volunteerId
                              ? ' · a volunteer is assigned'
                              : ' · waiting for a volunteer'
                          }.`
                        : `Request ${request.status}.`}
                  </span>

                  {request.status === 'pending' && (
                    <button
                      className="button button-muted"
                      onClick={() => setCancelling(request)}
                      type="button"
                    >
                      <X size={16} /> Cancel request
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          title="No food requests yet"
          description="When you find a donation that suits your community, send a request and track it here."
        />
      )}

      {cancelling && (
        <ConfirmDialog
          title="Cancel this request?"
          description="You can’t undo this request. The donation may become available to another organization."
          confirmLabel="Cancel request"
          danger
          onCancel={() => setCancelling(null)}
          onConfirm={confirmCancel}
        />
      )}
    </div>
  )
}

export default CharityRequests


import { Check, HandHeart, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useApp } from '../context/useApp.js'
import { supabase } from '../lib/supabase.js'
import { formatDateTime } from '../utils/format.js'

function DonorRequests() {
  const { user, notify } = useApp()

  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pendingAction, setPendingAction] = useState(null)
  const [saving, setSaving] = useState(false)

  const fetchRequests = useCallback(async () => {
    if (!user?.id) return

    setLoading(true)
    setError('')

    try {
      // Get donor's donations
      const { data: donationData, error: donationError } = await supabase
        .from('donations')
        .select('*')
        .eq('donor_id', user.id)

      if (donationError) throw donationError

      if (!donationData?.length) {
        setRequests([])
        return
      }

      const donationIds = donationData.map((item) => item.id)

      // Get requests for these donations
      const { data: requestData, error: requestError } = await supabase
        .from('donation_requests')
        .select('*')
        .in('donation_id', donationIds)
        .order('created_at', { ascending: false })

      if (requestError) throw requestError

      if (!requestData?.length) {
        setRequests([])
        return
      }

      // Get charity profiles
      const charityIds = [
        ...new Set(requestData.map((item) => item.charity_id)),
      ]

      const { data: charityData, error: charityError } = await supabase
        .from('profiles')
        .select('id, organization_name, full_name, address')
        .in('id', charityIds)

      if (charityError) throw charityError

      // Get deliveries
      const requestIds = requestData.map((item) => item.id)

      const { data: deliveryData, error: deliveryError } = await supabase
        .from('deliveries')
        .select('*')
        .in('request_id', requestIds)

      if (deliveryError) throw deliveryError

      const formattedRequests = requestData.map((request) => {
        const donation = donationData.find(
          (item) => item.id === request.donation_id
        )

        const charity = charityData?.find(
          (item) => item.id === request.charity_id
        )

        const delivery = deliveryData?.find(
          (item) => item.request_id === request.id
        )

        return {
          ...request,
          donation,
          charity,
          delivery,
          createdAt: request.created_at,
          note: request.message,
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

 
const handleDecision = async () => {
  if (!pendingAction || saving) return

  const { request, decision } = pendingAction

  setSaving(true)

  try {
    const { error } = await supabase.rpc('decide_donation_request', {
      p_request_id: request.id,
      p_decision: decision,
    })

    if (error) throw error

    setPendingAction(null)

    notify(
      decision === 'approved'
        ? 'Request approved. Volunteers can now claim this delivery.'
        : 'Request rejected. The donation is available again.'
    )

    await fetchRequests()
  } catch (err) {
    notify(err.message, 'error')
  } finally {
    setSaving(false)
  }
}


  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="Donation requests"
        description="Review requests from local organizations and decide where your food will go."
      />

      {loading ? (
        <div className="py-10 text-center text-slate-500">
          Loading donation requests...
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
            const charity = request.charity
            const delivery = request.delivery

            return (
              <article className="request-card" key={request.id}>
                <div className="request-card-heading">
                  <span className="request-icon">
                    <HandHeart size={20} />
                  </span>

                  <div>
                    <h2>
                      {charity?.organization_name ||
                        charity?.full_name ||
                        'Community organization'}
                    </h2>
                    <span>
                      Requested {formatDateTime(request.createdAt)}
                    </span>
                  </div>

                  <StatusBadge
                    status={
                      request.status === 'approved' && delivery
                        ? delivery.status
                        : request.status
                    }
                  />
                </div>

                <div className="request-donation-summary">
                  <span>Request for</span>
                  <strong>{donation?.food_name || 'Donation listing'}</strong>
                  <span>
                    {donation?.quantity} {donation?.unit} ·{' '}
                    {donation?.category}
                  </span>
                </div>

                {request.note && (
                  <blockquote>“{request.note}”</blockquote>
                )}

                <div className="request-card-footer">
                  <span>
                    {charity?.address || 'Location not provided'}
                  </span>

                  {request.status === 'pending' && (
                    <div className="request-actions">
                      <button
                        className="button button-muted"
                        onClick={() =>
                          setPendingAction({ request, decision: 'rejected' })
                        }
                        type="button"
                      >
                        <X size={16} /> Reject
                      </button>

                      <button
                        className="button button-green"
                        onClick={() =>
                          setPendingAction({ request, decision: 'approved' })
                        }
                        type="button"
                      >
                        <Check size={16} /> Approve request
                      </button>
                    </div>
                  )}

                  {request.status === 'approved' && (
                    <span className="request-outcome">
                      {delivery?.status === 'Delivered'
                        ? 'Food has been delivered.'
                        : delivery?.volunteer_id
                          ? `A volunteer has accepted this pickup (${delivery.status.toLowerCase()}).`
                          : 'Approved and waiting for a volunteer.'}
                    </span>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          title="No donation requests yet"
          description="When a charity requests one of your available listings, you’ll find it here."
        />
      )}

      {pendingAction && (
        <ConfirmDialog
          title={
            pendingAction.decision === 'approved'
              ? 'Approve this request?'
              : 'Reject this request?'
          }
          description={
            pendingAction.decision === 'approved'
              ? 'The donation will be reserved for this organization and added to volunteer delivery tasks.'
              : 'The request will close and the donation will no longer be available to other charities.'
          }
          confirmLabel={
            pendingAction.decision === 'approved'
              ? 'Approve request'
              : 'Reject request'
          }
          danger={pendingAction.decision === 'rejected'}
          onCancel={() => setPendingAction(null)}
          onConfirm={handleDecision}
        />
      )}
    </div>
  )
}

export default DonorRequests

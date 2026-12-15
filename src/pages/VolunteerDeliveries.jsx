
import { Check, PackageCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import DeliveryCard from '../components/DeliveryCard.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { useApp } from '../context/useApp.js'
import { supabase } from '../lib/supabase.js'

function VolunteerDeliveries() {
  const { user, notify } = useApp()

  const [deliveries, setDeliveries] = useState([])
  const [filter, setFilter] = useState('Active')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState('')
  const [error, setError] = useState('')

  const fetchDeliveries = useCallback(async () => {
    if (!user?.id) return

    setLoading(true)
    setError('')

    try {
      const { data: deliveryData, error: deliveryError } = await supabase
        .from('deliveries')
        .select(`
  id,
  request_id,
  volunteer_id,
  pickup_location,
  delivery_location,
  pickup_latitude,
  pickup_longitude,
  delivery_latitude,
  delivery_longitude,
  status,
  created_at
`)
        .eq('volunteer_id', user.id)
        .order('created_at', { ascending: false })

      if (deliveryError) throw deliveryError

      if (!deliveryData?.length) {
        setDeliveries([])
        return
      }

      const requestIds = deliveryData.map((item) => item.request_id)

      const { data: requests, error: requestError } = await supabase
        .from('donation_requests')
        .select('id, donation_id, charity_id')
        .in('id', requestIds)

      if (requestError) throw requestError

      const donationIds = [...new Set(requests.map((item) => item.donation_id))]
      const charityIds = [...new Set(requests.map((item) => item.charity_id))]

      const [
        { data: donations, error: donationError },
        { data: charities, error: charityError },
      ] = await Promise.all([
        supabase
          .from('donations')
          .select('*')
          .in('id', donationIds),

        supabase
          .from('profiles')
          .select('id, full_name, organization_name, address')
          .in('id', charityIds),
      ])

      if (donationError) throw donationError
      if (charityError) throw charityError

      const donorIds = [
        ...new Set((donations || []).map((item) => item.donor_id)),
      ]

      let donors = []

      if (donorIds.length) {
        const { data, error: donorError } = await supabase
          .from('profiles')
          .select('id, full_name, organization_name, address')
          .in('id', donorIds)

        if (donorError) throw donorError
        donors = data || []
      }

      const requestMap = new Map(
        (requests || []).map((item) => [item.id, item])
      )

      const donationMap = new Map(
        (donations || []).map((item) => [
          item.id,
          {
            id: item.id,
            donorId: item.donor_id,
            name: item.food_name,
            category: item.category,
            description: item.description,
            quantity: Number(item.quantity),
            unit: item.unit,
            location: item.location,
            expirationDate: item.expiration_date,
            pickupDeadline: item.pickup_deadline,
            image: item.image_url || '',
            status: item.status,
            createdAt: item.created_at,
          },
        ])
      )

      const profileMap = new Map(
        [...(charities || []), ...donors].map((item) => [
          item.id,
          {
            id: item.id,
            name: item.full_name,
            organization: item.organization_name || item.full_name,
            location: item.address || '',
          },
        ])
      )

      const formattedDeliveries = deliveryData
        .map((delivery) => {
          const request = requestMap.get(delivery.request_id)
          const donation = request
            ? donationMap.get(request.donation_id)
            : null

          if (!request || !donation) return null

          return {
  id: delivery.id,
  requestId: delivery.request_id,
  volunteerId: delivery.volunteer_id,

  status:
    delivery.status.charAt(0).toUpperCase() +
    delivery.status.slice(1),

  pickupLocation: delivery.pickup_location,
  deliveryLocation: delivery.delivery_location,

  pickupLatitude: delivery.pickup_latitude ?? null,
  pickupLongitude: delivery.pickup_longitude ?? null,
  deliveryLatitude: delivery.delivery_latitude ?? null,
  deliveryLongitude: delivery.delivery_longitude ?? null,

  createdAt: delivery.created_at,
  donation,
  charity: profileMap.get(request.charity_id) || null,
  donor: profileMap.get(donation.donorId) || null,
}
        })
        .filter(Boolean)

      setDeliveries(formattedDeliveries)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    fetchDeliveries()
  }, [fetchDeliveries])

  const visibleDeliveries = deliveries.filter((delivery) => {
    if (filter === 'Active') {
      return ['Accepted', 'Collected'].includes(delivery.status)
    }

    if (filter === 'Completed') {
      return delivery.status === 'Delivered'
    }

    return true
  })

  const updateStatus = async (delivery, nextStatus) => {
    setUpdatingId(delivery.id)

    try {
      const { error: updateError } = await supabase.rpc(
        'update_delivery_status',
        {
          p_delivery_id: delivery.id,
          p_new_status: nextStatus.toLowerCase(),
        }
      )

      if (updateError) throw updateError

      notify(
        nextStatus === 'Collected'
          ? 'Pickup marked as collected. Complete the delivery when food reaches the organization.'
          : 'Delivery completed. Thank you for helping the community.'
      )

      await fetchDeliveries()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setUpdatingId('')
    }
  }

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="My deliveries"
        description="Follow your accepted pickups from collection through to drop-off."
      />

      <div className="segment-control" aria-label="Filter deliveries">
        {['Active', 'Completed', 'All'].map((item) => (
          <button
            aria-pressed={filter === item}
            className={filter === item ? 'selected' : ''}
            key={item}
            onClick={() => setFilter(item)}
            type="button"
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-slate-500">
          Loading your deliveries...
        </div>
      ) : visibleDeliveries.length ? (
        <div className="delivery-card-grid">
          {visibleDeliveries.map((delivery) => {
            const nextStatus =
              delivery.status === 'Accepted'
                ? 'Collected'
                : delivery.status === 'Collected'
                  ? 'Delivered'
                  : null

            const action = nextStatus && (
              <button
                className={`button ${
                  nextStatus === 'Delivered'
                    ? 'button-green'
                    : 'button-outline'
                }`}
                disabled={updatingId === delivery.id}
                onClick={() => updateStatus(delivery, nextStatus)}
                type="button"
              >
                {nextStatus === 'Collected' ? (
                  <Check size={17} />
                ) : (
                  <PackageCheck size={17} />
                )}

                {updatingId === delivery.id
                  ? 'Updating...'
                  : `Mark as ${nextStatus.toLowerCase()}`}
              </button>
            )

            return (
              <DeliveryCard
                key={delivery.id}
                delivery={delivery}
                donation={delivery.donation}
                charity={delivery.charity}
                donor={delivery.donor}
                action={action}
              />
            )
          })}
        </div>
      ) : (
        <EmptyState
          title={
            filter === 'Completed'
              ? 'No completed deliveries yet'
              : 'No deliveries to show'
          }
          description={
            filter === 'Completed'
              ? 'Deliveries you finish will be kept here.'
              : 'Accept an open task to start a delivery.'
          }
        />
      )}
    </div>
  )
}

export default VolunteerDeliveries


import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock3,
  HandHeart,
  PackageCheck,
  Truck,
} from 'lucide-react'

import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { supabase } from '../lib/supabase.js'
import { formatDateTime } from '../utils/format.js'

function AdminActivity() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchActivity = async () => {
      setLoading(true)
      setError('')

      try {
        // 1. Get all requests and deliveries
        const [
          { data: requests, error: requestsError },
          { data: deliveries, error: deliveriesError },
        ] = await Promise.all([
          supabase.from('donation_requests').select('*'),
          supabase.from('deliveries').select('*'),
        ])

        if (requestsError) throw requestsError
        if (deliveriesError) throw deliveriesError

        const requestRows = requests || []
        const deliveryRows = deliveries || []

        // 2. Get related donations
        const donationIds = [
          ...new Set(requestRows.map((request) => request.donation_id)),
        ]

        let donations = []

        if (donationIds.length) {
          const { data, error: donationsError } = await supabase
            .from('donations')
            .select('id, food_name')
            .in('id', donationIds)

          if (donationsError) throw donationsError
          donations = data || []
        }

        // 3. Get related users
        const profileIds = [
          ...new Set([
            ...requestRows.map((request) => request.charity_id),
            ...deliveryRows.map((delivery) => delivery.volunteer_id),
          ].filter(Boolean)),
        ]

        let profiles = []

        if (profileIds.length) {
          const { data, error: profilesError } = await supabase
            .from('profiles')
            .select('id, full_name, organization_name')
            .in('id', profileIds)

          if (profilesError) throw profilesError
          profiles = data || []
        }

        // 4. Create lookup helpers
        const getDonation = (id) =>
          donations.find((donation) => donation.id === id)

        const getProfile = (id) =>
          profiles.find((profile) => profile.id === id)

        // 5. Build charity request events
        const requestEvents = requestRows.map((request) => {
          const donation = getDonation(request.donation_id)
          const charity = getProfile(request.charity_id)

          return {
            id: request.id,
            type: 'Charity request',
            icon: HandHeart,
            item: donation?.food_name || 'Unknown donation',
            participant:
              charity?.organization_name ||
              charity?.full_name ||
              'Unknown organization',
            status: request.status,
            date: request.updated_at || request.created_at,
          }
        })

        // 6. Build delivery milestone events
        const deliveryEvents = deliveryRows.flatMap((delivery) => {
          const request = requestRows.find(
            (item) => item.id === delivery.request_id
          )

          const donation = getDonation(request?.donation_id)
          const volunteer = getProfile(delivery.volunteer_id)
          const charity = getProfile(request?.charity_id)

          const milestones = [
            {
              date: delivery.accepted_at,
              type: 'Volunteer assigned',
              status: 'Accepted',
              icon: Truck,
            },
            {
              date: delivery.collected_at,
              type: 'Food collected',
              status: 'Collected',
              icon: PackageCheck,
            },
            {
              date: delivery.delivered_at,
              type: 'Food delivered',
              status: 'Delivered',
              icon: CheckCircle2,
            },
          ].filter((milestone) => milestone.date)

          // Show when a delivery task was first created
          if (!milestones.length && delivery.created_at) {
            milestones.push({
              date: delivery.created_at,
              type: 'Delivery task opened',
              status: delivery.status,
              icon: Clock3,
            })
          }

          return milestones.map((milestone, index) => ({
            id: `${delivery.id}-${index}`,
            ...milestone,
            item: donation?.food_name || 'Unknown donation',
            participant:
              volunteer?.full_name ||
              charity?.organization_name ||
              charity?.full_name ||
              'Awaiting volunteer',
          }))
        })

        // 7. Combine and sort events
        const allEvents = [...requestEvents, ...deliveryEvents]
          .filter((event) => event.date)
          .sort((a, b) => new Date(b.date) - new Date(a.date))

        setEvents(allEvents)
      } catch (fetchError) {
        console.error('Admin activity error:', fetchError)
        setError(fetchError.message || 'Failed to load activity.')
      } finally {
        setLoading(false)
      }
    }

    fetchActivity()
  }, [])

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="Requests & delivery activity"
        description="Review donation requests and follow food through each delivery milestone."
        eyebrow="SYSTEM ADMINISTRATION"
      />

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <EmptyState
          title="Loading activity..."
          description="Please wait while we load the latest system activity."
        />
      ) : events.length ? (
        <div className="activity-feed">
          {events.map((event) => {
            const Icon = event.icon

            return (
              <article className="activity-feed-item" key={event.id}>
                <span className="activity-feed-icon">
                  <Icon size={18} />
                </span>

                <div className="activity-feed-main">
                  <strong>{event.type}</strong>
                  <span>{event.item}</span>
                  <small>{event.participant}</small>
                </div>

                <StatusBadge status={event.status} />

                <time dateTime={event.date}>
                  {formatDateTime(event.date)}
                </time>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          title="No activity yet"
          description="Requests and delivery milestones will be recorded here."
        />
      )}
    </div>
  )
}

export default AdminActivity

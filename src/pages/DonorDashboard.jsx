
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Package,
  Plus,
  ShoppingBag,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'

import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatCard from '../components/StatCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

import { useApp } from '../context/useApp.js'
import { supabase } from '../lib/supabase.js'
import { formatDate } from '../utils/format.js'

// Convert Supabase donation to the format used in React
function formatDonation(row) {
  return {
    id: row.id,
    donorId: row.donor_id,
    name: row.food_name,
    category: row.category,
    description: row.description || '',
    quantity: Number(row.quantity),
    unit: row.unit,
    location: row.location,
    expirationDate: row.expiration_date,
    pickupDeadline: row.pickup_deadline?.slice(0, 10),
    image: row.image_url || '',
    status: row.status.charAt(0).toUpperCase() + row.status.slice(1),
    createdAt: row.created_at,
  }
}

function DonorDashboard() {
  const { user } = useApp()

  const [donations, setDonations] = useState([])
  const [requests, setRequests] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch donations and their related requests
  const fetchDashboardData = useCallback(async () => {
    if (!user?.id) return

    setLoading(true)
    setError('')

    try {
      // 1. Get donor's donations
      const { data: donationData, error: donationError } = await supabase
        .from('donations')
        .select('*')
        .eq('donor_id', user.id)
        .order('created_at', { ascending: false })

      if (donationError) throw donationError

      const formattedDonations = donationData.map(formatDonation)

      setDonations(formattedDonations)

      // 2. Get requests related to these donations
      const donationIds = formattedDonations.map((item) => item.id)

      if (donationIds.length === 0) {
        setRequests([])
        return
      }

      const { data: requestData, error: requestError } = await supabase
        .from('donation_requests')
        .select('*')
        .in('donation_id', donationIds)
        .order('created_at', { ascending: false })

      if (requestError) throw requestError

      setRequests(requestData || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const countByStatus = (status) => {
    return donations.filter((donation) => donation.status === status).length
  }

  const pendingRequests = requests.filter(
    (request) => request.status === 'pending'
  )

  const recentDonations = donations.slice(0, 5)

  const donationName = (donationId) => {
    return donations.find((item) => item.id === donationId)?.name || 'a donation'
  }

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title={`Good morning, ${user?.name?.split(' ')[0] || 'Donor'}`}
        description="Here’s how your food is making a difference in the neighborhood."
        action={
          <Link
            className="button button-green"
            to="/dashboard/donor/donations?new=1"
          >
            <Plus size={18} /> Add donation
          </Link>
        }
      />

      {error && (
        <div className="form-error" role="alert">
          {error}
          <button
            className="button button-muted"
            onClick={fetchDashboardData}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          icon={Package}
          label="Total donations"
          value={loading ? '...' : donations.length}
          note="All your food listings"
        />

        <StatCard
          icon={ShoppingBag}
          label="Available"
          value={loading ? '...' : countByStatus('Available')}
          note="Ready for a request"
          tone="sage"
        />

        <StatCard
          icon={Clock3}
          label="Requested"
          value={loading ? '...' : countByStatus('Requested')}
          note="Waiting for your response"
          tone="yellow"
        />

        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={loading ? '...' : countByStatus('Delivered')}
          note="Delivered to local charities"
          tone="blue"
        />
      </div>

      <section className="dashboard-section">
        <div className="section-title-row">
          <div>
            <h2>Your recent donations</h2>
            <p>Keep track of the food you’ve shared.</p>
          </div>

          <Link
            className="inline-link"
            to="/dashboard/donor/donations"
          >
            View all donations <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <p className="quiet-note">Loading your donations...</p>
        ) : recentDonations.length ? (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Food donation</th>
                  <th>Quantity</th>
                  <th>Pickup deadline</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentDonations.map((donation) => (
                  <tr key={donation.id}>
                    <td>
                      <strong>{donation.name}</strong>
                      <small>{donation.category}</small>
                    </td>

                    <td>
                      {donation.quantity} {donation.unit}
                    </td>

                    <td>{formatDate(donation.pickupDeadline)}</td>

                    <td>
                      <StatusBadge status={donation.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          !error && (
            <EmptyState
              title="Your first donation starts here"
              description="Share good food with a local organization. Your listings and their progress will appear here."
              action={
                <Link
                  className="button button-green"
                  to="/dashboard/donor/donations?new=1"
                >
                  <Plus size={17} /> Add a donation
                </Link>
              }
            />
          )
        )}
      </section>

      <section className="dashboard-section donation-request-preview">
        <div className="section-title-row">
          <div>
            <h2>Requests from your community</h2>
            <p>
              Review and respond to organizations interested in your food.
            </p>
          </div>

          <Link
            className="inline-link"
            to="/dashboard/donor/requests"
          >
            Manage requests <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <p className="quiet-note">Loading requests...</p>
        ) : pendingRequests.length ? (
          <div className="request-preview-list">
            {pendingRequests.slice(0, 3).map((request) => (
              <div className="request-preview-row" key={request.id}>
                <span className="request-avatar">C</span>

                <div>
                  <strong>Community organization</strong>
                  <span>
                    Requested {donationName(request.donation_id)}
                  </span>
                </div>

                <StatusBadge status="pending" />
              </div>
            ))}
          </div>
        ) : (
          !error && (
            <p className="quiet-note">
              No new requests to review. We’ll show them here when a charity reaches out.
            </p>
          )
        )}
      </section>
    </div>
  )
}

export default DonorDashboard

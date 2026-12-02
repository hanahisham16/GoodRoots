
import { useCallback, useEffect, useState } from 'react'
import {
  BarChart3,
  CheckCircle2,
  HandHeart,
  Package,
  Users,
} from 'lucide-react'

import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import StatCard from '../components/StatCard.jsx'
import EmptyState from '../components/EmptyState.jsx'

import { supabase } from '../lib/supabase.js'
import { formatRole } from '../utils/format.js'

const donationStatuses = [
  'Available',
  'Requested',
  'Approved',
  'Rejected',
  'Collected',
  'Delivered',
]

function MetricBars({ title, description, items, total }) {
  const denominator = total || 1

  return (
    <section className="report-panel">
      <div className="section-title-row">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <BarChart3 size={21} />
      </div>

      <div className="metric-bar-list">
        {items.map((item) => (
          <div className="metric-bar-row" key={item.label}>
            <div className="metric-bar-label">
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>

            <div className="metric-bar-track">
              <span
                style={{
                  width: `${Math.max(
                    item.value ? 5 : 0,
                    (item.value / denominator) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function AdminReports() {
  const [reportData, setReportData] = useState({
    users: [],
    donations: [],
    requests: [],
    deliveries: [],
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchReports = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [
        { data: users, error: usersError },
        { data: donations, error: donationsError },
        { data: requests, error: requestsError },
        { data: deliveries, error: deliveriesError },
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, role, is_active'),

        supabase
          .from('donations')
          .select('id, status'),

        supabase
          .from('donation_requests')
          .select('id, status'),

        supabase
          .from('deliveries')
          .select('id, status'),
      ])

      if (usersError) throw usersError
      if (donationsError) throw donationsError
      if (requestsError) throw requestsError
      if (deliveriesError) throw deliveriesError

      setReportData({
        users: users || [],
        donations: donations || [],
        requests: requests || [],
        deliveries: deliveries || [],
      })
    } catch (fetchError) {
      console.error('Admin reports error:', fetchError)
      setError(fetchError.message || 'Failed to load reports.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  const { users, donations, requests, deliveries } = reportData

  const roleItems = ['donor', 'charity', 'volunteer', 'admin'].map((role) => ({
    label: formatRole(role),
    value: users.filter((user) => user.role === role).length,
  }))

  const donationItems = donationStatuses.map((status) => ({
    label: status,
    value: donations.filter(
      (donation) =>
        donation.status?.toLowerCase() === status.toLowerCase()
    ).length,
  }))

  const delivered = deliveries.filter(
    (delivery) => delivery.status?.toLowerCase() === 'delivered'
  ).length

  const activeUsers = users.filter((user) => user.is_active).length

  const fulfilledRequests = requests.filter(
    (request) => request.status?.toLowerCase() === 'approved'
  ).length

  const fulfillmentRate = requests.length
    ? Math.round((fulfilledRequests / requests.length) * 100)
    : 0

  if (loading) {
    return (
      <div className="dashboard-page">
        <DashboardPageHeader
          title="Community reports"
          description="A clear view of activity across the GoodRoots community."
          eyebrow="SYSTEM ADMINISTRATION"
        />

        <EmptyState
          title="Loading reports..."
          description="Please wait while we collect the latest system data."
        />
      </div>
    )
  }

  if (error) {
    return (
      <div className="dashboard-page">
        <DashboardPageHeader
          title="Community reports"
          description="A clear view of activity across the GoodRoots community."
          eyebrow="SYSTEM ADMINISTRATION"
        />

        <EmptyState
          title="Unable to load reports"
          description={error}
        />

        <button
          className="button button-green"
          onClick={fetchReports}
          type="button"
        >
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="Community reports"
        description="A clear view of current activity across the GoodRoots community, based on live system data."
        eyebrow="SYSTEM ADMINISTRATION"
      />

      <div className="stats-grid">
        <StatCard
          icon={Users}
          label="Active users"
          value={activeUsers}
          note="Accounts currently enabled"
        />

        <StatCard
          icon={Package}
          label="Food listings"
          value={donations.length}
          note="Across all donor accounts"
          tone="sage"
        />

        <StatCard
          icon={HandHeart}
          label="Requests approved"
          value={fulfilledRequests}
          note={`${fulfillmentRate}% of submitted requests`}
          tone="yellow"
        />

        <StatCard
          icon={CheckCircle2}
          label="Food deliveries completed"
          value={delivered}
          note="Confirmed by volunteers"
          tone="blue"
        />
      </div>

      <div className="report-grid">
        <MetricBars
          title="Donations by status"
          description="Each listing’s latest workflow status."
          items={donationItems}
          total={donations.length}
        />

        <MetricBars
          title="Community roles"
          description="Registered accounts by role."
          items={roleItems}
          total={users.length}
        />
      </div>

      <p className="report-disclaimer">
        These reports summarize live data stored in the GoodRoots database.
      </p>
    </div>
  )
}

export default AdminReports

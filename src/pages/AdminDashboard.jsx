
import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  HandHeart,
  Package,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatCard from '../components/StatCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { supabase } from '../lib/supabase.js'
import { formatDateTime } from '../utils/format.js'

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalDonations: 0,
    charities: 0,
    donors: 0,
    volunteers: 0,
    completedDeliveries: 0,
    pendingRequests: 0,
    activeDeliveries: 0,
  })

  const [latestRequests, setLatestRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true)
      setError('')

      try {
        const [
          profilesResult,
          donationsResult,
          deliveriesResult,
          pendingResult,
          activeResult,
          latestResult,
        ] = await Promise.all([
          supabase.from('profiles').select('id, role'),
          supabase.from('donations').select('id', { count: 'exact', head: true }),
          supabase.from('deliveries').select('id, status'),
          supabase
            .from('donation_requests')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending'),
          supabase
            .from('deliveries')
            .select('id', { count: 'exact', head: true })
            .in('status', ['accepted', 'collected']),
          supabase
            .from('donation_requests')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(5),
        ])

        if (profilesResult.error) throw profilesResult.error
        if (donationsResult.error) throw donationsResult.error
        if (deliveriesResult.error) throw deliveriesResult.error
        if (pendingResult.error) throw pendingResult.error
        if (activeResult.error) throw activeResult.error
        if (latestResult.error) throw latestResult.error

        const profiles = profilesResult.data || []
        const deliveries = deliveriesResult.data || []
        const requests = latestResult.data || []

        const countRole = (role) =>
          profiles.filter((profile) => profile.role === role).length

        const completedDeliveries = deliveries.filter(
          (delivery) => delivery.status?.toLowerCase() === 'delivered'
        ).length

        // Get details for the latest five requests
        const donationIds = [
          ...new Set(requests.map((request) => request.donation_id)),
        ]

        const charityIds = [
          ...new Set(requests.map((request) => request.charity_id)),
        ]

        let donations = []
        let charities = []

        if (donationIds.length) {
          const { data, error } = await supabase
            .from('donations')
            .select('id, food_name')
            .in('id', donationIds)

          if (error) throw error
          donations = data || []
        }

        if (charityIds.length) {
          const { data, error } = await supabase
            .from('profiles')
            .select('id, full_name, organization_name')
            .in('id', charityIds)

          if (error) throw error
          charities = data || []
        }

        setStats({
          totalUsers: profiles.length,
          activeUsers: profiles.length,
          totalDonations: donationsResult.count || 0,
          charities: countRole('charity'),
          donors: countRole('donor'),
          volunteers: countRole('volunteer'),
          completedDeliveries,
          pendingRequests: pendingResult.count || 0,
          activeDeliveries: activeResult.count || 0,
        })

        setLatestRequests(
          requests.map((request) => {
            const donation = donations.find(
              (item) => item.id === request.donation_id
            )

            const charity = charities.find(
              (item) => item.id === request.charity_id
            )

            return {
              id: request.id,
              donationName: donation?.food_name || 'Unknown donation',
              organization:
                charity?.organization_name ||
                charity?.full_name ||
                'Unknown organization',
              createdAt: request.created_at,
              status: request.status,
            }
          })
        )
      } catch (fetchError) {
        console.error('Admin dashboard error:', fetchError)
        setError(fetchError.message || 'Failed to load dashboard data.')
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="System overview"
        description="A live snapshot of activity across the GoodRoots community."
        eyebrow="ADMINISTRATOR WORKSPACE"
      />

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="stats-grid stats-grid-admin">
        <StatCard icon={Users} label="Total users" value={loading ? '...' : stats.totalUsers} note={`${stats.activeUsers} active accounts`} />
        <StatCard icon={Package} label="Total donations" value={loading ? '...' : stats.totalDonations} note="All food listings" tone="sage" />
        <StatCard icon={HandHeart} label="Charity partners" value={loading ? '...' : stats.charities} note="Organizations registered" tone="yellow" />
        <StatCard icon={Truck} label="Completed deliveries" value={loading ? '...' : stats.completedDeliveries} note="Food delivered" tone="blue" />
      </div>

      <div className="admin-role-counts">
        <span><strong>{loading ? '...' : stats.donors}</strong> Food donors</span>
        <span><strong>{loading ? '...' : stats.volunteers}</strong> Volunteers</span>
        <span><strong>{loading ? '...' : stats.pendingRequests}</strong> Requests awaiting response</span>
        <span><strong>{loading ? '...' : stats.activeDeliveries}</strong> Active deliveries</span>
      </div>

      <section className="dashboard-section">
        <div className="section-title-row">
          <div>
            <h2>Latest system activity</h2>
            <p>Recent requests from across the community.</p>
          </div>
          <Link className="inline-link" to="/dashboard/admin/activity">
            View all activity <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <EmptyState title="Loading activity..." description="Please wait while we load the latest requests." />
        ) : latestRequests.length ? (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Activity</th>
                  <th>Food donation</th>
                  <th>Organization</th>
                  <th>When</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {latestRequests.map((request) => (
                  <tr key={request.id}>
                    <td><span className="activity-type"><Activity size={15} /> Donation request</span></td>
                    <td><strong>{request.donationName}</strong></td>
                    <td>{request.organization}</td>
                    <td>{formatDateTime(request.createdAt)}</td>
                    <td><StatusBadge status={request.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No activity to report yet" description="Requests and delivery milestones will appear here as your community uses the system." />
        )}
      </section>

      <div className="admin-shortcuts">
        <Link to="/dashboard/admin/users">
          <ShieldCheck size={19} />
          <span><strong>Manage accounts</strong><small>Review user roles and access</small></span>
          <ArrowRight size={16} />
        </Link>
        <Link to="/dashboard/admin/reports">
          <Activity size={19} />
          <span><strong>View reports</strong><small>Explore the system’s current impact</small></span>
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  )
}

export default AdminDashboard

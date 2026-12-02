
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search, ShieldAlert } from 'lucide-react'

import ConfirmDialog from '../components/ConfirmDialog.jsx'
import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import DonationDetailsModal from '../components/DonationDetailsModal.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

import { supabase } from '../lib/supabase.js'
import { useApp } from '../context/useApp.js'
import { formatDate } from '../utils/format.js'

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
    pickupDeadline: row.pickup_deadline,
    image: row.image_url || '',
    status: row.status.charAt(0).toUpperCase() + row.status.slice(1).toLowerCase(),
    createdAt: row.created_at,
  }
}

function AdminDonations() {
  const { notify } = useApp()

  const [donations, setDonations] = useState([])
  const [donors, setDonors] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [viewing, setViewing] = useState(null)
  const [closing, setClosing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const fetchDonations = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [
        { data: donationRows, error: donationsError },
        { data: profileRows, error: profilesError },
      ] = await Promise.all([
        supabase
          .from('donations')
          .select('*')
          .order('created_at', { ascending: false }),

        supabase
          .from('profiles')
          .select('id, full_name, organization_name, address, email'),
      ])

      if (donationsError) throw donationsError
      if (profilesError) throw profilesError

      setDonations((donationRows || []).map(formatDonation))

      setDonors(
        (profileRows || []).map((profile) => ({
          id: profile.id,
          name: profile.full_name,
          organization: profile.organization_name,
          location: profile.address,
          email: profile.email,
        }))
      )
    } catch (fetchError) {
      console.error('Admin donations error:', fetchError)
      setError(fetchError.message || 'Failed to load donations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDonations()
  }, [fetchDonations])

  const getDonor = (donorId) =>
    donors.find((donor) => donor.id === donorId)

  const filteredDonations = useMemo(() => {
    return donations.filter((donation) => {
      const owner = getDonor(donation.donorId)

      const text = [
        donation.name,
        donation.category,
        donation.location,
        owner?.organization,
        owner?.name,
      ]
        .join(' ')
        .toLowerCase()

      const matchesText = text.includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === 'All statuses' ||
        donation.status.toLowerCase() === statusFilter.toLowerCase()

      return matchesText && matchesStatus
    })
  }, [donations, donors, search, statusFilter])

  const closeListing = async () => {
    if (!closing || saving) return

    setSaving(true)

    try {
      const { error: closeError } = await supabase.rpc(
        'close_donation_as_admin',
        {
          p_donation_id: closing.id,
        }
      )

      if (closeError) throw closeError

      notify('Donation listing closed by an administrator.')

      setClosing(null)

      if (viewing?.id === closing.id) {
        setViewing(null)
      }

      await fetchDonations()
    } catch (closeError) {
      console.error('Close donation error:', closeError)
      notify(closeError.message || 'Failed to close donation.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="Manage donations"
        description="Monitor food listings and close an open listing if it needs moderation."
        eyebrow="SYSTEM ADMINISTRATION"
      />

      <div className="list-toolbar">
        <label className="search-field">
          <Search size={18} />
          <input
            aria-label="Search donations"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search listings, donor, or location"
            value={search}
          />
        </label>

        <label className="filter-field">
          <span>Status</span>
          <select
            onChange={(event) => setStatusFilter(event.target.value)}
            value={statusFilter}
          >
            <option>All statuses</option>
            {[
              'Available',
              'Requested',
              'Approved',
              'Collected',
              'Delivered',
              'Rejected',
            ].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>

        <span className="result-count">
          {filteredDonations.length} listings
        </span>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <EmptyState
          title="Loading donations..."
          description="Please wait while we load all food listings."
        />
      ) : filteredDonations.length ? (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Donation</th>
                <th>Donor</th>
                <th>Pickup deadline</th>
                <th>Status</th>
                <th>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredDonations.map((donation) => {
                const donor = getDonor(donation.donorId)

                return (
                  <tr key={donation.id}>
                    <td>
                      <strong>{donation.name}</strong>
                      <small>
                        {donation.category} · {donation.quantity} {donation.unit}
                      </small>
                    </td>

                    <td>
                      {donor?.organization || donor?.name || 'Unknown donor'}
                    </td>

                    <td>{formatDate(donation.pickupDeadline)}</td>

                    <td>
                      <StatusBadge status={donation.status} />
                    </td>

                    <td className="table-actions">
                      <button
                        className="button button-muted button-compact"
                        onClick={() => setViewing(donation)}
                        type="button"
                      >
                        View
                      </button>

                      {['Available', 'Requested'].includes(donation.status) && (
                        <button
                          aria-label={`Close ${donation.name} listing`}
                          className="icon-button icon-button-danger"
                          onClick={() => setClosing(donation)}
                          type="button"
                        >
                          <ShieldAlert size={17} />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No donations found"
          description="Try another search or status filter."
        />
      )}

      {viewing && (
        <DonationDetailsModal
          donation={viewing}
          donor={getDonor(viewing.donorId)}
          onClose={() => setViewing(null)}
        />
      )}

      {closing && (
        <ConfirmDialog
          title="Close this listing?"
          description={`“${closing.name}” will be marked as rejected and any pending charity request will be closed.`}
          confirmLabel={saving ? 'Closing...' : 'Close listing'}
          danger
          onCancel={() => !saving && setClosing(null)}
          onConfirm={closeListing}
        />
      )}
    </div>
  )
}

export default AdminDonations

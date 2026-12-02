
import { Search, ShieldCheck, UserCheck, UserX } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import ConfirmDialog from '../components/ConfirmDialog.jsx'
import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import EmptyState from '../components/EmptyState.jsx'

import { useApp } from '../context/useApp.js'
import { supabase } from '../lib/supabase.js'
import { formatDate, formatRole } from '../utils/format.js'

function AdminUsers() {
  const { user, notify } = useApp()

  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All roles')
  const [confirming, setConfirming] = useState(null)
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [pageError, setPageError] = useState('')

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setPageError('')

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, role, organization_name, created_at, is_active')
        .order('created_at', { ascending: false })

      if (error) throw error

      const formattedUsers = (data || []).map((account) => ({
        id: account.id,
        name: account.full_name || 'Unnamed user',
        email: account.email || '',
        role: account.role,
        organization: account.organization_name || '',
        createdAt: account.created_at,
        active: account.is_active,
      }))

      setUsers(formattedUsers)
    } catch (error) {
      console.error('Admin users error:', error)
      setPageError(error.message || 'Failed to load users.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const filteredUsers = useMemo(() => {
    return users.filter((account) => {
      const text = `${account.name} ${account.email} ${account.organization}`.toLowerCase()

      const matchesText = text.includes(search.toLowerCase())
      const matchesRole =
        roleFilter === 'All roles' || account.role === roleFilter

      return matchesText && matchesRole
    })
  }, [users, search, roleFilter])

  const changeActive = async (target, active) => {
    if (!target || savingId) return

    setSavingId(target.id)

    try {
      const { error } = await supabase.rpc('set_user_active', {
        p_user_id: target.id,
        p_active: active,
      })

      if (error) throw error

      setUsers((currentUsers) =>
        currentUsers.map((account) =>
          account.id === target.id
            ? { ...account, active }
            : account
        )
      )

      setConfirming(null)

      notify(
        `${target.name}’s account is now ${active ? 'active' : 'inactive'}.`
      )
    } catch (error) {
      console.error('Change account status error:', error)
      notify(error.message || 'Failed to update account status.', 'error')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="Manage users"
        description="Review user accounts and control whether they can access the system."
        eyebrow="SYSTEM ADMINISTRATION"
      />

      <div className="list-toolbar">
        <label className="search-field">
          <Search size={18} />
          <input
            aria-label="Search users"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, organization"
            value={search}
          />
        </label>

        <label className="filter-field">
          <span>Role</span>
          <select
            onChange={(event) => setRoleFilter(event.target.value)}
            value={roleFilter}
          >
            <option>All roles</option>
            <option value="donor">Donor</option>
            <option value="charity">Charity</option>
            <option value="volunteer">Volunteer</option>
            <option value="admin">Admin</option>
          </select>
        </label>

        <span className="result-count">
          {filteredUsers.length} accounts
        </span>
      </div>

      {pageError && (
        <p className="form-error" role="alert">
          {pageError}
        </p>
      )}

      {loading ? (
        <EmptyState
          title="Loading users..."
          description="Please wait while we load user accounts."
        />
      ) : filteredUsers.length ? (
        <div className="data-table-wrap">
          <table className="data-table admin-user-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Organization</th>
                <th>Joined</th>
                <th>Access</th>
                <th>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.map((account) => (
                <tr key={account.id}>
                  <td>
                    <span className="admin-user-cell">
                      <span className="request-avatar">
                        {account.name.charAt(0).toUpperCase()}
                      </span>

                      <span>
                        <strong>{account.name}</strong>
                        <small>{account.email}</small>
                      </span>
                    </span>
                  </td>

                  <td>{formatRole(account.role)}</td>

                  <td>{account.organization || '—'}</td>

                  <td>{formatDate(account.createdAt?.slice(0, 10))}</td>

                  <td>
                    <span
                      className={`account-state ${
                        account.active
                          ? 'account-active'
                          : 'account-inactive'
                      }`}
                    >
                      {account.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  <td className="table-actions">
                    {account.active ? (
                      <button
                        className="button button-muted button-compact"
                        disabled={account.id === user?.id || savingId === account.id}
                        onClick={() => setConfirming(account)}
                        type="button"
                      >
                        <UserX size={15} />
                        Deactivate
                      </button>
                    ) : (
                      <button
                        className="button button-outline button-compact"
                        disabled={savingId === account.id}
                        onClick={() => changeActive(account, true)}
                        type="button"
                      >
                        <UserCheck size={15} />
                        Activate
                      </button>
                    )}

                    {account.id === user?.id && (
                      <span className="current-account-note">
                        <ShieldCheck size={14} />
                        You
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No users found"
          description="Try a different search or role filter."
        />
      )}

      {confirming && (
        <ConfirmDialog
          title="Deactivate this account?"
          description={`${confirming.name} won’t be able to access the system until an administrator activates the account again.`}
          confirmLabel={
            savingId ? 'Deactivating...' : 'Deactivate account'
          }
          danger
          onCancel={() => !savingId && setConfirming(null)}
          onConfirm={() => changeActive(confirming, false)}
        />
      )}
    </div>
  )
}

export default AdminUsers

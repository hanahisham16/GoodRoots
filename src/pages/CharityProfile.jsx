
import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import DashboardPageHeader from '../components/DashboardPageHeader.jsx'
import LocationPicker from '../components/LocationPicker.jsx'
import { useApp } from '../context/useApp.js'
import { foodCategories } from '../data/demoData.js'

function CharityProfile() {
  const { user, refreshUser } = useApp()

  const [form, setForm] = useState({
    name: user.name || '',
    organization: user.organization || '',
    street: user.street || '',
    city: user.city || '',
    governorate: user.governorate || '',
    latitude: user.latitude ?? null,
    longitude: user.longitude ?? null,
    foodNeeds: user.foodNeeds?.length ? user.foodNeeds : ['Produce'],
    capacity: user.capacity ?? '',
    pickupDays: user.pickupDays ?? '',
  })

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))

    setError('')
    setSuccess('')
  }

  const updateLocation = (latitude, longitude) => {
    setForm((current) => ({
      ...current,
      latitude,
      longitude,
    }))

    setError('')
    setSuccess('')
  }

  const toggleCategory = (category) => {
    setForm((current) => ({
      ...current,
      foodNeeds: current.foodNeeds.includes(category)
        ? current.foodNeeds.filter((item) => item !== category)
        : [...current.foodNeeds, category],
    }))

    setError('')
    setSuccess('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.foodNeeds.length) {
      setError('Please select at least one food category.')
      return
    }

    if (
      !form.street.trim() ||
      !form.city.trim() ||
      !form.governorate.trim()
    ) {
      setError('Please complete the street, city, and governorate fields.')
      return
    }

    if (
      form.latitude === null ||
      form.longitude === null
    ) {
      setError('Please select your organization location on the map.')
      return
    }

    const capacity =
      form.capacity === '' ? null : Number(form.capacity)

    const pickupDays =
      form.pickupDays === '' ? null : Number(form.pickupDays)

    if (
      (capacity !== null &&
        (!Number.isInteger(capacity) || capacity < 0)) ||
      (pickupDays !== null &&
        (!Number.isInteger(pickupDays) || pickupDays < 0))
    ) {
      setError('Capacity and pickup days must be valid non-negative numbers.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const fullAddress = [
        form.street.trim(),
        form.city.trim(),
        form.governorate.trim(),
      ].join(', ')

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: form.name.trim(),
          organization_name: form.organization.trim(),
          street: form.street.trim(),
          city: form.city.trim(),
          governorate: form.governorate.trim(),
          address: fullAddress,
          latitude: form.latitude,
          longitude: form.longitude,
          food_needs: form.foodNeeds,
          capacity,
          pickup_days: pickupDays,
        })
        .eq('id', user.id)

      if (updateError) throw updateError

      await refreshUser()

      setSuccess('Organization profile saved successfully.')
    } catch (saveError) {
      setError(saveError.message || 'Failed to save profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="Organization profile"
        description="Keep your contact details and food needs up to date for better local matches."
      />

      <form className="profile-form-panel" onSubmit={handleSubmit}>
        <div className="profile-form-heading">
          <span className="profile-avatar profile-avatar-large">
            {form.organization?.charAt(0) || 'C'}
          </span>

          <div>
            <h2>{form.organization || 'Your organization'}</h2>
            <p>Charity partner · {user.email}</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="form-field">
            <span>Contact name</span>
            <input
              autoComplete="name"
              name="name"
              onChange={updateField}
              required
              value={form.name}
            />
          </label>

          <label className="form-field">
            <span>Organization name</span>
            <input
              autoComplete="organization"
              name="organization"
              onChange={updateField}
              required
              value={form.organization}
            />
          </label>

          <label className="form-field form-field-wide">
            <span>Street address</span>
            <input
              autoComplete="street-address"
              name="street"
              onChange={updateField}
              placeholder="e.g. 15 El Geish Street, Building 2"
              required
              value={form.street}
            />
          </label>

          <label className="form-field">
            <span>City</span>
            <input
              name="city"
              onChange={updateField}
              placeholder="e.g. Tanta"
              required
              value={form.city}
            />
          </label>

          <label className="form-field">
            <span>Governorate</span>
            <input
              name="governorate"
              onChange={updateField}
              placeholder="e.g. Gharbia"
              required
              value={form.governorate}
            />
          </label>

          <label className="form-field">
            <span>Maximum food capacity</span>
            <input
              type="number"
              name="capacity"
              min="0"
              step="1"
              placeholder="e.g. 50"
              onChange={updateField}
              value={form.capacity}
            />
          </label>

          <label className="form-field">
            <span>Pickup preparation days</span>
            <input
              type="number"
              name="pickupDays"
              min="0"
              step="1"
              placeholder="e.g. 1"
              onChange={updateField}
              value={form.pickupDays}
            />
          </label>
        </div>

        <div className="profile-location-section">
          <h3>Organization location</h3>
          <p>
            Select the exact location of your organization on the map.
            This location will be used for delivery directions.
          </p>

          <LocationPicker
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={updateLocation}
          />
        </div>

        <fieldset className="food-needs-field profile-food-needs">
          <legend>Preferred food categories</legend>

          <p>
            These preferences help prioritize donation recommendations for your team.
          </p>

          <div className="food-needs-options">
            {foodCategories.map((category) => (
              <label key={category}>
                <input
                  checked={form.foodNeeds.includes(category)}
                  onChange={() => toggleCategory(category)}
                  type="checkbox"
                />
                <span>{category}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="form-success" role="status">
            {success}
          </p>
        )}

        <div className="profile-form-footer">
          <p>Changes are saved to your organization account.</p>

          <button
            className="button button-green"
            disabled={saving}
            type="submit"
          >
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CharityProfile

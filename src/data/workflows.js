import { createId } from './demoData.js'
import { getDateOffset } from '../utils/format.js'

const currentDate = () => getDateOffset(0)

function requireRole(user, role) {
  if (!user || user.role !== role) {
    throw new Error(`This action is only available to ${role} accounts.`)
  }
}

function findDonation(data, donationId) {
  const donation = data.donations.find((item) => item.id === donationId)
  if (!donation) throw new Error('That donation is no longer available.')
  return donation
}

function validateDonation(draft) {
  const quantity = Number(draft.quantity)
  if (!draft.name?.trim()) throw new Error('Enter a food name.')
  if (!draft.category) throw new Error('Choose a food category.')
  if (!draft.description?.trim()) throw new Error('Add a short food description.')
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Quantity must be greater than zero.')
  if (!draft.unit) throw new Error('Choose a quantity unit.')
  if (!draft.location?.trim()) throw new Error('Enter a pickup location.')
  if (!draft.expirationDate || !draft.pickupDeadline) throw new Error('Enter both dates.')
  if (draft.expirationDate < currentDate()) throw new Error('Expiration date cannot be in the past.')
  if (draft.pickupDeadline < currentDate()) throw new Error('Pickup deadline cannot be in the past.')
  if (draft.pickupDeadline > draft.expirationDate) throw new Error('Pickup deadline must be on or before the expiration date.')
  return quantity
}

function hasExpired(donation) {
  return donation.expirationDate < currentDate() || donation.pickupDeadline < currentDate()
}

export function addDonation(data, user, draft) {
  requireRole(user, 'donor')
  const quantity = validateDonation(draft)
  const donation = {
    ...draft,
    id: createId('donation'),
    donorId: user.id,
    name: draft.name.trim(),
    description: draft.description.trim(),
    quantity,
    location: draft.location.trim(),
    status: 'Available',
    createdAt: new Date().toISOString(),
  }
  return { ...data, donations: [donation, ...data.donations] }
}

export function editDonation(data, user, donationId, draft) {
  requireRole(user, 'donor')
  const donation = findDonation(data, donationId)
  if (donation.donorId !== user.id) throw new Error('You can only edit your own donations.')
  if (!['Available', 'Rejected'].includes(donation.status)) {
    throw new Error('Only available or rejected donations can be edited.')
  }
  const quantity = validateDonation(draft)
  return {
    ...data,
    donations: data.donations.map((item) => item.id === donationId
      ? { ...item, ...draft, quantity, name: draft.name.trim(), description: draft.description.trim(), location: draft.location.trim(), status: 'Available' }
      : item),
  }
}

export function removeDonation(data, user, donationId) {
  requireRole(user, 'donor')
  const donation = findDonation(data, donationId)
  if (donation.donorId !== user.id) throw new Error('You can only remove your own donations.')
  if (!['Available', 'Rejected'].includes(donation.status)) {
    throw new Error('This donation has an active request or delivery and cannot be removed.')
  }
  return {
    ...data,
    donations: data.donations.filter((item) => item.id !== donationId),
    requests: data.requests.filter((item) => item.donationId !== donationId),
    deliveries: data.deliveries.filter((item) => item.donationId !== donationId),
  }
}

export function requestDonation(data, user, donationId, note = '') {
  requireRole(user, 'charity')
  const donation = findDonation(data, donationId)
  if (data.requests.some((request) => request.charityId === user.id && request.donationId === donationId)) {
    throw new Error('Your organization has already requested this donation.')
  }
  if (donation.status !== 'Available' || hasExpired(donation)) {
    throw new Error('This donation is no longer available or has passed its pickup date.')
  }
  const request = {
    id: createId('request'),
    donationId,
    charityId: user.id,
    status: 'pending',
    note: note.trim(),
    createdAt: new Date().toISOString(),
  }
  return {
    ...data,
    donations: data.donations.map((item) => item.id === donationId ? { ...item, status: 'Requested' } : item),
    requests: [request, ...data.requests],
  }
}

export function cancelDonationRequest(data, user, requestId) {
  requireRole(user, 'charity')
  const request = data.requests.find((item) => item.id === requestId)
  if (!request || request.charityId !== user.id) throw new Error('That request could not be found.')
  if (request.status !== 'pending') throw new Error('Only pending requests can be cancelled.')
  const requests = data.requests.map((item) => item.id === requestId ? { ...item, status: 'cancelled' } : item)
  const stillPending = requests.some((item) => item.donationId === request.donationId && item.status === 'pending')
  return {
    ...data,
    requests,
    donations: data.donations.map((item) => item.id === request.donationId
      ? { ...item, status: stillPending ? item.status : 'Available' }
      : item),
  }
}

export function decideDonationRequest(data, user, requestId, decision) {
  requireRole(user, 'donor')
  if (!['approved', 'rejected'].includes(decision)) throw new Error('Choose approve or reject.')
  const request = data.requests.find((item) => item.id === requestId)
  if (!request) throw new Error('That request could not be found.')
  const donation = findDonation(data, request.donationId)
  if (donation.donorId !== user.id) throw new Error('You can only respond to requests for your own donations.')
  if (request.status !== 'pending' || donation.status !== 'Requested') {
    throw new Error('This request has already been handled.')
  }
  if (decision === 'approved' && hasExpired(donation)) {
    throw new Error('This donation has passed its pickup date and can no longer be approved.')
  }

  const nextStatus = decision === 'approved' ? 'approved' : 'rejected'
  const nextDonationStatus = decision === 'approved' ? 'Approved' : 'Rejected'
  const requests = data.requests.map((item) => item.id === requestId ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() } : item)
  let deliveries = data.deliveries
  if (decision === 'approved') {
    deliveries = [{
      id: createId('delivery'),
      donationId: donation.id,
      requestId,
      volunteerId: null,
      status: 'Approved',
      createdAt: new Date().toISOString(),
    }, ...deliveries]
  }

  return {
    ...data,
    requests,
    deliveries,
    donations: data.donations.map((item) => item.id === donation.id ? { ...item, status: nextDonationStatus } : item),
  }
}

export function acceptDeliveryTask(data, user, deliveryId) {
  requireRole(user, 'volunteer')
  const delivery = data.deliveries.find((item) => item.id === deliveryId)
  if (!delivery || delivery.status !== 'Approved' || delivery.volunteerId) {
    throw new Error('This delivery task has already been assigned.')
  }
  const request = data.requests.find((item) => item.id === delivery.requestId)
  const donation = findDonation(data, delivery.donationId)
  if (request?.status !== 'approved' || donation.status !== 'Approved' || hasExpired(donation)) {
    throw new Error('Only active, donor-approved requests can become delivery tasks.')
  }
  return {
    ...data,
    deliveries: data.deliveries.map((item) => item.id === deliveryId
      ? { ...item, volunteerId: user.id, status: 'Assigned', acceptedAt: new Date().toISOString() }
      : item),
    donations: data.donations.map((item) => item.id === delivery.donationId ? { ...item, status: 'Assigned' } : item),
  }
}

export function updateDeliveryStatus(data, user, deliveryId, nextStatus) {
  requireRole(user, 'volunteer')
  const delivery = data.deliveries.find((item) => item.id === deliveryId)
  if (!delivery || delivery.volunteerId !== user.id) throw new Error('This task is not assigned to your account.')
  const allowedNext = { Assigned: 'Collected', Collected: 'Delivered' }
  if (allowedNext[delivery.status] !== nextStatus) {
    throw new Error('Delivery updates must move from assigned to collected, then delivered.')
  }
  const timestampField = nextStatus === 'Collected' ? 'collectedAt' : 'deliveredAt'
  return {
    ...data,
    deliveries: data.deliveries.map((item) => item.id === deliveryId
      ? { ...item, status: nextStatus, [timestampField]: new Date().toISOString() }
      : item),
    donations: data.donations.map((item) => item.id === delivery.donationId ? { ...item, status: nextStatus } : item),
  }
}

export function updateCharityProfile(data, user, profile) {
  requireRole(user, 'charity')
  const name = profile.name?.trim()
  const organization = profile.organization?.trim()
  const location = profile.location?.trim()
  if (!name || !organization || !location) throw new Error('Name, organization, and location are required.')
  if (!Array.isArray(profile.foodNeeds) || profile.foodNeeds.length === 0) {
    throw new Error('Choose at least one preferred food category.')
  }
  return {
    ...data,
    users: data.users.map((item) => item.id === user.id
      ? { ...item, name, organization, location, foodNeeds: profile.foodNeeds }
      : item),
  }
}

export function setUserActive(data, admin, userId, active) {
  requireRole(admin, 'admin')
  if (admin.id === userId) throw new Error('You cannot deactivate the account you are using.')
  const target = data.users.find((item) => item.id === userId)
  if (!target) throw new Error('That user could not be found.')
  return {
    ...data,
    users: data.users.map((item) => item.id === userId ? { ...item, active } : item),
  }
}

export function closeDonationAsAdmin(data, admin, donationId) {
  requireRole(admin, 'admin')
  const donation = findDonation(data, donationId)
  if (!['Available', 'Requested'].includes(donation.status)) {
    throw new Error('Only open listings can be closed by an administrator.')
  }
  return {
    ...data,
    donations: data.donations.map((item) => item.id === donationId ? { ...item, status: 'Rejected' } : item),
    requests: data.requests.map((item) => item.donationId === donationId && item.status === 'pending'
      ? { ...item, status: 'rejected', updatedAt: new Date().toISOString() }
      : item),
  }
}

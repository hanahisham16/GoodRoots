export function getDonation(data, donationId) {
  return data.donations.find((donation) => donation.id === donationId)
}

export function getUser(data, userId) {
  return data.users.find((user) => user.id === userId)
}

export function getDonorDonations(data, user) {
  return data.donations.filter((donation) => donation.donorId === user.id)
}

export function getDonationRequests(data, donationIds) {
  const ids = new Set(donationIds)
  return data.requests.filter((request) => ids.has(request.donationId))
}

export function getCharityRequests(data, user) {
  return data.requests
    .filter((request) => request.charityId === user.id)
    .map((request) => ({ ...request, donation: getDonation(data, request.donationId) }))
    .filter((request) => request.donation)
}

export function getDeliveryForDonation(data, donationId) {
  return data.deliveries.find((delivery) => delivery.donationId === donationId)
}

export function getVolunteerDeliveries(data, user) {
  return data.deliveries
    .filter((delivery) => delivery.volunteerId === user.id)
    .map((delivery) => ({
      ...delivery,
      donation: getDonation(data, delivery.donationId),
      request: data.requests.find((request) => request.id === delivery.requestId),
    }))
    .filter((delivery) => delivery.donation)
}

export function getAvailableDeliveries(data) {
  return data.deliveries
    .filter((delivery) => delivery.status === 'Approved' && !delivery.volunteerId)
    .map((delivery) => ({
      ...delivery,
      donation: getDonation(data, delivery.donationId),
      request: data.requests.find((request) => request.id === delivery.requestId),
    }))
    .filter((delivery) => delivery.donation?.status === 'Approved')
}

export function getRequestDonationOwner(data, request) {
  const donation = getDonation(data, request.donationId)
  return donation ? getUser(data, donation.donorId) : null
}

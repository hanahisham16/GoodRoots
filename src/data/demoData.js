function dateAfter(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function createId(prefix) {
  const randomPart = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `${prefix}-${randomPart}`
}

export function createSeedData() {
  const users = [
    { id: 'donor-1', name: 'Maya Chen', email: 'donor@demo.com', password: '123456', role: 'donor', active: true, organization: 'Green Table Market', location: 'Central District', createdAt: new Date().toISOString() },
    { id: 'donor-2', name: 'Owen Brooks', email: 'donor2@demo.com', password: '123456', role: 'donor', active: true, organization: 'Hearth & Grain Bakery', location: 'Riverside', createdAt: new Date().toISOString() },
    { id: 'charity-1', name: 'Amara Johnson', email: 'charity@demo.com', password: '123456', role: 'charity', active: true, organization: 'Harbor Community Kitchen', location: 'Central District', foodNeeds: ['Produce', 'Prepared meals', 'Bakery'], createdAt: new Date().toISOString() },
    { id: 'charity-2', name: 'Luis Martinez', email: 'charity2@demo.com', password: '123456', role: 'charity', active: true, organization: 'Riverside Family Pantry', location: 'Riverside', foodNeeds: ['Dairy', 'Pantry', 'Produce'], createdAt: new Date().toISOString() },
    { id: 'volunteer-1', name: 'Sofia Patel', email: 'volunteer@demo.com', password: '123456', role: 'volunteer', active: true, organization: 'Community volunteer', location: 'Central District', createdAt: new Date().toISOString() },
    { id: 'volunteer-2', name: 'Noah Kim', email: 'volunteer2@demo.com', password: '123456', role: 'volunteer', active: true, organization: 'Community volunteer', location: 'Riverside', createdAt: new Date().toISOString() },
    { id: 'admin-1', name: 'Jordan Ellis', email: 'admin@demo.com', password: '123456', role: 'admin', active: true, organization: 'GoodRoots team', location: 'Central District', createdAt: new Date().toISOString() },
  ]

  const donations = [
    { id: 'donation-1', donorId: 'donor-1', name: 'Seasonal produce boxes', category: 'Produce', description: 'A mix of crisp greens, carrots, apples, and seasonal vegetables. Packed this morning.', quantity: 18, unit: 'boxes', location: 'Green Table Market, Central District', expirationDate: dateAfter(4), pickupDeadline: dateAfter(2), image: '', status: 'Available', createdAt: new Date().toISOString() },
    { id: 'donation-2', donorId: 'donor-1', name: 'Fresh sourdough loaves', category: 'Bakery', description: 'Unsold artisan sourdough loaves from today’s bake. Stored in paper bags.', quantity: 24, unit: 'boxes', location: 'Green Table Market, Central District', expirationDate: dateAfter(2), pickupDeadline: dateAfter(1), image: '', status: 'Requested', createdAt: new Date().toISOString() },
    { id: 'donation-3', donorId: 'donor-2', name: 'Warm family meal trays', category: 'Prepared meals', description: 'Vegetarian lentil stew with rice, chilled safely after service.', quantity: 32, unit: 'meals', location: 'Hearth & Grain Bakery, Riverside', expirationDate: dateAfter(2), pickupDeadline: dateAfter(1), image: '', status: 'Approved', createdAt: new Date().toISOString() },
    { id: 'donation-4', donorId: 'donor-2', name: 'Yogurt & milk bundles', category: 'Dairy', description: 'Sealed dairy bundles kept refrigerated. Please bring a cooler for collection.', quantity: 12, unit: 'boxes', location: 'Hearth & Grain Bakery, Riverside', expirationDate: dateAfter(5), pickupDeadline: dateAfter(3), image: '', status: 'Assigned', createdAt: new Date().toISOString() },
    { id: 'donation-5', donorId: 'donor-1', name: 'Pantry essentials pack', category: 'Pantry', description: 'Canned beans, tomatoes, pasta, and shelf-stable staples in one easy-to-carry box.', quantity: 15, unit: 'boxes', location: 'Green Table Market, Central District', expirationDate: dateAfter(60), pickupDeadline: dateAfter(5), image: '', status: 'Collected', createdAt: new Date().toISOString() },
    { id: 'donation-6', donorId: 'donor-1', name: 'Fruit & snack packs', category: 'Produce', description: 'Fresh fruit and individually packed snacks for community lunch service.', quantity: 40, unit: 'meals', location: 'Green Table Market, Central District', expirationDate: dateAfter(3), pickupDeadline: dateAfter(-1), image: '', status: 'Delivered', createdAt: new Date().toISOString() },
    { id: 'donation-7', donorId: 'donor-2', name: 'Garden vegetable crates', category: 'Produce', description: 'Washed zucchini, peppers, and tomatoes, ready for a community kitchen.', quantity: 10, unit: 'boxes', location: 'Hearth & Grain Bakery, Riverside', expirationDate: dateAfter(6), pickupDeadline: dateAfter(4), image: '', status: 'Available', createdAt: new Date().toISOString() },
    { id: 'donation-8', donorId: 'donor-1', name: 'Seasonal soup pots', category: 'Prepared meals', description: 'A previous demo listing kept to show the rejected status in the dashboard.', quantity: 8, unit: 'meals', location: 'Green Table Market, Central District', expirationDate: dateAfter(1), pickupDeadline: dateAfter(1), image: '', status: 'Rejected', createdAt: new Date().toISOString() },
  ]

  const requests = [
    { id: 'request-1', donationId: 'donation-2', charityId: 'charity-1', status: 'pending', note: 'These loaves would be wonderful for our evening meal service.', createdAt: new Date().toISOString() },
    { id: 'request-2', donationId: 'donation-3', charityId: 'charity-1', status: 'approved', note: 'We can serve these at tomorrow’s community lunch.', createdAt: new Date().toISOString() },
    { id: 'request-3', donationId: 'donation-4', charityId: 'charity-2', status: 'approved', note: 'Our family pantry can distribute these this week.', createdAt: new Date().toISOString() },
    { id: 'request-4', donationId: 'donation-5', charityId: 'charity-2', status: 'approved', note: 'These staples match our current pantry needs.', createdAt: new Date().toISOString() },
    { id: 'request-5', donationId: 'donation-6', charityId: 'charity-1', status: 'approved', note: 'Thank you for supporting our lunch program.', createdAt: new Date().toISOString() },
  ]

  const deliveries = [
    { id: 'delivery-1', donationId: 'donation-3', requestId: 'request-2', volunteerId: null, status: 'Approved', createdAt: new Date().toISOString() },
    { id: 'delivery-2', donationId: 'donation-4', requestId: 'request-3', volunteerId: 'volunteer-1', status: 'Assigned', createdAt: new Date().toISOString(), acceptedAt: new Date().toISOString() },
    { id: 'delivery-3', donationId: 'donation-5', requestId: 'request-4', volunteerId: 'volunteer-2', status: 'Collected', createdAt: new Date().toISOString(), acceptedAt: new Date().toISOString(), collectedAt: new Date().toISOString() },
    { id: 'delivery-4', donationId: 'donation-6', requestId: 'request-5', volunteerId: 'volunteer-1', status: 'Delivered', createdAt: new Date().toISOString(), acceptedAt: new Date().toISOString(), collectedAt: new Date().toISOString(), deliveredAt: new Date().toISOString() },
  ]

  return { users, donations, requests, deliveries }
}

export const demoAccounts = [
  { role: 'donor', email: 'donor@demo.com', password: '123456' },
  { role: 'charity', email: 'charity@demo.com', password: '123456' },
  { role: 'volunteer', email: 'volunteer@demo.com', password: '123456' },
  { role: 'admin', email: 'admin@demo.com', password: '123456' },
]

export const roles = [
  { value: 'donor', label: 'Food donor' },
  { value: 'charity', label: 'Charitable organization' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'admin', label: 'System administrator' },
]

export const foodCategories = ['Produce', 'Bakery', 'Dairy', 'Prepared meals', 'Pantry', 'Other']
export const donationUnits = ['meals', 'boxes', 'kg']
export const donationStatuses = ['Available', 'Requested', 'Approved', 'Assigned', 'Collected', 'Delivered', 'Rejected']

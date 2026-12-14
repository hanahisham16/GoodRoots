function daysUntil(dateValue) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(`${dateValue}T00:00:00`)
  return Math.ceil((target - today) / 86400000)
}

function locationMatches(donationLocation, charityLocation) {
  if (!donationLocation || !charityLocation) return false
  const donationText = donationLocation.toLowerCase()
  const charityText = charityLocation.toLowerCase()
  const usefulWords = charityText.split(/[\s,]+/).filter((word) => word.length > 3 && word !== 'district')
  return donationText.includes(charityText) || usefulWords.some((word) => donationText.includes(word))
}

export function isDonationEligible(donation, charity) {
  const needs = charity.foodNeeds || []
if (!donation?.category || !donation?.expirationDate) return false
  // Charity must be active
  if (charity.isActive === false) return false

  // Food category must match charity needs
const foodMatches = needs.some(
  (food) =>
    String(food).trim().toLowerCase() ===
    String(donation.category).trim().toLowerCase()
)

  if (!foodMatches) return false

  // Donation quantity must fit charity capacity
  if (
    charity.capacity != null &&
    donation.quantity > charity.capacity
  ) {
    return false
  }

  // Charity must collect before food expiration
  const daysLeft = daysUntil(donation.expirationDate)

  if (
    charity.pickupDays != null &&
    charity.pickupDays > daysLeft
  ) {
    return false
  }

  return daysLeft >= 0
}

export function recommendDonation(donation, charity) {
  const reasons = []
  let score = 0
  const needs = charity.foodNeeds || []

  if (needs.includes(donation.category)) {
    score += 45
    reasons.push(`matches your ${donation.category.toLowerCase()} needs`)
  }

  if (locationMatches(donation.location, charity.location)) {
    score += 25
    reasons.push('is close to your organization')
  }
  

  const daysLeft = daysUntil(donation.expirationDate)
  if (daysLeft >= 0 && daysLeft <= 2) {
    score += 20
    reasons.push('pickup is time-sensitive')
  } else if (daysLeft >= 0 && daysLeft <= 5) {
    score += 12
    reasons.push('has a near-term best-by date')
  }

  if (donation.status === 'Available' && daysLeft >= 0) score += 10

  let label = 'Less Suitable'
  if (score >= 70) label = 'Highly Recommended'
  else if (score >= 45) label = 'Recommended'

  const reasonList = reasons.length > 2
    ? `${reasons.slice(0, -1).join(', ')}, and ${reasons[reasons.length - 1]}`
    : reasons.join(' and ')

  return {
    score: Math.min(score, 100),
    label,
    reason: reasons.length ? `Recommended because it ${reasonList}.` : 'It is available, but does not closely match your saved needs or location.',
  }
}

const AI_API_URL = import.meta.env.VITE_AI_API_URL || 'http://127.0.0.1:8000'

export async function getAiRecommendations(donations, charity) {
  const payload = {
    charity: {
      id: String(charity.id),
      name: charity.organizationName || charity.name || 'Charity',
      needs: charity.foodNeeds || [],
      location: charity.location || '',
      capacity: charity.capacity ?? null,
      pickup_days: charity.pickupDays ?? null,
      active: charity.isActive !== false,
    },
    donations: donations.map((donation) => ({
      id: String(donation.id),
      food: donation.category,
      quantity: donation.quantity,
      location: donation.location,
      expiry_days: Math.max(0, daysUntil(donation.expirationDate)),
    })),
  }

  const response = await fetch(`${AI_API_URL}/recommendations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error('Failed to get AI recommendations')
  }

  const data = await response.json()

  return Object.fromEntries(
    data.recommendations.map((item) => {
      let label = 'Less Suitable'

      if (item.score >= 70) label = 'Highly Recommended'
      else if (item.score >= 45) label = 'Recommended'

      return [
        String(item.donation_id),
        {
          score: item.score,
          label,
          reason: item.reasons.join(' '),
          urgency: item.urgency,
        },
      ]
    })
  )
}

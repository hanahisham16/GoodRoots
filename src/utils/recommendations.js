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
  } else if (daysLeft <= 5) {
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

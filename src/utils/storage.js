import { createSeedData } from '../data/demoData.js'

export const DATA_STORAGE_KEY = 'goodroots-demo-data-v1'
export const SESSION_STORAGE_KEY = 'goodroots-demo-user-v1'

function isValidData(value) {
  return value
    && Array.isArray(value.users)
    && Array.isArray(value.donations)
    && Array.isArray(value.requests)
    && Array.isArray(value.deliveries)
    && value.users.every((user) => user && typeof user.id === 'string' && typeof user.email === 'string' && ['donor', 'charity', 'volunteer', 'admin'].includes(user.role))
    && value.donations.every((donation) => donation && typeof donation.id === 'string' && typeof donation.donorId === 'string' && typeof donation.name === 'string' && typeof donation.status === 'string')
    && value.requests.every((request) => request && typeof request.id === 'string' && typeof request.donationId === 'string' && typeof request.charityId === 'string')
    && value.deliveries.every((delivery) => delivery && typeof delivery.id === 'string' && typeof delivery.donationId === 'string' && typeof delivery.status === 'string')
}

export function loadStoredApp() {
  try {
    const savedData = localStorage.getItem(DATA_STORAGE_KEY)
    const savedUserId = localStorage.getItem(SESSION_STORAGE_KEY)

    if (!savedData) {
      return { data: createSeedData(), userId: savedUserId, warning: '' }
    }

    const parsedData = JSON.parse(savedData)
    if (!isValidData(parsedData)) {
      return {
        data: createSeedData(),
        userId: null,
        warning: 'Saved demo data was incomplete. A fresh demo workspace has been loaded.',
      }
    }

    return { data: parsedData, userId: savedUserId, warning: '' }
  } catch (error) {
    console.error('Unable to read GoodRoots demo data from localStorage.', error)
    return {
      data: createSeedData(),
      userId: null,
      warning: 'Saved demo data could not be read. A fresh workspace is running for this visit.',
    }
  }
}

export function saveStoredApp(data) {
  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data))
    return ''
  } catch (error) {
    console.error('Unable to save GoodRoots demo data to localStorage.', error)
    return 'Changes are visible now but could not be saved in this browser. Check available storage and image size.'
  }
}

export function saveSession(userId) {
  try {
    if (userId) {
      localStorage.setItem(SESSION_STORAGE_KEY, userId)
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY)
    }
    return ''
  } catch (error) {
    console.error('Unable to update the GoodRoots demo session.', error)
    return 'Your demo session could not be saved in this browser.'
  }
}

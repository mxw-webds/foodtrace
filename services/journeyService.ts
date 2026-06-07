import { getJourneySummary, getJourneyTimeline } from '../api/journey'
import type { JourneyHome } from '../types/journey'

export function loadJourneyHome(): Promise<JourneyHome> {
  return getJourneySummary()
}

export function loadJourneyTimeline(cityCode = 'all', cursor = '') {
  return getJourneyTimeline(cityCode, cursor)
}

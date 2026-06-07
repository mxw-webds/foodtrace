import { request } from './request'
import type { JourneyHome, JourneyTimelineItem } from '../types/journey'

export function getJourneySummary(): Promise<JourneyHome> {
  return request<JourneyHome>('/journey/summary')
}

export function getJourneyTimeline(cityCode = 'all', cursor = '') {
  return request<{ items: JourneyTimelineItem[]; nextCursor: string; hasMore: boolean }>(`/journey/timeline?cityCode=${encodeURIComponent(cityCode)}&cursor=${encodeURIComponent(cursor)}&pageSize=20`)
}

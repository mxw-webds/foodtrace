import type { ID } from './common'

export type JourneySummary = {
  checkinCount: number
  shopCount: number
  cityCount: number
  imageCount: number
  likeCount: number
  currentYear: number
}

export type JourneyCity = {
  cityCode: string
  cityName: string
  checkinCount: number
  shopCount: number
  lastCheckinAt: string
}

export type JourneyTimelineItem = {
  id: ID
  month: string
  cityCode: string
  cityName: string
  shopId: ID
  shopName: string
  note: string
  imageUrl: string
  ratingOverall: number
  createdAt: string
}

export type JourneyAchievement = {
  id: string
  title: string
  description: string
  unlocked: boolean
}

export type JourneyHome = {
  summary: JourneySummary
  cities: JourneyCity[]
  timeline: JourneyTimelineItem[]
  achievements: JourneyAchievement[]
}

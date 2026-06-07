import type { ID } from './common'

export type ShopDetail = {
  id: ID
  name: string
  cityCode: string
  address: string
  district?: string
  lng: number
  lat: number
  coverUrl: string
  avgPrice?: number
  phone?: string
  openingHours?: string
  avgRating: number
  ratingCount: number
  checkinCount: number
  favoriteCount: number
  isFavorited: boolean
  tags: ShopTag[]
  foods: PopularFood[]
  gallery: string[]
  statistics: ShopStatistics
}

export type ShopTag = {
  id: ID
  name: string
  color: string
  count: number
}

export type PopularFood = {
  id: ID
  name: string
  count: number
  recommendScore: number
}

export type ShopStatistics = {
  checkinCount: number
  likeCount: number
  commentCount: number
  favoriteCount: number
}

export type ShopCheckinItem = {
  id: ID
  userId: ID
  userName: string
  avatarUrl: string
  ratingOverall: number
  note: string
  imageUrl: string
  likeCount: number
  commentCount: number
  createdAt: string
}

export type ShopCheckinSort = 'latest' | 'popular' | 'rating'

export type ShopRecommendation = {
  id: ID
  name: string
  coverUrl: string
  address: string
  distanceText: string
  avgRating: number
}

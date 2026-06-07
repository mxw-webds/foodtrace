import type { ID } from './common'

export type ExploreShopCard = {
  id: ID
  name: string
  address: string
  distanceText: string
  avgRating: number
  primaryTag: string
  coverUrl: string
  trendingScore: number
  reason: string
  isFavorited: boolean
}

export type ExploreRankingCard = {
  id: ID
  type: string
  title: string
  subtitle: string
  topShopId?: ID
}

export type ExploreCheckinCard = {
  id: ID
  shopId: ID
  shopName: string
  userName: string
  avatarUrl: string
  location: string
  distanceText: string
  ratingOverall: number
  category: string
  imageUrl: string
  note: string
  tags: string[]
}

export type ExploreSearchSuggestion = {
  id: string
  type: 'shop' | 'tag' | 'city'
  title: string
  subtitle: string
  targetId?: ID
  cityCode?: string
}

export type ExploreHomeResponse = {
  nearby: ExploreShopCard[]
  trending: ExploreShopCard[]
  rankings: ExploreRankingCard[]
  friendsRecent: ExploreCheckinCard[]
  worthSaving: ExploreShopCard[]
  latestCheckins: ExploreCheckinCard[]
  nextCursor: string
  hasMore: boolean
}

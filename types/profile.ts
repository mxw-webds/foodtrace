import type { ID } from './common'

export type ProfileUser = {
  id: ID
  nickname: string
  avatarUrl: string
  bio: string
  cityCode: string
  createdAt: string
}

export type ProfileStatistics = {
  checkinCount: number
  likeCount: number
  commentCount: number
  favoriteCount: number
  shopCount: number
  cityCount: number
}

export type ProfileLevel = {
  level: number
  title: string
  exp: number
  currentLevelExp: number
  nextLevelExp: number
  progress: number
  nextHint: string
}

export type ProfileAchievement = {
  id: string
  title: string
  description: string
  unlocked: boolean
}

export type ProfileCheckin = {
  id: ID
  shopId: ID
  shopName: string
  imageUrl: string
  ratingOverall: number
  note: string
  likeCount: number
  commentCount: number
  createdAt: string
}

export type ProfileFavoriteShop = {
  id: ID
  name: string
  address: string
  coverUrl: string
  avgRating: number
  createdAt: string
}

export type ProfileHome = {
  user: ProfileUser
  statistics: ProfileStatistics
  level: ProfileLevel
  achievements: ProfileAchievement[]
  recentCheckins: ProfileCheckin[]
  favorites: ProfileFavoriteShop[]
}

export type UpdateProfileInput = {
  nickname?: string
  avatarUrl?: string
  bio?: string
  cityCode?: string
}

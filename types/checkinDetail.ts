import type { ID } from './common'

export type CheckinAuthor = {
  id: ID
  nickname: string
  avatarUrl: string
  cityCode?: string
}

export type CheckinDetailShop = {
  id: ID
  name: string
  address: string
  cityCode: string
  avgRating: number
}

export type CheckinDetailFood = {
  id: ID
  name: string
}

export type CheckinDetailTag = {
  id: ID
  name: string
  color: string
}

export type CheckinDetail = {
  id: ID
  author: CheckinAuthor
  shop: CheckinDetailShop
  foods: CheckinDetailFood[]
  tags: CheckinDetailTag[]
  images: string[]
  ratingOverall: number
  ratingTaste?: number
  ratingEnvironment?: number
  ratingService?: number
  note: string
  likeCount: number
  commentCount: number
  isLiked: boolean
  createdAt: string
}

export type CheckinComment = {
  id: ID
  userId: ID
  userName: string
  avatarUrl: string
  content: string
  createdAt: string
}

export type RelatedCheckin = {
  id: ID
  imageUrl: string
  ratingOverall: number
  note: string
}

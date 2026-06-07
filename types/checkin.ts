import type { ID, UploadImageInput } from './common'

export type CheckinUploadStatus = 'waiting' | 'uploading' | 'success' | 'failed'

export type CheckinImageDraft = {
  localPath: string
  ossKey: string
  thumbOssKey?: string
  status: CheckinUploadStatus
  sortOrder: number
}

export type CheckinShopOption = {
  id: ID
  name: string
  address: string
  cityCode: string
  lng: number
  lat: number
  distanceText?: string
  avgRating?: number
}

export type CheckinFoodOption = {
  id: ID
  shopId: ID
  name: string
  description?: string
}

export type CreateFoodInput = {
  name: string
  description?: string
}

export type CheckinTagOption = {
  id: ID
  name: string
  color: string
}

export type CreateShopInput = {
  name: string
  address: string
  cityCode: string
  lng: number
  lat: number
}

export type CreateCheckinInput = {
  shopId: ID
  foodIds: ID[]
  tagIds: ID[]
  ratingTaste: number
  ratingEnvironment: number
  ratingService: number
  ratingOverall: number
  note: string
  cityCode?: string
  address?: string
  lng?: number
  lat?: number
  images: UploadImageInput[]
}

export type CreateCheckinResult = {
  id: ID
  auditStatus: 'pending' | 'passed' | 'rejected'
}

export type CheckinDraft = {
  shop: CheckinShopOption | null
  foods: CheckinFoodOption[]
  tags: CheckinTagOption[]
  images: CheckinImageDraft[]
  ratingTaste: number
  ratingEnvironment: number
  ratingService: number
  note: string
  cityCode: string
  address: string
  lng: number | null
  lat: number | null
  updatedAt: number
}

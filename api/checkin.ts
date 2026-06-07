import { request } from './request'
import type { UploadToken } from '../types/common'
import type {
  CheckinFoodOption,
  CheckinShopOption,
  CheckinTagOption,
  CreateCheckinInput,
  CreateCheckinResult,
  CreateFoodInput,
  CreateShopInput
} from '../types/checkin'

export function getUploadToken(ext: string): Promise<UploadToken> {
  return request<UploadToken>('/oss/upload-token', {
    method: 'POST',
    data: { ext }
  })
}

export function searchCheckinShops(keyword: string, cityCode: string, lat?: number, lng?: number): Promise<CheckinShopOption[]> {
  const query = `keyword=${encodeURIComponent(keyword)}&cityCode=${encodeURIComponent(cityCode)}&lat=${lat || ''}&lng=${lng || ''}&pageSize=20`
  return request<{ shops: CheckinShopOption[] }>(`/shops?${query}`).then((res) => res.shops)
}

export function createShop(input: CreateShopInput): Promise<CheckinShopOption> {
  return request<{ shop: CheckinShopOption }>('/shops', {
    method: 'POST',
    data: input
  }).then((res) => res.shop)
}

export function listShopFoods(shopId: number): Promise<CheckinFoodOption[]> {
  return request<{ foods: CheckinFoodOption[] }>(`/shops/${shopId}/foods`).then((res) => res.foods)
}

export function createShopFood(shopId: number, input: CreateFoodInput): Promise<CheckinFoodOption> {
  return request<{ food: CheckinFoodOption }>(`/shops/${shopId}/foods`, {
    method: 'POST',
    data: input
  }).then((res) => res.food)
}

export function listCheckinTags(): Promise<CheckinTagOption[]> {
  return request<{ tags: CheckinTagOption[] }>('/tags?tagType=food').then((res) => res.tags)
}

export function createCheckin(input: CreateCheckinInput): Promise<CreateCheckinResult> {
  return request<CreateCheckinResult>('/checkins', {
    method: 'POST',
    data: input
  })
}

export function bindCheckinImages(checkinId: number, images: CreateCheckinInput['images']): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/checkins/${checkinId}/images`, {
    method: 'POST',
    data: { images }
  })
}

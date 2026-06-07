import { request } from './request'
import type { CursorPage } from '../types/common'
import type { ShopCheckinItem, ShopCheckinSort, ShopDetail, ShopRecommendation } from '../types/shop'

export function getShopDetail(shopId: number): Promise<ShopDetail> {
  return request<{ shop: ShopDetail }>(`/shops/${shopId}`).then((res) => res.shop)
}

export function getShopCheckins(shopId: number, sort: ShopCheckinSort, cursor = ''): Promise<CursorPage<ShopCheckinItem>> {
  return request<CursorPage<ShopCheckinItem>>(`/shops/${shopId}/checkins?sort=${encodeURIComponent(sort)}&cursor=${encodeURIComponent(cursor)}&pageSize=10`)
}

export function getShopRecommendations(shopId: number, lat?: number, lng?: number): Promise<ShopRecommendation[]> {
  const query = lat == null || lng == null ? '' : `?lat=${lat}&lng=${lng}`
  return request<{ shops: ShopRecommendation[] }>(`/shops/${shopId}/recommendations${query}`).then((res) => res.shops)
}

export function favoriteShop(shopId: number): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>('/favorites', {
    method: 'POST',
    data: { shopId }
  })
}

export function unfavoriteShop(shopId: number): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/favorites/${shopId}`, {
    method: 'DELETE'
  })
}

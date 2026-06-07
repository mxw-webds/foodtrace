import { favoriteShop, getShopCheckins, getShopDetail, getShopRecommendations, unfavoriteShop } from '../api/shop'
import type { CursorPage } from '../types/common'
import type { ShopCheckinItem, ShopCheckinSort, ShopDetail, ShopRecommendation } from '../types/shop'

export function loadShopDetail(shopId: number): Promise<ShopDetail> {
  return getShopDetail(shopId)
}

export function loadShopCheckins(shopId: number, sort: ShopCheckinSort, cursor = ''): Promise<CursorPage<ShopCheckinItem>> {
  return getShopCheckins(shopId, sort, cursor)
}

export function loadShopRecommendations(shopId: number, lat?: number, lng?: number): Promise<ShopRecommendation[]> {
  return getShopRecommendations(shopId, lat, lng)
}

export async function toggleShopFavorite(shopId: number, isFavorited: boolean): Promise<boolean> {
  if (isFavorited) {
    await unfavoriteShop(shopId)
    return false
  }
  await favoriteShop(shopId)
  return true
}

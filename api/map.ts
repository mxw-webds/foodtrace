import { request } from './request'
import type { MapShopMarker, MapShopQuery } from '../types/map'

export function getMapShops(query: MapShopQuery): Promise<MapShopMarker[]> {
  const params = `lat=${query.lat}&lng=${query.lng}&radius=${query.radius}&filter=${encodeURIComponent(query.filter)}&cityCode=${encodeURIComponent(query.cityCode)}`
  return request<{ shops: MapShopMarker[] }>(`/map/shops?${params}`).then((res) => res.shops)
}

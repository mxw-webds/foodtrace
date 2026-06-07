import { getMapShops } from '../api/map'
import type { MapShopMarker, MapShopQuery } from '../types/map'

export function loadMapShops(query: MapShopQuery): Promise<MapShopMarker[]> {
  return getMapShops(query)
}

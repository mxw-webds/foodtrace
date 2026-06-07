import type { ID } from './common'

export type MapShopMarker = {
  id: ID
  name: string
  address: string
  lng: number
  lat: number
  markerType: 'nearby' | 'favorite' | 'visited' | 'hot'
  distanceText: string
  avgRating: number
  checkinCount: number
  isFavorited: boolean
  hasVisited: boolean
  primaryTag: string
}

export type MapShopQuery = {
  lat: number
  lng: number
  radius: number
  filter: string
  cityCode: string
}

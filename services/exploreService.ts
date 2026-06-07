import { getExploreHome, getExploreTrending, getLatestExploreCheckins, suggestExploreSearch } from '../api/explore'
import type { ExploreHomeResponse, ExploreSearchSuggestion } from '../types/explore'

export function loadExploreHome(params: {
  cityCode: string
  city: string
  lat: number
  lng: number
  category: string
  cursor?: string
  pageSize?: number
}): Promise<ExploreHomeResponse> {
  return getExploreHome(params)
}

export function loadMoreExploreCheckins(params: {
  cityCode: string
  lat: number
  lng: number
  cursor?: string
  pageSize?: number
}) {
  return getLatestExploreCheckins(params)
}

export function loadExploreTrending(params: {
  cityCode: string
  window?: string
  pageSize?: number
  offset?: number
}) {
  return getExploreTrending(params)
}

export function loadSearchSuggestions(keyword: string, cityCode: string): Promise<ExploreSearchSuggestion[]> {
  if (keyword.trim().length === 0) return Promise.resolve([])
  return suggestExploreSearch(keyword, cityCode)
}

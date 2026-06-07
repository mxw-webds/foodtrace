import { request } from './request'
import type { ExploreHomeResponse, ExploreSearchSuggestion } from '../types/explore'

export function getExploreHome(params: {
  cityCode: string
  city: string
  lat: number
  lng: number
  category: string
  cursor?: string
  pageSize?: number
}): Promise<ExploreHomeResponse> {
  const query = `cityCode=${encodeURIComponent(params.cityCode)}&city=${encodeURIComponent(params.city)}&lat=${params.lat}&lng=${params.lng}&category=${encodeURIComponent(params.category)}&cursor=${encodeURIComponent(params.cursor || '')}&pageSize=${params.pageSize || 10}`
  return request<ExploreHomeResponse>(`/explore/home?${query}`)
}

export function getLatestExploreCheckins(params: {
  cityCode: string
  lat: number
  lng: number
  cursor?: string
  pageSize?: number
}) {
  const query = `cityCode=${encodeURIComponent(params.cityCode)}&lat=${params.lat}&lng=${params.lng}&cursor=${encodeURIComponent(params.cursor || '')}&pageSize=${params.pageSize || 10}`
  return request<{ checkins: ExploreHomeResponse['latestCheckins']; nextCursor: string; hasMore: boolean }>(`/explore/checkins/latest?${query}`)
}

export function getExploreTrending(params: {
  cityCode: string
  window?: string
  pageSize?: number
  offset?: number
}): Promise<ExploreHomeResponse['trending']> {
  const query = `cityCode=${encodeURIComponent(params.cityCode)}&window=${encodeURIComponent(params.window || '7d')}&pageSize=${params.pageSize || 3}&offset=${params.offset || 0}`
  return request<{ shops: ExploreHomeResponse['trending'] }>(`/explore/trending?${query}`).then((res) => res.shops)
}

export function suggestExploreSearch(keyword: string, cityCode: string): Promise<ExploreSearchSuggestion[]> {
  return request<{ suggestions: ExploreSearchSuggestion[] }>(`/search/suggest?keyword=${encodeURIComponent(keyword)}&cityCode=${encodeURIComponent(cityCode)}`)
    .then((res) => res.suggestions)
}

import { request } from './request'
import type { CursorPage } from '../types/common'
import type { ProfileCheckin, ProfileFavoriteShop, ProfileHome, UpdateProfileInput } from '../types/profile'

export function getProfileMe(): Promise<ProfileHome> {
  return request<ProfileHome>('/profile/me')
}

export function updateProfileMe(input: UpdateProfileInput): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>('/profile/me', {
    method: 'PUT',
    data: input
  })
}

export function getProfileCheckins(cursor = ''): Promise<CursorPage<ProfileCheckin>> {
  return request<CursorPage<ProfileCheckin>>(`/profile/me/checkins?cursor=${cursor}&pageSize=10`)
}

export function getProfileFavorites(cursor = ''): Promise<CursorPage<ProfileFavoriteShop>> {
  return request<CursorPage<ProfileFavoriteShop>>(`/profile/me/favorites?cursor=${cursor}&pageSize=10`)
}

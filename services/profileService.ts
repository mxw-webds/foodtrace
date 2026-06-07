import { getProfileCheckins, getProfileFavorites, getProfileMe, updateProfileMe } from '../api/profile'
import type { CursorPage } from '../types/common'
import type { ProfileCheckin, ProfileFavoriteShop, ProfileHome, UpdateProfileInput } from '../types/profile'

export function loadProfileHome(): Promise<ProfileHome> {
  return getProfileMe()
}

export function saveProfile(input: UpdateProfileInput): Promise<{ ok: boolean }> {
  return updateProfileMe(input)
}

export function loadProfileCheckins(cursor = ''): Promise<CursorPage<ProfileCheckin>> {
  return getProfileCheckins(cursor)
}

export function loadProfileFavorites(cursor = ''): Promise<CursorPage<ProfileFavoriteShop>> {
  return getProfileFavorites(cursor)
}

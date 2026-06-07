import {
  createCheckinComment,
  getCheckinComments,
  getCheckinDetail,
  getRelatedCheckins,
  likeCheckin,
  unlikeCheckin
} from '../api/checkinDetail'
import type { CursorPage } from '../types/common'
import type { CheckinComment, CheckinDetail, RelatedCheckin } from '../types/checkinDetail'

export function loadCheckinDetail(checkinId: number): Promise<CheckinDetail> {
  return getCheckinDetail(checkinId)
}

export function loadCheckinComments(checkinId: number, cursor = ''): Promise<CursorPage<CheckinComment>> {
  return getCheckinComments(checkinId, cursor)
}

export function loadRelatedCheckins(checkinId: number): Promise<RelatedCheckin[]> {
  return getRelatedCheckins(checkinId)
}

export function validateComment(content: string): string | null {
  if (content.trim().length === 0) return '请输入评论'
  if (content.length > 300) return '评论最多 300 字'
  return null
}

export async function submitCheckinComment(checkinId: number, shopId: number, content: string) {
  const message = validateComment(content)
  if (message != null) throw { code: 'VALIDATION_ERROR', message }
  return createCheckinComment(checkinId, shopId, content)
}

export async function toggleCheckinLike(checkinId: number, isLiked: boolean): Promise<boolean> {
  if (isLiked) {
    await unlikeCheckin(checkinId)
    return false
  }
  await likeCheckin(checkinId)
  return true
}

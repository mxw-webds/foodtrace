import { request } from './request'
import type { CursorPage } from '../types/common'
import type { CheckinComment, CheckinDetail, RelatedCheckin } from '../types/checkinDetail'

export function getCheckinDetail(checkinId: number): Promise<CheckinDetail> {
  return request<{ checkin: CheckinDetail }>(`/checkins/${checkinId}`).then((res) => res.checkin)
}

export function getCheckinComments(checkinId: number, cursor = ''): Promise<CursorPage<CheckinComment>> {
  return request<CursorPage<CheckinComment>>(`/checkins/${checkinId}/comments?cursor=${cursor}&pageSize=20`)
}

export function createCheckinComment(checkinId: number, shopId: number, content: string): Promise<{ id: number; auditStatus: string }> {
  return request<{ id: number; auditStatus: string }>('/comments', {
    method: 'POST',
    data: { checkinId, shopId, content }
  })
}

export function likeCheckin(checkinId: number): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/checkins/${checkinId}/like`, { method: 'POST' })
}

export function unlikeCheckin(checkinId: number): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/checkins/${checkinId}/like`, { method: 'DELETE' })
}

export function getRelatedCheckins(checkinId: number): Promise<RelatedCheckin[]> {
  return request<{ checkins: RelatedCheckin[] }>(`/checkins/${checkinId}/recommendations`).then((res) => res.checkins)
}

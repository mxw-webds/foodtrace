import { defineStore } from 'pinia'
import {
  loadCheckinComments,
  loadCheckinDetail,
  loadRelatedCheckins,
  submitCheckinComment,
  toggleCheckinLike
} from '../services/checkinDetailService'
import type { CheckinComment, CheckinDetail, RelatedCheckin } from '../types/checkinDetail'

export const useCheckinDetailStore = defineStore('checkinDetail', {
  state: () => ({
    detail: null as CheckinDetail | null,
    comments: [] as CheckinComment[],
    related: [] as RelatedCheckin[],
    nextCursor: '',
    hasMore: true,
    loading: false,
    commentLoading: false,
    errorMessage: ''
  }),
  actions: {
    async load(checkinId: number) {
      this.loading = true
      try {
        this.detail = await loadCheckinDetail(checkinId)
        const page = await loadCheckinComments(checkinId)
        this.comments = page.items
        this.nextCursor = page.nextCursor
        this.hasMore = page.hasMore
        this.related = await loadRelatedCheckins(checkinId)
      } catch (error) {
        this.errorMessage = '打卡详情加载失败'
      } finally {
        this.loading = false
      }
    },
    async loadMoreComments(checkinId: number) {
      if (!this.hasMore || this.commentLoading) return
      this.commentLoading = true
      try {
        const page = await loadCheckinComments(checkinId, this.nextCursor)
        this.comments = this.comments.concat(page.items)
        this.nextCursor = page.nextCursor
        this.hasMore = page.hasMore
      } finally {
        this.commentLoading = false
      }
    },
    async toggleLike() {
      if (this.detail == null) return
      const next = await toggleCheckinLike(this.detail.id, this.detail.isLiked)
      this.detail.isLiked = next
      this.detail.likeCount = this.detail.likeCount + (next ? 1 : -1)
    },
    async submitComment(content: string) {
      if (this.detail == null) return
      await submitCheckinComment(this.detail.id, this.detail.shop.id, content)
      const page = await loadCheckinComments(this.detail.id)
      this.comments = page.items
      this.nextCursor = page.nextCursor
      this.hasMore = page.hasMore
    }
  }
})

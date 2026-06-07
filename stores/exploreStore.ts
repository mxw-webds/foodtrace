import { defineStore } from 'pinia'
import { loadExploreHome, loadExploreTrending, loadMoreExploreCheckins, loadSearchSuggestions } from '../services/exploreService'
import type { ExploreCheckinCard, ExploreHomeResponse, ExploreRankingCard, ExploreSearchSuggestion, ExploreShopCard } from '../types/explore'

export const useExploreStore = defineStore('explore', {
  state: () => ({
    nearby: [] as ExploreShopCard[],
    trending: [] as ExploreShopCard[],
    rankings: [] as ExploreRankingCard[],
    friendsRecent: [] as ExploreCheckinCard[],
    worthSaving: [] as ExploreShopCard[],
    latestCheckins: [] as ExploreCheckinCard[],
    suggestions: [] as ExploreSearchSuggestion[],
    nextCursor: '',
    hasMore: true,
    loading: false,
    loadingMore: false,
    errorMessage: ''
  }),
  actions: {
    applyHome(data: ExploreHomeResponse) {
      this.nearby = data.nearby
      this.trending = data.trending
      this.rankings = data.rankings
      this.friendsRecent = data.friendsRecent
      this.worthSaving = data.worthSaving
      this.latestCheckins = data.latestCheckins
      this.nextCursor = data.nextCursor
      this.hasMore = data.hasMore
    },
    async loadHome(params: { cityCode: string; city: string; lat: number; lng: number; category: string }) {
      this.loading = true
      try {
        this.applyHome(await loadExploreHome(params))
      } catch (error) {
        this.errorMessage = 'Explore 加载失败'
      } finally {
        this.loading = false
      }
    },
    async loadMore(params: { cityCode: string; lat: number; lng: number }) {
      if (!this.hasMore || this.loadingMore) return
      this.loadingMore = true
      try {
        const page = await loadMoreExploreCheckins({ ...params, cursor: this.nextCursor })
        this.latestCheckins = this.latestCheckins.concat(page.checkins)
        this.nextCursor = page.nextCursor
        this.hasMore = page.hasMore
      } finally {
        this.loadingMore = false
      }
    },
    async loadTrending(params: { cityCode: string; offset?: number }) {
      this.trending = await loadExploreTrending({ cityCode: params.cityCode, offset: params.offset || 0, pageSize: 3 })
    },
    async suggest(keyword: string, cityCode: string) {
      this.suggestions = await loadSearchSuggestions(keyword, cityCode)
    }
  }
})

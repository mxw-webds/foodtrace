import { defineStore } from 'pinia'
import { loadShopCheckins, loadShopDetail, loadShopRecommendations, toggleShopFavorite } from '../services/shopService'
import type { ShopCheckinItem, ShopCheckinSort, ShopDetail, ShopRecommendation } from '../types/shop'

export const useShopStore = defineStore('shop', {
  state: () => ({
    detail: null as ShopDetail | null,
    checkins: [] as ShopCheckinItem[],
    recommendations: [] as ShopRecommendation[],
    sort: 'latest' as ShopCheckinSort,
    nextCursor: '',
    hasMore: true,
    loading: false,
    loadingMore: false,
    errorMessage: ''
  }),
  actions: {
    async load(shopId: number) {
      this.loading = true
      this.errorMessage = ''
      try {
        const detail = await loadShopDetail(shopId)
        this.detail = detail
        const page = await loadShopCheckins(shopId, this.sort)
        this.checkins = page.items
        this.nextCursor = page.nextCursor
        this.hasMore = page.hasMore
        this.recommendations = await loadShopRecommendations(shopId, detail.lat, detail.lng)
      } catch (error) {
        this.errorMessage = '店铺详情加载失败'
      } finally {
        this.loading = false
      }
    },
    async changeSort(shopId: number, sort: ShopCheckinSort) {
      this.sort = sort
      const page = await loadShopCheckins(shopId, sort)
      this.checkins = page.items
      this.nextCursor = page.nextCursor
      this.hasMore = page.hasMore
    },
    async loadMore(shopId: number) {
      if (!this.hasMore || this.loadingMore) return
      this.loadingMore = true
      try {
        const page = await loadShopCheckins(shopId, this.sort, this.nextCursor)
        this.checkins = this.checkins.concat(page.items)
        this.nextCursor = page.nextCursor
        this.hasMore = page.hasMore
      } finally {
        this.loadingMore = false
      }
    },
    async toggleFavorite() {
      if (this.detail == null) return
      const next = await toggleShopFavorite(this.detail.id, this.detail.isFavorited)
      this.detail.isFavorited = next
      this.detail.favoriteCount = this.detail.favoriteCount + (next ? 1 : -1)
    }
  }
})

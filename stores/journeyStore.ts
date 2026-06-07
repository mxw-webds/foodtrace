import { defineStore } from 'pinia'
import { loadJourneyHome, loadJourneyTimeline } from '../services/journeyService'
import type { JourneyAchievement, JourneyCity, JourneySummary, JourneyTimelineItem } from '../types/journey'

export const useJourneyStore = defineStore('journey', {
  state: () => ({
    summary: null as JourneySummary | null,
    cities: [] as JourneyCity[],
    timeline: [] as JourneyTimelineItem[],
    achievements: [] as JourneyAchievement[],
    activeCity: 'all',
    nextCursor: '',
    hasMore: true,
    loading: false,
    errorMessage: ''
  }),
  actions: {
    async load() {
      this.loading = true
      try {
        const data = await loadJourneyHome()
        this.summary = data.summary
        this.cities = data.cities
        this.timeline = data.timeline
        this.achievements = data.achievements
      } catch (error) {
        this.errorMessage = '足迹加载失败'
      } finally {
        this.loading = false
      }
    },
    async selectCity(cityCode: string) {
      this.activeCity = cityCode
      const page = await loadJourneyTimeline(cityCode)
      this.timeline = page.items
      this.nextCursor = page.nextCursor
      this.hasMore = page.hasMore
    },
    async loadMore() {
      if (!this.hasMore) return
      const page = await loadJourneyTimeline(this.activeCity, this.nextCursor)
      this.timeline = this.timeline.concat(page.items)
      this.nextCursor = page.nextCursor
      this.hasMore = page.hasMore
    }
  }
})

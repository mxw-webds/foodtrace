import { defineStore } from 'pinia'
import { loadProfileCheckins, loadProfileFavorites, loadProfileHome, saveProfile } from '../services/profileService'
import type { ProfileCheckin, ProfileFavoriteShop, ProfileHome, UpdateProfileInput } from '../types/profile'

export const useProfileStore = defineStore('profile', {
  state: () => ({
    home: null as ProfileHome | null,
    checkins: [] as ProfileCheckin[],
    favorites: [] as ProfileFavoriteShop[],
    checkinCursor: '',
    favoriteCursor: '',
    hasMoreCheckins: true,
    hasMoreFavorites: true,
    loading: false,
    errorMessage: ''
  }),
  actions: {
    async load() {
      this.loading = true
      try {
        this.home = await loadProfileHome()
        this.checkins = this.home.recentCheckins
        this.favorites = this.home.favorites
      } catch (error) {
        this.errorMessage = '个人主页加载失败'
      } finally {
        this.loading = false
      }
    },
    async update(input: UpdateProfileInput) {
      await saveProfile(input)
      await this.load()
    },
    async loadMoreCheckins() {
      if (!this.hasMoreCheckins) return
      const page = await loadProfileCheckins(this.checkinCursor)
      this.checkins = this.checkins.concat(page.items)
      this.checkinCursor = page.nextCursor
      this.hasMoreCheckins = page.hasMore
    },
    async loadMoreFavorites() {
      if (!this.hasMoreFavorites) return
      const page = await loadProfileFavorites(this.favoriteCursor)
      this.favorites = this.favorites.concat(page.items)
      this.favoriteCursor = page.nextCursor
      this.hasMoreFavorites = page.hasMore
    }
  }
})

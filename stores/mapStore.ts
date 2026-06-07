import { defineStore } from 'pinia'
import { loadMapShops } from '../services/mapService'
import type { MapShopMarker } from '../types/map'

export const useMapStore = defineStore('map', {
  state: () => ({
    shops: [] as MapShopMarker[],
    selected: null as MapShopMarker | null,
    filter: 'nearby',
    loading: false,
    errorMessage: ''
  }),
  actions: {
    async load(lat: number, lng: number, cityCode: string) {
      this.loading = true
      try {
        this.shops = await loadMapShops({ lat, lng, cityCode, radius: 5000, filter: this.filter })
        this.selected = this.shops.length > 0 ? this.shops[0] : null
      } catch (error) {
        this.errorMessage = '地图店铺加载失败'
      } finally {
        this.loading = false
      }
    },
    setFilter(filter: string) {
      this.filter = filter
    },
    select(shop: MapShopMarker) {
      this.selected = shop
    }
  }
})

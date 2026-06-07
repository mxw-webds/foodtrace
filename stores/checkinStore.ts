import { defineStore } from 'pinia'
import { DEFAULT_CITY } from '../config/runtime'
import type {
  CheckinDraft,
  CheckinFoodOption,
  CheckinImageDraft,
  CheckinShopOption,
  CheckinTagOption,
  CreateCheckinInput
} from '../types/checkin'
import { publishCheckin, uploadCheckinImage } from '../services/checkinService'

const DRAFT_KEY = 'foodtrace_checkin_draft_v1'

function createEmptyDraft(): CheckinDraft {
  return {
    shop: null,
    foods: [],
    tags: [],
    images: [],
    ratingTaste: 5,
    ratingEnvironment: 5,
    ratingService: 5,
    note: '',
    cityCode: DEFAULT_CITY.code,
    address: '',
    lng: null,
    lat: null,
    updatedAt: Date.now()
  }
}

export const useCheckinStore = defineStore('checkin', {
  state: () => ({
    draft: createEmptyDraft(),
    uploading: false,
    publishing: false,
    errorMessage: ''
  }),
  getters: {
    ratingOverall(state): number {
      return Number(((state.draft.ratingTaste + state.draft.ratingEnvironment + state.draft.ratingService) / 3).toFixed(1))
    }
  },
  actions: {
    loadDraft() {
      const raw = uni.getStorageSync(DRAFT_KEY) as string
      if (raw) {
        this.draft = JSON.parse(raw) as CheckinDraft
      }
    },
    saveDraft() {
      this.draft.updatedAt = Date.now()
      uni.setStorageSync(DRAFT_KEY, JSON.stringify(this.draft))
    },
    clearDraft() {
      this.draft = createEmptyDraft()
      uni.removeStorageSync(DRAFT_KEY)
    },
    setShop(shop: CheckinShopOption) {
      this.draft.shop = shop
      this.draft.address = shop.address
      this.draft.cityCode = shop.cityCode
      this.draft.lng = shop.lng
      this.draft.lat = shop.lat
      this.saveDraft()
    },
    setFoods(foods: CheckinFoodOption[]) {
      this.draft.foods = foods.slice(0, 5)
      this.saveDraft()
    },
    toggleTag(tag: CheckinTagOption) {
      const exists = this.draft.tags.some((item) => item.id === tag.id)
      if (exists) {
        this.draft.tags = this.draft.tags.filter((item) => item.id !== tag.id)
      } else if (this.draft.tags.length < 5) {
        this.draft.tags = this.draft.tags.concat([tag])
      }
      this.saveDraft()
    },
    async addLocalImages(paths: string[]) {
      this.uploading = true
      try {
        for (const path of paths) {
          const sortOrder = this.draft.images.length
          const draftImage: CheckinImageDraft = { localPath: path, ossKey: '', status: 'uploading', sortOrder }
          this.draft.images = this.draft.images.concat([draftImage])
          const uploaded = await uploadCheckinImage(path, sortOrder)
          this.draft.images[sortOrder] = {
            localPath: path,
            ossKey: uploaded.ossKey,
            thumbOssKey: uploaded.thumbOssKey,
            status: 'success',
            sortOrder
          }
        }
        this.saveDraft()
      } finally {
        this.uploading = false
      }
    },
    async publish() {
      if (this.draft.shop == null) {
        throw { code: 'VALIDATION_ERROR', message: '请选择店铺' }
      }
      this.publishing = true
      try {
        const input: CreateCheckinInput = {
          shopId: this.draft.shop.id,
          foodIds: this.draft.foods.map((item) => item.id),
          tagIds: this.draft.tags.map((item) => item.id),
          ratingTaste: this.draft.ratingTaste,
          ratingEnvironment: this.draft.ratingEnvironment,
          ratingService: this.draft.ratingService,
          ratingOverall: this.ratingOverall,
          note: this.draft.note,
          cityCode: this.draft.cityCode,
          address: this.draft.address,
          lng: this.draft.lng == null ? undefined : this.draft.lng,
          lat: this.draft.lat == null ? undefined : this.draft.lat,
          images: this.draft.images
            .filter((item) => item.status === 'success')
            .map((item) => ({
              ossKey: item.ossKey,
              thumbOssKey: item.thumbOssKey,
              sortOrder: item.sortOrder
            }))
        }
        const result = await publishCheckin(input)
        this.clearDraft()
        return result
      } finally {
        this.publishing = false
      }
    }
  }
})

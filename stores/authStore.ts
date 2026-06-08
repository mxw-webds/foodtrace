import { defineStore } from 'pinia'
import { autoWechatLogin, clearAuthSession, getAuthToken, getAuthUser } from '../services/authService'
import type { AuthUser } from '../types/auth'
import type { ApiError } from '../types/common'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: getAuthToken(),
    user: getAuthUser() as AuthUser | null,
    loggingIn: false,
    errorMessage: ''
  }),
  getters: {
    isLoggedIn(state): boolean {
      return state.token.length > 0
    }
  },
  actions: {
    async login() {
      this.loggingIn = true
      this.errorMessage = ''
      try {
        const session = await autoWechatLogin()
        this.token = session.token
        this.user = session.user
      } catch (error) {
        const apiError = error as ApiError
        this.errorMessage = apiError.message || apiError.code || '登录失败'
      } finally {
        this.loggingIn = false
      }
    },
    logout() {
      clearAuthSession()
      this.token = ''
      this.user = null
    }
  }
})

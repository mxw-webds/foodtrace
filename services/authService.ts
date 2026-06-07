import { wechatLogin } from '../api/auth'
import { DEFAULT_CITY } from '../config/runtime'
import type { AuthUser, WechatLoginResult } from '../types/auth'

export const AUTH_TOKEN_KEY = 'foodtrace_auth_token'
export const AUTH_USER_KEY = 'foodtrace_auth_user'

export function getAuthToken(): string {
  return (uni.getStorageSync(AUTH_TOKEN_KEY) as string) || ''
}

export function getAuthUser(): AuthUser | null {
  const raw = uni.getStorageSync(AUTH_USER_KEY) as string
  if (!raw) return null
  return JSON.parse(raw) as AuthUser
}

export function setAuthSession(session: WechatLoginResult) {
  uni.setStorageSync(AUTH_TOKEN_KEY, session.token)
  uni.setStorageSync(AUTH_USER_KEY, JSON.stringify(session.user))
}

export function clearAuthSession() {
  uni.removeStorageSync(AUTH_TOKEN_KEY)
  uni.removeStorageSync(AUTH_USER_KEY)
}

export function getAuthHeader(): Record<string, string> {
  const token = getAuthToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export function loginByWechatCode(code: string): Promise<WechatLoginResult> {
  return wechatLogin({ code, cityCode: DEFAULT_CITY.code }).then((session) => {
    setAuthSession(session)
    return session
  })
}

export function autoWechatLogin(): Promise<WechatLoginResult> {
  return new Promise((resolve, reject) => {
    uni.login({
      provider: 'weixin',
      success: (res) => {
        if (!res.code) {
          reject({ code: 'WECHAT_CODE_EMPTY', message: '微信登录 code 为空' })
          return
        }
        loginByWechatCode(res.code).then(resolve).catch(reject)
      },
      fail: () => {
        reject({ code: 'WECHAT_LOGIN_FAILED', message: '微信登录失败' })
      }
    })
  })
}

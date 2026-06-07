import type { ID } from './common'

export type AuthUser = {
  id: ID
  openid: string
  unionid?: string
  nickname: string
  avatarUrl: string
  cityCode: string
}

export type WechatLoginInput = {
  code: string
  nickname?: string
  avatarUrl?: string
  cityCode?: string
}

export type WechatLoginResult = {
  token: string
  user: AuthUser
  expiresIn: number
}

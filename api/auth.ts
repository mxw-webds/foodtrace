import { request } from './request'
import type { WechatLoginInput, WechatLoginResult } from '../types/auth'

export function wechatLogin(input: WechatLoginInput): Promise<WechatLoginResult> {
  return request<WechatLoginResult>('/auth/wechat-login', {
    method: 'POST',
    data: input,
    auth: false
  })
}

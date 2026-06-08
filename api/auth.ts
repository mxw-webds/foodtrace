import { request } from './request'
import type { WechatLoginInput, WechatLoginResult } from '../types/auth'

export function wechatLogin(input: WechatLoginInput): Promise<WechatLoginResult> {
  const query = `?code=${encodeURIComponent(input.code)}`
  return request<WechatLoginResult>(`/auth/wechat-login${query}`, {
    method: 'POST',
    data: input,
    auth: false
  })
}

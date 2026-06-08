import type { ApiResponse } from '../types/common'
import { API_BASE } from '../config/api'

const AUTH_TOKEN_KEY = 'foodtrace_auth_token'

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  data?: Record<string, unknown> | unknown[]
  header?: Record<string, string>
  auth?: boolean
}

function getAuthHeader(): Record<string, string> {
  const token = (uni.getStorageSync(AUTH_TOKEN_KEY) as string) || ''
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    const method = options.method || 'GET'
    let requestPath = path
    if (method !== 'GET' && options.data != null) {
      const separator = requestPath.includes('?') ? '&' : '?'
      requestPath = `${requestPath}${separator}__payload=${encodeURIComponent(JSON.stringify(options.data))}`
    }
    uni.request({
      url: `${API_BASE}${requestPath}`,
      method,
      data: options.data,
      header: {
        'Content-Type': 'application/json',
        ...(options.auth === false ? {} : getAuthHeader()),
        ...(options.header || {})
      },
      success: (res) => {
        const body = res.data as ApiResponse<T>
        if (res.statusCode >= 200 && res.statusCode < 300 && body.error == null) {
          resolve(body.data as T)
          return
        }
        reject(body.error || { code: 'REQUEST_ERROR', message: '请求失败' })
      },
      fail: () => {
        reject({ code: 'NETWORK_ERROR', message: '网络不可用' })
      }
    })
  })
}

export function uploadBySignedUrl(uploadUrl: string, filePath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: uploadUrl,
      filePath,
      name: 'file',
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve()
          return
        }
        reject({ code: 'OSS_UPLOAD_FAILED', message: '图片上传失败' })
      },
      fail: () => {
        reject({ code: 'OSS_UPLOAD_FAILED', message: '图片上传失败' })
      }
    })
  })
}

export function uploadByOssPostPolicy(uploadUrl: string, formData: Record<string, string>, filePath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: uploadUrl,
      filePath,
      name: 'file',
      formData,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve()
          return
        }
        reject({ code: 'OSS_UPLOAD_FAILED', message: '图片上传失败' })
      },
      fail: () => {
        reject({ code: 'OSS_UPLOAD_FAILED', message: '图片上传失败' })
      }
    })
  })
}

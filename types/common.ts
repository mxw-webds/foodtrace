export type ID = number

export type ApiError = {
  code: string
  message: string
}

export type ApiResponse<T> = {
  traceId: string
  data: T | null
  error: ApiError | null
}

export type CursorPage<T> = {
  items: T[]
  nextCursor: string
  hasMore: boolean
}

export type UploadToken = {
  method: 'POST'
  uploadUrl: string
  objectKey: string
  formData: Record<string, string>
  expiresIn: number
}

export type UploadImageInput = {
  ossKey: string
  thumbOssKey?: string
  width?: number
  height?: number
  sizeBytes?: number
  sortOrder: number
}

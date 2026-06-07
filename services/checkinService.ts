import { bindCheckinImages, createCheckin, createShopFood, getUploadToken, listCheckinTags, listShopFoods, searchCheckinShops } from '../api/checkin'
import { uploadByOssPostPolicy } from '../api/request'
import type { UploadImageInput } from '../types/common'
import type {
  CheckinFoodOption,
  CheckinShopOption,
  CheckinTagOption,
  CreateFoodInput,
  CreateCheckinInput,
  CreateCheckinResult
} from '../types/checkin'

function getExt(path: string): string {
  const cleanPath = path.split('?')[0]
  const parts = cleanPath.split('.')
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : 'jpg'
}

export async function uploadCheckinImage(localPath: string, sortOrder: number): Promise<UploadImageInput> {
  const token = await getUploadToken(getExt(localPath))
  await uploadByOssPostPolicy(token.uploadUrl, token.formData, localPath)
  return {
    ossKey: token.objectKey,
    sortOrder
  }
}

export function validateCheckin(input: CreateCheckinInput): string | null {
  if (input.images.length === 0) return '请至少上传 1 张图片'
  if (!input.shopId) return '请选择店铺'
  if (input.note.trim().length < 10) return '探店内容至少 10 个字'
  if (input.note.length > 500) return '探店内容最多 500 个字'
  if (input.ratingOverall < 1 || input.ratingOverall > 5) return '评分需要在 1 到 5 之间'
  return null
}

export async function publishCheckin(input: CreateCheckinInput): Promise<CreateCheckinResult> {
  const message = validateCheckin(input)
  if (message != null) {
    throw { code: 'VALIDATION_ERROR', message }
  }
  return createCheckin(input)
}

export function searchShops(keyword: string, cityCode: string, lat?: number, lng?: number): Promise<CheckinShopOption[]> {
  return searchCheckinShops(keyword, cityCode, lat, lng)
}

export function getShopFoods(shopId: number): Promise<CheckinFoodOption[]> {
  return listShopFoods(shopId)
}

export function addShopFood(shopId: number, input: CreateFoodInput): Promise<CheckinFoodOption> {
  return createShopFood(shopId, input)
}

export function getCheckinTags(): Promise<CheckinTagOption[]> {
  return listCheckinTags()
}

export function attachCheckinImages(checkinId: number, images: CreateCheckinInput['images']): Promise<{ ok: boolean }> {
  return bindCheckinImages(checkinId, images)
}

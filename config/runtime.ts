export const API_BASE = 'https://62b1e93635d04ced940c8fae1ce09661-cn-hangzhou.alicloudapi.com/api/v1'

export const DEFAULT_CITY = {
  code: 'hangzhou',
  name: '杭州',
  lat: 30.2684,
  lng: 120.1296
}

export type SupportedCity = {
  code: string
  name: string
  tier: 'first' | 'newFirst'
  lat: number
  lng: number
}

export const SUPPORTED_CITIES: SupportedCity[] = [
  { code: 'shanghai', name: '上海', tier: 'first', lat: 31.2304, lng: 121.4737 },
  { code: 'beijing', name: '北京', tier: 'first', lat: 39.9042, lng: 116.4074 },
  { code: 'shenzhen', name: '深圳', tier: 'first', lat: 22.5431, lng: 114.0579 },
  { code: 'guangzhou', name: '广州', tier: 'first', lat: 23.1291, lng: 113.2644 },
  { code: 'chengdu', name: '成都', tier: 'newFirst', lat: 30.5728, lng: 104.0668 },
  { code: 'hangzhou', name: '杭州', tier: 'newFirst', lat: 30.2684, lng: 120.1296 },
  { code: 'chongqing', name: '重庆', tier: 'newFirst', lat: 29.563, lng: 106.5516 },
  { code: 'wuhan', name: '武汉', tier: 'newFirst', lat: 30.5928, lng: 114.3055 },
  { code: 'suzhou', name: '苏州', tier: 'newFirst', lat: 31.2989, lng: 120.5853 },
  { code: 'xian', name: '西安', tier: 'newFirst', lat: 34.3416, lng: 108.9398 },
  { code: 'nanjing', name: '南京', tier: 'newFirst', lat: 32.0603, lng: 118.7969 },
  { code: 'changsha', name: '长沙', tier: 'newFirst', lat: 28.2282, lng: 112.9388 },
  { code: 'zhengzhou', name: '郑州', tier: 'newFirst', lat: 34.7466, lng: 113.6254 },
  { code: 'tianjin', name: '天津', tier: 'newFirst', lat: 39.0842, lng: 117.2009 },
  { code: 'hefei', name: '合肥', tier: 'newFirst', lat: 31.8206, lng: 117.2272 },
  { code: 'qingdao', name: '青岛', tier: 'newFirst', lat: 36.0671, lng: 120.3826 },
  { code: 'dongguan', name: '东莞', tier: 'newFirst', lat: 23.0207, lng: 113.7518 },
  { code: 'ningbo', name: '宁波', tier: 'newFirst', lat: 29.8683, lng: 121.544 },
  { code: 'foshan', name: '佛山', tier: 'newFirst', lat: 23.0215, lng: 113.1214 }
]

export const MAP_PROVIDER = 'tencent'
export const TENCENT_MAP_SUBKEY = ''

export const REQUIRED_ALIYUN_FC_ENV_KEYS = [
  'WECHAT_APPID',
  'WECHAT_SECRET',
  'JWT_SECRET',
  'RDS_HOST',
  'RDS_PORT',
  'RDS_USER',
  'RDS_PASSWORD',
  'RDS_DATABASE',
  'OSS_REGION',
  'OSS_BUCKET',
  'OSS_ACCESS_KEY_ID',
  'OSS_ACCESS_KEY_SECRET',
  'OSS_PUBLIC_BASE_URL'
]

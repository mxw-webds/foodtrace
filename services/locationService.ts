import { DEFAULT_CITY, SUPPORTED_CITIES, type SupportedCity } from '../config/runtime'

export type FoodTraceLocation = {
  cityCode: string
  cityName: string
  lat: number
  lng: number
  source: 'gps' | 'city' | 'fallback'
  updatedAt: number
}

const LOCATION_CACHE_KEY = 'foodtrace_location_v1'

function toRad(value: number): number {
  return value * Math.PI / 180
}

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const earthRadius = 6371000
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function nearestSupportedCity(lat: number, lng: number): SupportedCity {
  let nearest = SUPPORTED_CITIES[0]
  let minDistance = distanceMeters(lat, lng, nearest.lat, nearest.lng)
  for (let i = 1; i < SUPPORTED_CITIES.length; i++) {
    const city = SUPPORTED_CITIES[i]
    const distance = distanceMeters(lat, lng, city.lat, city.lng)
    if (distance < minDistance) {
      nearest = city
      minDistance = distance
    }
  }
  return nearest
}

export function fallbackLocation(): FoodTraceLocation {
  return {
    cityCode: DEFAULT_CITY.code,
    cityName: DEFAULT_CITY.name,
    lat: DEFAULT_CITY.lat,
    lng: DEFAULT_CITY.lng,
    source: 'fallback',
    updatedAt: Date.now()
  }
}

export function readCachedLocation(): FoodTraceLocation {
  const raw = uni.getStorageSync(LOCATION_CACHE_KEY) as string
  if (raw.length == 0) return fallbackLocation()
  try {
    const value = JSON.parse(raw) as FoodTraceLocation
    if (value.lat == 0 || value.lng == 0) return fallbackLocation()
    return value
  } catch (error) {
    return fallbackLocation()
  }
}

export function saveLocation(location: FoodTraceLocation): FoodTraceLocation {
  uni.setStorageSync(LOCATION_CACHE_KEY, JSON.stringify(location))
  return location
}

export function saveSelectedCity(city: SupportedCity): FoodTraceLocation {
  return saveLocation({
    cityCode: city.code,
    cityName: city.name,
    lat: city.lat,
    lng: city.lng,
    source: 'city',
    updatedAt: Date.now()
  })
}

export function locateUserLocation(): Promise<FoodTraceLocation> {
  return new Promise((resolve, reject) => {
    uni.getLocation({
      type: 'gcj02',
      isHighAccuracy: true,
      highAccuracyExpireTime: 4000,
      success: (res) => {
        const city = nearestSupportedCity(res.latitude, res.longitude)
        const location = saveLocation({
          cityCode: city.code,
          cityName: city.name,
          lat: res.latitude,
          lng: res.longitude,
          source: 'gps',
          updatedAt: Date.now()
        })
        resolve(location)
      },
      fail: (error) => {
        reject(error)
      }
    })
  })
}

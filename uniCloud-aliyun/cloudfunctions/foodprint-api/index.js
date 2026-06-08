'use strict'

const crypto = require('crypto')
const https = require('https')
const OSS = require('ali-oss')
const mysql = require('mysql2/promise')

let pool

function makeAppError(code, message, statusCode = 500) {
  const error = new Error(message)
  error.code = code
  error.statusCode = statusCode
  return error
}

function normalizeEvent(rawEvent) {
  if (Buffer.isBuffer(rawEvent)) {
    try {
      return JSON.parse(rawEvent.toString('utf8'))
    } catch (error) {
      console.error('failed_to_parse_buffer_event', error)
      return {}
    }
  }
  if (typeof rawEvent === 'string') {
    try {
      return JSON.parse(rawEvent)
    } catch (error) {
      console.error('failed_to_parse_string_event', error)
      return {}
    }
  }
  return rawEvent || {}
}

function getPool() {
  if (!pool) {
    const requiredEnv = ['RDS_HOST', 'RDS_USER', 'RDS_PASSWORD', 'RDS_DATABASE']
    const missingEnv = requiredEnv.filter((key) => !process.env[key])
    if (missingEnv.length > 0) {
      throw makeAppError('DB_CONFIG_MISSING', `missing env: ${missingEnv.join(', ')}`)
    }
    pool = mysql.createPool({
      host: process.env.RDS_HOST,
      port: Number(process.env.RDS_PORT || 3306),
      user: process.env.RDS_USER,
      password: process.env.RDS_PASSWORD,
      database: process.env.RDS_DATABASE,
      waitForConnections: true,
      connectionLimit: Number(process.env.RDS_POOL_LIMIT || 4),
      namedPlaceholders: true
    })
  }
  return pool
}

function makeTraceId(event) {
  const headers = event.headers || {}
  return headers['x-request-id'] || headers['X-Request-Id'] || crypto.randomUUID()
}

function response(statusCode, traceId, data, error = null) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'x-trace-id': traceId
    },
    body: JSON.stringify({ traceId, data, error })
  }
}

function ok(traceId, data, statusCode = 200) {
  return response(statusCode, traceId, data, null)
}

function fail(traceId, statusCode, code, message) {
  return response(statusCode, traceId, null, { code, message })
}

function failFromError(traceId, error) {
  const statusCode = Number(error.statusCode || error.status || 500)
  const code = error.code || error.name || 'INTERNAL_ERROR'
  const message = process.env.DEBUG_ERRORS === 'true'
    ? `${error.message || 'internal error'}`
    : 'internal error'
  return fail(traceId, statusCode, code, message)
}

function parseBody(event) {
  const query = getQuery(event)
  if (!event.body) {
    if (query.__payload) {
      try {
        return JSON.parse(query.__payload)
      } catch (error) {
        return {}
      }
    }
    return {}
  }
  if (typeof event.body === 'object') return event.body
  try {
    return JSON.parse(event.body)
  } catch (error) {
    if (query.__payload) {
      try {
        return JSON.parse(query.__payload)
      } catch (payloadError) {
        return {}
      }
    }
    return {}
  }
}

function normalizeRoutePath(rawPath) {
  if (!rawPath) return ''
  let path = String(rawPath).trim()
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) {
    try {
      path = new URL(path).pathname
    } catch (error) {
      path = path.replace(/^https?:\/\/[^/]+/i, '')
    }
  }
  path = path.split('?')[0]
  path = `/${path.replace(/^\/+/, '')}`
  path = path.replace(/^\/api\/v1(?=\/|$)/, '') || '/'
  if (path.length > 1) {
    path = path.replace(/\/+$/, '')
  }
  const segments = path.split('/').filter(Boolean)
  if (segments.length > 1 && segments.length % 2 === 0) {
    const middle = segments.length / 2
    const left = segments.slice(0, middle).join('/')
    const right = segments.slice(middle).join('/')
    if (left === right) {
      path = `/${left}`
    }
  }
  return path
}

function getPath(event) {
  const pathParameters = event.pathParameters || event.path_parameters || event.path_params || event.pathParams || {}
  const query = getQuery(event)
  const parameters = event.parameters || event.params || {}
  const headers = event.headers || {}

  const rawPath =
    event.path ||
    event.rawPath ||
    event.requestPath ||
    event.requestURI ||
    event.requestUri ||
    event.requestUrl ||
    event.url ||
    event.requestContext?.path ||
    event.requestContext?.http?.path ||
    headers['x-ca-request-path'] ||
    headers['X-Ca-Request-Path'] ||
    headers['x-original-uri'] ||
    headers['X-Original-Uri']
  const normalizedRawPath = normalizeRoutePath(rawPath)
  if (normalizedRawPath && normalizedRawPath !== '/') {
    return normalizedRawPath
  }

  const proxy =
    pathParameters.proxy ||
    pathParameters.Proxy ||
    pathParameters['[proxy]'] ||
    parameters.proxy ||
    parameters.Proxy ||
    parameters['[proxy]'] ||
    query.proxy ||
    event.proxy
  if (proxy) {
    return normalizeRoutePath(proxy)
  }

  return normalizedRawPath || '/'
}

function getMethod(event) {
  return (event.httpMethod || event.method || event.requestContext?.http?.method || 'GET').toUpperCase()
}

function getQuery(event) {
  return event.queryStringParameters || event.queryParameters || event.queries || event.query || event.parameters || {}
}

function logRouteDebug(event, method, path) {
  try {
    console.log('route_debug', JSON.stringify({
      method,
      path,
      keys: Object.keys(event || {}),
      pathParameters: event.pathParameters || event.path_parameters || event.path_params || event.pathParams,
      parameters: event.parameters || event.params,
      query: getQuery(event),
      rawPath: event.rawPath,
      pathField: event.path,
      requestPath: event.requestPath,
      requestURI: event.requestURI || event.requestUri,
      requestUrl: event.requestUrl || event.url,
      requestContext: event.requestContext
    }))
  } catch (error) {
    console.error('route_debug_failed', error)
  }
}

function getHeader(event, name) {
  const headers = event.headers || {}
  return headers[name] || headers[name.toLowerCase()] || headers[name.toUpperCase()]
}

function verifyToken(token) {
  if (!token) return null
  const cleanToken = token.replace(/^Bearer\s+/i, '')
  const [payload, signature] = cleanToken.split('.')
  if (!payload || !signature) return null
  const secret = process.env.JWT_SECRET || 'dev-secret'
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url')
  if (signature !== expected) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (parsed.exp < Date.now()) return null
    return parsed
  } catch (error) {
    return null
  }
}

function getUserId(event, body = {}) {
  const tokenPayload = verifyToken(getHeader(event, 'authorization'))
  if (tokenPayload && tokenPayload.uid) return Number(tokenPayload.uid)
  if (body.userId) return Number(body.userId)
  return 0
}

function signToken(user) {
  const payload = Buffer.from(JSON.stringify({
    uid: user.id,
    openid: user.openid,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  })).toString('base64url')
  const secret = process.env.JWT_SECRET || 'dev-secret'
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

function ossUrl(key) {
  if (!key) return ''
  const baseUrl = process.env.OSS_PUBLIC_BASE_URL || ''
  return baseUrl ? `${baseUrl.replace(/\/$/, '')}/${key}` : key
}

function httpsGetJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let raw = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => {
        raw += chunk
      })
      res.on('end', () => {
        try {
          resolve(JSON.parse(raw))
        } catch (error) {
          reject(error)
        }
      })
    }).on('error', reject)
  })
}

async function exchangeWechatSession(code) {
  if (process.env.WECHAT_LOGIN_MOCK === 'true') {
    return {
      openid: `dev_${crypto.createHash('sha1').update(code).digest('hex').slice(0, 24)}`,
      unionid: null
    }
  }
  const appid = process.env.WECHAT_APPID
  const secret = process.env.WECHAT_SECRET
  if (!appid || !secret) {
    throw new Error('WECHAT_APPID and WECHAT_SECRET are required')
  }
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${encodeURIComponent(appid)}&secret=${encodeURIComponent(secret)}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`
  const session = await httpsGetJson(url)
  if (session.errcode) {
    throw new Error(`WeChat jscode2session failed: ${session.errcode} ${session.errmsg || ''}`)
  }
  if (!session.openid) {
    throw new Error('WeChat jscode2session returned empty openid')
  }
  return {
    openid: session.openid,
    unionid: session.unionid || null,
    sessionKey: session.session_key || null
  }
}

async function wechatLogin(event, traceId) {
  const body = parseBody(event)
  const query = getQuery(event)
  const parameters = event.parameters || event.params || {}
  const code = body.code || query.code || parameters.code || event.code
  if (!code) {
    if (process.env.DEBUG_ERRORS === 'true') {
      console.log('wechat_login_missing_code', JSON.stringify({
        body,
        query,
        parameters,
        keys: Object.keys(event || {})
      }))
    }
    return fail(traceId, 400, 'VALIDATION_ERROR', 'code is required')
  }

  let session
  try {
    session = await exchangeWechatSession(code)
  } catch (error) {
    console.error(error)
    const message = process.env.DEBUG_ERRORS === 'true'
      ? `微信登录失败: ${error.message || 'unknown error'}`
      : '微信登录失败'
    return fail(traceId, 502, 'WECHAT_LOGIN_FAILED', message)
  }
  const db = getPool()
  await db.execute(
    `INSERT INTO users(openid, unionid, nickname, avatar_url, city_code)
     VALUES(:openid, :unionid, :nickname, :avatarUrl, :cityCode)
     ON DUPLICATE KEY UPDATE
       unionid = COALESCE(VALUES(unionid), unionid),
       nickname = COALESCE(VALUES(nickname), nickname),
       avatar_url = COALESCE(VALUES(avatar_url), avatar_url),
       city_code = COALESCE(VALUES(city_code), city_code)`,
    {
      openid: session.openid,
      unionid: session.unionid,
      nickname: body.nickname || '食迹用户',
      avatarUrl: body.avatarUrl || null,
      cityCode: body.cityCode || 'hangzhou'
    }
  )
  const [rows] = await db.execute(
    `SELECT id, openid, unionid, nickname, avatar_url AS avatarUrl, city_code AS cityCode
       FROM users
      WHERE openid = :openid`,
    { openid: session.openid }
  )
  return ok(traceId, { token: signToken(rows[0]), user: rows[0], expiresIn: 7 * 24 * 60 * 60 })
}

async function createUploadToken(event, traceId) {
  const body = parseBody(event)
  const ext = String(body.ext || 'jpg').replace(/[^a-z0-9]/gi, '').toLowerCase()
  const objectKey = `checkins/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()
  const policy = Buffer.from(JSON.stringify({
    expiration: expiresAt,
    conditions: [
      ['content-length-range', 0, 10 * 1024 * 1024],
      ['eq', '$key', objectKey]
    ]
  })).toString('base64')
  const signature = crypto
    .createHmac('sha1', process.env.OSS_ACCESS_KEY_SECRET)
    .update(policy)
    .digest('base64')
  const bucket = process.env.OSS_BUCKET
  const region = process.env.OSS_REGION
  const endpoint = process.env.OSS_UPLOAD_ENDPOINT || `https://${bucket}.${region}.aliyuncs.com`
  return ok(traceId, {
    method: 'POST',
    uploadUrl: endpoint,
    objectKey,
    formData: {
      key: objectKey,
      policy,
      OSSAccessKeyId: process.env.OSS_ACCESS_KEY_ID,
      signature,
      success_action_status: '200'
    },
    expiresIn: 900
  })
}

async function listShops(event, traceId) {
  const query = getQuery(event)
  const cityCode = query.cityCode || 'hangzhou'
  const keyword = query.keyword ? `%${query.keyword}%` : null
  const pageSize = Math.min(Number(query.pageSize || 20), 50)
  const db = getPool()
  const [rows] = await db.execute(
    `SELECT s.id, s.name, s.city_code AS cityCode, s.address, s.lng, s.lat,
            s.cover_image_key AS coverImageKey,
            COALESCE(rs.avg_rating, 0) AS avgRating,
            COALESCE(rs.checkin_count, 0) AS checkinCount
       FROM shops s
       LEFT JOIN shop_rating_stats rs ON rs.shop_id = s.id
      WHERE s.city_code = :cityCode
        AND s.status = 'active'
        AND (:keyword IS NULL OR s.name LIKE :keyword OR s.address LIKE :keyword)
      ORDER BY rs.avg_rating DESC, rs.checkin_count DESC, s.created_at DESC
      LIMIT ${pageSize}`,
    { cityCode, keyword }
  )
  return ok(traceId, {
    shops: rows.map((row) => ({
      ...row,
      coverUrl: ossUrl(row.coverImageKey)
    }))
  })
}

async function createShop(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  if (!body.name || !body.address || !body.cityCode || body.lng == null || body.lat == null) {
    return fail(traceId, 400, 'VALIDATION_ERROR', '店铺名称、地址、城市和坐标必填')
  }
  const db = getPool()
  const [result] = await db.execute(
    `INSERT INTO shops(city_code, name, address, lng, lat, source, status, created_by)
     VALUES(:cityCode, :name, :address, :lng, :lat, 'user_created', 'pending', :userId)`,
    {
      cityCode: body.cityCode,
      name: body.name,
      address: body.address,
      lng: body.lng,
      lat: body.lat,
      userId
    }
  )
  return ok(traceId, {
    shop: {
      id: result.insertId,
      name: body.name,
      address: body.address,
      cityCode: body.cityCode,
      lng: body.lng,
      lat: body.lat
    }
  }, 201)
}

async function listTags(event, traceId) {
  const query = getQuery(event)
  const tagType = query.tagType || 'food'
  const db = getPool()
  const [rows] = await db.execute(
    `SELECT id, name, color
       FROM tags
      WHERE tag_type = :tagType
      ORDER BY id ASC
      LIMIT 50`,
    { tagType }
  )
  return ok(traceId, { tags: rows })
}

async function listShopFoods(event, traceId, shopId) {
  const db = getPool()
  const [rows] = await db.execute(
    `SELECT id, shop_id AS shopId, name, description
       FROM foods
      WHERE shop_id = :shopId AND status = 'active'
      ORDER BY created_at DESC
      LIMIT 50`,
    { shopId }
  )
  return ok(traceId, { foods: rows })
}

async function createShopFood(event, traceId, shopId) {
  const body = parseBody(event)
  if (!body.name) return fail(traceId, 400, 'VALIDATION_ERROR', '菜品名称必填')
  const db = getPool()
  const [result] = await db.execute(
    `INSERT INTO foods(shop_id, name, description, status)
     VALUES(:shopId, :name, :description, 'active')`,
    {
      shopId,
      name: body.name,
      description: body.description || null
    }
  )
  return ok(traceId, {
    food: {
      id: result.insertId,
      shopId,
      name: body.name,
      description: body.description || ''
    }
  }, 201)
}

async function getShopDetail(event, traceId, shopId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  const db = getPool()
  const [shops] = await db.execute(
    `SELECT s.id, s.name, s.city_code AS cityCode, s.address, s.district, s.lng, s.lat,
            s.cover_image_key AS coverImageKey, s.avg_price AS avgPrice, s.phone, s.opening_hours AS openingHours,
            COALESCE(rs.avg_rating, 0) AS avgRating,
            COALESCE(rs.rating_count, 0) AS ratingCount,
            COALESCE(rs.checkin_count, 0) AS checkinCount,
            COALESCE(rs.favorite_count, 0) AS favoriteCount,
            CASE WHEN f.id IS NULL THEN false ELSE true END AS isFavorited
       FROM shops s
       LEFT JOIN shop_rating_stats rs ON rs.shop_id = s.id
       LEFT JOIN favorites f ON f.shop_id = s.id AND f.user_id = :userId
      WHERE s.id = :shopId AND s.status = 'active'
      LIMIT 1`,
    { shopId, userId: userId || 0 }
  )
  if (shops.length === 0) return fail(traceId, 404, 'SHOP_NOT_FOUND', '店铺不存在或已下架')

  const [foods] = await db.execute(
    `SELECT f.id, f.name, COUNT(cf.checkin_id) AS count,
            LEAST(100, COUNT(cf.checkin_id) * 12) AS recommendScore
       FROM foods f
       LEFT JOIN checkin_foods cf ON cf.food_id = f.id
       LEFT JOIN checkins c ON c.id = cf.checkin_id AND c.audit_status = 'passed'
      WHERE f.shop_id = :shopId AND f.status = 'active'
      GROUP BY f.id, f.name
      ORDER BY count DESC, f.created_at DESC
      LIMIT 10`,
    { shopId }
  )

  const [tags] = await db.execute(
    `SELECT t.id, t.name, t.color, COUNT(ct.checkin_id) AS count
       FROM tags t
       LEFT JOIN shop_tags st ON st.tag_id = t.id AND st.shop_id = :shopId
       LEFT JOIN checkin_tags ct ON ct.tag_id = t.id
       LEFT JOIN checkins c ON c.id = ct.checkin_id AND c.shop_id = :shopId AND c.audit_status = 'passed'
      WHERE st.shop_id IS NOT NULL OR c.id IS NOT NULL
      GROUP BY t.id, t.name, t.color
      ORDER BY count DESC, t.id ASC
      LIMIT 12`,
    { shopId }
  )

  const [galleryRows] = await db.execute(
    `SELECT ci.thumb_oss_key AS thumbOssKey, ci.oss_key AS ossKey
       FROM checkin_images ci
       JOIN checkins c ON c.id = ci.checkin_id
      WHERE c.shop_id = :shopId AND c.audit_status = 'passed' AND ci.audit_status = 'passed'
      ORDER BY c.created_at DESC, ci.sort_order ASC
      LIMIT 9`,
    { shopId }
  )

  const [statisticsRows] = await db.execute(
    `SELECT
        COUNT(DISTINCT c.id) AS checkinCount,
        COUNT(DISTINCT l.id) AS likeCount,
        COUNT(DISTINCT cm.id) AS commentCount,
        COUNT(DISTINCT f.id) AS favoriteCount
       FROM shops s
       LEFT JOIN checkins c ON c.shop_id = s.id AND c.audit_status = 'passed'
       LEFT JOIN likes l ON l.checkin_id = c.id
       LEFT JOIN comments cm ON cm.shop_id = s.id AND cm.audit_status = 'passed'
       LEFT JOIN favorites f ON f.shop_id = s.id
      WHERE s.id = :shopId`,
    { shopId }
  )

  const shop = shops[0]
  const statistics = statisticsRows[0] || {}
  return ok(traceId, {
    shop: {
      ...shop,
      coverUrl: ossUrl(shop.coverImageKey),
      foods,
      tags,
      gallery: galleryRows.map((row) => ossUrl(row.thumbOssKey || row.ossKey)),
      statistics
    }
  })
}

async function listShopCheckins(event, traceId, shopId) {
  const query = getQuery(event)
  const sort = query.sort || 'latest'
  const pageSize = Math.min(Number(query.pageSize || 10), 30)
  const offset = Math.max(Number(query.cursor || 0), 0)
  const orderBy = sort === 'popular'
    ? 'likeCount DESC, c.created_at DESC'
    : sort === 'rating'
      ? 'c.rating_overall DESC, c.created_at DESC'
      : 'c.created_at DESC'
  const db = getPool()
  const [rows] = await db.execute(
    `SELECT c.id, c.user_id AS userId, u.nickname AS userName, u.avatar_url AS avatarUrl,
            c.rating_overall AS ratingOverall, c.note, c.created_at AS createdAt,
            COALESCE(img.thumb_oss_key, img.oss_key) AS imageKey,
            COUNT(DISTINCT l.id) AS likeCount,
            COUNT(DISTINCT cm.id) AS commentCount
       FROM checkins c
       JOIN users u ON u.id = c.user_id
       LEFT JOIN checkin_images img ON img.checkin_id = c.id AND img.sort_order = 0
       LEFT JOIN likes l ON l.checkin_id = c.id
       LEFT JOIN comments cm ON cm.checkin_id = c.id AND cm.audit_status = 'passed'
      WHERE c.shop_id = :shopId AND c.audit_status = 'passed'
      GROUP BY c.id, u.nickname, u.avatar_url, img.thumb_oss_key, img.oss_key
      ORDER BY ${orderBy}
      LIMIT ${pageSize + 1} OFFSET ${offset}`,
    { shopId }
  )
  const hasMore = rows.length > pageSize
  const items = rows.slice(0, pageSize).map((row) => ({
    ...row,
    imageUrl: ossUrl(row.imageKey)
  }))
  return ok(traceId, {
    items,
    nextCursor: hasMore ? String(offset + pageSize) : '',
    hasMore
  })
}

async function listShopRecommendations(event, traceId, shopId) {
  const db = getPool()
  const [baseRows] = await db.execute(
    `SELECT city_code AS cityCode FROM shops WHERE id = :shopId LIMIT 1`,
    { shopId }
  )
  if (baseRows.length === 0) return fail(traceId, 404, 'SHOP_NOT_FOUND', '店铺不存在')
  const [rows] = await db.execute(
    `SELECT s.id, s.name, s.address, s.cover_image_key AS coverImageKey,
            COALESCE(rs.avg_rating, 0) AS avgRating
       FROM shops s
       LEFT JOIN shop_rating_stats rs ON rs.shop_id = s.id
      WHERE s.city_code = :cityCode AND s.status = 'active' AND s.id <> :shopId
      ORDER BY rs.avg_rating DESC, rs.checkin_count DESC
      LIMIT 6`,
    { cityCode: baseRows[0].cityCode, shopId }
  )
  return ok(traceId, {
    shops: rows.map((row) => ({
      ...row,
      coverUrl: ossUrl(row.coverImageKey),
      distanceText: ''
    }))
  })
}

async function favoriteShop(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  if (!body.shopId) return fail(traceId, 400, 'VALIDATION_ERROR', 'shopId is required')
  const db = getPool()
  await db.execute(
    `INSERT IGNORE INTO favorites(user_id, shop_id) VALUES(:userId, :shopId)`,
    { userId, shopId: body.shopId }
  )
  return ok(traceId, { ok: true }, 201)
}

async function unfavoriteShop(event, traceId, shopId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const db = getPool()
  await db.execute(
    `DELETE FROM favorites WHERE user_id = :userId AND shop_id = :shopId`,
    { userId, shopId }
  )
  return ok(traceId, { ok: true })
}

async function createCheckin(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  if (!body.shopId) return fail(traceId, 400, 'VALIDATION_ERROR', 'shopId is required')
  if (!body.note || body.note.length < 10) return fail(traceId, 400, 'VALIDATION_ERROR', 'note must be at least 10 characters')
  if (!Array.isArray(body.images) || body.images.length === 0) return fail(traceId, 400, 'VALIDATION_ERROR', 'images is required')

  const auditStatus = process.env.AUTO_PASS_AUDIT === 'true' ? 'passed' : 'pending'
  const db = getPool()
  const conn = await db.getConnection()
  try {
    await conn.beginTransaction()
    const [result] = await conn.execute(
      `INSERT INTO checkins(
        user_id, shop_id, food_id, rating_overall, rating_taste, rating_environment, rating_service,
        note, city_code, address, lng, lat, visibility, audit_status
      )
      VALUES(
        :userId, :shopId, :foodId, :ratingOverall, :ratingTaste, :ratingEnvironment, :ratingService,
        :note, :cityCode, :address, :lng, :lat, :visibility, :auditStatus
      )`,
      {
        userId,
        shopId: body.shopId,
        foodId: Array.isArray(body.foodIds) && body.foodIds.length > 0 ? body.foodIds[0] : null,
        ratingOverall: body.ratingOverall,
        ratingTaste: body.ratingTaste || null,
        ratingEnvironment: body.ratingEnvironment || null,
        ratingService: body.ratingService || null,
        note: body.note,
        cityCode: body.cityCode || null,
        address: body.address || null,
        lng: body.lng || null,
        lat: body.lat || null,
        visibility: body.visibility || 'public',
        auditStatus
      }
    )
    const checkinId = result.insertId

    for (const image of body.images) {
      await conn.execute(
        `INSERT INTO checkin_images(checkin_id, oss_key, thumb_oss_key, sort_order, audit_status)
         VALUES(:checkinId, :ossKey, :thumbOssKey, :sortOrder, :auditStatus)`,
        {
          checkinId,
          ossKey: image.ossKey,
          thumbOssKey: image.thumbOssKey || null,
          sortOrder: image.sortOrder || 0,
          auditStatus
        }
      )
    }

    if (Array.isArray(body.foodIds)) {
      for (const foodId of body.foodIds) {
        await conn.execute(
          `INSERT IGNORE INTO checkin_foods(checkin_id, food_id) VALUES(:checkinId, :foodId)`,
          { checkinId, foodId }
        )
      }
    }

    if (Array.isArray(body.tagIds)) {
      for (const tagId of body.tagIds) {
        await conn.execute(
          `INSERT IGNORE INTO checkin_tags(checkin_id, tag_id) VALUES(:checkinId, :tagId)`,
          { checkinId, tagId }
        )
      }
    }

    await conn.commit()
    return ok(traceId, { id: checkinId, auditStatus }, 201)
  } catch (error) {
    await conn.rollback()
    console.error(error)
    return fail(traceId, 500, 'CHECKIN_CREATE_FAILED', '创建打卡失败')
  } finally {
    conn.release()
  }
}

async function bindCheckinImages(event, traceId, checkinId) {
  const body = parseBody(event)
  if (!Array.isArray(body.images) || body.images.length === 0) {
    return fail(traceId, 400, 'VALIDATION_ERROR', 'images is required')
  }
  const db = getPool()
  for (const image of body.images) {
    await db.execute(
      `INSERT INTO checkin_images(checkin_id, oss_key, thumb_oss_key, sort_order, audit_status)
       VALUES(:checkinId, :ossKey, :thumbOssKey, :sortOrder, 'pending')`,
      {
        checkinId,
        ossKey: image.ossKey,
        thumbOssKey: image.thumbOssKey || null,
        sortOrder: image.sortOrder || 0
      }
    )
  }
  return ok(traceId, { ok: true }, 201)
}

async function getCheckinDetail(event, traceId, checkinId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  const db = getPool()
  const [rows] = await db.execute(
    `SELECT c.id, c.rating_overall AS ratingOverall, c.rating_taste AS ratingTaste,
            c.rating_environment AS ratingEnvironment, c.rating_service AS ratingService,
            c.note, c.created_at AS createdAt,
            u.id AS authorId, u.nickname, u.avatar_url AS avatarUrl, u.city_code AS authorCityCode,
            s.id AS shopId, s.name AS shopName, s.address AS shopAddress, s.city_code AS shopCityCode,
            COALESCE(rs.avg_rating, 0) AS shopAvgRating,
            COUNT(DISTINCT l.id) AS likeCount,
            COUNT(DISTINCT cm.id) AS commentCount,
            CASE WHEN my_like.id IS NULL THEN false ELSE true END AS isLiked
       FROM checkins c
       JOIN users u ON u.id = c.user_id
       JOIN shops s ON s.id = c.shop_id
       LEFT JOIN shop_rating_stats rs ON rs.shop_id = s.id
       LEFT JOIN likes l ON l.checkin_id = c.id
       LEFT JOIN comments cm ON cm.checkin_id = c.id AND cm.audit_status = 'passed'
       LEFT JOIN likes my_like ON my_like.checkin_id = c.id AND my_like.user_id = :userId
      WHERE c.id = :checkinId AND c.audit_status = 'passed'
      GROUP BY c.id, u.id, s.id, rs.avg_rating, my_like.id
      LIMIT 1`,
    { checkinId, userId: userId || 0 }
  )
  if (rows.length === 0) return fail(traceId, 404, 'CHECKIN_NOT_FOUND', '打卡不存在或正在审核')
  const base = rows[0]

  const [images] = await db.execute(
    `SELECT COALESCE(thumb_oss_key, oss_key) AS imageKey
       FROM checkin_images
      WHERE checkin_id = :checkinId AND audit_status = 'passed'
      ORDER BY sort_order ASC`,
    { checkinId }
  )
  const [foods] = await db.execute(
    `SELECT f.id, f.name
       FROM checkin_foods cf
       JOIN foods f ON f.id = cf.food_id
      WHERE cf.checkin_id = :checkinId
      ORDER BY f.name ASC`,
    { checkinId }
  )
  const [tags] = await db.execute(
    `SELECT t.id, t.name, t.color
       FROM checkin_tags ct
       JOIN tags t ON t.id = ct.tag_id
      WHERE ct.checkin_id = :checkinId
      ORDER BY t.id ASC`,
    { checkinId }
  )

  return ok(traceId, {
    checkin: {
      id: base.id,
      author: {
        id: base.authorId,
        nickname: base.nickname,
        avatarUrl: base.avatarUrl,
        cityCode: base.authorCityCode
      },
      shop: {
        id: base.shopId,
        name: base.shopName,
        address: base.shopAddress,
        cityCode: base.shopCityCode,
        avgRating: base.shopAvgRating
      },
      foods,
      tags,
      images: images.map((row) => ossUrl(row.imageKey)),
      ratingOverall: base.ratingOverall,
      ratingTaste: base.ratingTaste,
      ratingEnvironment: base.ratingEnvironment,
      ratingService: base.ratingService,
      note: base.note,
      likeCount: base.likeCount,
      commentCount: base.commentCount,
      isLiked: base.isLiked === 1,
      createdAt: base.createdAt
    }
  })
}

async function listCheckinComments(event, traceId, checkinId) {
  const query = getQuery(event)
  const pageSize = Math.min(Number(query.pageSize || 20), 50)
  const offset = Math.max(Number(query.cursor || 0), 0)
  const db = getPool()
  const [rows] = await db.execute(
    `SELECT cm.id, cm.user_id AS userId, u.nickname AS userName, u.avatar_url AS avatarUrl,
            cm.content, cm.created_at AS createdAt
       FROM comments cm
       JOIN users u ON u.id = cm.user_id
      WHERE cm.checkin_id = :checkinId AND cm.audit_status = 'passed'
      ORDER BY cm.created_at DESC
      LIMIT ${pageSize + 1} OFFSET ${offset}`,
    { checkinId }
  )
  const hasMore = rows.length > pageSize
  return ok(traceId, {
    items: rows.slice(0, pageSize),
    nextCursor: hasMore ? String(offset + pageSize) : '',
    hasMore
  })
}

async function likeCheckin(event, traceId, checkinId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const db = getPool()
  await db.execute(
    `INSERT IGNORE INTO likes(user_id, checkin_id) VALUES(:userId, :checkinId)`,
    { userId, checkinId }
  )
  return ok(traceId, { ok: true }, 201)
}

async function unlikeCheckin(event, traceId, checkinId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const db = getPool()
  await db.execute(
    `DELETE FROM likes WHERE user_id = :userId AND checkin_id = :checkinId`,
    { userId, checkinId }
  )
  return ok(traceId, { ok: true })
}

async function listRelatedCheckins(event, traceId, checkinId) {
  const db = getPool()
  const [baseRows] = await db.execute(
    `SELECT shop_id AS shopId FROM checkins WHERE id = :checkinId LIMIT 1`,
    { checkinId }
  )
  if (baseRows.length === 0) return fail(traceId, 404, 'CHECKIN_NOT_FOUND', '打卡不存在')
  const [rows] = await db.execute(
    `SELECT c.id, c.rating_overall AS ratingOverall, c.note,
            COALESCE(img.thumb_oss_key, img.oss_key) AS imageKey,
            COUNT(l.id) AS likeCount
       FROM checkins c
       LEFT JOIN checkin_images img ON img.checkin_id = c.id AND img.sort_order = 0
       LEFT JOIN likes l ON l.checkin_id = c.id
      WHERE c.shop_id = :shopId AND c.id <> :checkinId AND c.audit_status = 'passed'
      GROUP BY c.id, img.thumb_oss_key, img.oss_key
      ORDER BY likeCount DESC, c.created_at DESC
      LIMIT 6`,
    { shopId: baseRows[0].shopId, checkinId }
  )
  return ok(traceId, {
    checkins: rows.map((row) => ({
      id: row.id,
      imageUrl: ossUrl(row.imageKey),
      ratingOverall: row.ratingOverall,
      note: row.note
    }))
  })
}

function distanceText(lat1, lng1, lat2, lng2) {
  if (!lat1 || !lng1 || !lat2 || !lng2) return ''
  const toRad = (value) => Number(value) * Math.PI / 180
  const earthRadius = 6371000
  const dLat = toRad(lat2) - toRad(lat1)
  const dLng = toRad(lng2) - toRad(lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const meters = Math.round(earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)}km` : `${meters}m`
}

async function queryExploreShops({ cityCode, lat, lng, limit = 5, offset = 0, mode = 'nearby', userId = 0 }) {
  const db = getPool()
  const orderBy = mode === 'trending'
    ? 'rs.trend_score DESC, rs.checkin_count DESC, s.created_at DESC'
    : mode === 'saving'
      ? 'rs.avg_rating DESC, rs.favorite_count DESC, rs.checkin_count DESC'
      : 'rs.avg_rating DESC, rs.checkin_count DESC, s.created_at DESC'
  const [rows] = await db.execute(
    `SELECT s.id, s.name, s.address, s.lng, s.lat, s.cover_image_key AS coverImageKey,
            COALESCE(rs.avg_rating, 0) AS avgRating,
            COALESCE(rs.trend_score, 0) AS trendingScore,
            COALESCE(rs.checkin_count, 0) AS checkinCount,
            COALESCE(rs.favorite_count, 0) AS favoriteCount,
            CASE WHEN f.id IS NULL THEN false ELSE true END AS isFavorited,
            (
              SELECT t.name
                FROM shop_tags st
                JOIN tags t ON t.id = st.tag_id
               WHERE st.shop_id = s.id
               LIMIT 1
            ) AS primaryTag
       FROM shops s
       LEFT JOIN shop_rating_stats rs ON rs.shop_id = s.id
       LEFT JOIN favorites f ON f.shop_id = s.id AND f.user_id = :userId
      WHERE s.city_code = :cityCode AND s.status = 'active'
      ORDER BY ${orderBy}
      LIMIT ${limit} OFFSET ${offset}`,
    { cityCode, userId }
  )
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    address: row.address,
    distanceText: distanceText(lat, lng, row.lat, row.lng),
    avgRating: Number(row.avgRating),
    primaryTag: row.primaryTag || '美食',
    coverUrl: ossUrl(row.coverImageKey),
    trendingScore: Number(row.trendingScore),
    reason: mode === 'saving'
      ? `评分 ${Number(row.avgRating).toFixed(1)} · ${row.favoriteCount} 人收藏`
      : `累计 ${row.checkinCount} 次打卡`,
    isFavorited: row.isFavorited === 1
  }))
}

async function queryExploreRankings(cityCode) {
  const db = getPool()
  const [rows] = await db.execute(
    `SELECT cr.id, cr.ranking_type AS type, cr.shop_id AS topShopId, cr.reason,
            s.name AS shopName
       FROM city_rankings cr
       JOIN shops s ON s.id = cr.shop_id
      WHERE cr.city_code = :cityCode AND cr.rank_no = 1
      ORDER BY cr.refreshed_at DESC
      LIMIT 6`,
    { cityCode }
  )
  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.type === 'weekly' ? '本周热门' : row.type === 'hidden' ? '隐藏宝藏店' : row.type,
    subtitle: row.reason || `Top 1 · ${row.shopName}`,
    topShopId: row.topShopId
  }))
}

async function queryExploreCheckins({ cityCode, lat, lng, cursor = '', pageSize = 10 }) {
  const db = getPool()
  const offset = Math.max(Number(cursor || 0), 0)
  const limit = Math.min(Number(pageSize || 10), 30)
  const [rows] = await db.execute(
    `SELECT c.id, c.shop_id AS shopId, s.name AS shopName, s.address AS location,
            s.lat, s.lng, c.rating_overall AS ratingOverall, c.note, c.created_at AS createdAt,
            u.nickname AS userName, u.avatar_url AS avatarUrl,
            COALESCE(img.thumb_oss_key, img.oss_key) AS imageKey,
            GROUP_CONCAT(DISTINCT t.name ORDER BY t.id SEPARATOR ',') AS tagNames
       FROM checkins c
       JOIN shops s ON s.id = c.shop_id
       JOIN users u ON u.id = c.user_id
       LEFT JOIN checkin_images img ON img.checkin_id = c.id AND img.sort_order = 0 AND img.audit_status = 'passed'
       LEFT JOIN checkin_tags ct ON ct.checkin_id = c.id
       LEFT JOIN tags t ON t.id = ct.tag_id
      WHERE c.audit_status = 'passed' AND s.city_code = :cityCode
      GROUP BY c.id, s.name, s.address, s.lat, s.lng, u.nickname, u.avatar_url, img.thumb_oss_key, img.oss_key
      ORDER BY c.created_at DESC
      LIMIT ${limit + 1} OFFSET ${offset}`,
    { cityCode }
  )
  const hasMore = rows.length > limit
  const items = rows.slice(0, limit).map((row) => ({
    id: row.id,
    shopId: row.shopId,
    shopName: row.shopName,
    userName: row.userName,
    avatarUrl: row.avatarUrl,
    location: row.location,
    distanceText: distanceText(lat, lng, row.lat, row.lng),
    ratingOverall: Number(row.ratingOverall),
    category: '',
    imageUrl: ossUrl(row.imageKey),
    note: row.note,
    tags: row.tagNames ? String(row.tagNames).split(',') : []
  }))
  return {
    checkins: items,
    nextCursor: hasMore ? String(offset + limit) : '',
    hasMore
  }
}

async function exploreHome(event, traceId) {
  const query = getQuery(event)
  const body = parseBody(event)
  const userId = getUserId(event, body)
  const cityCode = query.cityCode || 'hangzhou'
  const lat = Number(query.lat || 0)
  const lng = Number(query.lng || 0)
  const pageSize = Number(query.pageSize || 10)
  const latest = await queryExploreCheckins({ cityCode, lat, lng, cursor: query.cursor || '', pageSize })
  const nearby = await queryExploreShops({ cityCode, lat, lng, limit: 5, mode: 'nearby', userId })
  const trending = await queryExploreShops({ cityCode, lat, lng, limit: 3, mode: 'trending', userId })
  const rankings = await queryExploreRankings(cityCode)
  const friendsRecentPage = await queryExploreCheckins({ cityCode, lat, lng, cursor: '', pageSize: 3 })
  const worthSaving = await queryExploreShops({ cityCode, lat, lng, limit: 5, mode: 'saving', userId })
  return ok(traceId, {
    nearby,
    trending,
    rankings,
    friendsRecent: friendsRecentPage.checkins,
    worthSaving,
    latestCheckins: latest.checkins,
    nextCursor: latest.nextCursor,
    hasMore: latest.hasMore
  })
}

async function exploreTrending(event, traceId) {
  const query = getQuery(event)
  const shops = await queryExploreShops({
    cityCode: query.cityCode || 'hangzhou',
    lat: Number(query.lat || 0),
    lng: Number(query.lng || 0),
    limit: Number(query.pageSize || 3),
    offset: Number(query.offset || 0),
    mode: 'trending'
  })
  return ok(traceId, { shops, refreshedAt: new Date().toISOString() })
}

async function exploreLatestCheckins(event, traceId) {
  const query = getQuery(event)
  const page = await queryExploreCheckins({
    cityCode: query.cityCode || 'hangzhou',
    lat: Number(query.lat || 0),
    lng: Number(query.lng || 0),
    cursor: query.cursor || '',
    pageSize: Number(query.pageSize || 10)
  })
  return ok(traceId, page)
}

async function searchSuggest(event, traceId) {
  const query = getQuery(event)
  const keyword = query.keyword ? `%${query.keyword}%` : ''
  const cityCode = query.cityCode || 'hangzhou'
  if (!keyword) return ok(traceId, { suggestions: [] })
  const db = getPool()
  const [shops] = await db.execute(
    `SELECT id, name, address FROM shops
      WHERE city_code = :cityCode AND status = 'active' AND (name LIKE :keyword OR address LIKE :keyword)
      ORDER BY created_at DESC
      LIMIT 5`,
    { cityCode, keyword }
  )
  const [tags] = await db.execute(
    `SELECT id, name FROM tags
      WHERE name LIKE :keyword
      ORDER BY id ASC
      LIMIT 3`,
    { keyword }
  )
  const suggestions = shops.map((shop) => ({
    id: `shop_${shop.id}`,
    type: 'shop',
    title: shop.name,
    subtitle: shop.address,
    targetId: shop.id,
    cityCode
  })).concat(tags.map((tag) => ({
    id: `tag_${tag.id}`,
    type: 'tag',
    title: tag.name,
    subtitle: '标签',
    targetId: tag.id,
    cityCode
  })))
  return ok(traceId, { suggestions })
}

async function mapShops(event, traceId) {
  const query = getQuery(event)
  const body = parseBody(event)
  const userId = getUserId(event, body)
  const cityCode = query.cityCode || 'hangzhou'
  const lat = Number(query.lat || 0)
  const lng = Number(query.lng || 0)
  const filter = query.filter || 'nearby'
  const db = getPool()
  const whereExtra = filter === 'favorite'
    ? 'AND fav.id IS NOT NULL'
    : filter === 'visited'
      ? 'AND visited.id IS NOT NULL'
      : ''
  const [rows] = await db.execute(
    `SELECT s.id, s.name, s.address, s.lng, s.lat,
            COALESCE(rs.avg_rating, 0) AS avgRating,
            COALESCE(rs.checkin_count, 0) AS checkinCount,
            COALESCE(rs.trend_score, 0) AS trendScore,
            CASE WHEN fav.id IS NULL THEN false ELSE true END AS isFavorited,
            CASE WHEN visited.id IS NULL THEN false ELSE true END AS hasVisited,
            (
              SELECT t.name
                FROM shop_tags st
                JOIN tags t ON t.id = st.tag_id
               WHERE st.shop_id = s.id
               LIMIT 1
            ) AS primaryTag
       FROM shops s
       LEFT JOIN shop_rating_stats rs ON rs.shop_id = s.id
       LEFT JOIN favorites fav ON fav.shop_id = s.id AND fav.user_id = :userId
       LEFT JOIN checkins visited ON visited.shop_id = s.id AND visited.user_id = :userId AND visited.audit_status = 'passed'
      WHERE s.city_code = :cityCode AND s.status = 'active' ${whereExtra}
      GROUP BY s.id, rs.avg_rating, rs.checkin_count, rs.trend_score, fav.id, visited.id
      ORDER BY rs.trend_score DESC, rs.avg_rating DESC
      LIMIT 80`,
    { cityCode, userId: userId || 0 }
  )
  return ok(traceId, {
    shops: rows.map((row) => ({
      id: row.id,
      name: row.name,
      address: row.address,
      lng: Number(row.lng),
      lat: Number(row.lat),
      markerType: row.trendScore > 80 ? 'hot' : row.isFavorited === 1 ? 'favorite' : row.hasVisited === 1 ? 'visited' : 'nearby',
      distanceText: distanceText(lat, lng, row.lat, row.lng),
      avgRating: Number(row.avgRating),
      checkinCount: Number(row.checkinCount),
      isFavorited: row.isFavorited === 1,
      hasVisited: row.hasVisited === 1,
      primaryTag: row.primaryTag || '美食'
    }))
  })
}

function buildLevel(statistics) {
  const exp = Number(statistics.checkinCount) * 10 + Number(statistics.likeCount) * 2 + Number(statistics.commentCount) * 3
  const levels = [
    { level: 1, title: 'Lv1 新手吃货', min: 0, next: 80 },
    { level: 2, title: 'Lv2 探店达人', min: 80, next: 220 },
    { level: 3, title: 'Lv3 美食猎人', min: 220, next: 520 },
    { level: 4, title: 'Lv4 城市探索家', min: 520, next: 1000 },
    { level: 5, title: 'Lv5 食神', min: 1000, next: 1000 }
  ]
  const current = levels.slice().reverse().find((item) => exp >= item.min) || levels[0]
  const progress = current.level === 5 ? 100 : Math.min(100, Math.round(((exp - current.min) / (current.next - current.min)) * 100))
  return {
    level: current.level,
    title: current.title,
    exp,
    currentLevelExp: current.min,
    nextLevelExp: current.next,
    progress,
    nextHint: current.level === 5 ? '你已经是食迹最高等级。' : `距离下一等级还差 ${current.next - exp} 经验。`
  }
}

function buildAchievements(statistics) {
  return [
    { id: 'first_checkin', title: '第一口记忆', description: '完成第一次美食打卡', unlocked: Number(statistics.checkinCount) >= 1 },
    { id: 'city_collector', title: '城市探索家', description: '点亮 3 个城市', unlocked: Number(statistics.cityCount) >= 3 },
    { id: 'popular_note', title: '被看见的味道', description: '累计获得 20 个赞', unlocked: Number(statistics.likeCount) >= 20 }
  ]
}

async function queryProfileCheckins(userId, cursor = '', pageSize = 10) {
  const db = getPool()
  const offset = Math.max(Number(cursor || 0), 0)
  const limit = Math.min(Number(pageSize || 10), 30)
  const [rows] = await db.execute(
    `SELECT c.id, c.shop_id AS shopId, s.name AS shopName,
            COALESCE(img.thumb_oss_key, img.oss_key) AS imageKey,
            c.rating_overall AS ratingOverall, c.note, c.created_at AS createdAt,
            COUNT(DISTINCT l.id) AS likeCount,
            COUNT(DISTINCT cm.id) AS commentCount
       FROM checkins c
       JOIN shops s ON s.id = c.shop_id
       LEFT JOIN checkin_images img ON img.checkin_id = c.id AND img.sort_order = 0
       LEFT JOIN likes l ON l.checkin_id = c.id
       LEFT JOIN comments cm ON cm.checkin_id = c.id AND cm.audit_status = 'passed'
      WHERE c.user_id = :userId AND c.audit_status = 'passed'
      GROUP BY c.id, s.name, img.thumb_oss_key, img.oss_key
      ORDER BY c.created_at DESC
      LIMIT ${limit + 1} OFFSET ${offset}`,
    { userId }
  )
  const hasMore = rows.length > limit
  return {
    items: rows.slice(0, limit).map((row) => ({ ...row, imageUrl: ossUrl(row.imageKey) })),
    nextCursor: hasMore ? String(offset + limit) : '',
    hasMore
  }
}

async function queryProfileFavorites(userId, cursor = '', pageSize = 10) {
  const db = getPool()
  const offset = Math.max(Number(cursor || 0), 0)
  const limit = Math.min(Number(pageSize || 10), 30)
  const [rows] = await db.execute(
    `SELECT s.id, s.name, s.address, s.cover_image_key AS coverImageKey,
            COALESCE(rs.avg_rating, 0) AS avgRating,
            f.created_at AS createdAt
       FROM favorites f
       JOIN shops s ON s.id = f.shop_id
       LEFT JOIN shop_rating_stats rs ON rs.shop_id = s.id
      WHERE f.user_id = :userId AND s.status = 'active'
      ORDER BY f.created_at DESC
      LIMIT ${limit + 1} OFFSET ${offset}`,
    { userId }
  )
  const hasMore = rows.length > limit
  return {
    items: rows.slice(0, limit).map((row) => ({ ...row, coverUrl: ossUrl(row.coverImageKey) })),
    nextCursor: hasMore ? String(offset + limit) : '',
    hasMore
  }
}

async function profileMe(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const db = getPool()
  const [users] = await db.execute(
    `SELECT id, nickname, avatar_url AS avatarUrl, bio, city_code AS cityCode, created_at AS createdAt
       FROM users
      WHERE id = :userId AND status = 'active'
      LIMIT 1`,
    { userId }
  )
  if (users.length === 0) return fail(traceId, 404, 'USER_NOT_FOUND', '用户不存在')
  const [statsRows] = await db.execute(
    `SELECT
        COUNT(DISTINCT c.id) AS checkinCount,
        COUNT(DISTINCT l.id) AS likeCount,
        COUNT(DISTINCT cm.id) AS commentCount,
        COUNT(DISTINCT f.id) AS favoriteCount,
        COUNT(DISTINCT c.shop_id) AS shopCount,
        COUNT(DISTINCT c.city_code) AS cityCount
       FROM users u
       LEFT JOIN checkins c ON c.user_id = u.id AND c.audit_status = 'passed'
       LEFT JOIN likes l ON l.checkin_id = c.id
       LEFT JOIN comments cm ON cm.checkin_id = c.id AND cm.audit_status = 'passed'
       LEFT JOIN favorites f ON f.user_id = u.id
      WHERE u.id = :userId`,
    { userId }
  )
  const statistics = statsRows[0]
  const checkinPage = await queryProfileCheckins(userId, '', 5)
  const favoritePage = await queryProfileFavorites(userId, '', 5)
  return ok(traceId, {
    user: {
      ...users[0],
      bio: users[0].bio || 'Collecting food memories across cities.',
      avatarUrl: users[0].avatarUrl || ''
    },
    statistics,
    level: buildLevel(statistics),
    achievements: buildAchievements(statistics),
    recentCheckins: checkinPage.items,
    favorites: favoritePage.items
  })
}

async function updateProfileMe(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const db = getPool()
  await db.execute(
    `UPDATE users
        SET nickname = COALESCE(:nickname, nickname),
            avatar_url = COALESCE(:avatarUrl, avatar_url),
            bio = COALESCE(:bio, bio),
            city_code = COALESCE(:cityCode, city_code)
      WHERE id = :userId`,
    {
      userId,
      nickname: body.nickname || null,
      avatarUrl: body.avatarUrl || null,
      bio: body.bio || null,
      cityCode: body.cityCode || null
    }
  )
  return ok(traceId, { ok: true })
}

async function profileCheckins(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const query = getQuery(event)
  return ok(traceId, await queryProfileCheckins(userId, query.cursor || '', Number(query.pageSize || 10)))
}

async function profileFavorites(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const query = getQuery(event)
  return ok(traceId, await queryProfileFavorites(userId, query.cursor || '', Number(query.pageSize || 10)))
}

function cityName(cityCode) {
  const names = {
    hangzhou: '杭州',
    shanghai: '上海',
    tokyo: '东京',
    osaka: '大阪',
    kyoto: '京都'
  }
  return names[cityCode] || cityCode || '未知城市'
}

function monthText(dateValue) {
  const date = new Date(dateValue)
  return `${date.getMonth() + 1}月`
}

async function queryJourneyTimeline(userId, cityCode = 'all', cursor = '', pageSize = 20) {
  const db = getPool()
  const offset = Math.max(Number(cursor || 0), 0)
  const limit = Math.min(Number(pageSize || 20), 50)
  const cityFilter = cityCode && cityCode !== 'all' ? 'AND c.city_code = :cityCode' : ''
  const [rows] = await db.execute(
    `SELECT c.id, c.city_code AS cityCode, c.shop_id AS shopId, s.name AS shopName,
            c.note, c.rating_overall AS ratingOverall, c.created_at AS createdAt,
            COALESCE(img.thumb_oss_key, img.oss_key) AS imageKey
       FROM checkins c
       JOIN shops s ON s.id = c.shop_id
       LEFT JOIN checkin_images img ON img.checkin_id = c.id AND img.sort_order = 0
      WHERE c.user_id = :userId AND c.audit_status = 'passed' ${cityFilter}
      ORDER BY c.created_at DESC
      LIMIT ${limit + 1} OFFSET ${offset}`,
    { userId, cityCode }
  )
  const hasMore = rows.length > limit
  return {
    items: rows.slice(0, limit).map((row) => ({
      id: row.id,
      month: monthText(row.createdAt),
      cityCode: row.cityCode,
      cityName: cityName(row.cityCode),
      shopId: row.shopId,
      shopName: row.shopName,
      note: row.note,
      imageUrl: ossUrl(row.imageKey),
      ratingOverall: Number(row.ratingOverall),
      createdAt: row.createdAt
    })),
    nextCursor: hasMore ? String(offset + limit) : '',
    hasMore
  }
}

async function journeySummary(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const db = getPool()
  const [summaryRows] = await db.execute(
    `SELECT
        COUNT(DISTINCT c.id) AS checkinCount,
        COUNT(DISTINCT c.shop_id) AS shopCount,
        COUNT(DISTINCT c.city_code) AS cityCount,
        COUNT(DISTINCT img.id) AS imageCount,
        COUNT(DISTINCT l.id) AS likeCount
       FROM checkins c
       LEFT JOIN checkin_images img ON img.checkin_id = c.id
       LEFT JOIN likes l ON l.checkin_id = c.id
      WHERE c.user_id = :userId AND c.audit_status = 'passed'`,
    { userId }
  )
  const [cityRows] = await db.execute(
    `SELECT c.city_code AS cityCode,
            COUNT(DISTINCT c.id) AS checkinCount,
            COUNT(DISTINCT c.shop_id) AS shopCount,
            MAX(c.created_at) AS lastCheckinAt
       FROM checkins c
      WHERE c.user_id = :userId AND c.audit_status = 'passed'
      GROUP BY c.city_code
      ORDER BY checkinCount DESC`,
    { userId }
  )
  const summary = {
    ...summaryRows[0],
    currentYear: new Date().getFullYear()
  }
  const timeline = await queryJourneyTimeline(userId, 'all', '', 20)
  return ok(traceId, {
    summary,
    cities: cityRows.map((row) => ({ ...row, cityName: cityName(row.cityCode) })),
    timeline: timeline.items,
    achievements: buildAchievements({
      checkinCount: summary.checkinCount,
      likeCount: summary.likeCount,
      commentCount: 0,
      cityCount: summary.cityCount
    })
  })
}

async function journeyTimeline(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const query = getQuery(event)
  return ok(traceId, await queryJourneyTimeline(userId, query.cityCode || 'all', query.cursor || '', Number(query.pageSize || 20)))
}

async function createComment(event, traceId) {
  const body = parseBody(event)
  const userId = getUserId(event, body)
  if (!userId) return fail(traceId, 401, 'UNAUTHORIZED', '请先登录')
  const auditStatus = process.env.AUTO_PASS_AUDIT === 'true' ? 'passed' : 'pending'
  const db = getPool()
  const [result] = await db.execute(
    `INSERT INTO comments(user_id, shop_id, checkin_id, rating, content, audit_status)
     VALUES(:userId, :shopId, :checkinId, :rating, :content, :auditStatus)`,
    {
      userId,
      shopId: body.shopId,
      checkinId: body.checkinId || null,
      rating: body.rating || null,
      content: body.content,
      auditStatus
    }
  )
  return ok(traceId, { id: result.insertId, auditStatus }, 201)
}

exports.handler = async (rawEvent) => {
  const event = normalizeEvent(rawEvent)
  const traceId = makeTraceId(event)
  const method = getMethod(event)
  const path = getPath(event)

  try {
    if (method === 'POST' && path === '/auth/wechat-login') return await wechatLogin(event, traceId)
    if (method === 'POST' && path === '/oss/upload-token') return await createUploadToken(event, traceId)
    if (method === 'GET' && path === '/shops') return await listShops(event, traceId)
    if (method === 'POST' && path === '/shops') return await createShop(event, traceId)
    if (method === 'GET' && path === '/tags') return await listTags(event, traceId)
    if (method === 'GET' && path === '/explore/home') return await exploreHome(event, traceId)
    if (method === 'GET' && path === '/explore/trending') return await exploreTrending(event, traceId)
    if (method === 'GET' && path === '/explore/checkins/latest') return await exploreLatestCheckins(event, traceId)
    if (method === 'GET' && path === '/search/suggest') return await searchSuggest(event, traceId)
    if (method === 'GET' && path === '/map/shops') return await mapShops(event, traceId)
    if (method === 'GET' && path === '/profile/me') return await profileMe(event, traceId)
    if (method === 'PUT' && path === '/profile/me') return await updateProfileMe(event, traceId)
    if (method === 'GET' && path === '/profile/me/checkins') return await profileCheckins(event, traceId)
    if (method === 'GET' && path === '/profile/me/favorites') return await profileFavorites(event, traceId)
    if (method === 'GET' && path === '/journey/summary') return await journeySummary(event, traceId)
    if (method === 'GET' && path === '/journey/timeline') return await journeyTimeline(event, traceId)
    if (method === 'POST' && path === '/checkins') return await createCheckin(event, traceId)
    if (method === 'POST' && path === '/comments') return await createComment(event, traceId)
    if (method === 'POST' && path === '/favorites') return await favoriteShop(event, traceId)

    const shopFoodsMatch = path.match(/^\/shops\/(\d+)\/foods$/)
    if (shopFoodsMatch && method === 'GET') return await listShopFoods(event, traceId, Number(shopFoodsMatch[1]))
    if (shopFoodsMatch && method === 'POST') return await createShopFood(event, traceId, Number(shopFoodsMatch[1]))

    const shopDetailMatch = path.match(/^\/shops\/(\d+)$/)
    if (shopDetailMatch && method === 'GET') return await getShopDetail(event, traceId, Number(shopDetailMatch[1]))

    const shopCheckinsMatch = path.match(/^\/shops\/(\d+)\/checkins$/)
    if (shopCheckinsMatch && method === 'GET') return await listShopCheckins(event, traceId, Number(shopCheckinsMatch[1]))

    const shopRecommendationsMatch = path.match(/^\/shops\/(\d+)\/recommendations$/)
    if (shopRecommendationsMatch && method === 'GET') return await listShopRecommendations(event, traceId, Number(shopRecommendationsMatch[1]))

    const favoriteMatch = path.match(/^\/favorites\/(\d+)$/)
    if (favoriteMatch && method === 'DELETE') return await unfavoriteShop(event, traceId, Number(favoriteMatch[1]))

    const checkinImagesMatch = path.match(/^\/checkins\/(\d+)\/images$/)
    if (checkinImagesMatch && method === 'POST') return await bindCheckinImages(event, traceId, Number(checkinImagesMatch[1]))

    const checkinDetailMatch = path.match(/^\/checkins\/(\d+)$/)
    if (checkinDetailMatch && method === 'GET') return await getCheckinDetail(event, traceId, Number(checkinDetailMatch[1]))

    const checkinCommentsMatch = path.match(/^\/checkins\/(\d+)\/comments$/)
    if (checkinCommentsMatch && method === 'GET') return await listCheckinComments(event, traceId, Number(checkinCommentsMatch[1]))

    const checkinLikeMatch = path.match(/^\/checkins\/(\d+)\/like$/)
    if (checkinLikeMatch && method === 'POST') return await likeCheckin(event, traceId, Number(checkinLikeMatch[1]))
    if (checkinLikeMatch && method === 'DELETE') return await unlikeCheckin(event, traceId, Number(checkinLikeMatch[1]))

    const checkinRecommendationsMatch = path.match(/^\/checkins\/(\d+)\/recommendations$/)
    if (checkinRecommendationsMatch && method === 'GET') return await listRelatedCheckins(event, traceId, Number(checkinRecommendationsMatch[1]))

    logRouteDebug(event, method, path)
    return fail(traceId, 404, 'ROUTE_NOT_FOUND', `${method} ${path} not found`)
  } catch (error) {
    console.error(error)
    return failFromError(traceId, error)
  }
}

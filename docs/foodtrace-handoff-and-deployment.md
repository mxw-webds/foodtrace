# FoodTrace 2.0 交接与部署配置文档

更新时间：2026-06-07

项目路径：`D:\桌面\食迹`

当前本地 Git 提交：`f488f24 Initial FoodTrace app implementation`

## 1. 项目现状

FoodTrace 2.0 当前是一个 uni-app x / Vue 小程序项目，目标端优先为微信小程序。

当前架构方向：

- 前端：uni-app x / Vue / Pinia
- 小程序：微信小程序
- 后端：阿里云 API Gateway + Function Compute FC
- 数据库：阿里云 RDS MySQL
- 图片存储：阿里云 OSS
- 日志：阿里云 SLS
- 地图：微信原生 map 组件 + 腾讯位置服务

核心配置文件：

- `config/runtime.ts`
- `config/api.ts`
- `manifest.json`
- `pages.json`
- `uniCloud-aliyun/cloudfunctions/foodprint-api/index.js`
- `uniCloud-aliyun/database/schema.mysql.sql`
- `uniCloud-aliyun/database/seed.mysql.sql`

## 2. 已完成的功能

### 2.1 前端页面

已完成页面：

- Explore 首页：`pages/index/index.uvue`
- Map 地图页：`pages/map/map.uvue`
- Check-In 打卡页：`pages/checkin/checkin.uvue`
- Shop Detail 店铺详情页：`pages/shop-detail/shop-detail.uvue`
- Checkin Detail 打卡详情页：`pages/checkin-detail/checkin-detail.uvue`
- Journey 足迹页：`pages/journey/journey.uvue`
- Profile 我的页：`pages/profile/profile.uvue`
- Profile Settings 设置页：`pages/profile-settings/profile-settings.uvue`

Tab 页：

- 探索
- 地图
- 打卡
- 足迹
- 我的

非 Tab 页面：

- 店铺详情
- 打卡详情
- 设置页

### 2.2 Explore 首页

已完成：

- 附近值得吃
- 最近热门
- 城市榜单入口
- 同城食友最近去了哪里
- 值得收藏
- 最新打卡
- 搜索入口
- 搜索联想
- 热门搜索
- 下拉刷新
- 加载更多
- 城市切换

城市选择已替换为国内一线 + 新一线城市：

一线城市：

- 上海
- 北京
- 深圳
- 广州

新一线城市：

- 成都
- 杭州
- 重庆
- 武汉
- 苏州
- 西安
- 南京
- 长沙
- 郑州
- 天津
- 合肥
- 青岛
- 东莞
- 宁波
- 佛山

城市配置在：

`config/runtime.ts`

### 2.3 登录逻辑

已完成：

- App 启动时自动微信登录
- 本地 token 存储
- 请求拦截器自动带 `Authorization`
- Profile 顶部手动微信登录入口
- 未登录空态

关键文件：

- `App.uvue`
- `services/authService.ts`
- `api/auth.ts`
- `stores/authStore.ts`
- `pages/profile/profile.uvue`
- `uniCloud-aliyun/cloudfunctions/foodprint-api/index.js`

登录流程：

1. App 启动执行 `ensureLogin()`
2. 判断本地是否存在 `foodtrace_auth_token`
3. 没有 token 时调用 `uni.login({ provider: 'weixin' })`
4. 前端拿到微信 code
5. 请求 `/auth/wechat-login`
6. FC 调微信 `jscode2session`
7. FC 写入或更新 `users` 表
8. FC 返回自签 token
9. 前端保存 token 和 user

手动登录入口：

- 进入 Profile / 我的页
- 顶部会显示“未登录 + 微信登录”
- 点击后重新执行微信登录流程

### 2.4 地图逻辑

已完成：

- 使用微信原生 `<map>` 组件
- `uni.getLocation` 获取当前位置
- 定位失败时回退默认城市杭州
- 地图 marker 展示店铺
- 点击 marker 聚焦店铺
- 店铺列表联动
- 筛选：附近、想去、已去、路线、热力图

关键文件：

- `pages/map/map.uvue`
- `api/map.ts`
- `services/mapService.ts`
- `stores/mapStore.ts`
- `types/map.ts`
- `config/runtime.ts`

微信定位权限已配置：

`manifest.json`

```json
"permission": {
  "scope.userLocation": {
    "desc": "用于展示附近值得去的美食、计算店铺距离和打开地图导航"
  }
},
"requiredPrivateInfos": [
  "getLocation"
]
```

### 2.5 打卡逻辑

已完成：

- 拍照 / 相册选择图片
- 获取 OSS 上传凭证
- OSS 表单上传图片
- 选择店铺
- 选择标签
- 三项评分：Taste / Env / Service
- 自动计算综合评分
- 草稿保存
- 草稿恢复
- 发布打卡

关键文件：

- `pages/checkin/checkin.uvue`
- `api/checkin.ts`
- `services/checkinService.ts`
- `stores/checkinStore.ts`
- `types/checkin.ts`

### 2.6 店铺详情

已完成：

- 店铺基础信息
- 评分、打卡数、收藏数
- 推荐菜品
- 店铺标签
- 最近打卡
- 排序切换：最新 / 热门 / 高分
- 加载更多
- 附近相关推荐
- 收藏 / 取消收藏
- 打开地图导航

关键文件：

- `pages/shop-detail/shop-detail.uvue`
- `api/shop.ts`
- `services/shopService.ts`
- `stores/shopStore.ts`
- `types/shop.ts`

### 2.7 打卡详情

已完成：

- 打卡内容详情
- 图片预览
- 点赞 / 取消点赞
- 评论列表
- 发表评论
- 同店更多打卡

关键文件：

- `pages/checkin-detail/checkin-detail.uvue`
- `api/checkinDetail.ts`
- `services/checkinDetailService.ts`
- `stores/checkinDetailStore.ts`
- `types/checkinDetail.ts`

### 2.8 Profile 我的页

已完成：

- 登录入口
- 用户资料展示
- 成长等级
- 统计数据
- 成就
- 我的打卡
- 我的收藏
- 设置入口

关键文件：

- `pages/profile/profile.uvue`
- `pages/profile-settings/profile-settings.uvue`
- `api/profile.ts`
- `services/profileService.ts`
- `stores/profileStore.ts`
- `types/profile.ts`

设置页已完成：

- 个人资料编辑
- 通知设置
- 隐私设置
- 缓存管理
- 关于 FoodTrace

### 2.9 Journey 足迹页

已完成：

- 年度足迹汇总
- 城市维度筛选
- 时间线
- 成就
- 年度报告入口占位

关键文件：

- `pages/journey/journey.uvue`
- `api/journey.ts`
- `services/journeyService.ts`
- `stores/journeyStore.ts`
- `types/journey.ts`

### 2.10 后端 FC 接口

FC 主文件：

`uniCloud-aliyun/cloudfunctions/foodprint-api/index.js`

已实现接口：

- `POST /auth/wechat-login`
- `POST /oss/upload-token`
- `GET /shops`
- `POST /shops`
- `GET /shops/:id`
- `GET /shops/:id/foods`
- `POST /shops/:id/foods`
- `GET /shops/:id/checkins`
- `GET /shops/:id/recommendations`
- `GET /tags`
- `POST /checkins`
- `POST /checkins/:id/images`
- `GET /checkins/:id`
- `GET /checkins/:id/comments`
- `POST /checkins/:id/like`
- `DELETE /checkins/:id/like`
- `GET /checkins/:id/recommendations`
- `POST /comments`
- `POST /favorites`
- `DELETE /favorites/:shopId`
- `GET /explore/home`
- `GET /explore/trending`
- `GET /explore/checkins/latest`
- `GET /search/suggest`
- `GET /map/shops`
- `GET /profile/me`
- `PUT /profile/me`
- `GET /profile/me/checkins`
- `GET /profile/me/favorites`
- `GET /journey/summary`
- `GET /journey/timeline`

### 2.11 数据库

Schema 文件：

`uniCloud-aliyun/database/schema.mysql.sql`

种子数据：

`uniCloud-aliyun/database/seed.mysql.sql`

已设计表：

- users
- user_follows
- shops
- foods
- tags
- shop_tags
- checkins
- checkin_images
- checkin_foods
- checkin_tags
- likes
- comments
- favorites
- shop_rating_stats
- city_rankings
- search_logs

## 3. 还没做完的功能

### 3.1 必须做

- 接入真实阿里云 API Gateway 域名
- 部署 FC 函数
- 配置 RDS MySQL
- 执行数据库 schema
- 导入 seed 数据
- 配置 OSS bucket
- 配置微信登录环境变量
- 配置微信小程序 request 合法域名
- 配置腾讯地图 key
- 在真机或微信开发者工具中完整联调

### 3.2 需要继续开发

- 店铺创建页或店铺提交弹窗
- 菜品新增交互
- 城市榜单详情页
- 年度报告真实生成
- 头像上传接 OSS
- 资料编辑更多字段
- 通知设置接微信订阅消息
- 隐私设置同步服务端
- AI 文案真实能力
- 内容审核
- 管理后台
- 搜索历史
- 热门搜索服务端化
- 地图路线规划
- 店铺热力图真实聚合
- 朋友关系 / 关注关系
- 反作弊和风控规则落库

### 3.3 当前已知占位

- `config/runtime.ts` 里的 `API_BASE` 还是示例域名
- `config/runtime.ts` 里的 `TENCENT_MAP_SUBKEY` 还是空字符串
- Profile 设置页的通知、隐私目前主要保存在本地
- 年度报告入口目前是 toast 占位
- AI 辅助文案目前是本地拼接文案
- 头像上传接口已预留，但页面还没有真正上传 OSS

## 4. 另一个电脑继续开发步骤

### 4.1 从 GitHub 拉代码

如果已经推到 GitHub：

```bash
git clone <你的 GitHub 仓库地址>
cd <仓库目录>
```

如果还没有推送，需要先在当前电脑执行：

```bash
git branch -M main
git remote add origin <你的 GitHub 仓库地址>
git push -u origin main
```

### 4.2 安装依赖

项目根目录有 `package.json`：

```bash
npm install
```

当前主要依赖：

- pinia

注意：uni-app x 项目实际运行仍建议使用 HBuilderX。

### 4.3 用 HBuilderX 打开项目

打开目录：

`D:\桌面\食迹`

或另一个电脑上的项目 clone 目录。

然后：

1. HBuilderX 打开项目
2. 运行到微信开发者工具
3. 微信开发者工具打开编译产物目录

编译产物一般是：

`unpackage/dist/dev/mp-weixin`

不要直接用微信开发者工具打开项目根目录。

### 4.4 微信开发者工具注意事项

如果新增页面后报：

`xxx.wxml not found`

处理方式：

1. 在 HBuilderX 重新运行到微信开发者工具
2. 微信开发者工具清缓存
3. 清除全部缓存
4. 重新编译
5. 确认打开的是 `unpackage/dist/dev/mp-weixin`

## 5. 阿里云配置需要做什么

### 5.1 RDS MySQL

需要创建：

- 阿里云 RDS MySQL 实例
- 数据库，例如：`foodtrace`
- 数据库账号
- 数据库密码

然后执行：

1. `uniCloud-aliyun/database/schema.mysql.sql`
2. `uniCloud-aliyun/database/seed.mysql.sql`

建议顺序：

```sql
source schema.mysql.sql;
source seed.mysql.sql;
```

注意：

- 确认字符集为 `utf8mb4`
- 确认 FC 可以访问 RDS
- 如果 RDS 在 VPC 内，FC 也要配置同 VPC 或通过安全访问方式连接

### 5.2 OSS

需要创建：

- OSS Bucket
- Bucket 区域
- 上传目录建议：`checkins/`
- 公网访问域名或 CDN 域名
- RAM AccessKey

OSS 用途：

- 打卡图片上传
- 店铺封面图
- 用户头像后续可接入

需要配置跨域 CORS：

- AllowedOrigin：微信小程序请求来源通常由客户端处理，表单上传仍建议允许必要来源
- AllowedMethod：`POST`, `GET`
- AllowedHeader：`*`
- ExposeHeader：`ETag`

### 5.3 Function Compute FC

需要部署函数：

`uniCloud-aliyun/cloudfunctions/foodprint-api`

入口文件：

`index.js`

运行时：

- Node.js

需要安装依赖：

`uniCloud-aliyun/cloudfunctions/foodprint-api/package.json`

依赖包括：

- `mysql2`
- `@alicloud/oss`

需要配置环境变量：

```text
WECHAT_APPID=
WECHAT_SECRET=
JWT_SECRET=
RDS_HOST=
RDS_PORT=3306
RDS_USER=
RDS_PASSWORD=
RDS_DATABASE=
RDS_POOL_LIMIT=4
OSS_REGION=
OSS_BUCKET=
OSS_ACCESS_KEY_ID=
OSS_ACCESS_KEY_SECRET=
OSS_PUBLIC_BASE_URL=
OSS_UPLOAD_ENDPOINT=
WECHAT_LOGIN_MOCK=false
AUTO_PASS_AUDIT=false
```

说明：

- `WECHAT_APPID`：微信小程序 appid
- `WECHAT_SECRET`：微信小程序 secret
- `JWT_SECRET`：自定义随机字符串，生产环境必须改
- `RDS_HOST`：RDS 内网或公网地址
- `RDS_PORT`：一般为 `3306`
- `RDS_USER`：数据库账号
- `RDS_PASSWORD`：数据库密码
- `RDS_DATABASE`：数据库名
- `OSS_REGION`：例如 `oss-cn-hangzhou`
- `OSS_BUCKET`：bucket 名称
- `OSS_ACCESS_KEY_ID`：RAM AK
- `OSS_ACCESS_KEY_SECRET`：RAM SK
- `OSS_PUBLIC_BASE_URL`：图片访问域名，例如 `https://bucket.oss-cn-hangzhou.aliyuncs.com`
- `OSS_UPLOAD_ENDPOINT`：可选，不填时会按 bucket + region 拼接
- `WECHAT_LOGIN_MOCK`：开发环境可以设为 `true`，生产必须 `false`
- `AUTO_PASS_AUDIT`：开发环境可以设为 `true`，生产建议接审核后再决定

### 5.4 API Gateway

需要创建 API Gateway，将请求转发到 FC。

推荐网关路径：

```text
/api/v1/*
```

后端 FC 内部会自动去掉 `/api/v1` 前缀。

前端 API_BASE 应配置成：

```ts
export const API_BASE = 'https://你的网关域名/api/v1'
```

文件位置：

`config/runtime.ts`

当前还是占位：

```ts
export const API_BASE = 'https://api.foodtrace.example.com/api/v1'
```

必须替换，否则会出现：

`net::ERR_CONNECTION_CLOSED`

### 5.5 SLS 日志

建议配置：

- FC 函数日志投递到 SLS
- API Gateway 访问日志
- 错误日志告警

建议字段：

- traceId
- path
- method
- statusCode
- userId
- latency
- errorCode
- errorMessage

当前 FC 返回里已有 `traceId`。

## 6. 微信小程序配置需要做什么

### 6.1 AppID

当前 `manifest.json`：

```json
"appid": "wxc0873b3aea99d785"
```

如果换小程序，需要同步修改：

- `manifest.json` 里的 `mp-weixin.appid`
- 阿里云 FC 环境变量 `WECHAT_APPID`
- 阿里云 FC 环境变量 `WECHAT_SECRET`

### 6.2 request 合法域名

在微信公众平台后台配置：

```text
开发管理 -> 开发设置 -> 服务器域名 -> request 合法域名
```

需要添加：

```text
https://你的 API Gateway 域名
```

开发阶段可以在微信开发者工具中勾选：

```text
不校验合法域名、web-view、TLS 版本以及 HTTPS 证书
```

生产环境必须配置合法域名。

### 6.3 用户隐私保护指引

因为使用了定位，需要在微信公众平台配置隐私指引。

需要声明：

- 位置信息
- 用途：展示附近美食、计算距离、地图导航

代码里已配置：

`manifest.json`

```json
"requiredPrivateInfos": [
  "getLocation"
]
```

### 6.4 定位权限

当前代码使用：

- `uni.getLocation`
- `uni.openLocation`
- `<map show-location>`

如果定位失败，检查：

1. 微信开发者工具是否开启模拟定位
2. 真机系统定位服务是否开启
3. 用户是否拒绝过小程序位置权限
4. 微信公众平台隐私指引是否配置
5. `manifest.json` 是否重新编译进小程序包

## 7. 腾讯地图配置需要做什么

当前地图方案：

- V1 不用 Google Maps
- V1 使用微信原生 map + 腾讯位置服务

原因：

- Google Maps 不是完全免费
- 微信小程序和国内访问场景下腾讯位置服务更合适

需要申请腾讯位置服务 Key：

1. 打开腾讯位置服务控制台
2. 创建应用
3. 创建 Key
4. 启用微信小程序相关能力
5. 绑定小程序 AppID
6. 将 Key 填入：

`config/runtime.ts`

```ts
export const TENCENT_MAP_SUBKEY = '你的腾讯地图小程序key'
```

当前为空：

```ts
export const TENCENT_MAP_SUBKEY = ''
```

说明：

- `uni.getLocation` 失败主要看微信权限，不完全依赖腾讯地图 key
- `<map>` 的高级服务和部分能力需要 subkey

## 8. 本地开发常见问题

### 8.1 请求 api.foodtrace.example.com 失败

原因：

`API_BASE` 还是占位域名。

修复：

修改 `config/runtime.ts`：

```ts
export const API_BASE = 'https://你的网关域名/api/v1'
```

### 8.2 点击设置页提示 wxml not found

原因：

微信开发者工具运行的是旧编译包。

修复：

1. HBuilderX 重新运行到微信开发者工具
2. 微信开发者工具清缓存
3. 确认打开目录是 `unpackage/dist/dev/mp-weixin`

### 8.3 看不到手动登录按钮

当前逻辑：

- Profile 顶部只要没有本地 token，就显示微信登录入口

如果仍看不到：

1. 清微信开发者工具缓存
2. HBuilderX 重新运行
3. 确认 `pages/profile/profile.uvue` 已编译

### 8.4 定位失败

检查：

- `manifest.json` 是否包含 `scope.userLocation`
- `manifest.json` 是否包含 `requiredPrivateInfos: ["getLocation"]`
- 微信开发者工具模拟定位是否开启
- 真机定位权限是否授权
- 微信公众平台隐私保护指引是否填写

## 9. 推荐的下一步开发顺序

建议按这个顺序继续：

1. 部署阿里云 RDS，执行 schema 和 seed
2. 部署 OSS，验证图片上传
3. 部署 FC，配置环境变量
4. 配置 API Gateway，替换 `API_BASE`
5. 配置微信 request 合法域名
6. 配置腾讯地图 key
7. 微信开发者工具联调登录
8. 联调 Explore 首页数据
9. 联调地图定位和店铺 marker
10. 联调打卡发布和图片上传
11. 联调店铺详情、打卡详情、评论、点赞、收藏
12. 补店铺创建页
13. 补城市榜单详情页
14. 补 Profile 头像上传
15. 补年度报告真实生成
16. 接内容审核和反作弊

## 10. 给下一个 Codex 的提示词

可以把下面这段直接发给另一个电脑上的 Codex：

```text
你是 Codex，请继续开发 FoodTrace 2.0 项目。

项目是 uni-app x / Vue 微信小程序，路径为当前仓库根目录。

请先阅读：
- docs/foodtrace-handoff-and-deployment.md
- config/runtime.ts
- pages.json
- manifest.json
- uniCloud-aliyun/cloudfunctions/foodprint-api/index.js
- uniCloud-aliyun/database/schema.mysql.sql
- uniCloud-aliyun/database/seed.mysql.sql

当前已完成：
- Explore / Map / Check-In / Shop Detail / Checkin Detail / Journey / Profile / Settings 页面
- API Layer / Service Layer / Pinia Store / TypeScript types
- 阿里云 FC 主接口实现
- RDS MySQL schema 和 seed

请不要重做已完成内容。

下一步优先：
1. 帮我完成阿里云部署联调
2. 替换 config/runtime.ts 里的 API_BASE
3. 填 TENCENT_MAP_SUBKEY
4. 验证微信登录
5. 验证 OSS 图片上传
6. 验证 Explore / Map / Check-In 主链路

保持页面层不要直接 uni.request，所有业务接口必须走 api -> service -> store。
```

## 11. 当前提交和 GitHub

当前本地已经初始化 Git，并完成首次提交：

```text
f488f24 Initial FoodTrace app implementation
```

如果要上传 GitHub：

```bash
git branch -M main
git remote add origin <你的 GitHub 仓库地址>
git push -u origin main
```

注意：

- 仓库还没有 remote
- 需要先在 GitHub 创建空仓库
- 不要勾选 README / .gitignore / license，避免首次 push 冲突


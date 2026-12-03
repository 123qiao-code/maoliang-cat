# 猫良 · 接口文档（API Reference）

> 前后端分离规范：前端 `js/api.js` 统一封装 fetch；后端 Express 路由按模块拆分。
> 所有接口均返回统一结构，Cookie 自动携带（`credentials: 'include'`）。

## 统一响应

```json
{ "code": 0, "data": { }, "message": "ok" }
```

| 字段 | 类型 | 说明 |
|---|---|---|
| `code` | number | `0` 成功；非 0 为业务/HTTP 错误码 |
| `data` | any | 业务数据（列表为 `{ list, total, ... }`） |
| `message` | string | 提示信息（错误时为原因） |

**错误码约定**：`400` 参数错误、`401` 未登录、`403` 无权限、`404` 不存在、`409` 冲突/重复、`413` 文件过大、`429` 限流、`500` 服务器错误。

## 鉴权

- 登录成功签发 JWT，写入 **httpOnly Cookie**（`SameSite=Lax`，本地 http 用 `secure:false`）。
- `requireAuth` / `requireVolunteer` / `requireAdmin` 分级守卫；`optionalAuth` 未登录不报错，仅回显游客态（如 `is_liked=0`）。
- 非 GET 请求校验 `Origin` 防 CSRF。

---

## 认证 `/api/auth`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/auth/register` | 公开 | 注册（角色固定 `user`，不自动登录） |
| POST | `/api/auth/login` | 公开 | 登录，返回用户信息 + 种 Cookie |
| POST | `/api/auth/logout` | - | 登出，清除 Cookie |
| GET | `/api/auth/me` | 可选 | 当前用户（未登录返回 401） |

## 用户 `/api/users`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/users/me` | 登录 | 我的资料 |
| PATCH | `/api/users/me` | 登录 | 更新昵称/头像等 |

## 管理员 `/api/admin`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/admin/users` | admin | 用户列表（分页） |
| PATCH | `/api/admin/users/:id` | admin | 改角色 / 禁用 |
| GET | `/api/admin/fundings` | admin | 资金看板：每猫四类目标/已筹/超额 |

## 帖子 `/api/posts`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/posts` | 可选 | 列表，`?category=&keyword=&sort=hot&page=&pageSize=` |
| POST | `/api/posts` | 登录 | 发帖（支持 `title/content/category/image`） |
| GET | `/api/posts/:id` | 可选 | 详情（含 `is_liked/is_favorited`） |
| PATCH | `/api/posts/:id` | 本人/admin | 编辑 |
| DELETE | `/api/posts/:id` | 本人/admin | 删除（级联评论/点赞/收藏） |
| POST | `/api/posts/:id/like` | 登录 | 点赞（幂等） |
| DELETE | `/api/posts/:id/like` | 登录 | 取消点赞 |
| POST | `/api/posts/:id/favorite` | 登录 | 收藏（幂等） |
| DELETE | `/api/posts/:id/favorite` | 登录 | 取消收藏 |

## 评论（挂载在 `/api`）

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/posts/:id/comments` | 公开 | 评论列表（含 `user_id`） |
| POST | `/api/posts/:id/comments` | 登录 | 发评论（`comment_count+1` + 通知帖主） |
| DELETE | `/api/comments/:id` | 本人/admin | 删评论 |

## 猫咪 `/api/cats`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/cats` | 公开 | 列表（`?is_fundable=1` 按缺口降序返回可云养猫） |
| GET | `/api/cats/:id` | 公开 | 详情 |

## 领养 `/api/adoptions`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/adoptions` | 登录 | 提交申请（`cat_id/contact/message`） |
| GET | `/api/adoptions` | volunteer+ | 申请列表 |
| PATCH | `/api/adoptions/:id` | volunteer+ | 审核 `{status}`；通过时猫置已领养 + 生成 7/30/90/180 回访 |
| POST | `/api/adoptions/:id/followups` | volunteer+ | 手动补建回访 |

## 回访 `/api/followups`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/followups` | 登录 | 本人/全部（志愿者+）；自动逾期清洗 |
| POST | `/api/followups/:id/submit` | 本人/志愿者+ | 提交回访（multipart：`photo` + `note`） |

## 云养（挂载在 `/api`）

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/cats/:id/funding` | 公开 | 四类资助聚合（目标/已筹/进度/是否满） |
| POST | `/api/fundings` | 登录 | 资助 `{cat_id, category, amount_cents}`，原子防超筹 |
| GET | `/api/fundings/mine` | 登录 | 我的资助记录 |
| GET | `/api/funding-diaries` | 公开 | 资助成长日记（`?cat_id=`） |

## 消息 `/api/messages`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/messages` | 登录 | 列表（`?type=&unread=1`） |
| GET | `/api/messages/unread-count` | 登录 | 未读计数（分类型） |
| POST | `/api/messages/:id/read` | 登录 | 标记单条已读 |
| POST | `/api/messages/read-all` | 登录 | 全部已读 |

## AI 与 FAQ（挂载在 `/api`）

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/chat` | 可选 | 对话 `{message}` → `{reply, source}`（`ai/faq/human`） |
| GET | `/api/faqs` | 公开 | FAQ 列表 |

## 四季（挂载在 `/api`）

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/seasons` | 公开 | 四季列表 |
| GET | `/api/seasons/:key` | 公开 | 详情（含 `pages` 翻页数组） |

## 公益 `/api/events`

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| GET | `/api/events` | 公开 | 活动列表 |
| POST | `/api/events/:id/join` | 登录 | 报名（幂等；满员 409） |

## 上传与健康

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/upload` | 登录 | 图片上传（multipart 字段 `file`）→ `{url}` |
| GET | `/api/health` | 公开 | 健康检查（含数据库驱动） |

---

## 前端调用示例（`js/api.js`）

```js
await API.auth.login('admin', 'maoliang123')
await API.posts.list({ category: 'daily', keyword: '猫' })
await API.posts.like(3)
await API.posts.comment(3, '好暖呀～')
await API.fundings.create({ cat_id: 3, category: 'food', amount_cents: 2000 })
await API.adoptions.update(1, { status: 'approved' })
await API.chat.send('领养需要什么条件？')  // → { reply, source }
```

约定：成功 `resolve` 出 `data` 字段；失败 `throw` 一个带 `code/status` 的 `Error`；`401`（非静默）自动触发登录弹窗，`403` 自动 toast「无权限」。

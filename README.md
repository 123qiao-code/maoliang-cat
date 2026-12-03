# 猫良 · 猫咪社区 🐾

> 用爱终结流浪，领养代替购买 —— 一个关于「人与猫、人与城市、人与自然」的温暖社区。

**猫良 · 猫咪社区** 是一个纯手写、零前端框架的全栈公益网站：**原生 JS（无构建）+ Express + PostgreSQL**。它以「领养 / 云养 / 社区 / 公益」为业务主线，把猫咪救助从「一次心动」延伸到「领养 → 回访追踪 → 科学绝育（TNR）→ 生态共治」的完整闭环。

项目的立意呼应国家「五位一体」总体布局中的**生态文明建设**与**社会建设**，倡导**人与自然和谐共生**：领养代替购买、科学绝育控制流浪动物泛滥、绿色低碳喂养、社区共治，让每一份善意既温暖、又科学、更可持续。

---

## ✨ 核心功能亮点

### 1. 领养 — 回访追踪闭环
- 用户在线提交领养申请；志愿者/管理员在**管理工作台**一键「通过/婉拒」。
- 通过后自动生成 **7 / 30 / 90 / 180 天**四期回访计划，逾期自动提醒（站内消息）。
- 领养人可上传照片 + 文字提交回访，志愿者全程追踪猫咪回家后的生活。

### 2. 云养矩阵（互补选择）
- 每只云养猫咪有 **猫粮 / 猫砂 / 保险 / 就医**四类独立资助项目，各自展示「已筹 / 目标 / 进度条 / 百分比」。
- **原子防超筹**：金额以整数「分」存储，超出的部分单独记为 `excess_cents`，绝不让善意被浪费。
- 资金看板让管理员实时看到每一只猫、每一类的目标 / 已筹 / 超额。

### 3. 猫友唠嗑（社区互动）
- 发帖（支持**带图**）、分类 Tab、关键词搜索（防抖）、点赞 / 收藏 / 评论。
- 所有互动都是**局部 DOM 更新**，不整页刷新；自己发的内容（帖子/评论）可删，管理员可管理全部。

### 4. 小良 AI 答疑
- 真实大模型代理（**API Key 只存在后端 `.env`**，前端永不接触）+ FAQ 兜底 + 转人工三级降级。
- 没配 Key 也能用：命中 FAQ 回答案，否则提示「等待人工志愿者」。

### 5. 四季绘本（只读）
- 四季节气手账 + 左右翻页绘本，翻页只更新局部图片与文字。
- 文案融入「科学救助、控制生态平衡、人与自然和谐共生」的理念。

### 6. 五级用户体系 + 管理端
- 游客 / 普通用户 / 会员 / 志愿者 / 管理员，分层权限。
- 管理员工作台四大模块：**领养审核 / 回访追踪 / 资金看板 / 用户管理**（改角色、禁用）。

### 7. 消息中心
- 系统 / 领养 / 回访 / 回复 / 点赞 / 资助六类消息，顶部导航红点提醒，逐条已读。

### 8. 社会价值与 TNR 科普
- 首页「社会价值答卷」看板 + 页脚「TNR 科普与共治」弹窗，传递科学救助与生态理念。

---

## 🛠 技术栈

| 层 | 技术 | 说明 |
|---|---|---|
| 前端 | 原生 HTML / CSS / JS | 无框架、无构建，hash 路由 + 手写 SVG 插画 |
| 后端 | Node.js + Express 4 | 单端口托管前端静态 + REST API |
| 数据库 | PostgreSQL（`pg` 连接池） | 金额存整数「分」、时间存 UTC ISO |
| 认证 | JWT（httpOnly Cookie） + bcryptjs | SameSite=Lax，CSRF Origin 校验，登录/限流 |
| 上传 | multer（内存存储） | 图片转 Base64 存 PostgreSQL `TEXT`，不落盘 |
| AI | OpenAI 兼容接口 | Key 仅存后端，15s 超时 + 限流 |

**安全约定**：所有 SQL 参数化查询（`?` 占位符由数据层统一转成 PostgreSQL `$n`）；非 GET 请求校验 Origin 防 CSRF；AI Key 绝不出现在前端；敏感操作幂等防重复提交。

---

## 🚀 快速启动

### 环境要求
- **Node.js ≥ 22**
- 一个可用的 **PostgreSQL** 数据库（本地安装，或使用云端托管，如 Render）

### 三步启动

```bash
# 1. 安装依赖
npm install

# 2. 配置数据库连接（复制 .env.example 为 .env，填写 DATABASE_URL）
#    DATABASE_URL=postgres://user:password@host:5432/dbname

# 3. 写入种子数据（4 账号 / 6 猫咪 / 24 资助需求 / 6 帖 / 4 活动 / 6 FAQ / 4 季 12 页）
npm run seed

# 4. 启动服务（首次启动会自动建表）
npm start
```

启动后浏览器访问：**http://localhost:3000**

> 注意：请通过 `npm start`（http 服务）访问，**不要**直接双击 `index.html`（会缺失后端 API 与 Cookie）。

### 环境变量
复制 `.env.example` 为 `.env`，按需配置：

| 变量 | 默认 | 说明 |
|---|---|---|
| `PORT` | `3000` | 服务端口 |
| `DATABASE_URL` | 无 | PostgreSQL 连接串（必填） |
| `JWT_SECRET` | `dev-secret` | 生产务必改成长随机串 |
| `COOKIE_SECURE` | `false` | https 下设为 `true`（Render 自动为 true） |
| `AI_API_KEY` | 空 | 留空则 AI 走 FAQ 兜底 / 转人工 |
| `AI_API_BASE` | OpenAI | 兼容 OpenAI 的接口地址 |
| `AI_MODEL` | `gpt-4o-mini` | 模型名 |

> 📦 **一键部署到 Render（含免费 PostgreSQL）**：详见 [`docs/DEPLOY.md`](docs/DEPLOY.md)。

---

## 🔑 演示账号

| 账号 | 密码 | 角色 | 主要权限 |
|---|---|---|---|
| `guest` | `maoliang123` | 普通用户 | 浏览、申请领养、发帖评论、云养资助 |
| `member` | `maoliang123` | 会员 | 普通用户全部权限 |
| `volunteer` | `maoliang123` | 志愿者 | + 工作台「领养审核 / 回访追踪」 |
| `admin` | `maoliang123` | 管理员 | + 工作台「资金看板 / 用户管理」，全平台最高权限 |

> 评委体验流推荐：**guest 申请领养 → 换 volunteer 一键通过（自动生成回访）→ 换 admin 看资金与用户管理**。

---

## ⚡ 一键启动脚本

### Windows — `start.bat`
双击即可：自动检测 Node → 首次自动 `npm install` → 启动服务（需先在 `.env` 配好 `DATABASE_URL`）。

### Mac / Linux — `start.sh`
```bash
chmod +x start.sh   # 首次赋予执行权限
./start.sh
```

---

## 📂 目录结构

```
猫良-完整源码/
├── index.html                 # 单页应用入口（无构建）
├── css/
│   └── style.css              # 全站样式（手账 / 杂志感）
├── js/
│   ├── data.js                # 静态种子数据（首屏兜底）
│   ├── art.js                 # 手绘 SVG 插画库
│   ├── api.js                 # fetch API 封装 + 统一错误拦截
│   ├── store.js               # 数据存储（静态兜底 + 后端覆盖）
│   └── app.js                 # 应用逻辑（路由 / 渲染 / 交互）
├── server/
│   ├── server.js              # Express 入口（托管前端 + API）
│   ├── db.js                  # PostgreSQL（pg 连接池）+ 建表 + 事务
│   ├── auth.js                # JWT / Cookie / 角色 / 限流 / CSRF
│   ├── seed.js                # 种子数据写入
│   ├── messages.js            # 站内消息推送
│   ├── upload.js              # multer 内存上传（Base64 存库）
│   └── routes/
│       ├── auth.js            # 认证
│       ├── users.js           # 用户
│       ├── admin.js           # 管理员（用户 / 资金看板）
│       ├── messages.js        # 消息中心
│       ├── posts.js           # 帖子 / 点赞 / 收藏
│       ├── comments.js        # 评论
│       ├── cats.js            # 猫咪
│       ├── adoptions.js       # 领养
│       ├── followups.js       # 回访
│       ├── fundings.js        # 云养
│       ├── chat.js            # AI 代理
│       ├── seasons.js         # 四季绘本
│       ├── events.js          # 公益活动
│       ├── images.js          # 图片读取（从库中解码 Base64）
│       └── upload.js          # 图片上传
├── docs/
│   └── API.md                 # 接口文档
├── .env.example               # 环境变量示例
├── render.yaml                # Render 部署配置（Web 服务 + PostgreSQL）
├── package.json
├── start.bat                  # Windows 一键启动
└── start.sh                   # Mac / Linux 一键启动
```

---

## 📖 接口文档

详见 [`docs/API.md`](docs/API.md)，包含统一响应规范、鉴权方式与全部接口列表。

---

## 🎓 立意与愿景

猫良不止是一个「晒猫」网站，它试图回答一个问题：**当一座城市面对流浪动物时，怎样的善意才是真正可持续的？**

我们的答案是三件事——**领养代替购买**（从源头减少无序繁殖）、**TNR 科学绝育**（温柔地按下流浪繁殖的暂停键）、**社区共治与低碳生活**（绿色喂养、科学照护、透明公益）。这也正是「五位一体」中生态文明建设与社会建设在这个小小社区里的具体落地：

> 每一个毛茸茸的小生命，都值得被好好喜欢；每一份喜欢，都应该被科学地安放。

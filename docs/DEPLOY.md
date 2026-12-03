# 猫良 · 部署指南（Render + 自带 PostgreSQL）

> 目标：让评委在你电脑关机时也能公网访问。后端已改造为 **PostgreSQL（`pg`）**，通过 `DATABASE_URL` 连接；`process.env.PORT` 就绪；图片上传走内存 Base64 存入数据库 `TEXT` 字段，**彻底不依赖本地文件系统**。

---

## 一、把项目推到 GitHub（Render 需要 Git 仓库）

项目已配好 `.gitignore`（不会提交 `node_modules`、`.env`、本地数据库等）。

```bash
cd "网站-完整源码(1)"
git init
git add .
git commit -m "猫良 · 猫咪社区 全栈项目（Express + PostgreSQL）"
# 在 GitHub 建一个空仓库（不要勾选 README），然后：
git remote add origin https://github.com/<你的用户名>/maoliang.git
git branch -M main
git push -u origin main
```

> 本机若未装 Git，可到 https://git-scm.com 下载安装；或用 GitHub 网页 `Add file → Upload files` 上传（**别上传 `node_modules` 和 `.env`**）。

---

## 二、部署到 Render（自动创建 PostgreSQL）

1. 打开 https://render.com → 用 GitHub 登录。
2. 点 **New → Blueprint**，选择你刚推的 `maoliang` 仓库。
   - Render 会读取仓库里的 `render.yaml`，自动创建两样东西：
     - **Web Service**（`npm install` → `npm start`）
     - **PostgreSQL 数据库**（`maoliang-db`），并自动把连接串注入为环境变量 `DATABASE_URL`
3. 在创建流程里补一个**需要你手动填**的环境变量（`render.yaml` 里标了 `sync: false`）：
   - `JWT_SECRET` = 一长串随机字符（可用 `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` 生成）
4. 等构建 + 部署完成，拿到公开 URL：`https://maoliang-cat.onrender.com`（可改名）。

> 若不用 Blueprint，也可 **New → Web Service → 连接仓库**，手动填：
> - Build Command：`npm install`
> - Start Command：`npm start`
> - Environment：加 `DATABASE_URL`（= 数据库连接串）、`JWT_SECRET`、`COOKIE_SECURE=true`。

---

## 三、首次灌入种子数据

应用启动会自动建表（`server/db.js` 的 `init()`），但**不会自动灌数据**。首次部署后需要灌一次种子：

1. 在 Render 数据库 `maoliang-db` 页面复制 **External Connection String**（形如 `postgres://...`）。
2. 在本地项目目录、PowerShell 里：
   ```powershell
   $env:DATABASE_URL = "postgres://user:pass@host:5432/maoliang-db"
   npm run seed
   ```
3. 看到 `✅ 种子数据写入完成…` 即成功（4 账号 / 6 猫 / 24 资助需求 / 6 帖 / 4 活动 / 6 FAQ / 4 季 12 页）。

> 演示账号统一密码 `maoliang123`（`guest` / `member` / `volunteer` / `admin`）。

---

## 四、验证

1. 打开 `https://<你的应用>.onrender.com/`，应看到猫良首页。
2. 健康检查 `/api/health` 返回 `{"db":"postgresql"}`。
3. 用 `admin / maoliang123` 登录，进入管理后台。
4. 发一条带图帖子：图片存进 PostgreSQL 的 `images` 表，经 `/api/images/:id` 回显（不落盘）。

> 提示：Render 免费实例空闲约 15 分钟会休眠，评委第一次打开有约 30–50 秒冷启动，属正常现象。
> 说明：Render 免费 PostgreSQL 有 30 天试用期限（到期需升级或迁移），答辩期间足够；数据在重启/重部署之间**不会丢失**。

---

## 五、常用运维命令

```bash
# 本地开发（需本机有 Postgres 或在 .env 填 DATABASE_URL）
npm start

# 灌入/重置种子数据
npm run seed

# 修改后重新部署：直接 git push，Render 自动构建（autoDeploy: true）
git push
```

## 附：环境变量一览

| 变量 | 用途 | 必填 |
|---|---|---|
| `DATABASE_URL` | PostgreSQL 连接串（Render 自动注入） | 必填 |
| `JWT_SECRET` | 登录态签名密钥 | 生产建议 |
| `COOKIE_SECURE` | https 下 Cookie Secure 标记 | 生产设 `true` |
| `AI_API_KEY` | AI 问答（可选，不配走 FAQ 兜底） | 可选 |

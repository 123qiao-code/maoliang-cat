#!/usr/bin/env bash
# 猫良 · 猫咪社区 —— Mac / Linux 一键启动
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "请先安装 Node.js 22+（https://nodejs.org/）"
  exit 1
fi

# 首次运行自动安装依赖
[ -d node_modules ] || npm install

if [ -z "$DATABASE_URL" ]; then
  echo "[WARN] 未设置 DATABASE_URL，应用需要 PostgreSQL。请在 .env 中填写，或在 Render 上注入。"
fi

echo "猫良 · 猫咪社区启动中：http://localhost:3000"
echo "（首次运行请先灌种子：DATABASE_URL=... npm run seed）"
npm start

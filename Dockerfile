# 猫良 · 微信云托管容器镜像
FROM node:18-alpine

WORKDIR /app

# 先只复制 package.json，让 npm install 在容器内解析依赖
# （不复制 package-lock.json，避免本地锁文件与依赖不一致导致构建失败）
COPY package.json ./
RUN npm install --omit=dev

# 复制全部源码：server/（后端）+ index.html/css/js（前端静态资源）
COPY . .

# 云托管要求监听 80 端口
ENV PORT=80
EXPOSE 80

CMD ["node", "server/server.js"]

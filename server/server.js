/* 猫良 · 服务入口 —— Express 单端口托管前端 + 后端 API
 * 启动：npm start   （访问 http://localhost:3000，不再双击 index.html）
 */
'use strict';
require('dotenv').config();
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const { db, driver } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const root = path.join(__dirname, '..');

app.set('trust proxy', 1); // 供后续 IP 限流使用
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
// CSRF：非 GET 请求校验 Origin（跨站写操作直接 403）
app.use(require('./auth').originCheck);

// 静态托管：前端（index.html / css / js）；历史本地图片目录（若存在）继续兼容服务
// 新增上传改走 /api/images（内存 Base64，见 routes/images.js），云端只读文件系统下不再落盘。
app.use('/uploads', express.static(path.join(root, 'uploads')));
app.use(express.static(root));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ code: 0, data: { ok: true, db: driver }, message: 'ok' });
});

// ============ 路由挂载区（后续模块逐步添加）============
app.use('/api/auth', require('./routes/auth'));        // 模块2：认证与权限
app.use('/api/users', require('./routes/users'));      // 模块2：个人中心(基础)
app.use('/api/admin', require('./routes/admin'));      // 模块2：管理员
app.use('/api/messages', require('./routes/messages')); // 模块3：消息中心
app.use('/api/posts', require('./routes/posts'));       // 模块4：帖子+点赞/收藏
app.use('/api', require('./routes/comments'));          // 模块4：评论
app.use('/api/cats', require('./routes/cats'));         // 模块6：猫咪
app.use('/api/adoptions', require('./routes/adoptions')); // 模块5：领养
app.use('/api/followups', require('./routes/followups')); // 模块5：回访
app.use('/api', require('./routes/fundings'));          // 模块6：云养
app.use('/api', require('./routes/chat'));              // 模块7：AI 代理
app.use('/api', require('./routes/seasons'));           // 模块7：四季只读
app.use('/api', require('./routes/events'));            // 模块7：公益(补齐)
app.use('/api', require('./routes/upload'));            // 模块7：上传(补齐)
app.use('/api/images', require('./routes/images'));      // 图片读取（内存 Base64）

// API 404
app.use('/api', (req, res) => {
  res.status(404).json({ code: 404, data: null, message: '接口不存在' });
});

// 统一错误处理
app.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ code: 413, data: null, message: '文件大小超过 5MB 限制' });
  if (err && (err.name === 'MulterError' || err.message === '只支持 jpeg/png/webp/gif 图片')) return res.status(400).json({ code: 400, data: null, message: err.message });
  console.error('[error]', err);
  res.status(500).json({ code: 500, data: null, message: '服务器内部错误' });
});

// 数据库初始化（建表）完成后再监听，避免首批请求读到未建表的库
(async () => {
  try {
    await db.init();
    // 首次启动（users 为空）自动灌种子：保证评审/演示环境始终有数据。
    // 幂等且不覆盖已有数据——仅当 users 表为空时才执行；seed 内部为单事务，失败自动回滚不留半截。
    try {
      const row = await db.prepare('SELECT COUNT(*) AS n FROM users').get();
      if (row && Number(row.n) === 0) {
        const { seed } = require('./seed');
        await seed();
        console.log('[server] 空库已自动灌入种子数据');
      }
    } catch (e) {
      console.warn('[server] 自动种子跳过：', e.message);
    }
    // 显式绑定 0.0.0.0：Render 等云端通过 IPv4 反向代理访问，绝不能只绑 localhost
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`猫良社区已启动: http://0.0.0.0:${PORT}`);
    });
  } catch (e) {
    console.error('[db] 初始化失败：', e);
    process.exit(1);
  }
})();

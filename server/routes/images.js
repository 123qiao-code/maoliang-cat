/* 猫良 · 图片读取路由 —— 从 images 表按 id 读出 Base64，回送原 MIME
 * 对应 upload.js 的 saveImage()：上传不再落盘，改为 /api/images/:id 动态返回。
 */
'use strict';
const express = require('express');
const { db } = require('../db');
const { requireAuth, send, asyncHandler } = require('../auth');

const router = express.Router();

// 图片上传（小程序 callContainer 走 JSON Base64，不再用 multipart）：POST { data(base64), mime }
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const data = ((req.body && req.body.data) || '').trim();
  const mime = ((req.body && req.body.mime) || 'image/jpeg').trim();
  if (!data) return send(res, 400, 400, null, '缺少图片数据');
  if (data.length > 512 * 1024) return send(res, 413, 413, null, '图片过大，请压缩后重试');
  if (!/^[A-Za-z0-9+/=]+$/.test(data)) return send(res, 400, 400, null, '非法图片数据');
  const r = await db.prepare('INSERT INTO images (mime, data) VALUES (?,?) RETURNING id').run(mime, data);
  const id = Number(r.lastInsertRowid);
  send(res, 201, 0, { id, url: '/api/images/' + id }, 'ok');
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return send(res, 400, 400, null, '非法图片 id');
  const img = await db.prepare('SELECT id, mime, data FROM images WHERE id = ?').get(id);
  if (!img) return send(res, 404, 404, null, '图片不存在');
  const buf = Buffer.from(img.data, 'base64');
  res.setHeader('Content-Type', img.mime || 'image/jpeg');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Content-Length', buf.length);
  res.end(buf);
}));

module.exports = router;

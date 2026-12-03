/* 猫良 · 图片读取路由 —— 从 images 表按 id 读出 Base64，回送原 MIME
 * 对应 upload.js 的 saveImage()：上传不再落盘，改为 /api/images/:id 动态返回。
 */
'use strict';
const express = require('express');
const { db } = require('../db');
const { send, asyncHandler } = require('../auth');

const router = express.Router();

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

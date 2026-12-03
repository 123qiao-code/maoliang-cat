/* 猫良 · 通用图片上传（头像/猫咪照片等）—— 内存存储 → Base64 存库 → /api/images/:id */
'use strict';
const express = require('express');
const { requireAuth, send, asyncHandler } = require('../auth');
const { upload, saveImage } = require('../upload');

const router = express.Router();

router.post('/upload', requireAuth, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) return send(res, 400, 400, null, '请上传图片');
  const img = await saveImage(req.file);
  send(res, 201, 0, { url: img.url }, 'ok');
}));

module.exports = router;

/* 猫良 · 文件上传配置 —— multer 内存存储
 * 云端文件系统只读，图片不落盘：saveImage() 把 buffer 转 Base64 存入 images 表，
 * 由 /api/images/:id 读出并以原 MIME 回送（见 routes/images.js）。
 */
'use strict';
const multer = require('multer');
const { db } = require('./db');

// 内存存储：文件内容进 req.file.buffer，绝不写本地磁盘
const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  if (/^image\/(jpeg|png|webp|gif)$/i.test(file.mimetype)) cb(null, true);
  else cb(new Error('只支持 jpeg/png/webp/gif 图片'));
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// 保存上传图片到 images 表，返回 { id, url }；file 为空返回 null
async function saveImage(file) {
  if (!file) return null;
  const mime = file.mimetype || 'image/jpeg';
  const data = file.buffer.toString('base64');
  const r = await db.prepare('INSERT INTO images (mime, data) VALUES (?,?) RETURNING id').run(mime, data);
  const id = r.lastInsertRowid;
  return { id, url: `/api/images/${id}`, mime };
}

module.exports = { upload, saveImage };

/* 猫良 · 四季只读路由：列表 + 详情（含绘本翻页 pages 数组） */
'use strict';
const express = require('express');
const { db } = require('../db');
const { send, asyncHandler } = require('../auth');

const router = express.Router();

// 四季列表（不含 pages，只读摘要）
router.get('/seasons', asyncHandler(async (req, res) => {
  const list = await db.prepare('SELECT id, `key`, name, en, color, season, photo, title, `desc`, note, sort FROM seasons ORDER BY sort ASC').all();
  send(res, 200, 0, { list, total: list.length }, 'ok');
}));

// 四季详情（含 pages 翻页数组 [{ page_no, art_key, text }]）
router.get('/seasons/:key', asyncHandler(async (req, res) => {
  const season = await db.prepare('SELECT id, `key`, name, en, color, season, photo, title, `desc`, note, sort FROM seasons WHERE `key` = ?').get(req.params.key);
  if (!season) return send(res, 404, 404, null, '该季节不存在');
  const pages = await db.prepare('SELECT page_no, art_key, text FROM season_pages WHERE season_id = ? ORDER BY page_no ASC').all(season.id);
  send(res, 200, 0, { ...season, pages }, 'ok');
}));

module.exports = router;

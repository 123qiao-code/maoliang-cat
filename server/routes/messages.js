/* 猫良 · 消息中心路由：列表 / 未读计数 / 标记已读 / 全部已读 */
'use strict';
const express = require('express');
const { db } = require('../db');
const { requireAuth, send, asyncHandler } = require('../auth');

const router = express.Router();
router.use(requireAuth);

const TYPES = ['system', 'adoption', 'followup', 'reply', 'like', 'funding'];

// 列表（?type= ?unread=1 分页 page/pageSize）
router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 20));
  const where = ['user_id = ?'];
  const params = [req.user.id];
  if (req.query.type && TYPES.includes(req.query.type)) { where.push('type = ?'); params.push(req.query.type); }
  if (req.query.unread === '1') where.push('is_read = 0');
  const whereSql = where.join(' AND ');
  const total = (await db.prepare(`SELECT COUNT(*) c FROM messages WHERE ${whereSql}`).get(...params)).c;
  const list = await db.prepare(`SELECT id, type, title, content, link, related_id, is_read, created_at FROM messages WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, (page - 1) * pageSize);
  send(res, 200, 0, { list, total, page, pageSize }, 'ok');
}));

// 未读计数：按类型分项（供顶栏小铃铛：total>0 亮红点，点开按类型 Tab 过滤）
router.get('/unread-count', asyncHandler(async (req, res) => {
  const rows = await db.prepare('SELECT type, COUNT(*) c FROM messages WHERE user_id = ? AND is_read = 0 GROUP BY type').all(req.user.id);
  const byType = { total: 0 };
  for (const t of TYPES) byType[t] = 0;
  for (const r of rows) { byType[r.type] = r.c; byType.total += r.c; }
  send(res, 200, 0, byType, 'ok');
}));

// 标记单条已读（仅本人）
router.post('/:id/read', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const r = await db.prepare('UPDATE messages SET is_read = 1 WHERE id = ? AND user_id = ? AND is_read = 0').run(id, req.user.id);
  send(res, 200, 0, { changed: r.changes }, 'ok');
}));

// 全部已读：只更新未读的，不重复刷已读
router.post('/read-all', asyncHandler(async (req, res) => {
  const r = await db.prepare('UPDATE messages SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(req.user.id);
  send(res, 200, 0, { changed: r.changes }, 'ok');
}));

module.exports = router;

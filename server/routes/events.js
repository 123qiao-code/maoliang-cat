/* 猫良 · 公益路由：活动列表（公开）/ 报名（幂等，满员 409） */
'use strict';
const express = require('express');
const { db, tx } = require('../db');
const { requireAuth, send, asyncHandler } = require('../auth');

const router = express.Router();

// 活动列表（公开）
router.get('/events', asyncHandler(async (req, res) => {
  const list = await db.prepare('SELECT id, title, type, date, place, slots, joined, emoji, color, "desc" FROM events ORDER BY id ASC').all();
  send(res, 200, 0, { list, total: list.length }, 'ok');
}));

// 报名（幂等：重复报名 409；满员 409）
router.post('/events/:id/join', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const event = await db.prepare('SELECT id, title, slots, joined FROM events WHERE id = ?').get(id);
  if (!event) return send(res, 404, 404, null, '活动不存在');
  if (await db.prepare('SELECT id FROM event_signups WHERE event_id = ? AND user_id = ?').get(id, req.user.id)) {
    return send(res, 409, 409, null, '你已报名该活动');
  }
  if (event.joined >= event.slots) return send(res, 409, 409, null, '活动名额已满');
  await tx(async () => {
    await db.prepare('INSERT INTO event_signups (event_id, user_id) VALUES (?,?)').run(id, req.user.id);
    await db.prepare('UPDATE events SET joined = joined + 1 WHERE id = ?').run(id);
  });
  send(res, 200, 0, { joined: event.joined + 1 }, '报名成功');
}));

module.exports = router;

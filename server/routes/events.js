/* 猫良 · 公益路由：活动列表（公开）/ 报名（幂等，满员 409） */
'use strict';
const express = require('express');
const { db, tx } = require('../db');
const { requireAuth, requireAdmin, send, asyncHandler } = require('../auth');

const router = express.Router();

// 活动列表（公开）
router.get('/events', asyncHandler(async (req, res) => {
  const list = await db.prepare('SELECT id, title, type, date, place, slots, joined, emoji, color, `desc` FROM events ORDER BY id ASC').all();
  send(res, 200, 0, { list, total: list.length }, 'ok');
}));

// 发布活动（管理员）
router.post('/events', requireAdmin, asyncHandler(async (req, res) => {
  const title = ((req.body && req.body.title) || '').trim();
  const type = ((req.body && req.body.type) || '').trim() || '志愿活动';
  const date = ((req.body && req.body.date) || '').trim();
  const place = ((req.body && req.body.place) || '').trim();
  const desc = ((req.body && req.body.desc) || '').trim();
  const slots = Math.max(1, Math.min(100000, parseInt(req.body && req.body.slots, 10) || 20));
  const emoji = ((req.body && req.body.emoji) || '').trim() || '🐾';
  const color = ((req.body && req.body.color) || '').trim() || '#eaf4f0';

  if (!title) return send(res, 400, 400, null, '标题不能为空');
  if (!date) return send(res, 400, 400, null, '活动时间不能为空');
  if (!place) return send(res, 400, 400, null, '活动地点不能为空');
  if (!desc) return send(res, 400, 400, null, '活动描述不能为空');

  const r = await db.prepare('INSERT INTO events (title, type, date, place, slots, emoji, color, `desc`) VALUES (?,?,?,?,?,?,?,?) RETURNING id')
    .run(title, type, date, place, slots, emoji, color, desc);
  const event = await db.prepare('SELECT id, title, type, date, place, slots, joined, emoji, color, `desc` FROM events WHERE id = ?').get(Number(r.lastInsertRowid));
  send(res, 201, 0, event, '发布成功');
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

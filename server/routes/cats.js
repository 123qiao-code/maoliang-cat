/* 猫良 · 猫咪路由：列表（领养筛选 / 云养缺口降序）/ 详情 */
'use strict';
const express = require('express');
const { db } = require('../db');
const { send, asyncHandler } = require('../auth');

const router = express.Router();

// 列表：?is_fundable=1 返回可云养猫咪（四类缺口合计，按缺口降序引导补最缺钱的猫）；否则普通领养列表
router.get('/', asyncHandler(async (req, res) => {
  if (req.query.is_fundable === '1') {
    const list = await db.prepare(`
      SELECT c.id, c.code, c.name, c.age, c.gender, c.breed, c.cover, c.photo, c.mode, c.is_fundable,
        (SELECT COALESCE(SUM(goal_cents), 0) FROM funding_needs WHERE cat_id = c.id) AS total_goal_cents,
        (SELECT COALESCE(SUM(raised_cents), 0) FROM funding_needs WHERE cat_id = c.id) AS total_raised_cents,
        (SELECT COALESCE(SUM(goal_cents - raised_cents), 0) FROM funding_needs WHERE cat_id = c.id) AS gap_cents
      FROM cats c
      WHERE c.is_fundable = 1
      ORDER BY gap_cents DESC, c.id ASC
    `).all();
    return send(res, 200, 0, { list, total: list.length }, 'ok');
  }
  const where = ['1=1'];
  const params = [];
  if (req.query.mode) { where.push('mode = ?'); params.push(req.query.mode); }
  if (req.query.status) { where.push('status = ?'); params.push(req.query.status); }
  const list = await db.prepare(`SELECT id, code, name, age, gender, breed, weight, health, vaccine, sterilized, personality, habit, story, cover, photo, status, mode, is_fundable FROM cats WHERE ${where.join(' AND ')} ORDER BY id ASC`).all(...params);
  send(res, 200, 0, { list, total: list.length }, 'ok');
}));

// 详情
router.get('/:id', asyncHandler(async (req, res) => {
  const cat = await db.prepare('SELECT id, code, name, age, gender, breed, weight, health, vaccine, sterilized, personality, habit, story, cover, photo, status, mode, is_fundable FROM cats WHERE id = ?').get(Number(req.params.id));
  if (!cat) return send(res, 404, 404, null, '猫咪不存在');
  send(res, 200, 0, cat, 'ok');
}));

module.exports = router;

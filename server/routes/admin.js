/* 猫良 · 管理员路由（全部要求 admin） */
'use strict';
const express = require('express');
const { db } = require('../db');
const { requireAdmin, send, asyncHandler } = require('../auth');

const router = express.Router();

router.use(requireAdmin); // 本模块所有接口都需要管理员

// 用户列表（分页）
router.get('/users', asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 20));
  const total = (await db.prepare('SELECT COUNT(*) c FROM users').get()).c;
  const list = await db.prepare('SELECT id, username, role, nickname, avatar, is_disabled, created_at FROM users ORDER BY id LIMIT ? OFFSET ?')
    .all(pageSize, (page - 1) * pageSize);
  send(res, 200, 0, { list, total, page, pageSize }, 'ok');
}));

// 修改角色 / 禁用
router.patch('/users/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const target = await db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!target) return send(res, 404, 404, null, '用户不存在');
  const role = req.body && req.body.role;
  const isDisabled = req.body && req.body.is_disabled;
  const sets = [];
  const params = [];
  if (role !== undefined) {
    if (!['user', 'member', 'volunteer', 'admin'].includes(role)) return send(res, 400, 400, null, '非法角色');
    sets.push('role = ?'); params.push(role);
  }
  if (isDisabled !== undefined) {
    sets.push('is_disabled = ?'); params.push(isDisabled ? 1 : 0);
  }
  if (!sets.length) return send(res, 400, 400, null, '没有要修改的内容');
  params.push(id);
  await db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  const u = await db.prepare('SELECT id, username, role, nickname, avatar, is_disabled, created_at FROM users WHERE id = ?').get(id);
  send(res, 200, 0, u, 'ok');
}));

// 资金看板：每只可云养猫 × 四类资助的目标 / 已筹 / 超额(excess_cents)统计
const FUND_CAT_ORDER = ['food', 'litter', 'insurance', 'medical'];
const FUND_CAT_NAMES = { food: '猫粮资助', litter: '猫砂资助', insurance: '猫咪保险', medical: '就医专项' };
router.get('/fundings', asyncHandler(async (req, res) => {
  const cats = await db.prepare('SELECT id, name, code, cover, photo FROM cats WHERE is_fundable = 1 ORDER BY id').all();
  const list = [];
  for (const cat of cats) {
    const needs = await db.prepare('SELECT category, goal_cents, raised_cents FROM funding_needs WHERE cat_id = ?').all(cat.id);
    const excess = await db.prepare('SELECT category, COALESCE(SUM(excess_cents),0) AS excess_cents FROM fundings WHERE cat_id = ? GROUP BY category').all(cat.id);
    const excessMap = {};
    for (const e of excess) excessMap[e.category] = e.excess_cents;
    const categories = FUND_CAT_ORDER.map(k => {
      const n = needs.find(x => x.category === k) || { goal_cents: 0, raised_cents: 0 };
      const goal = n.goal_cents, raised = n.raised_cents;
      const ex = excessMap[k] || 0;
      return { category: k, name: FUND_CAT_NAMES[k], goal_cents: goal, raised_cents: raised, excess_cents: ex, percent: goal > 0 ? Math.floor(raised / goal * 100) : 100, full: goal - raised <= 0 };
    });
    list.push({
      cat_id: cat.id, cat_name: cat.name, cat_code: cat.code, cat_cover: cat.cover, cat_photo: cat.photo,
      total_goal_cents: categories.reduce((s, c) => s + c.goal_cents, 0),
      total_raised_cents: categories.reduce((s, c) => s + c.raised_cents, 0),
      total_excess_cents: categories.reduce((s, c) => s + c.excess_cents, 0),
      categories,
    });
  }
  send(res, 200, 0, { list, total: list.length }, 'ok');
}));

module.exports = router;

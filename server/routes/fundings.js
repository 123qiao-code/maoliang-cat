/* 猫良 · 云养路由：四类资助聚合 / 资助（原子扣减防超筹）/ 我的资助记录 / 成长日记 */
'use strict';
const express = require('express');
const { db, tx } = require('../db');
const { requireAuth, send, asyncHandler } = require('../auth');
const { pushMessage } = require('../messages');

const router = express.Router();

const CATEGORY_ORDER = ['food', 'litter', 'insurance', 'medical'];
const CATEGORY_NAMES = { food: '猫粮资助', litter: '猫砂资助', insurance: '猫咪保险', medical: '就医专项' };
const MAX_AMOUNT_CENTS = 10000 * 100; // 单笔上限 10000 元 = 1,000,000 分

// 四类聚合：完整四类（含 raised=0）、percent=Math.floor、goal=0→100
async function fundingAggregate(catId) {
  const rows = await db.prepare('SELECT category, goal_cents, raised_cents FROM funding_needs WHERE cat_id = ?').all(catId);
  const map = {};
  for (const r of rows) map[r.category] = r;
  const categories = CATEGORY_ORDER.map(cat => {
    const r = map[cat] || { goal_cents: 0, raised_cents: 0 };
    const goal = r.goal_cents, raised = r.raised_cents;
    const remaining = Math.max(0, goal - raised);
    const percent = goal > 0 ? Math.floor(raised / goal * 100) : 100;
    return { category: cat, name: CATEGORY_NAMES[cat], goal_cents: goal, raised_cents: raised, remaining_cents: remaining, percent, full: remaining <= 0 };
  });
  const total_goal_cents = categories.reduce((s, c) => s + c.goal_cents, 0);
  const total_raised_cents = categories.reduce((s, c) => s + c.raised_cents, 0);
  return { categories, total_goal_cents, total_raised_cents };
}

// 猫咪四类资助聚合（互补选择核心）
router.get('/cats/:id/funding', asyncHandler(async (req, res) => {
  const catId = Number(req.params.id);
  const cat = await db.prepare('SELECT id, code, name, age, gender, breed, weight, health, vaccine, sterilized, personality, habit, story, cover, photo, status, mode, is_fundable FROM cats WHERE id = ?').get(catId);
  if (!cat) return send(res, 404, 404, null, '猫咪不存在');
  send(res, 200, 0, { cat, ...(await fundingAggregate(catId)) }, 'ok');
}));

// 资助：BEGIN IMMEDIATE + 原子 MIN 封顶，applied/excess 拆分，防超筹
router.post('/fundings', requireAuth, asyncHandler(async (req, res) => {
  const catId = Number(req.body && req.body.cat_id);
  const category = req.body && req.body.category;
  const amount = Number(req.body && req.body.amount_cents);
  if (!catId || !CATEGORY_ORDER.includes(category)) return send(res, 400, 400, null, '参数错误');
  if (!Number.isInteger(amount) || amount <= 0 || amount > MAX_AMOUNT_CENTS) return send(res, 400, 400, null, '金额须为正整数且单笔不超过 10000 元');
  const cat = await db.prepare('SELECT id, name, is_fundable FROM cats WHERE id = ?').get(catId);
  if (!cat) return send(res, 404, 404, null, '猫咪不存在');
  if (!cat.is_fundable) return send(res, 400, 400, null, '这只猫咪暂不支持云养');
  if (!(await db.prepare('SELECT id FROM funding_needs WHERE cat_id = ? AND category = ?').get(catId, category))) {
    return send(res, 404, 404, null, '该资助项目不存在');
  }

  const result = await tx(async () => {
    const before = await db.prepare('SELECT goal_cents, raised_cents FROM funding_needs WHERE cat_id = ? AND category = ?').get(catId, category);
    const gap = before.goal_cents - before.raised_cents;
    // 原子扣减：只在还有缺口时命中，raised 封顶 goal（绝不超筹）
    const upd = await db.prepare('UPDATE funding_needs SET raised_cents = LEAST(goal_cents, raised_cents + ?) WHERE cat_id = ? AND category = ? AND raised_cents < goal_cents')
      .run(amount, catId, category);
    const applied = upd.changes > 0 ? Math.min(amount, gap) : 0; // 命中则按实际增量回填，已满则 0
    const excess = amount - applied;
    const r = await db.prepare('INSERT INTO fundings (user_id, cat_id, category, amount_cents, applied_cents, excess_cents) VALUES (?,?,?,?,?,?) RETURNING id')
      .run(req.user.id, catId, category, amount, applied, excess);
    await pushMessage({ toUserId: req.user.id, type: 'funding', title: '资助成功回执',
      content: `你资助了「${cat.name}」的${CATEGORY_NAMES[category]} ¥${(applied / 100).toFixed(2)}${excess > 0 ? `（其中 ¥${(excess / 100).toFixed(2)} 超额，已单独标记）` : ''}`,
      link: `#/cloud/${catId}`, relatedId: Number(r.lastInsertRowid) });
    return { fundingId: Number(r.lastInsertRowid), applied, excess };
  });

  const updated = (await fundingAggregate(catId)).categories.find(c => c.category === category);
  send(res, 201, 0, {
    funding: { id: result.fundingId, cat_id: catId, category, amount_cents: amount, applied_cents: result.applied, excess_cents: result.excess },
    category: updated,
  }, '资助成功');
}));

// 我的资助记录（按猫/类别筛选，分页，时间倒序）
router.get('/fundings/mine', requireAuth, asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 20));
  const where = ['f.user_id = ?'];
  const params = [req.user.id];
  if (req.query.cat_id) { where.push('f.cat_id = ?'); params.push(Number(req.query.cat_id)); }
  if (req.query.category && CATEGORY_ORDER.includes(req.query.category)) { where.push('f.category = ?'); params.push(req.query.category); }
  const whereSql = where.join(' AND ');
  const total = (await db.prepare(`SELECT COUNT(*) c FROM fundings f WHERE ${whereSql}`).get(...params)).c;
  const list = await db.prepare(`
    SELECT f.id, f.cat_id, c.name AS cat_name, f.category, f.amount_cents, f.applied_cents, f.excess_cents, f.created_at
    FROM fundings f JOIN cats c ON c.id = f.cat_id
    WHERE ${whereSql} ORDER BY f.id DESC LIMIT ? OFFSET ?
  `).all(...params, pageSize, (page - 1) * pageSize);
  send(res, 200, 0, { list: list.map(r => ({ ...r, category_name: CATEGORY_NAMES[r.category] })), total, page, pageSize }, 'ok');
}));

// 资助成长日记（时间线）
router.get('/funding-diaries', asyncHandler(async (req, res) => {
  const catId = req.query.cat_id ? Number(req.query.cat_id) : null;
  const params = [];
  let sql = 'SELECT d.id, d.cat_id, c.name AS cat_name, d.month, d.title, d.content, d.photo, d.created_at FROM funding_diaries d JOIN cats c ON c.id = d.cat_id';
  if (catId) { sql += ' WHERE d.cat_id = ?'; params.push(catId); }
  sql += ' ORDER BY d.month DESC, d.id DESC';
  send(res, 200, 0, { list: await db.prepare(sql).all(...params) }, 'ok');
}));

module.exports = router;

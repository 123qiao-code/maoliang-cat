/* 猫良 · 领养路由：提交申请 / 列表 / 审核（通过时级联生成回访计划） */
'use strict';
const express = require('express');
const { db, tx } = require('../db');
const { requireAuth, requireVolunteer, send, asyncHandler } = require('../auth');
const { pushMessage } = require('../messages');

const router = express.Router();

const FOLLOWUP_DAYS = [7, 30, 90, 180];

// 回访到期日：JS 计算（now + day 天），存 UTC 日期 'YYYY-MM-DD'
function dueDate(day) {
  return new Date(Date.now() + day * 86400000).toISOString().slice(0, 10);
}

// 提交领养申请（用户）
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const catId = Number(req.body && req.body.cat_id);
  const contact = ((req.body && req.body.contact) || '').trim();
  const message = ((req.body && req.body.message) || '').trim();
  if (!catId) return send(res, 400, 400, null, '请选择猫咪');
  if (!contact) return send(res, 400, 400, null, '请填写联系方式');
  const cat = await db.prepare('SELECT id, name, status FROM cats WHERE id = ?').get(catId);
  if (!cat) return send(res, 404, 404, null, '猫咪不存在');
  if (cat.status !== 'available') return send(res, 409, 409, null, '这只猫咪已被领养');
  const dup = await db.prepare("SELECT id FROM adoptions WHERE user_id = ? AND cat_id = ? AND status = 'pending'").get(req.user.id, catId);
  if (dup) return send(res, 409, 409, null, '你已提交过这只猫咪的申请，请勿重复提交');
  const r = await db.prepare('INSERT INTO adoptions (user_id, cat_id, contact, message) VALUES (?,?,?,?) RETURNING id')
    .run(req.user.id, catId, contact, message || null);
  const adoption = await db.prepare('SELECT id, cat_id, contact, message, status, created_at FROM adoptions WHERE id = ?').get(Number(r.lastInsertRowid));
  send(res, 201, 0, adoption, '申请已提交');
}));

// 申请列表（志愿者/管理员）
router.get('/', requireVolunteer, asyncHandler(async (req, res) => {
  const list = await db.prepare(`
    SELECT a.id, a.user_id, a.cat_id, a.contact, a.message, a.status, a.created_at,
           u.username, u.nickname, c.name AS cat_name, c.code AS cat_code
    FROM adoptions a
    JOIN users u ON u.id = a.user_id
    JOIN cats c ON c.id = a.cat_id
    ORDER BY a.id DESC
  `).all();
  send(res, 200, 0, { list, total: list.length }, 'ok');
}));

// 审核（志愿者/管理员）：通过时在一个事务里做 3 件事——改状态、标记猫已领养、生成 4 条回访计划
router.patch('/:id', requireVolunteer, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const status = req.body && req.body.status;
  if (!['approved', 'rejected', 'completed'].includes(status)) return send(res, 400, 400, null, '非法状态');
  const adoption = await db.prepare('SELECT id, user_id, cat_id FROM adoptions WHERE id = ?').get(id);
  if (!adoption) return send(res, 404, 404, null, '申请不存在');

  if (status === 'approved') {
    const cat = await db.prepare('SELECT id, name, status FROM cats WHERE id = ?').get(adoption.cat_id);
    if (!cat || cat.status !== 'available') return send(res, 409, 409, null, '这只猫咪当前不可领养');
    await tx(async () => {
      await db.prepare("UPDATE adoptions SET status = 'approved' WHERE id = ?").run(id);
      await db.prepare("UPDATE cats SET status = 'adopted' WHERE id = ?").run(adoption.cat_id); // 猫标记已领养
      for (const day of FOLLOWUP_DAYS) {
        await db.prepare('INSERT INTO followups (adoption_id, day, due_date) VALUES (?,?,?)').run(id, day, dueDate(day));
      }
      await pushMessage({ toUserId: adoption.user_id, type: 'adoption', title: '领养申请已通过',
        content: `你的领养申请已通过，我们将按 7/30/90/180 天进行回访。`, link: '#/adopt', relatedId: id });
    });
  } else {
    await tx(async () => {
      await db.prepare('UPDATE adoptions SET status = ? WHERE id = ?').run(status, id);
      await pushMessage({ toUserId: adoption.user_id, type: 'adoption', title: '领养申请已处理',
        content: `你的领养申请已${status === 'rejected' ? '被婉拒' : '更新'}，请查看详情。`, link: '#/adopt', relatedId: id });
    });
  }
  const fresh = await db.prepare('SELECT id, user_id, cat_id, status FROM adoptions WHERE id = ?').get(id);
  const followups = await db.prepare('SELECT id, day, due_date, status FROM followups WHERE adoption_id = ? ORDER BY day').all(id);
  send(res, 200, 0, { ...fresh, followups }, 'ok');
}));

// 手动补回访计划（志愿者/管理员）
router.post('/:id/followups', requireVolunteer, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!(await db.prepare('SELECT id FROM adoptions WHERE id = ?').get(id))) return send(res, 404, 404, null, '申请不存在');
  const created = [];
  await tx(async () => {
    for (const day of FOLLOWUP_DAYS) {
      if (!(await db.prepare('SELECT id FROM followups WHERE adoption_id = ? AND day = ?').get(id, day))) {
        await db.prepare('INSERT INTO followups (adoption_id, day, due_date) VALUES (?,?,?)').run(id, day, dueDate(day));
        created.push(day);
      }
    }
  });
  send(res, 200, 0, { created }, created.length ? '已补建回访计划' : '回访计划已完整');
}));

module.exports = router;

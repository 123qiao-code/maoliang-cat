/* 猫良 · 回访路由：列表（含逾期懒更新）+ 提交回访表单（multer 照片 → Base64 存库） */
'use strict';
const express = require('express');
const { db, tx } = require('../db');
const { requireAuth, send, ROLE_LEVEL, asyncHandler } = require('../auth');
const { pushMessage } = require('../messages');
const { upload, saveImage } = require('../upload');

const router = express.Router();

// 逾期懒更新：只对真正 pending→overdue 的行推一次消息（幂等靠 pushMessage 的 followup 部分唯一索引）
async function sweepOverdue() {
  await tx(async () => {
    const overdue = await db.prepare(`
      SELECT f.id, f.day, a.user_id, c.name AS cat_name
      FROM followups f
      JOIN adoptions a ON a.id = f.adoption_id
      JOIN cats c ON c.id = a.cat_id
      WHERE f.status = 'pending' AND f.due_date < to_char(CURRENT_DATE, 'YYYY-MM-DD')
    `).all();
    for (const f of overdue) {
      await pushMessage({ toUserId: f.user_id, type: 'followup', title: '回访逾期提醒',
        content: `猫咪「${f.cat_name}」的第 ${f.day} 天回访已逾期，请尽快填写。`, link: '#/adopt', relatedId: f.id });
    }
    await db.prepare("UPDATE followups SET status = 'overdue' WHERE status = 'pending' AND due_date < to_char(CURRENT_DATE, 'YYYY-MM-DD')").run();
  });
}

// 回访列表：本人只看自己的，志愿者/管理员看全部；先做一次逾期清洗
router.get('/', requireAuth, asyncHandler(async (req, res) => {
  await sweepOverdue();
  let sql = `
    SELECT f.id, f.adoption_id, f.day, f.due_date, f.status, f.note, f.photo, f.submitted_at,
           a.user_id AS owner_id, c.name AS cat_name, c.code AS cat_code
    FROM followups f
    JOIN adoptions a ON a.id = f.adoption_id
    JOIN cats c ON c.id = a.cat_id
  `;
  const params = [];
  if (ROLE_LEVEL[req.user.role] < 3) { sql += ' WHERE a.user_id = ?'; params.push(req.user.id); }
  sql += ' ORDER BY f.due_date ASC, f.day ASC';
  const rows = await db.prepare(sql).all(...params);
  const list = rows.map(r => ({ ...r, is_overdue: r.status === 'overdue' }));
  send(res, 200, 0, { list, total: list.length }, 'ok');
}));

// 提交回访表单（领养人本人 或 志愿者/管理员；multer 提取 note + photo，photo 转 Base64 存库）
router.post('/:id/submit', requireAuth, upload.single('photo'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const note = ((req.body && req.body.note) || '').trim();
  const followup = await db.prepare(`
    SELECT f.id, a.user_id AS owner_id
    FROM followups f JOIN adoptions a ON a.id = f.adoption_id
    WHERE f.id = ?
  `).get(id);
  if (!followup) return send(res, 404, 404, null, '回访记录不存在');
  const canSubmit = followup.owner_id === req.user.id || ROLE_LEVEL[req.user.role] >= 3;
  if (!canSubmit) return send(res, 403, 403, null, '无权限提交该回访');
  const img = await saveImage(req.file);
  const photo = img ? img.url : null;
  await db.prepare(`UPDATE followups SET status = 'done', note = ?, photo = ?, submitted_at = to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') WHERE id = ?`)
    .run(note || null, photo, id);
  const fresh = await db.prepare('SELECT id, status, note, photo, submitted_at FROM followups WHERE id = ?').get(id);
  send(res, 200, 0, fresh, '回访已提交');
}));

module.exports = router;

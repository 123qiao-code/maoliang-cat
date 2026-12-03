/* 猫良 · 个人中心路由（基础；后续模块扩展资助/领养/收藏列表） */
'use strict';
const express = require('express');
const { db } = require('../db');
const { requireAuth, send, isSafeUrl, asyncHandler } = require('../auth');

const router = express.Router();

// 个人中心：资料 + 我的内容统计（未读数等）
router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const g = async (sql) => (await db.prepare(sql).get(req.user.id)).c;
  const counts = {
    posts: await g('SELECT COUNT(*) c FROM posts WHERE user_id = ?'),
    fundings: await g('SELECT COUNT(*) c FROM fundings WHERE user_id = ?'),
    adoptions: await g('SELECT COUNT(*) c FROM adoptions WHERE user_id = ?'),
    favorites: await g('SELECT COUNT(*) c FROM favorites WHERE user_id = ?'),
    unread: await g('SELECT COUNT(*) c FROM messages WHERE user_id = ? AND is_read = 0'),
  };
  const { id, username, role, nickname, avatar } = req.user;
  send(res, 200, 0, { id, username, role, nickname, avatar, counts }, 'ok');
}));

// 修改昵称 / 头像（头像走 URL 白名单校验）
router.patch('/me', requireAuth, asyncHandler(async (req, res) => {
  const nickname = ((req.body && req.body.nickname) || '').trim();
  const avatar = ((req.body && req.body.avatar) || '').trim();
  if (!nickname && !avatar) return send(res, 400, 400, null, '没有要修改的内容');
  const sets = [];
  const params = [];
  if (nickname) { sets.push('nickname = ?'); params.push(nickname.slice(0, 30)); }
  if (avatar) {
    if (!isSafeUrl(avatar)) return send(res, 400, 400, null, '头像地址不合法');
    sets.push('avatar = ?'); params.push(avatar);
  }
  params.push(req.user.id);
  await db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  const u = await db.prepare('SELECT id, username, role, nickname, avatar FROM users WHERE id = ?').get(req.user.id);
  send(res, 200, 0, u, 'ok');
}));

module.exports = router;

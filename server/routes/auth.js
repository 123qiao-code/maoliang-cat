/* 猫良 · 认证路由：注册 / 登录 / 登出 / 当前用户 */
'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const {
  signToken, setTokenCookie, clearTokenCookie, send, publicUser, requireAuth, asyncHandler, createRateLimiter,
} = require('../auth');

const router = express.Router();

// 登录限流（滑动窗口，重启即清零）：按 IP 30 次/15分、按用户名 10 次/15分
const loginIpLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, keyFn: req => 'login_ip:' + (req.ip || 'unknown') });
const loginUserLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, keyFn: req => 'login_user:' + ((req.body && req.body.username) || '').trim().toLowerCase() });

// 注册（默认 role=user）
router.post('/register', asyncHandler(async (req, res) => {
  const username = ((req.body && req.body.username) || '').trim();
  const password = (req.body && req.body.password) || '';
  if (!/^[\w一-龥]{2,20}$/.test(username)) {
    return send(res, 400, 400, null, '用户名需 2-20 位（字母/数字/下划线/中文）');
  }
  if (password.length < 6 || password.length > 64) {
    return send(res, 400, 400, null, '密码长度需 6-64 位');
  }
  if (await db.prepare('SELECT id FROM users WHERE username = ?').get(username)) {
    return send(res, 409, 409, null, '用户名已存在');
  }
  const hash = await bcrypt.hash(password, 10);
  const r = await db.prepare('INSERT INTO users (username, password_hash, role, nickname) VALUES (?,?,?,?) RETURNING id')
    .run(username, hash, 'user', username);
  const u = await db.prepare('SELECT id, username, role, nickname, avatar FROM users WHERE id = ?').get(Number(r.lastInsertRowid));
  send(res, 201, 0, u, '注册成功');
}));

// 登录
router.post('/login', loginIpLimiter, loginUserLimiter, asyncHandler(async (req, res) => {
  const username = ((req.body && req.body.username) || '').trim();
  const password = (req.body && req.body.password) || '';
  const user = await db.prepare('SELECT id, username, password_hash, role, nickname, avatar, is_disabled FROM users WHERE username = ?').get(username);
  if (!user) return send(res, 401, 401, null, '用户名或密码错误');
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return send(res, 401, 401, null, '用户名或密码错误');
  if (user.is_disabled) return send(res, 403, 403, null, '账号已被禁用');
  const token = signToken(user);
  setTokenCookie(res, token);
  // body 同时返回 token：小程序 callContainer 拿不到 Set-Cookie 时也能登录
  send(res, 200, 0, { ...publicUser(user), token }, '登录成功');
}));

// 登出（清 cookie，幂等）
router.post('/logout', (req, res) => {
  clearTokenCookie(res);
  send(res, 200, 0, null, '已退出登录');
});

// 当前用户（401 = 游客，前端按游客处理）
router.get('/me', requireAuth, (req, res) => {
  send(res, 200, 0, publicUser(req.user), 'ok');
});

module.exports = router;

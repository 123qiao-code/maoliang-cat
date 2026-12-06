/* 猫良 · 认证与权限层
 * - JWT 存 httpOnly cookie（SameSite=Lax；secure=false 因为本地是 http）
 * - 五级权限：user(1) < member(2) < volunteer(3) < admin(4)
 * - optionalAuth：游客 req.user = null 后继续，绝不报错
 * - 登录限流（内存滑动窗口，重启即清零，避免测试被永久锁死）+ CSRF Origin 校验
 * - 数据库已切换为 @libsql 异步驱动，loadUser / 各守卫均为 async
 */
'use strict';
const jwt = require('jsonwebtoken');
const { db } = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '7d';
const COOKIE_NAME = 'token';

const ROLE_LEVEL = { user: 1, member: 2, volunteer: 3, admin: 4 };

// Express 4 不会捕获 async handler 的 rejection，统一用这个包裹器转成 next(err)
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function signToken(user) {
  return jwt.sign({ uid: user.id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}
function verifyToken(token) {
  try { return jwt.verify(token, JWT_SECRET); } catch (e) { return null; }
}
async function loadUser(req) {
  // 兼容两种 token 传递：云托管 callContainer 走 X-Token 头，浏览器走 httpOnly cookie
  const token = (req.headers && req.headers['x-token']) || (req.cookies && req.cookies[COOKIE_NAME]);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || !payload.uid) return null;
  const u = await db.prepare('SELECT id, username, role, nickname, avatar, is_disabled FROM users WHERE id = ?').get(payload.uid);
  return u || null;
}

function setTokenCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',   // 本地 http 默认 false；生产 https 设 COOKIE_SECURE=true
    sameSite: 'lax',
    maxAge: 7 * 24 * 3600 * 1000,
    path: '/',
  });
}
function clearTokenCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

// 统一响应 { code, data, message }
function send(res, status, code, data, message) {
  res.status(status).json({ code, data: data === undefined ? null : data, message });
}

// 对外返回的用户信息（剔除 password_hash / is_disabled 等内部字段）
function publicUser(u) {
  if (!u) return null;
  return { id: u.id, username: u.username, role: u.role, nickname: u.nickname, avatar: u.avatar };
}

// 图片 URL 白名单：http(s) 外链 或 本域 /uploads/、/api/images/ 相对路径
function isSafeUrl(u) {
  if (!u) return true;
  return /^https?:\/\//i.test(u) || /^\/(uploads\/|api\/images\/)?[A-Za-z0-9._\-\/]+$/.test(u);
}

// ---- 权限中间件（async）----
async function requireAuth(req, res, next) {
  try {
    const user = await loadUser(req);
    if (!user) return send(res, 401, 401, null, '未登录或登录已过期');
    if (user.is_disabled) return send(res, 403, 403, null, '账号已被禁用');
    req.user = user;
    next();
  } catch (e) { next(e); }
}
function requireRole(level) {
  return async (req, res, next) => {
    try {
      const user = await loadUser(req);
      if (!user) return send(res, 401, 401, null, '未登录或登录已过期');
      if (user.is_disabled) return send(res, 403, 403, null, '账号已被禁用');
      if ((ROLE_LEVEL[user.role] || 0) < level) return send(res, 403, 403, null, '无权限');
      req.user = user;
      next();
    } catch (e) { next(e); }
  };
}
const requireMember = requireRole(2);
const requireVolunteer = requireRole(3);
const requireAdmin = requireRole(4);

// 游客可访问，登录则带 user；绝不报错
async function optionalAuth(req, res, next) {
  try {
    req.user = (await loadUser(req)) || null;
    next();
  } catch (e) { next(e); }
}

// CSRF：非 GET/HEAD/OPTIONS 校验 Origin 头，跨站写操作直接 403
function originCheck(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  // 微信云托管 callContainer 走私有通道：请求带 X-WX-SERVICE 头，其 Origin（如 servicewechat.com）
  // 与后端 host 不同，浏览器 CSRF 的 Origin 校验不适用，直接放行。
  // 该自定义头无法被跨站浏览器请求伪造（非简单请求会触发 CORS 预检，且 form 跨站提交带不了自定义头）。
  if (req.headers && req.headers['x-wx-service']) return next();
  const origin = req.headers.origin;
  if (!origin) return next(); // 无 Origin（curl / 部分同源场景）放行
  let host;
  try { host = new URL(origin).host; } catch (e) { return send(res, 403, 403, null, '非法请求来源'); }
  if (host !== req.headers.host) return send(res, 403, 403, null, '跨站请求被拒绝');
  next();
}

// 简单内存滑动窗口限流（重启即清零）
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 10, keyFn }) {
  const buckets = new Map();
  return (req, res, next) => {
    const key = keyFn(req);
    const now = Date.now();
    const arr = (buckets.get(key) || []).filter(t => now - t < windowMs);
    if (arr.length >= max) {
      buckets.set(key, arr);
      console.warn(`[ratelimit] ${key} 触发限流`);
      return send(res, 429, 429, null, '尝试过于频繁，请稍后再试');
    }
    arr.push(now);
    buckets.set(key, arr);
    next();
  };
}

module.exports = {
  ROLE_LEVEL, COOKIE_NAME,
  signToken, verifyToken, loadUser, setTokenCookie, clearTokenCookie,
  send, publicUser, isSafeUrl, asyncHandler,
  requireAuth, requireMember, requireVolunteer, requireAdmin, optionalAuth,
  originCheck, createRateLimiter,
};

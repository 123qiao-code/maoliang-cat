/* 猫良 · 帖子路由：列表(分类Tab+关键词搜索)/详情/发布/编辑/删除 + 点赞/收藏 */
'use strict';
const express = require('express');
const { db, tx } = require('../db');
const { requireAuth, optionalAuth, send, asyncHandler } = require('../auth');
const { pushMessage } = require('../messages');

const router = express.Router();

const CATEGORIES = { daily: '养猫日常', rescue: '流浪救助', science: '养护科普', feedback: '领养反馈', fun: '猫咪趣事', notice: '官方公告' };
const CATEGORY_KEYS = Object.keys(CATEGORIES);

function withCatName(p) { return p ? { ...p, category_name: CATEGORIES[p.category] || p.category } : p; }

// 列表：分类 Tab + 关键词搜索 + 分页；optionalAuth 回显 liked/favorited
router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 20));
  const category = (req.query.category || '').trim();
  const keyword = (req.query.keyword || '').trim();
  const hot = req.query.sort === 'hot';

  // 动态 SQL：全部参数化，绝不把变量拼进 SQL 字符串
  const where = ['1=1'];
  const params = [];
  if (category && CATEGORY_KEYS.includes(category)) { where.push('p.category = ?'); params.push(category); }
  if (keyword) { const k = `%${keyword}%`; where.push('(p.title LIKE ? OR p.content LIKE ? OR p.tags LIKE ?)'); params.push(k, k, k); }
  const whereSql = where.join(' AND ');
  const orderSql = hot ? 'p.is_hot DESC, p.like_count DESC, p.id DESC' : 'p.id DESC';

  const total = (await db.prepare(`SELECT COUNT(*) c FROM posts p WHERE ${whereSql}`).get(...params)).c;
  const uid = req.user ? req.user.id : 0; // 未登录 uid=0，不会命中任何 likes/favorites 行 → is_liked=0
  const list = await db.prepare(`
    SELECT p.id, p.author, p.title, p.excerpt, p.category, p.tags, p.emoji, p.color, p.image,
           p.like_count, p.comment_count, p.is_hot, p.created_at,
           CASE WHEN l.id IS NULL THEN 0 ELSE 1 END AS is_liked,
           CASE WHEN f.id IS NULL THEN 0 ELSE 1 END AS is_favorited
    FROM posts p
    LEFT JOIN likes l ON l.post_id = p.id AND l.user_id = ?
    LEFT JOIN favorites f ON f.post_id = p.id AND f.user_id = ?
    WHERE ${whereSql}
    ORDER BY ${orderSql}
    LIMIT ? OFFSET ?
  `).all(uid, uid, ...params, pageSize, (page - 1) * pageSize);

  send(res, 200, 0, { list: list.map(withCatName), total, page, pageSize }, 'ok');
}));

// 发布
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const title = ((req.body && req.body.title) || '').trim();
  const content = ((req.body && req.body.content) || '').trim();
  const category = (req.body && req.body.category) || 'daily';
  if (!title) return send(res, 400, 400, null, '标题不能为空');
  if (!content) return send(res, 400, 400, null, '内容不能为空');
  if (!CATEGORY_KEYS.includes(category)) return send(res, 400, 400, null, '非法分类');
  let tagsJson = '[]';
  if (Array.isArray(req.body.tags)) {
    tagsJson = JSON.stringify(req.body.tags.map(t => String(t).trim().slice(0, 20)).filter(Boolean).slice(0, 10));
  }
  const excerpt = content.slice(0, 80);
  const image = (req.body.image && String(req.body.image).trim()) || null;
  const r = await db.prepare('INSERT INTO posts (user_id, author, title, content, excerpt, category, tags, emoji, color, image) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id')
    .run(req.user.id, req.user.nickname || req.user.username, title, content, excerpt, category, tagsJson, req.body.emoji || null, req.body.color || null, image);
  const post = await db.prepare('SELECT id, author, title, excerpt, category, tags, emoji, color, image, like_count, comment_count, is_hot, created_at FROM posts WHERE id = ?').get(Number(r.lastInsertRowid));
  send(res, 201, 0, withCatName(post), '发布成功');
}));

// 详情（optionalAuth 回显 liked/favorited + 作者 id 供前端判断能否编辑）
router.get('/:id', optionalAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const uid = req.user ? req.user.id : 0;
  const post = await db.prepare(`
    SELECT p.id, p.user_id, p.author, p.title, p.content, p.excerpt, p.category, p.tags, p.emoji, p.color, p.image,
           p.like_count, p.comment_count, p.is_hot, p.created_at,
           CASE WHEN l.id IS NULL THEN 0 ELSE 1 END AS is_liked,
           CASE WHEN f.id IS NULL THEN 0 ELSE 1 END AS is_favorited
    FROM posts p
    LEFT JOIN likes l ON l.post_id = p.id AND l.user_id = ?
    LEFT JOIN favorites f ON f.post_id = p.id AND f.user_id = ?
    WHERE p.id = ?
  `).get(uid, uid, id);
  if (!post) return send(res, 404, 404, null, '帖子不存在');
  send(res, 200, 0, withCatName(post), 'ok');
}));

function canModify(post, user) { return post && (post.user_id === user.id || user.role === 'admin'); }

// 编辑（本人或管理员）
router.patch('/:id', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const post = await db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(id);
  if (!post) return send(res, 404, 404, null, '帖子不存在');
  if (!canModify(post, req.user)) return send(res, 403, 403, null, '无权限');
  const sets = [], params = [];
  if (req.body.title !== undefined) { const v = String(req.body.title).trim(); if (!v) return send(res, 400, 400, null, '标题不能为空'); sets.push('title = ?'); params.push(v); }
  if (req.body.content !== undefined) { const v = String(req.body.content).trim(); if (!v) return send(res, 400, 400, null, '内容不能为空'); sets.push('content = ?', 'excerpt = ?'); params.push(v, v.slice(0, 80)); }
  if (req.body.category !== undefined) { if (!CATEGORY_KEYS.includes(req.body.category)) return send(res, 400, 400, null, '非法分类'); sets.push('category = ?'); params.push(req.body.category); }
  if (Array.isArray(req.body.tags)) { sets.push('tags = ?'); params.push(JSON.stringify(req.body.tags.map(t => String(t).trim().slice(0, 20)).filter(Boolean).slice(0, 10))); }
  if (!sets.length) return send(res, 400, 400, null, '没有要修改的内容');
  params.push(id);
  await db.prepare(`UPDATE posts SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  const updated = await db.prepare('SELECT id, author, title, excerpt, category, tags, emoji, color, image, like_count, comment_count, is_hot, created_at FROM posts WHERE id = ?').get(id);
  send(res, 200, 0, withCatName(updated), 'ok');
}));

// 删除（级联删除评论/点赞/收藏）
router.delete('/:id', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const post = await db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(id);
  if (!post) return send(res, 404, 404, null, '帖子不存在');
  if (!canModify(post, req.user)) return send(res, 403, 403, null, '无权限');
  await db.prepare('DELETE FROM posts WHERE id = ?').run(id);
  send(res, 200, 0, null, '已删除');
}));

// 点赞（幂等：INSERT ... ON CONFLICT DO NOTHING + rowCount 判断，事务内同步计数，防止并发/重复点击计数漂移）
router.post('/:id/like', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const post = await db.prepare('SELECT id, user_id, title FROM posts WHERE id = ?').get(id);
  if (!post) return send(res, 404, 404, null, '帖子不存在');
  await tx(async () => {
    const r = await db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?) ON CONFLICT (post_id, user_id) DO NOTHING').run(id, req.user.id);
    if (r.changes > 0) {
      await db.prepare('UPDATE posts SET like_count = like_count + 1 WHERE id = ?').run(id);
      await pushMessage({ toUserId: post.user_id, fromUserId: req.user.id, type: 'like',
        title: '有人赞了你的帖子', content: `${req.user.nickname || req.user.username} 赞了《${post.title}》`, link: '#/community', relatedId: id });
    }
  });
  const fresh = await db.prepare('SELECT like_count FROM posts WHERE id = ?').get(id);
  send(res, 200, 0, { liked: true, like_count: fresh.like_count }, '已点赞');
}));

// 取消点赞
router.delete('/:id/like', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const post = await db.prepare('SELECT id FROM posts WHERE id = ?').get(id);
  if (!post) return send(res, 404, 404, null, '帖子不存在');
  await tx(async () => {
    const r = await db.prepare('DELETE FROM likes WHERE post_id = ? AND user_id = ?').run(id, req.user.id);
    if (r.changes > 0) {
      await db.prepare('UPDATE posts SET like_count = GREATEST(0, like_count - 1) WHERE id = ?').run(id);
    }
  });
  const fresh = await db.prepare('SELECT like_count FROM posts WHERE id = ?').get(id);
  send(res, 200, 0, { liked: false, like_count: fresh.like_count }, '已取消点赞');
}));

// 收藏（幂等）
router.post('/:id/favorite', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!(await db.prepare('SELECT id FROM posts WHERE id = ?').get(id))) return send(res, 404, 404, null, '帖子不存在');
  await db.prepare('INSERT INTO favorites (post_id, user_id) VALUES (?, ?) ON CONFLICT (post_id, user_id) DO NOTHING').run(id, req.user.id);
  send(res, 200, 0, { favorited: true }, '已收藏');
}));

// 取消收藏
router.delete('/:id/favorite', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await db.prepare('DELETE FROM favorites WHERE post_id = ? AND user_id = ?').run(id, req.user.id);
  send(res, 200, 0, { favorited: false }, '已取消收藏');
}));

module.exports = router;

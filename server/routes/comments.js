/* 猫良 · 评论路由：帖子评论列表 / 发评论 / 删评论 */
'use strict';
const express = require('express');
const { db, tx } = require('../db');
const { requireAuth, send, asyncHandler } = require('../auth');
const { pushMessage } = require('../messages');

const router = express.Router();

// 评论列表（公开）
router.get('/posts/:id/comments', asyncHandler(async (req, res) => {
  const postId = Number(req.params.id);
  if (!(await db.prepare('SELECT id FROM posts WHERE id = ?').get(postId))) return send(res, 404, 404, null, '帖子不存在');
  const list = await db.prepare(`
    SELECT c.id, c.post_id, c.user_id, c.content, c.created_at, u.username, u.nickname, u.avatar
    FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ? ORDER BY c.id ASC
  `).all(postId);
  send(res, 200, 0, { list, total: list.length }, 'ok');
}));

// 发评论（事务内 comment_count+1 + 通知帖主；自己评自己不推）
router.post('/posts/:id/comments', requireAuth, asyncHandler(async (req, res) => {
  const postId = Number(req.params.id);
  const content = ((req.body && req.body.content) || '').trim();
  if (!content) return send(res, 400, 400, null, '评论不能为空');
  const post = await db.prepare('SELECT id, user_id, title FROM posts WHERE id = ?').get(postId);
  if (!post) return send(res, 404, 404, null, '帖子不存在');
  const r = await tx(async () => {
    const info = await db.prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?,?,?) RETURNING id').run(postId, req.user.id, content);
    await db.prepare('UPDATE posts SET comment_count = comment_count + 1 WHERE id = ?').run(postId);
    await pushMessage({ toUserId: post.user_id, fromUserId: req.user.id, type: 'reply',
      title: '有人评论了你的帖子', content: `${req.user.nickname || req.user.username} 评论了《${post.title}》：${content.slice(0, 50)}`, link: '#/community', relatedId: postId });
    return info;
  });
  const comment = await db.prepare(`
    SELECT c.id, c.post_id, c.user_id, c.content, c.created_at, u.username, u.nickname, u.avatar
    FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?
  `).get(Number(r.lastInsertRowid));
  send(res, 201, 0, comment, '评论成功');
}));

// 删评论（本人或管理员，事务内 comment_count-1）
router.delete('/comments/:id', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const comment = await db.prepare('SELECT id, user_id, post_id FROM comments WHERE id = ?').get(id);
  if (!comment) return send(res, 404, 404, null, '评论不存在');
  if (comment.user_id !== req.user.id && req.user.role !== 'admin') return send(res, 403, 403, null, '无权限');
  await tx(async () => {
    await db.prepare('DELETE FROM comments WHERE id = ?').run(id);
    await db.prepare('UPDATE posts SET comment_count = GREATEST(0, comment_count - 1) WHERE id = ?').run(comment.post_id);
  });
  send(res, 200, 0, null, '已删除');
}));

module.exports = router;

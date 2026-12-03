/* 猫良 · 消息中心工具 —— pushMessage 供其他模块（点赞/评论/领养/回访/资助）统一推消息
 * 说明：调用方若在 tx() 事务回调内 await pushMessage(...)，会随事务一起提交/回滚。
 */
'use strict';
const { db } = require('./db');

const MESSAGE_TYPES = ['system', 'adoption', 'followup', 'reply', 'like', 'funding'];

/**
 * 推送一条站内消息。
 * @param {object} opts
 *   toUserId   接收者（必填）
 *   fromUserId 触发者（可选；等于 toUserId 时不发，防自己刷自己）
 *   type       类型（system/adoption/followup/reply/like/funding）
 *   title, content  标题与正文
 *   link       点击跳转的 hash（可选）
 *   relatedId  关联对象 id（可选；followup 类型用于幂等去重）
 * @returns 新消息 id；被拦截 / 未插入时返回 null
 */
async function pushMessage({ toUserId, fromUserId, type, title, content, link, relatedId }) {
  // 自己不能给自己发（防刷屏）
  if (fromUserId != null && Number(toUserId) === Number(fromUserId)) return null;
  if (!toUserId || !MESSAGE_TYPES.includes(type) || !title || !content) return null;
  // followup 用 ON CONFLICT + 部分唯一索引做幂等（防逾期提醒重复推）
  const sql = type === 'followup'
    ? "INSERT INTO messages (user_id, type, title, content, link, related_id) VALUES (?,?,?,?,?,?) ON CONFLICT (user_id, type, related_id) WHERE type = 'followup' DO NOTHING RETURNING id"
    : 'INSERT INTO messages (user_id, type, title, content, link, related_id) VALUES (?,?,?,?,?,?) RETURNING id';
  const r = await db.prepare(sql).run(toUserId, type, title, content, link || null, relatedId == null ? null : relatedId);
  return r.lastInsertRowid ? Number(r.lastInsertRowid) : null;
}

module.exports = { pushMessage, MESSAGE_TYPES };

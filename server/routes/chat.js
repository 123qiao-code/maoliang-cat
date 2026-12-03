/* 猫良 · AI 问答路由：真实大模型代理（key 只在后端）+ FAQ 兜底 + 转人工 */
'use strict';
const express = require('express');
const { db } = require('../db');
const { optionalAuth, send, asyncHandler, createRateLimiter } = require('../auth');

const router = express.Router();

// 游客按 IP 10 次/分钟；登录用户按 uid 60 次/分钟（optionalAuth 先决定 req.user）
const guestLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 10, keyFn: r => 'chat_ip:' + (r.ip || 'unknown') });
const userLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 60, keyFn: r => 'chat_user:' + r.user.id });
function chatLimiter(req, res, next) { return (req.user ? userLimiter : guestLimiter)(req, res, next); }

// FAQ 关键字兜底：去标点后「直接包含」或「2 字重叠打分≥2」命中
async function faqFallback(q) {
  const norm = (s) => String(s || '').replace(/[^一-龥a-zA-Z0-9]/g, '');
  const qn = norm(q);
  if (!qn) return null;
  const faqs = await db.prepare('SELECT q, a FROM faqs ORDER BY sort ASC').all();
  let best = null, bestScore = 0;
  for (const f of faqs) {
    const fn = norm(f.q);
    if (fn.includes(qn) || qn.includes(fn)) return f.a; // 直接包含优先
    const fb = new Set();
    for (let i = 0; i < fn.length - 1; i++) fb.add(fn.slice(i, i + 2));
    let score = 0;
    for (let i = 0; i < qn.length - 1; i++) if (fb.has(qn.slice(i, i + 2))) score++;
    if (score > bestScore) { bestScore = score; best = f; }
  }
  return bestScore >= 2 ? best.a : null;
}

// 调用大模型（OpenAI 兼容接口，key 只从 process.env 读取，绝不返回给前端）
async function callLLM(message) {
  const base = process.env.AI_API_BASE || 'https://api.openai.com/v1';
  const key = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  if (!key) throw new Error('NO_KEY'); // 未配置 key → 走兜底
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000); // 15s 超时
  try {
    const resp = await fetch(base.replace(/\/+$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: '你是「猫良 · 猫咪社区」的 AI 助手小良，用温柔可爱的语气，用简体中文回答猫咪领养、云养、养护相关问题，回答简洁，一般不超过 200 字。' },
          { role: 'user', content: message },
        ],
        max_tokens: 500,
      }),
      signal: controller.signal,
    });
    if (!resp.ok) throw new Error('LLM_HTTP_' + resp.status);
    const data = await resp.json();
    const c = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    return c ? c.trim() : null;
  } finally {
    clearTimeout(timer);
  }
}

// 对话：AI → FAQ 兜底 → 转人工
router.post('/chat', optionalAuth, chatLimiter, asyncHandler(async (req, res) => {
  const q = ((req.body && req.body.message) || '').trim();
  if (!q) return send(res, 400, 400, null, '请输入问题');
  let reply, source;
  try {
    reply = await callLLM(q);
    source = 'ai';
  } catch (e) {
    // AI 失败（没配 key / 断网 / 超时）→ FAQ 兜底
    const hit = await faqFallback(q);
    if (hit) { reply = hit; source = 'faq'; }
    else { reply = '这个问题我先记下来啦～已为你转接人工志愿者，稍后会有志愿者联系你。'; source = 'human'; }
  }
  send(res, 200, 0, { reply, source }, 'ok');
}));

// FAQ 列表（公开）
router.get('/faqs', asyncHandler(async (req, res) => {
  send(res, 200, 0, { list: await db.prepare('SELECT id, q, a, sort FROM faqs ORDER BY sort ASC').all() }, 'ok');
}));

module.exports = router;

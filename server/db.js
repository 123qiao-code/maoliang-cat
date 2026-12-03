/* 猫良 · 数据库层 —— PostgreSQL（pg 连接池）
 * 通过 DATABASE_URL 环境变量连接（本地 Postgres 或 Render 托管 Postgres 均可）。
 * 约定：路由层只用 db.prepare(sql).get/all/run（async）与 tx(fn)（async）。
 * 占位符：为便于动态拼 SQL，路由层统一用 ? 占位符，本层自动转成 PostgreSQL 的 $1/$2/...
 *         （按出现顺序递增），因此每条 SQL 最终都以标准 $n 占位符发给 pg。
 * 金额一律整数分（cents）；时间一律 UTC ISO 字符串（TEXT 列）。
 */
'use strict';

const { Pool, types } = require('pg');
const { AsyncLocalStorage } = require('node:async_hooks');

// COUNT/SUM 返回 int8(BIGINT)，pg 默认当字符串解析；这里统一按 number 处理（本项目数值远小于 2^53）
types.setTypeParser(20, (val) => parseInt(val, 10));

const DATABASE_URL = process.env.DATABASE_URL || '';
const driver = 'postgresql';

// 本地连接不开 SSL；云端（Render 等）开 SSL（Render 用自签证书，关闭严格校验）
const isLocal = /(localhost|127\.0\.0\.1|::1)/.test(DATABASE_URL);
const pool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 10,
      connectionTimeoutMillis: 10000, // 连接超时 10s，避免启动时挂死
    })
  : null;

// 把 SQLite 风格 ? 占位符转成 PostgreSQL $1/$2/...（按出现顺序）
function toPg(sql) {
  let i = 0;
  return String(sql).replace(/\?/g, () => '$' + (++i));
}

/* ---------- 事务路由：tx() 内通过 AsyncLocalStorage 让 db.prepare 命中同一连接 ---------- */
const als = new AsyncLocalStorage();

async function exec(sql, args, kind) {
  const client = als.getStore();
  const result = client
    ? await client.query(sql, args || [])
    : await pool.query(sql, args || []);
  if (kind === 'get') return result.rows[0];
  if (kind === 'all') return result.rows;
  // run：rowCount = 受影响行数；若有 RETURNING id，取首行 id（等价于 SQLite lastInsertRowid）
  return {
    changes: result.rowCount != null ? result.rowCount : 0,
    lastInsertRowid: result.rows[0] && result.rows[0].id != null ? Number(result.rows[0].id) : null,
  };
}

function prepare(sql) {
  const pgSql = toPg(sql);
  return {
    get: (...args) => exec(pgSql, args, 'get'),
    all: (...args) => exec(pgSql, args, 'all'),
    run: (...args) => exec(pgSql, args, 'run'),
  };
}

// 事务助手：专用连接 BEGIN/COMMIT/ROLLBACK
async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await als.run(client, () => fn());
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw err;
  } finally {
    client.release();
  }
}

/* ---------- 建表（幂等） ---------- */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','member','volunteer','admin')),
  nickname TEXT,
  avatar TEXT,
  is_disabled INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

CREATE TABLE IF NOT EXISTS cats (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  age TEXT, gender TEXT, breed TEXT, weight TEXT, health TEXT,
  vaccine INTEGER NOT NULL DEFAULT 0,
  sterilized INTEGER NOT NULL DEFAULT 0,
  personality TEXT, habit TEXT, story TEXT,
  cover TEXT, photo TEXT,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','adopted')),
  mode TEXT NOT NULL DEFAULT 'adopt' CHECK (mode IN ('adopt','cloud')),
  is_fundable INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);
CREATE INDEX IF NOT EXISTS idx_cats_mode ON cats(mode);
CREATE INDEX IF NOT EXISTS idx_cats_fundable ON cats(is_fundable);

CREATE TABLE IF NOT EXISTS funding_needs (
  id SERIAL PRIMARY KEY,
  cat_id INTEGER NOT NULL REFERENCES cats(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('food','litter','insurance','medical')),
  goal_cents INTEGER NOT NULL CHECK (goal_cents >= 0),
  raised_cents INTEGER NOT NULL DEFAULT 0 CHECK (raised_cents >= 0),
  UNIQUE (cat_id, category)
);
CREATE INDEX IF NOT EXISTS idx_funding_needs_cat ON funding_needs(cat_id);

CREATE TABLE IF NOT EXISTS fundings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  cat_id INTEGER NOT NULL REFERENCES cats(id),
  category TEXT NOT NULL CHECK (category IN ('food','litter','insurance','medical')),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  applied_cents INTEGER NOT NULL DEFAULT 0 CHECK (applied_cents >= 0),
  excess_cents INTEGER NOT NULL DEFAULT 0 CHECK (excess_cents >= 0),
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);
CREATE INDEX IF NOT EXISTS idx_fundings_user ON fundings(user_id);
CREATE INDEX IF NOT EXISTS idx_fundings_cat ON fundings(cat_id, category);

CREATE TABLE IF NOT EXISTS funding_diaries (
  id SERIAL PRIMARY KEY,
  cat_id INTEGER NOT NULL REFERENCES cats(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  photo TEXT,
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);
CREATE INDEX IF NOT EXISTS idx_diaries_cat ON funding_diaries(cat_id, month);

CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  author TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  excerpt TEXT,
  category TEXT NOT NULL CHECK (category IN ('daily','rescue','science','feedback','fun','notice')),
  tags TEXT NOT NULL DEFAULT '[]',
  emoji TEXT, color TEXT, image TEXT,
  like_count INTEGER NOT NULL DEFAULT 0,
  comment_count INTEGER NOT NULL DEFAULT 0,
  is_hot INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
CREATE INDEX IF NOT EXISTS idx_posts_user ON posts(user_id);

CREATE TABLE IF NOT EXISTS comments (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);

CREATE TABLE IF NOT EXISTS likes (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  UNIQUE (post_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_likes_post ON likes(post_id);

CREATE TABLE IF NOT EXISTS favorites (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  UNIQUE (post_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);

CREATE TABLE IF NOT EXISTS adoptions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  cat_id INTEGER NOT NULL REFERENCES cats(id),
  contact TEXT NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','completed')),
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);
CREATE INDEX IF NOT EXISTS idx_adoptions_user ON adoptions(user_id);
CREATE INDEX IF NOT EXISTS idx_adoptions_cat ON adoptions(cat_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_adoptions_pending ON adoptions(user_id, cat_id) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS followups (
  id SERIAL PRIMARY KEY,
  adoption_id INTEGER NOT NULL REFERENCES adoptions(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','overdue')),
  note TEXT, photo TEXT, submitted_at TEXT,
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  UNIQUE (adoption_id, day)
);
CREATE INDEX IF NOT EXISTS idx_followups_adoption ON followups(adoption_id);
CREATE INDEX IF NOT EXISTS idx_followups_status ON followups(status);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  type TEXT NOT NULL CHECK (type IN ('system','adoption','followup','reply','like','funding')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  link TEXT, related_id INTEGER,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);
CREATE INDEX IF NOT EXISTS idx_messages_user ON messages(user_id, is_read);
CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_followup_idem ON messages(user_id, type, related_id) WHERE type = 'followup';

CREATE TABLE IF NOT EXISTS seasons (
  id SERIAL PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL, en TEXT NOT NULL, color TEXT NOT NULL, season TEXT NOT NULL,
  photo TEXT NOT NULL, title TEXT NOT NULL, "desc" TEXT NOT NULL, note TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS season_pages (
  id SERIAL PRIMARY KEY,
  season_id INTEGER NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  page_no INTEGER NOT NULL,
  art_key TEXT NOT NULL,
  text TEXT NOT NULL,
  UNIQUE (season_id, page_no)
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL, type TEXT NOT NULL, date TEXT NOT NULL, place TEXT NOT NULL,
  slots INTEGER NOT NULL, joined INTEGER NOT NULL DEFAULT 0,
  emoji TEXT, color TEXT, "desc" TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_signups (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  UNIQUE (event_id, user_id)
);

CREATE TABLE IF NOT EXISTS faqs (
  id SERIAL PRIMARY KEY,
  q TEXT NOT NULL, a TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS images (
  id SERIAL PRIMARY KEY,
  mime TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);
`;

// 初始化：连接可用性校验 + 建表（幂等）
async function init() {
  if (!pool) {
    throw new Error('缺少 DATABASE_URL 环境变量（连接 PostgreSQL）。请设置例如 postgres://user:pass@host:5432/dbname 后再启动。');
  }
  // 首次部署时数据库可能尚未就绪（冷启动竞态），重试几次避免 deploy 直接失败
  const MAX_RETRY = 5;
  let lastErr;
  for (let i = 0; i < MAX_RETRY; i++) {
    try {
      await pool.query(SCHEMA);
      console.log(`[db] 驱动: ${driver}`);
      return;
    } catch (e) {
      lastErr = e;
      if (i < MAX_RETRY - 1) {
        console.warn(`[db] 连接/建表失败（第 ${i + 1}/${MAX_RETRY} 次），3 秒后重试：${e.message}`);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }
  throw lastErr;
}

const db = { prepare, tx, init };

module.exports = { db, tx, init, driver };

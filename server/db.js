/* 猫良 · 数据库层 —— MySQL（mysql2 连接池，适配微信云托管）
 * 通过环境变量 MYSQL_ADDRESS / MYSQL_USERNAME / MYSQL_PASSWORD / MYSQL_DATABASE 连接。
 *
 * 约定（与旧 pg 版保持一致的对外接口，路由层无需改动）：
 *   - 路由统一用 ? 占位符 + db.prepare(sql).get/all/run(...)，全部 async。
 *   - PostgreSQL 风格的 `INSERT ... RETURNING id` 会被本层透明改写：run() 用 mysql2 的 insertId 返回。
 *   - tx(fn) 提供事务，内部用 AsyncLocalStorage 让 prepare() 命中同一连接。
 */
'use strict';

const mysql = require('mysql2/promise');
const { AsyncLocalStorage } = require('node:async_hooks');

const driver = 'mysql';
const MYSQL_ADDRESS = process.env.MYSQL_ADDRESS || '';
const MYSQL_USERNAME = process.env.MYSQL_USERNAME || '';
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || '';
const MYSQL_DATABASE = process.env.MYSQL_DATABASE || '';

// 微信云托管会注入以上四个变量；缺一不可，否则连接池为 null、启动时 init() 直接报错。
const pool = (MYSQL_ADDRESS && MYSQL_DATABASE)
  ? mysql.createPool({
      host: MYSQL_ADDRESS,
      user: MYSQL_USERNAME,
      password: MYSQL_PASSWORD,
      database: MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 10000,
      charset: 'utf8mb4',
      supportBigNumbers: true, // COUNT/SUM 产生的 BIGINT/DECIMAL 按字符串返回，对齐原 pg 驱动 int8/numeric 行为
      bigNumberStrings: true,
    })
  : null;

/* ---------- 事务路由 ---------- */
const als = new AsyncLocalStorage();

// 去掉 PostgreSQL 风格的 ' RETURNING id' 后缀（MySQL 不支持，改由 insertId 返回）
function stripReturning(sql) {
  return sql.replace(/\s+RETURNING\s+[A-Za-z0-9_"`.,\s]+$/i, '');
}

async function exec(sql, args, kind) {
  const conn = als.getStore();
  const finalSql = (kind === 'run') ? stripReturning(sql) : sql;
  const [rows] = conn
    ? await conn.query(finalSql, args || [])
    : await pool.query(finalSql, args || []);

  if (kind === 'get') return Array.isArray(rows) ? rows[0] : undefined;
  if (kind === 'all') return Array.isArray(rows) ? rows : [];
  // run：INSERT/UPDATE/DELETE → ResultSetHeader（affectedRows / insertId）
  return {
    changes: rows && rows.affectedRows != null ? Number(rows.affectedRows) : 0,
    lastInsertRowid: rows && rows.insertId ? Number(rows.insertId) : null,
  };
}

function prepare(sql) {
  return {
    get: (...args) => exec(sql, args, 'get'),
    all: (...args) => exec(sql, args, 'all'),
    run: (...args) => exec(sql, args, 'run'),
  };
}

// 事务助手：专用连接 BEGIN/COMMIT/ROLLBACK
async function tx(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await als.run(conn, () => fn());
    await conn.commit();
    return result;
  } catch (err) {
    try { await conn.rollback(); } catch (_) { /* 忽略回滚失败 */ }
    throw err;
  } finally {
    conn.release();
  }
}

/* ---------- 建表（幂等，MySQL 方言） ---------- */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(16) NOT NULL DEFAULT 'user',
  nickname VARCHAR(64),
  avatar TEXT,
  is_disabled INT NOT NULL DEFAULT 0,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  CONSTRAINT chk_users_role CHECK (role IN ('user','member','volunteer','admin'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cats (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(64) NOT NULL,
  age VARCHAR(32),
  gender VARCHAR(32),
  breed VARCHAR(64),
  weight VARCHAR(32),
  health VARCHAR(128),
  vaccine INT NOT NULL DEFAULT 0,
  sterilized INT NOT NULL DEFAULT 0,
  personality TEXT,
  habit TEXT,
  story TEXT,
  cover TEXT,
  photo TEXT,
  status VARCHAR(16) NOT NULL DEFAULT 'available',
  mode VARCHAR(16) NOT NULL DEFAULT 'adopt',
  is_fundable INT NOT NULL DEFAULT 0,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  CONSTRAINT chk_cats_status CHECK (status IN ('available','adopted')),
  CONSTRAINT chk_cats_mode CHECK (mode IN ('adopt','cloud')),
  INDEX idx_cats_mode (mode),
  INDEX idx_cats_fundable (is_fundable)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS funding_needs (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  cat_id INT NOT NULL,
  category VARCHAR(16) NOT NULL,
  goal_cents INT NOT NULL,
  raised_cents INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_funding_needs (cat_id, category),
  CONSTRAINT fk_funding_needs_cat FOREIGN KEY (cat_id) REFERENCES cats(id) ON DELETE CASCADE,
  CONSTRAINT chk_funding_needs_category CHECK (category IN ('food','litter','insurance','medical')),
  CONSTRAINT chk_funding_needs_goal CHECK (goal_cents >= 0),
  CONSTRAINT chk_funding_needs_raised CHECK (raised_cents >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS fundings (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  cat_id INT NOT NULL,
  category VARCHAR(16) NOT NULL,
  amount_cents INT NOT NULL,
  applied_cents INT NOT NULL DEFAULT 0,
  excess_cents INT NOT NULL DEFAULT 0,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  CONSTRAINT fk_fundings_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_fundings_cat FOREIGN KEY (cat_id) REFERENCES cats(id),
  CONSTRAINT chk_fundings_category CHECK (category IN ('food','litter','insurance','medical')),
  INDEX idx_fundings_user (user_id),
  INDEX idx_fundings_cat (cat_id, category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS funding_diaries (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  cat_id INT NOT NULL,
  month VARCHAR(16) NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  photo TEXT,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  CONSTRAINT fk_diaries_cat FOREIGN KEY (cat_id) REFERENCES cats(id) ON DELETE CASCADE,
  INDEX idx_diaries_cat (cat_id, month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS posts (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  author VARCHAR(64) NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  excerpt TEXT,
  category VARCHAR(16) NOT NULL,
  tags TEXT NOT NULL,
  emoji TEXT,
  color TEXT,
  image TEXT,
  like_count INT NOT NULL DEFAULT 0,
  comment_count INT NOT NULL DEFAULT 0,
  is_hot INT NOT NULL DEFAULT 0,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  CONSTRAINT fk_posts_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT chk_posts_category CHECK (category IN ('daily','rescue','science','feedback','fun','notice')),
  INDEX idx_posts_category (category),
  INDEX idx_posts_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS comments (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  content TEXT NOT NULL,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  CONSTRAINT fk_comments_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_comments_post (post_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS likes (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  UNIQUE KEY uq_likes (post_id, user_id),
  CONSTRAINT fk_likes_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_likes_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_likes_post (post_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS favorites (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  UNIQUE KEY uq_favorites (post_id, user_id),
  CONSTRAINT fk_favorites_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_favorites_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS adoptions (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  cat_id INT NOT NULL,
  contact VARCHAR(64) NOT NULL,
  message TEXT,
  status VARCHAR(16) NOT NULL DEFAULT 'pending',
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  CONSTRAINT fk_adoptions_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_adoptions_cat FOREIGN KEY (cat_id) REFERENCES cats(id),
  CONSTRAINT chk_adoptions_status CHECK (status IN ('pending','approved','rejected','completed')),
  INDEX idx_adoptions_user (user_id),
  INDEX idx_adoptions_cat (cat_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS followups (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  adoption_id INT NOT NULL,
  day INT NOT NULL,
  due_date VARCHAR(16) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending',
  note TEXT,
  photo TEXT,
  submitted_at VARCHAR(25),
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  UNIQUE KEY uq_followups (adoption_id, day),
  CONSTRAINT fk_followups_adoption FOREIGN KEY (adoption_id) REFERENCES adoptions(id) ON DELETE CASCADE,
  CONSTRAINT chk_followups_status CHECK (status IN ('pending','done','overdue')),
  INDEX idx_followups_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS messages (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(16) NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  link TEXT,
  related_id INT,
  is_read INT NOT NULL DEFAULT 0,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  CONSTRAINT fk_messages_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT chk_messages_type CHECK (type IN ('system','adoption','followup','reply','like','funding')),
  INDEX idx_messages_user (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS seasons (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  \`key\` VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(64) NOT NULL,
  en VARCHAR(64) NOT NULL,
  color VARCHAR(32) NOT NULL,
  season VARCHAR(64) NOT NULL,
  photo TEXT NOT NULL,
  title VARCHAR(255) NOT NULL,
  \`desc\` TEXT NOT NULL,
  note TEXT NOT NULL,
  sort INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS season_pages (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  season_id INT NOT NULL,
  page_no INT NOT NULL,
  art_key VARCHAR(64) NOT NULL,
  text TEXT NOT NULL,
  UNIQUE KEY uq_season_pages (season_id, page_no),
  CONSTRAINT fk_season_pages_season FOREIGN KEY (season_id) REFERENCES seasons(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS events (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  type VARCHAR(32) NOT NULL,
  date VARCHAR(32) NOT NULL,
  place VARCHAR(128) NOT NULL,
  slots INT NOT NULL,
  joined INT NOT NULL DEFAULT 0,
  emoji TEXT,
  color TEXT,
  \`desc\` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS event_signups (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  user_id INT NOT NULL,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ')),
  UNIQUE KEY uq_event_signups (event_id, user_id),
  CONSTRAINT fk_event_signups_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  CONSTRAINT fk_event_signups_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS faqs (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  q TEXT NOT NULL,
  a TEXT NOT NULL,
  sort INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS images (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  mime VARCHAR(64) NOT NULL,
  data LONGTEXT NOT NULL,
  created_at VARCHAR(25) NOT NULL DEFAULT (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

// 按分号拆分逐条执行（CREATE TABLE IF NOT EXISTS 幂等）
const SCHEMA_STATEMENTS = SCHEMA.split(';').map((s) => s.trim()).filter(Boolean);

async function init() {
  if (!pool) {
    throw new Error('缺少 MySQL 环境变量（MYSQL_ADDRESS / MYSQL_USERNAME / MYSQL_PASSWORD / MYSQL_DATABASE），无法连接数据库。');
  }
  const MAX_RETRY = 5;
  let lastErr;
  for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
    try {
      // 建表前校验版本：created_at 用了表达式默认值 DATE_FORMAT(UTC_TIMESTAMP())，仅 MySQL 8.0.13+ 支持
      const [vrows] = await pool.query('SELECT VERSION() AS v');
      const ver = (vrows && vrows[0] && vrows[0].v) || '';
      const major = parseInt(String(ver).split('.')[0], 10);
      if (!(major >= 8)) {
        throw new Error(`需要 MySQL 8.0+（当前 ${ver}）：created_at 列使用表达式默认值 DATE_FORMAT(UTC_TIMESTAMP())，仅 8.0.13+ 支持，请在云托管选择 MySQL 8.0 实例。`);
      }
      for (const stmt of SCHEMA_STATEMENTS) await pool.query(stmt);
      console.log(`[db] 驱动: ${driver}（MySQL ${ver}，已就绪）`);
      return;
    } catch (e) {
      lastErr = e;
      if (/需要 MySQL 8/.test(e.message)) break; // 版本不符，重试无意义
      if (attempt < MAX_RETRY) {
        console.warn(`[db] 连接/建表失败（第 ${attempt}/${MAX_RETRY} 次），3 秒后重试：${e.message}`);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }
  throw lastErr;
}

module.exports = { db: { prepare, tx, init }, tx, init, driver };

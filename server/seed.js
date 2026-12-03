/* 猫良 · 种子数据 —— 直接读取前端 js/data.js 迁移 + 预置账号 + 资助需求矩阵
 * 用法：npm run seed   （清空并重建全部表数据）
 */
'use strict';
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db, tx, init } = require('./db');

// 兼容性：保证 Node 下 require data.js 不报错。
// 当前 data.js 已用 typeof window !== 'undefined' 做守卫并走 module.exports，
// 本行只是双保险，防止未来 data.js 被改成浏览器-only（直接 Object.assign(window,...)）时报错。
if (typeof global.window === 'undefined') global.window = global;

const { CATS, POSTS, EVENTS, FAQS, SEASONS } = require('../js/data.js');

const PASSWORD = 'maoliang123'; // 4 个演示账号统一密码，README 说明

const CATEGORY_CODE = {
  '养猫日常': 'daily', '流浪救助': 'rescue', '养护科普': 'science',
  '领养反馈': 'feedback', '猫咪趣事': 'fun', '官方公告': 'notice',
};

// 每只猫四类 [goal_cents, raised_cents]
const FUNDING_SEED = {
  1: { food: [15000, 6000], litter: [10000, 0], insurance: [10000, 10000], medical: [15000, 4000] },
  2: { food: [15000, 15000], litter: [12000, 3000], insurance: [10000, 8000], medical: [13000, 2000] },
  3: { food: [20000, 8000], litter: [10000, 5000], insurance: [10000, 0], medical: [10000, 10000] },
  4: { food: [12000, 12000], litter: [12000, 0], insurance: [12000, 6000], medical: [14000, 3000] },
  5: { food: [15000, 5000], litter: [10000, 10000], insurance: [12000, 4000], medical: [13000, 0] },
  6: { food: [13000, 13000], litter: [12000, 2000], insurance: [13000, 7000], medical: [12000, 12000] },
};

const POST_USER = { 1: 'guest', 2: 'volunteer', 3: 'member', 4: 'guest', 5: 'admin', 6: 'member' };
const POST_OFFSET_H = { 1: 2, 2: 5, 3: 24, 4: 24, 5: 48, 6: 72 };
const POST_TAGS = {
  1: ['日常', '陪伴', '晒猫'],
  2: ['救助', '求助', '橘猫', '外伤'],
  3: ['新手', '清单', '避坑', '猫粮', '猫砂盆'],
  4: ['领养', '反馈', '奶糖'],
  5: ['开放日', '活动', '公告'],
  6: ['趣事', '监控', '跑酷'],
};
const POST_CONTENT = {
  1: '用了整整三个月，从躲床底到主动跳上床，这一步真的等了好久。刚接回家那会儿，布丁天天躲在床底，只有吃饭才肯出来。现在它已经会在我关灯后轻轻跳上床，趴在脚边陪我了。养猫的快乐，大概就是这种一点点被信任的感觉吧。',
  2: '在路口绿化带发现一只小橘猫，右后腿不敢着地，看着特别可怜。已经先带去医院检查了，医生说可能是外伤，没有骨折，先上药观察。大家遇到流浪猫受伤，可以先联系附近的救助站，不要贸然用手去抱，避免二次伤害。后续会持续更新它的恢复情况。',
  3: '整理了超全清单：猫砂盆、猫粮、猫抓板、猫碗、猫窝、逗猫棒、指甲剪、梳子、航空箱、体内外驱虫药。附避坑指南：不要买带铃铛的项圈，猫咪会烦躁；猫粮要慢慢换，避免肠胃不适。建议收藏，接猫前再对照检查一遍。',
  4: '从躲在角落到到处巡视领地，现在已经是家里的小霸主了哈哈。刚来时奶糖胆子特别小，只敢缩在猫包里。现在每天早上准时蹲在床头叫我起床，走到哪跟到哪。感谢猫良的审核和回访，让我们和奶糖的相遇这么稳妥。',
  5: '本周六庄园开放日，欢迎来撸猫！可以近距离接触云养的猫咪，还有义卖市集和科普小课堂，全部免费参加。想当志愿者的朋友也可以现场报名咨询。地址在猫良生态庄园，上午十点开始，不见不散。',
  6: '凌晨三点，它像个小疯子一样在客厅来回冲刺，笑死我了。监控里它先是蹲在沙发上，然后突然弹射起步，绕着茶几跑了三圈，最后冲进猫砂盆。猫咪半夜跑酷是精力过剩，白天多陪它玩会儿逗猫棒就好。',
};
const SEED_COMMENTS = [
  { post_id: 1, username: 'member', content: '好暖！布丁终于信任你了～' },
  { post_id: 1, username: 'volunteer', content: '被猫信任的感觉真的太好了' },
  { post_id: 1, username: 'guest', content: '我家猫也是躲了好久才亲近' },
];
const SEASON_PAGES = {
  spring: [
    ['simpleCat:long', '三月的草坪刚冒出新芽，橘白的小奶猫试探着靠近志愿者。科学救助的第一步，是理解它、靠近它，也守护这片共生的草地。'],
    ['heroScene', '春风里，一场温柔的相遇开始了——领养代替购买，让每一只小猫都回到它本该拥有的家。'],
    ['catWall', '春天是 TNR 科学绝育最忙的季节：温柔地按下流浪繁殖的暂停键，城市生态才能重新回到平衡。'],
  ],
  summer: [
    ['simpleCat:orange', '阳光透过树叶洒下斑驳的光影，树荫下的小猫和社区一起，安静地分享着同一片清凉。'],
    ['watercolorQuartet', '一碗猫粮、一盆清水，是夏天最踏实的守候，也是社区共治的温柔注脚。'],
    ['catFace', '科学喂养与定期驱虫，让人与流浪动物在同一个社区里和谐共处。'],
  ],
  autumn: [
    ['simpleCat:cherry', '金黄的银杏叶铺满台阶，志愿者轻轻记下每一只毛孩子的健康档案。'],
    ['catWall', '一下一下的梳理，是秋天里最安静的治愈，也是科学照护的一部分。'],
    ['heroScene', '换毛季里，我们用梳子替它打理，用绝育与疫苗为它挡住疾病，让城市少一分流浪的悲剧。'],
  ],
  winter: [
    ['simpleCat:swallow', '窗外飘着雪花，志愿者用毛毯裹住怕冷的小黑猫。低碳生活，也从善待每一个生命开始。'],
    ['catFace', '它探出脑袋打量这个世界——人与自然的和谐共生，就藏在这一刻的信任里。'],
    ['watercolorQuartet', '冬天，我们给它们一个温暖的家，也还给社区一份生态的安宁。'],
  ],
};

function hoursAgo(h) { return new Date(Date.now() - h * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z'); }

async function reset() {
  // 先删子表再删父表，避免触发外键约束
  const tables = ['images', 'messages', 'fundings', 'funding_diaries', 'followups', 'adoptions',
    'likes', 'favorites', 'comments', 'posts', 'event_signups', 'events',
    'season_pages', 'seasons', 'faqs', 'funding_needs', 'cats', 'users'];
  for (const t of tables) await db.prepare(`DELETE FROM ${t}`).run();
}

// 显式插入了固定 id 的表（cats/posts/events），把 SERIAL 序列拨到 max(id) 之后，避免后续自增撞主键
async function resetSequences() {
  for (const t of ['cats', 'posts', 'events']) {
    await db.prepare(`SELECT setval(pg_get_serial_sequence(?, 'id')::regclass, COALESCE((SELECT MAX(id) FROM ${t}), 1), (SELECT MAX(id) FROM ${t}) IS NOT NULL)`).get(t);
  }
}

async function seedUsers() {
  const ids = {};
  const hash = bcrypt.hashSync(PASSWORD, 10);
  const users = [
    ['guest', 'user', '游客小号'],
    ['member', 'member', '会员猫友'],
    ['volunteer', 'volunteer', '志愿者阿禾'],
    ['admin', 'admin', '猫良管理员'],
  ];
  for (const [username, role, nickname] of users) {
    const r = await db.prepare('INSERT INTO users (username, password_hash, role, nickname) VALUES (?,?,?,?) RETURNING id')
      .run(username, hash, role, nickname);
    ids[username] = Number(r.lastInsertRowid);
  }
  return ids;
}

async function seedCats() {
  for (const c of CATS) {
    await db.prepare(`INSERT INTO cats
      (id, code, name, age, gender, breed, weight, health, vaccine, sterilized, personality, habit, story, cover, photo, status, mode, is_fundable)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(c.id, c.code, c.name, c.age, c.gender, c.breed, c.weight, c.health,
        c.vaccine ? 1 : 0, c.sterilized ? 1 : 0, c.personality, c.habit, c.story,
        c.cover, c.photo, c.status, c.mode, 1); // is_fundable=1：6 猫全部可云养
  }
}

async function seedFundingNeeds() {
  for (const [catId, cats] of Object.entries(FUNDING_SEED)) {
    for (const [category, [goal, raised]] of Object.entries(cats)) {
      await db.prepare('INSERT INTO funding_needs (cat_id, category, goal_cents, raised_cents) VALUES (?,?,?,?)')
        .run(Number(catId), category, goal, raised);
    }
  }
}

async function seedPosts(userIds) {
  for (const p of POSTS) {
    await db.prepare(`INSERT INTO posts
      (id, user_id, author, title, content, excerpt, category, tags, emoji, color, like_count, comment_count, is_hot, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(p.id, userIds[POST_USER[p.id]], p.author, p.title, POST_CONTENT[p.id], p.excerpt,
        CATEGORY_CODE[p.tag], JSON.stringify(POST_TAGS[p.id]), p.emoji || 'cat', p.color,
        p.likes, p.comments, p.hot ? 1 : 0, hoursAgo(POST_OFFSET_H[p.id]));
  }
  for (const c of SEED_COMMENTS) {
    await db.prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?,?,?)')
      .run(c.post_id, userIds[c.username], c.content);
  }
}

async function seedEvents() {
  for (const e of EVENTS) {
    await db.prepare('INSERT INTO events (id, title, type, date, place, slots, joined, emoji, color, "desc") VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(e.id, e.title, e.type, e.date, e.place, e.slots, e.joined, e.emoji, e.color, e.desc);
  }
}

async function seedFaqs() {
  for (let i = 0; i < FAQS.length; i++) {
    const f = FAQS[i];
    await db.prepare('INSERT INTO faqs (q, a, sort) VALUES (?,?,?)').run(f.q, f.a, i);
  }
}

async function seedSeasons() {
  for (let i = 0; i < SEASONS.length; i++) {
    const s = SEASONS[i];
    const r = await db.prepare('INSERT INTO seasons (key, name, en, color, season, photo, title, "desc", note, sort) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id')
      .run(s.key, s.name, s.en, s.color, s.season, s.photo, s.title, s.desc, s.note, i);
    const seasonId = Number(r.lastInsertRowid);
    const pages = SEASON_PAGES[s.key] || [];
    for (let pi = 0; pi < pages.length; pi++) {
      const [artKey, text] = pages[pi];
      await db.prepare('INSERT INTO season_pages (season_id, page_no, art_key, text) VALUES (?,?,?,?)')
        .run(seasonId, pi + 1, artKey, text);
    }
  }
}

async function seedMessages(userIds) {
  for (const uid of Object.values(userIds)) {
    await db.prepare("INSERT INTO messages (user_id, type, title, content, link) VALUES (?, 'system', ?, ?, ?)")
      .run(uid, '欢迎来到猫良', '欢迎加入猫良 · 猫咪社区，用爱终结流浪，领养代替购买。', '#/home');
  }
}

async function seed() {
  await tx(async () => {
    await reset();
    const userIds = await seedUsers();
    await seedCats();
    await seedFundingNeeds();
    await seedPosts(userIds);
    await seedEvents();
    await seedFaqs();
    await seedSeasons();
    await seedMessages(userIds);
    await resetSequences();
  });
  console.log('✅ 种子数据写入完成：4 账号 / 6 猫 / 24 资助需求 / 6 帖 / 4 活动 / 6 FAQ / 4 季 12 页');
}

module.exports = { seed };

// 直接 node server/seed.js 运行时才自动执行；被 server.js require 时只导出 seed 供“空库自动灌种”使用
if (require.main === module) {
  (async () => {
    try {
      await init();
      await seed();
      process.exit(0); // 连接池会保持空闲连接，显式退出避免挂起
    } catch (e) {
      console.error('[seed] 失败：', e);
      process.exit(1);
    }
  })();
}

/* 猫良 · 猫咪社区 — 应用逻辑 */
(function () {
  'use strict';

  const app = document.getElementById('app');
  const header = document.getElementById('siteHeader');
  const navLinks = document.getElementById('navLinks');
  const navToggle = document.getElementById('navToggle');
  const { CATS, POSTS, EVENTS, FAQS, ROLES, PLATFORM_STATS, SOCIAL_VALUE_STATS, SEASONS } = window;
  const I = Art.icon;

  // ---------- 工具 ----------
  function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function doodle() {
    return `<svg class="doodle-line" viewBox="0 0 120 10" xmlns="http://www.w3.org/2000/svg"><path d="M2 6 Q30 1 60 6 T118 5" fill="none" stroke="#8BA8C4" stroke-width="2.5" stroke-linecap="round"/></svg>`;
  }
  // 真实猫咪照片（带拍立得质感，照片缺失时回退到手绘头像）
  function catPhoto(c, cls) {
    if (c.photo) {
      return `<img class="cat-photo ${cls || ''}" src="${c.photo}" alt="${esc(c.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
              <span class="cat-photo-fallback" style="display:none">${Art.catFace(c.cover)}</span>`;
    }
    return Art.catFace(c.cover);
  }

  // 首页杂志感照片拼贴
  function heroCollage() {
    const cats = CATS.slice(0, 3);
    const lines = ['想被你带回家', '今天也想晒太阳', '乖乖等一个新家'];
    const cards = cats.map((c, i) => `
      <div class="collage-card collage-card-${i + 1}">
        <img src="${c.photo || ''}" alt="${esc(c.name)}">
        <span class="collage-caption">${esc(c.name)} · ${lines[i]}</span>
      </div>`).join('');
    return `
      <div class="hero-collage">
        <span class="collage-blob blob-mint"></span>
        <span class="collage-blob blob-mist"></span>
        <span class="collage-blob blob-lilac"></span>
        ${cards}
        <span class="collage-sticker">LOVE<br>MEOW</span>
        <span class="collage-scribble">喵～</span>
        <svg class="collage-arrow" viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#5579A3" stroke-width="2.5" stroke-linecap="round">
          <path d="M4 46 Q32 58 58 34 Q70 23 88 18"/>
          <path d="M78 14 L90 17 L84 28"/>
        </svg>
      </div>`;
  }

  // ---------- 导航 ----------
  const NAV = [
    { key: 'home', label: '首页' },
    { key: 'adopt', label: '领养平台' },
    { key: 'community', label: '社区贴吧' },
    { key: 'events', label: '公益预约' },
    { key: 'cloud', label: '云养猫咪' },
    { key: 'ai', label: 'AI 问答' },
  ];

  // ---------- 页面：首页 ----------
  function viewHome() {
    const modules = [
      { icon: 'heart', title: '领养交互平台', desc: '从相识到回家，每一步都陪你慢慢走。猫咪档案、送养发布、双向私聊和回访，让相遇更稳妥。', tags: ['猫咪档案', '发布送养', '留言私聊', '审核回访'], route: 'adopt' },
      { icon: 'chat', title: '社区贴吧', desc: '晒猫、求助、分享小确幸，和懂猫的人说说话。', tags: ['图文视频', '话题分类', '点赞评论', '轻领养帖'], route: 'community' },
      { icon: 'calendar', title: '公益信息发布', desc: '线下活动、志愿者招募、在线预约，把一点点时间变成大大的温柔。', tags: ['活动发布', '志愿招募', '在线预约', '名单导出'], route: 'events' },
      { icon: 'paw', title: '云养流浪猫', desc: '隔着屏幕也能照顾一只小猫，每一笔善意都有迹可循。', tags: ['专属编号', '四类资助', '阶梯金额', '公益凭证'], route: 'cloud' },
      { icon: 'star', title: 'AI 智能问答', desc: '小良 24 小时在线，领养、云养、养护疑问随时问。', tags: ['对话问答', '图文解答', '知识库', '转人工'], route: 'ai' },
      { icon: 'shield', title: '五级用户体系', desc: '游客到管理员分层管理，让社区长久又安心。', tags: ['游客', '会员', '志愿者', '管理员'], route: 'roles' },
    ];
    const moduleHTML = modules.map((m, i) => `
      <article class="bento-card bento-${i + 1} reveal" data-route="${m.route}" style="transition-delay:${i * 60}ms">
        <span class="bento-num">0${i + 1}</span>
        <div class="bento-icon">${I(m.icon)}</div>
        <h3 class="bento-title">${m.title}</h3>
        <p class="bento-desc">${m.desc}</p>
        <div class="bento-tags">${m.tags.map(t => `<span class="mini-tag">${t}</span>`).join('')}</div>
        <span class="bento-go">去看看 ${I('arrow', 16)}</span>
      </article>`).join('');
    const statsHTML = PLATFORM_STATS.map((s, i) => `
      <div class="stat"><span class="stat-index">0${i + 1}</span><div class="stat-value">${s.value}<span class="suffix">${s.suffix}</span></div><span class="stat-label">${s.label}</span></div>`).join('');
    const featured = CATS.slice(0, 3).map(c => `
      <article class="cat-card reveal" data-cat="${c.id}">
        <div class="cat-cover" style="background:${c.cover}">
          <span class="cat-badge">${c.mode === 'cloud' ? '云养中' : '待领养'}</span>
          <span class="cat-code">${c.code}</span>
          ${catPhoto(c)}
        </div>
        <div class="cat-body">
          <div class="cat-name-row"><span class="cat-name">${esc(c.name)}</span><span class="cat-meta">${esc(c.age)} · ${esc(c.gender)}</span></div>
          <p class="cat-persona">${esc(c.personality)}</p>
          <div class="cat-foot"><div class="cat-tags"><span class="cat-status-dot ok">${esc(c.breed)}</span></div><span class="go">了解 TA →</span></div>
        </div>
      </article>`).join('');

    return `
    <section class="hero">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <span class="hero-kicker"><span class="dot"></span>MAO LIANG · CAT LOVERS CLUB</span>
          <h1 class="hero-title">给流浪的它<br><span class="hero-title-accent">一个暖暖的家<span class="hero-title-mark">。</span></span></h1>
          <div class="hero-pinyin">GEI LIU LANG DE TA · MAO LIANG</div>
          <p class="hero-lead">猫良，是领养、云养、社区和公益活动的小小集合地。我们相信，每一只小猫，都值得被好好喜欢。</p>
          <div class="hero-actions">
            <a href="#/adopt" class="btn btn-primary">遇见它们 ${I('arrow', 18)}</a>
            <a href="#/cloud" class="btn btn-ghost">云养一只猫</a>
          </div>
          <div class="hero-note"><span class="note-tape">今日小提示</span>领养代替购买，每一份喜欢都算数。</div>
        </div>
        ${heroCollage()}
      </div>
      <div class="hero-ticker">
        <div class="ticker-track">
          <span>领养代替购买</span><i>✿</i><span>云养看得见</span><i>✿</i><span>每一只都值得被爱</span><i>✿</i><span>把温柔变成日常</span><i>✿</i>
          <span>领养代替购买</span><i>✿</i><span>云养看得见</span><i>✿</i><span>每一只都值得被爱</span><i>✿</i><span>把温柔变成日常</span><i>✿</i>
        </div>
      </div>
    </section>

    <section class="stats-strip"><div class="wrap"><div class="stats-ticket">${statsHTML}</div></div></section>

    <section class="stats-strip eco-strip">
      <div class="wrap">
        <div class="eco-head reveal">
          <span class="eyebrow">Social value · 人与自然和谐共生</span>
          <h2 class="section-title" style="font-size:28px;margin-top:8px">我们的社会价值答卷</h2>
          <p class="section-sub" style="margin-top:6px">科学救助、生态平衡、低碳生活——领养代替购买，也是在守护城市与自然。</p>
        </div>
        <div class="eco-stats">
          ${SOCIAL_VALUE_STATS.map((s, i) => `
            <div class="eco-stat reveal" style="transition-delay:${i * 70}ms">
              <span class="eco-stat-icon">${I(s.icon, 22)}</span>
              <div class="stat-value">${s.value}<span class="suffix">${s.suffix}</span></div>
              <span class="stat-label">${s.label}</span>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head reveal">
          <div><span class="eyebrow">What we do</span><h2 class="section-title">这些小事，一起做才温暖</h2><p class="section-sub">从救助到陪伴，六个角落串起猫良的日常</p></div>
        </div>
        <div class="bento">${moduleHTML}</div>
      </div>
    </section>

    <section class="section" style="padding-top:0">
      <div class="wrap">
        <div class="section-head reveal">
          <div><span class="eyebrow">Meet the cats</span><h2 class="section-title">正在等家的它们</h2><p class="section-sub">温柔的小家伙们，期待与你相遇</p></div>
          <a href="#/adopt" class="more-link">查看全部 ${I('arrow', 16)}</a>
        </div>
        <div class="feature-shelf">${featured}</div>
      </div>
    </section>

    <section class="section" style="padding-top:0">
      <div class="wrap">
        <div class="section-head reveal">
          <div><span class="eyebrow">Cat family</span><h2 class="section-title">认识我们的小伙伴</h2><p class="section-sub">每一张小脸，都有一个等待被听见的故事</p></div>
          <span class="tape-note">摸摸头 🐾</span>
        </div>
        <div class="journal-board reveal">${Art.catWall(CATS)}</div>
      </div>
    </section>

    <section class="section" style="padding-top:0">
      <div class="wrap">
        <div class="section-head reveal">
          <div><span class="eyebrow">Four seasons</span><h2 class="section-title">猫良的四季手记</h2><p class="section-sub">志愿者与猫咪的春夏秋冬，点进去看看一整年的温柔</p></div>
          <span class="tape-note">LOVE &#38; PEACE 🐾</span>
        </div>
        <a class="seasons-entry reveal" href="#/seasons" data-route="seasons">
          <div class="seasons-entry-strip">
            ${SEASONS.map(s => `<div class="se-preview" style="--sc:${s.color}"><img src="${s.photo}" alt="${s.season}志愿者与猫"><span>${s.name} · ${s.season.split('·')[1].trim()}</span></div>`).join('')}
          </div>
          <div class="seasons-entry-foot"><span>${I('book', 20)} 翻开猫良的四季手册</span><span class="se-enter">进入手册 ${I('arrow', 18)}</span></div>
        </a>
      </div>
    </section>

    <section class="section" style="padding-top:0">
      <div class="wrap">
        <div class="story-band reveal">
          <div><h3>一杯咖啡的钱，能改变一只猫的一生</h3><p>云养计划让远方的你也能参与照顾庄园里的流浪猫，每月公示资金去向与猫咪近况，让善意看得见。</p></div>
          <div class="story-photo"><img src="${(CATS[1] || CATS[0]).photo || ''}" alt="被温柔照顾的猫咪"></div>
          <a href="#/cloud" class="btn">加入云养 ${I('arrow', 18)}</a>
        </div>
      </div>
    </section>`;
  }

  // ---------- 页面：领养平台 ----------
  function viewAdopt(filter) {
    const list = filter && filter !== 'all' ? CATS.filter(c => c.status === filter) : CATS;
    const tabs = [['all','全部猫咪'],['available','待领养'],['cloud','云养中']].map(([k,v]) =>
      `<button class="filter-tab ${(!filter && k === 'all') || filter === k ? 'active' : ''}" data-filter="${k}">${v}</button>`).join('');
    const cards = list.length ? list.map(c => `
      <article class="cat-card reveal" data-cat="${c.id}">
        <div class="cat-cover polaroid" style="background:${c.cover}">
          <span class="cat-badge ${c.mode === 'cloud' ? 'cloud' : ''}">${c.mode === 'cloud' ? '云养中' : '待领养'}</span>
          <span class="cat-code">${c.code}</span>
          ${catPhoto(c)}
        </div>
        <div class="cat-body">
          <div class="cat-name-row"><span class="cat-name">${esc(c.name)}</span><span class="cat-meta">${esc(c.age)} · ${esc(c.gender)}</span></div>
          <p class="cat-persona">${esc(c.personality)}</p>
          <div class="cat-tags"><span class="cat-status-dot ok">${c.vaccine ? '已疫苗' : '疫苗中'}</span><span class="cat-status-dot wait">${c.sterilized ? '已绝育' : '未绝育'}</span><span class="mini-tag">${esc(c.weight)}</span></div>
          <div class="cat-foot"><span class="muted" style="font-size:12px">${esc(c.breed)}</span><span class="go">查看档案 →</span></div>
        </div>
      </article>`).join('')
      : `<div class="empty"><div class="em">🐾</div><h3>暂时没有这类猫咪</h3><p>新的小伙伴正在路上，敬请期待</p></div>`;
    return `
    <section class="page-hero">
      <span class="eyebrow">Adoption platform</span>
      <h1>来领养一只小可爱</h1>
      <p>猫咪档案、公开留言、一对一私聊和温柔审核，让每一次相遇，都稳稳地走向一个家。</p>
      ${doodle()}
    </section>
    <section class="section" style="padding-top:24px">
      <div class="wrap">
        <div class="filter-tabs">${tabs}</div>
        <div class="cat-grid">${cards}</div>
      </div>
    </section>`;
  }

  // ---------- 页面：社区贴吧 ----------
  let communityState = { category: '', keyword: '' };
  const TOPIC_TABS = [
    ['', '全部'], ['daily', '养猫日常'], ['rescue', '流浪救助'], ['science', '养护科普'],
    ['feedback', '领养反馈'], ['fun', '猫咪趣事'], ['notice', '官方公告'],
  ];
  // 时间戳 → 相对时间（后端存 UTC ISO，前端转「x 分钟前」）
  function relTime(iso) {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    if (!t) return '';
    const diff = Date.now() - t;
    const m = Math.floor(diff / 60000);
    if (m < 1) return '刚刚';
    if (m < 60) return m + ' 分钟前';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' 小时前';
    const d = Math.floor(h / 24);
    if (d < 30) return d + ' 天前';
    return new Date(t).toLocaleDateString('zh-CN');
  }
  // 归一化：静态兜底字段(likes/comments/tag/hot) 与后端字段(like_count/comment_count/category_name/is_hot) 统一
  function np(p) {
    return {
      id: p.id,
      author: p.author || '猫友',
      color: p.color || '#A9D5C6',
      title: p.title,
      excerpt: p.excerpt || String(p.content || '').slice(0, 80),
      content: p.content || '',
      image: p.image || '',
      tag: p.category_name || p.tag || '养猫日常',
      likes: p.like_count != null ? p.like_count : (p.likes || 0),
      comments: p.comment_count != null ? p.comment_count : (p.comments || 0),
      liked: !!p.is_liked,
      fav: !!p.is_favorited,
      hot: p.is_hot != null ? !!p.is_hot : !!p.hot,
      date: p.created_at ? relTime(p.created_at) : (p.date || ''),
    };
  }
  function postCardsHTML(posts) {
    const list = (posts || []).map(np);
    if (!list.length) return `<div class="empty"><div class="em">🐾</div><h3>还没有帖子</h3><p>换个分类或关键词试试吧</p></div>`;
    return list.map(p => `
      <article class="post-card reveal" data-post="${p.id}" onclick="App.openPost(${p.id})">
        <div class="post-top">
          <div class="post-avatar" style="background:${p.color}">${Art.catFace(p.color, { scale: .3 })}</div>
          <div><div class="post-author">${esc(p.author)}</div><div class="post-date">${esc(p.date)}</div></div>
          <span class="post-tag">${esc(p.tag)}</span>
        </div>
        <h3 class="post-title">${esc(p.title)}</h3>
        <p class="post-excerpt">${esc(p.excerpt)}</p>
        ${p.image ? `<img class="post-image" src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">` : ''}
        <div class="post-foot">
          <button type="button" class="like-btn ${p.liked ? 'liked' : ''} ${p.hot ? 'post-hot' : ''}" onclick="App.toggleLike(event, ${p.id})">${I('heart',16)} <span class="count">${p.likes}</span></button>
          <button type="button" class="comment-btn" onclick="App.openPost(event, ${p.id})">${I('chat',16)} <span class="count">${p.comments}</span></button>
          <button type="button" class="fav-btn ${p.fav ? 'fav' : ''}" onclick="App.toggleFavorite(event, ${p.id})">${I('star',16)} <span class="count">${p.fav ? '已收藏' : '收藏'}</span></button>
        </div>
      </article>`).join('');
  }
  function commentItemHTML(c) {
    const name = c.nickname || c.username || '猫友';
    const u = Store.user();
    const canDelete = u && (String(u.id) === String(c.user_id) || u.role === 'admin');
    return `<div class="comment-item" data-comment="${c.id}" data-post="${c.post_id}">
      <div class="comment-head">
        <span class="comment-name">${esc(name)}</span>
        <span class="comment-time">${esc(relTime(c.created_at))}</span>
        ${canDelete ? `<button type="button" class="comment-del" onclick="App.deleteComment(${c.id})">删除</button>` : ''}
      </div>
      <p class="comment-text">${esc(c.content)}</p>
    </div>`;
  }
  function viewCommunity() {
    const filtered = communityState.category || communityState.keyword;
    const chips = TOPIC_TABS.map(([k, v]) => `<span class="topic-chip ${communityState.category === k ? 'active' : ''}" data-cat="${k}" onclick="App.pickTopic('${k}')">${v}</span>`).join('');
    const grid = filtered ? `<div class="empty"><div class="em">🐾</div><h3>加载中…</h3></div>` : postCardsHTML(Store.posts());
    return `
    <section class="page-hero">
      <span class="eyebrow">Community</span>
      <h1>猫良唠嗑角</h1>
      <p>晒猫、求助、分享小确幸，和懂猫的人，把日子聊得暖乎乎。</p>
      ${doodle()}
    </section>
    <section class="section" style="padding-top:24px">
      <div class="wrap">
        <div class="compose-bar reveal">
          <div class="post-avatar" style="background:var(--yellow)">${Art.catFace('#F0DC96',{scale:.3})}</div>
          <span class="ph" style="cursor:pointer" onclick="App.compose()">分享你和猫咪的故事吧…</span>
          <button type="button" class="btn btn-primary" onclick="App.compose()">发布 ${I('arrow',16)}</button>
        </div>
        <div class="search-bar reveal">
          <span class="search-icon">🔍</span>
          <input id="postSearch" class="search-input" placeholder="搜索标题 / 内容 / 标签，回车或稍候自动搜索" value="${esc(communityState.keyword)}" oninput="App.onPostSearch(this)" onkeydown="if(event.key==='Enter'){App.doSearch(this)}">
          ${communityState.keyword ? `<button type="button" class="search-clear" onclick="App.clearSearch()">×</button>` : ''}
        </div>
        <div class="topic-row reveal">${chips}</div>
        <div class="post-grid" id="postGrid">${grid}</div>
      </div>
    </section>`;
  }

  // 加载帖子列表（分类 + 关键词都走后端，结果只替换 #postGrid，绝不整页 render）
  async function loadPosts() {
    const grid = document.getElementById('postGrid');
    if (!grid) return;
    grid.innerHTML = `<div class="empty"><div class="em">🐾</div><h3>加载中…</h3></div>`;
    try {
      const d = await API.posts.list({ category: communityState.category, keyword: communityState.keyword, pageSize: 100 });
      const list = (d && d.list) || [];
      Store.apply({ posts: list }, true); // 静默同步，不触发 onChange 整页重绘
      grid.innerHTML = postCardsHTML(list);
      observeReveals();
    } catch (e) {
      grid.innerHTML = `<div class="empty"><div class="em">😿</div><h3>加载失败</h3><p>${esc(e.message)}</p></div>`;
    }
  }
  // 分类 Tab：只改 chip 高亮 + 局部刷新帖子容器
  function pickTopic(key) {
    communityState.category = key;
    document.querySelectorAll('.topic-chip').forEach(ch => ch.classList.toggle('active', ch.dataset.cat === key));
    loadPosts();
  }
  // 搜索：输入防抖 300ms，避免每敲一个字就发请求
  function onPostSearch(el) {
    clearTimeout(onPostSearch._t);
    onPostSearch._t = setTimeout(() => { communityState.keyword = (el.value || '').trim(); loadPosts(); }, 300);
  }
  function doSearch(el) {
    clearTimeout(onPostSearch._t);
    communityState.keyword = (el.value || '').trim();
    loadPosts();
  }
  function clearSearch() {
    communityState.keyword = '';
    const input = document.getElementById('postSearch');
    if (input) input.value = '';
    loadPosts();
  }
  // 点赞/取消点赞：局部切换红心与数字，绝不整页 render
  async function toggleLike(event, id) {
    if (event) event.stopPropagation();
    if (!Store.user()) { openLogin(); return; }
    const btn = event && event.target ? event.target.closest('.like-btn') : null;
    const liked = btn ? btn.classList.contains('liked') : !!((Store.posts().find(x => String(x.id) === String(id)) || {}).is_liked);
    try {
      const r = liked ? await API.posts.unlike(id) : await API.posts.like(id);
      const post = Store.posts().find(x => String(x.id) === String(id));
      if (post) { post.is_liked = r.liked; post.like_count = r.like_count; }
      document.querySelectorAll(`[data-post="${id}"] .like-btn`).forEach(b => {
        b.classList.toggle('liked', r.liked);
        const c = b.querySelector('.count'); if (c) c.textContent = r.like_count;
      });
    } catch (e) { toast(e.message); }
  }
  // 收藏/取消收藏：局部切换星标与文案
  async function toggleFavorite(event, id) {
    if (event) event.stopPropagation();
    if (!Store.user()) { openLogin(); return; }
    const btn = event && event.target ? event.target.closest('.fav-btn') : null;
    const fav = btn ? btn.classList.contains('fav') : !!((Store.posts().find(x => String(x.id) === String(id)) || {}).is_favorited);
    try {
      const r = fav ? await API.posts.unfavorite(id) : await API.posts.favorite(id);
      const post = Store.posts().find(x => String(x.id) === String(id));
      if (post) post.is_favorited = r.favorited;
      document.querySelectorAll(`[data-post="${id}"] .fav-btn`).forEach(b => {
        b.classList.toggle('fav', r.favorited);
        const c = b.querySelector('.count'); if (c) c.textContent = r.favorited ? '已收藏' : '收藏';
      });
      toast(r.favorited ? '已收藏' : '已取消收藏');
    } catch (e) { toast(e.message); }
  }
  // 帖子详情 + 评论区（弹窗内局部加载，不整页 render）
  async function openPost(event, id) {
    if (event) event.stopPropagation();
    openModal(`<p style="text-align:center;color:var(--muted);padding:40px 0">加载中…</p>`);
    let post, comments;
    try {
      const [pd, cd] = await Promise.all([API.posts.detail(id), API.posts.comments(id)]);
      post = pd; comments = (cd && cd.list) || [];
    } catch (e) { toast(e.message); closeModal(); return; }
    const p = np(post);
    const u = Store.user();
    const canDelete = u && (String(u.id) === String(post.user_id) || u.role === 'admin');
    const list = comments.length
      ? comments.map(commentItemHTML).join('')
      : `<div class="empty"><div class="em">💬</div><h3>还没有评论</h3><p>来做第一个留言的猫友吧</p></div>`;
    openModal(`
      <div data-post="${p.id}">
        <button class="modal-close" onclick="App.closeModal()">×</button>
        <div class="post-top">
          <div class="post-avatar" style="background:${p.color}">${Art.catFace(p.color, { scale: .3 })}</div>
          <div><div class="post-author">${esc(p.author)}</div><div class="post-date">${esc(p.date)}</div></div>
          <span class="post-tag">${esc(p.tag)}</span>
          ${canDelete ? `<button type="button" class="post-del" onclick="App.deletePost(${p.id})">删除帖子</button>` : ''}
        </div>
        <h3 class="post-title">${esc(p.title)}</h3>
        <p class="post-detail-content">${esc(p.content || p.excerpt)}</p>
        ${p.image ? `<img class="post-detail-image" src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">` : ''}
        <div class="post-foot">
          <button type="button" class="like-btn ${p.liked ? 'liked' : ''}" onclick="App.toggleLike(event, ${p.id})">${I('heart',16)} <span class="count">${p.likes}</span></button>
          <button type="button" class="fav-btn ${p.fav ? 'fav' : ''}" onclick="App.toggleFavorite(event, ${p.id})">${I('star',16)} <span class="count">${p.fav ? '已收藏' : '收藏'}</span></button>
          <span class="muted">${I('chat',16)} <span class="comment-count">${p.comments}</span></span>
        </div>
        <div class="modal-section">
          <h4>评论 <span id="commentCount">${comments.length}</span></h4>
          <div class="comment-list" id="commentList">${list}</div>
          <div class="comment-form">
            <input id="commentInput" placeholder="写下你的评论…" onkeydown="if(event.key==='Enter')App.submitComment(${p.id})">
            <button type="button" class="btn btn-primary" onclick="App.submitComment(${p.id})">发布</button>
          </div>
        </div>
      </div>`);
  }
  // 发评论：成功后局部插入新评论节点 + 清空输入 + 同步计数，绝不整页 render
  async function submitComment(id) {
    if (!Store.user()) { openLogin(); toast('请先登录再评论'); return; }
    const input = document.getElementById('commentInput');
    const content = (input ? input.value : '').trim();
    if (!content) { toast('评论不能为空'); return; }
    try {
      const c = await API.posts.comment(id, content);
      const list = document.getElementById('commentList');
      if (list) {
        if (list.querySelector('.empty')) list.innerHTML = '';
        list.insertAdjacentHTML('beforeend', commentItemHTML(c));
      }
      if (input) input.value = '';
      const post = Store.posts().find(x => String(x.id) === String(id));
      let newCount = null;
      if (post) {
        const cur = post.comment_count != null ? post.comment_count : (post.comments || 0);
        newCount = cur + 1;
        post.comment_count = newCount;
      }
      if (newCount != null) {
        document.querySelectorAll(`[data-post="${id}"] .comment-btn .count`).forEach(el => el.textContent = newCount);
        const cc = document.getElementById('commentCount'); if (cc) cc.textContent = newCount;
        const mc = document.querySelector(`[data-post="${id}"] .comment-count`); if (mc) mc.textContent = newCount;
      }
      toast('评论成功');
    } catch (e) { toast(e.message); }
  }
  // 删除评论：确认后调 API，成功后局部移除节点并减计数，绝不整页 render
  async function deleteComment(id) {
    if (!confirm('确定要删除这条评论吗？')) return;
    try {
      await API.comments.delete(id);
      const el = document.querySelector(`.comment-item[data-comment="${id}"]`);
      const postId = el ? el.dataset.post : null;
      if (el) el.remove();
      if (postId) {
        const dec = sp => { const n = parseInt(sp.textContent, 10); if (!isNaN(n)) sp.textContent = Math.max(0, n - 1); };
        document.querySelectorAll(`[data-post="${postId}"] .comment-btn .count`).forEach(dec);
        const mc = document.querySelector(`[data-post="${postId}"] .comment-count`); if (mc) dec(mc);
        const cc = document.getElementById('commentCount'); if (cc) dec(cc);
        const post = Store.posts().find(x => String(x.id) === String(postId));
        if (post) post.comment_count = Math.max(0, (post.comment_count != null ? post.comment_count : post.comments) - 1);
      }
      toast('评论已删除');
    } catch (e) { toast(e.message); }
  }
  // 删除帖子：仅作者本人或 admin；确认后调 API，成功后关弹窗 + 局部刷新列表
  async function deletePost(id) {
    if (!confirm('确定要删除这篇帖子吗？相关评论会一并删除。')) return;
    try {
      await API.posts.remove(id);
      closeModal();
      toast('帖子已删除');
      loadPosts(); // 只刷新帖子列表容器，不整页 render
    } catch (e) { toast(e.message); }
  }

  // ---------- 页面：公益预约 ----------
  function viewEvents() {
    const cards = EVENTS.map(e => `
      <article class="event-card reveal">
        <div class="event-cover" style="background:${e.color}"><span class="event-type">${esc(e.type)}</span><span class="emoji-art">${emojiFor(e.emoji)}</span></div>
        <div class="event-body">
          <h3 class="event-title">${esc(e.title)}</h3>
          <div class="event-meta">${I('calendar')} ${esc(e.date)}　·　${I('home')} ${esc(e.place)}</div>
          <p class="event-desc">${esc(e.desc)}</p>
          <div class="progress"><div class="progress-fill" style="width:${Math.round(e.joined/e.slots*100)}%"></div></div>
          <div class="progress-text"><span>已报名 ${e.joined} 人</span><span>名额 ${e.slots} 人</span></div>
          <div class="event-actions"><button class="btn btn-primary btn-block" onclick="App.joinEvent(${e.id}, this)">立即预约报名</button></div>
        </div>
      </article>`).join('');
    return `
    <section class="page-hero">
      <span class="eyebrow">Events & volunteers</span>
      <h1>一起做点温暖的小事</h1>
      <p>参加活动、成为志愿者，把一点点时间，变成它们的一点点幸福。</p>
      ${doodle()}
    </section>
    <section class="section" style="padding-top:24px">
      <div class="wrap"><div class="event-grid">${cards}</div></div>
    </section>`;
  }

  // ---------- 页面：云养 ----------
  let fundingState = { cat: null, categories: [], selected: '', amount: 50 };
  const FUND_CATEGORIES = [
    { key: 'food', name: '猫粮资助', icon: 'bowl', color: '#F0DC96', desc: '一份猫粮，一份温饱', badge: '绿色环保' },
    { key: 'litter', name: '猫砂资助', icon: 'home', color: '#D9E4F5', desc: '干净的家，从猫砂开始', badge: '低碳生活' },
    { key: 'insurance', name: '猫咪保险', icon: 'shield', color: '#A8C99A', desc: '为意外多一份保障', badge: '安心守护' },
    { key: 'medical', name: '就医专项', icon: 'heart', color: '#A9D5C6', desc: '守护每一次康复', badge: '生命关怀' },
  ];
  const FUND_AMOUNTS = [20, 30, 50, 100];
  function centsToYuan(c) { return (c / 100).toFixed(2).replace(/\.00$/, ''); }
  function openCloudCat(id) { location.hash = '#/cloud/' + id; }

  // 四类资助矩阵（局部区域，不用 .reveal，避免提交后局部重渲染时被隐藏）
  function fundingMatrixHTML(st) {
    const metaOf = k => FUND_CATEGORIES.find(f => f.key === k) || {};
    const cards = st.categories.map(c => {
      const m = metaOf(c.category);
      const full = c.full;
      const clickAttr = full ? '' : `onclick="App.selectFundCategory('${c.category}')"`;
      return `
        <div class="fund-cat-card ${st.selected === c.category ? 'selected' : ''} ${full ? 'full' : ''}" data-fund-cat="${c.category}" ${clickAttr}>
          <div class="fund-cat-head">
            <span class="fund-cat-icon" style="background:${m.color || '#eee'}">${I(m.icon || 'paw')}</span>
            <div class="fund-cat-title"><div class="fund-cat-name">${esc(c.name)}${m.badge ? ` <span class="fund-badge">${esc(m.badge)}</span>` : ''}</div><div class="fund-cat-desc">${esc(m.desc || '')}</div></div>
            ${full ? '<span class="fund-full-tag">已筹满</span>' : `<span class="fund-pct">${c.percent}%</span>`}
          </div>
          <div class="progress"><div class="progress-fill" style="width:${c.percent}%"></div></div>
          <div class="progress-text"><span>已筹 ¥<span class="fund-raised">${centsToYuan(c.raised_cents)}</span></span><span>目标 ¥<span class="fund-goal">${centsToYuan(c.goal_cents)}</span></span></div>
        </div>`;
    }).join('');
    const amounts = FUND_AMOUNTS.map(a => `<button type="button" class="amount-btn ${st.amount === a ? 'active' : ''}" data-amount="${a}" onclick="App.selectFundAmount(${a})">¥${a}</button>`).join('');
    const selectedCat = st.categories.find(c => c.category === st.selected);
    const noSelection = !selectedCat || selectedCat.full;
    return `
      <div class="fund-cat-grid">${cards}</div>
      <div class="section-head" style="margin-top:32px"><div><h3 class="section-title" style="font-size:26px">选择资助金额</h3><p class="section-sub">也可输入自定义金额，单笔上限 10000 元</p></div></div>
      <div class="amount-row">${amounts}</div>
      <div class="fund-custom"><input id="fundCustom" type="number" min="1" max="10000" step="1" placeholder="自定义金额（元）" value="${st.amount}" oninput="App.setFundAmount(this)"></div>
      <div style="text-align:center;margin:14px 0 20px">
        <button type="button" id="fundSubmit" class="btn btn-primary" ${noSelection ? 'disabled' : ''} onclick="App.doFund()">${noSelection ? '请选择未筹满的项目' : '确认资助 ¥' + st.amount}</button>
      </div>
      <div class="cloud-note">${I('shield')} <span>每笔资助生成电子公益凭证；超额部分单独标记，绝不让善意超筹浪费。</span></div>`;
  }

  // 拉取某只猫的四类资助聚合，只填充 #fundingMatrix，不整页 render
  async function loadFunding(id) {
    const box = document.getElementById('fundingMatrix');
    if (!box) return;
    box.innerHTML = `<div class="empty"><div class="em">🐾</div><h3>加载中…</h3></div>`;
    try {
      const d = await API.cats.funding(id);
      const cats = (d && d.categories) || [];
      let selected = '';
      const firstOpen = cats.find(c => !c.full);
      if (firstOpen) selected = firstOpen.category;
      fundingState = { cat: d.cat, categories: cats, selected, amount: fundingState.amount || 50 };
      box.innerHTML = fundingMatrixHTML(fundingState);
    } catch (e) {
      box.innerHTML = `<div class="empty"><div class="em">😿</div><h3>加载失败</h3><p>${esc(e.message)}</p></div>`;
    }
  }

  function viewCloud(param) {
    // 详情页：某只猫的四类资助矩阵
    if (param) {
      const cat = Store.cats().find(x => String(x.id) === String(param));
      if (!cat) {
        return `<section class="page-hero"><span class="eyebrow">Cloud adoption</span><h1>没找到这只猫咪</h1><p>它可能已经被领养啦。</p><a href="#/cloud" class="btn btn-ghost">← 返回云养列表</a></section>`;
      }
      return `
      <section class="page-hero cloud-hero">
        <span class="eyebrow">Cloud adoption</span>
        <h1>云养 ${esc(cat.name)}</h1>
        <p>四类资助独立筹集，缺哪类补哪类。每一笔爱心都有迹可循。</p>
        <a href="#/cloud" class="btn btn-ghost">← 返回云养列表</a>
      </section>
      <section class="section" style="padding-top:20px">
        <div class="wrap">
          <div class="cloud-cat-hero reveal">
            <div class="cat-cover polaroid" style="background:${cat.cover}"><span class="cat-badge cloud">云养中</span><span class="cat-code">${esc(cat.code)}</span>${catPhoto(cat)}</div>
            <div class="cloud-cat-info">
              <h2 class="section-title">${esc(cat.name)}</h2>
              <p class="cloud-cat-story">${esc(cat.story || cat.personality || '')}</p>
              <div class="cloud-cat-meta">${esc(cat.age || '')} · ${esc(cat.gender || '')} · ${esc(cat.breed || '')}</div>
            </div>
          </div>
          <div class="section-head reveal" style="margin-top:32px"><div><h2 class="section-title">选择资助项目</h2><p class="section-sub">四类项目进度独立，绿色代表可以继续资助</p></div></div>
          <div id="fundingMatrix"><div class="empty"><div class="em">🐾</div><h3>加载中…</h3></div></div>
        </div>
      </section>`;
    }
    // 列表页：可云养的猫咪
    const cloudCats = Store.cats().filter(c => c.mode === 'cloud');
    const cards = cloudCats.length ? cloudCats.map(c => `
      <article class="cat-card reveal" onclick="App.openCloudCat(${c.id})">
        <div class="cat-cover polaroid" style="background:${c.cover}">
          <span class="cat-badge cloud">云养中</span><span class="cat-code">${esc(c.code)}</span>${catPhoto(c)}
        </div>
        <div class="cat-body">
          <div class="cat-name-row"><span class="cat-name">${esc(c.name)}</span><span class="cat-meta">${esc(c.age)} · ${esc(c.gender)}</span></div>
          <p class="cat-persona">${esc(c.story || c.personality)}</p>
          <div class="cat-foot"><span class="muted" style="font-size:12px">${esc(c.health || '健康状况良好')}</span><span class="go">查看资助项目 →</span></div>
        </div>
      </article>`).join('')
      : `<div class="empty"><div class="em">🐾</div><h3>暂无可云养的猫咪</h3></div>`;
    return `
    <section class="page-hero cloud-hero">
      <span class="eyebrow">Cloud adoption</span>
      <h1>云养一只小猫咪</h1>
      <p>庄园里的小家伙由我们照顾，远方的你定向资助。每一笔善意，都会变成碗里的粮、身上的药和暖暖的窝。</p>
      ${doodle()}
    </section>
    <section class="section" style="padding-top:20px">
      <div class="wrap">
        <div class="section-head reveal"><div><h2 class="section-title">正在被云养的它们</h2><p class="section-sub">点进一只猫，看看它的四类资助项目</p></div></div>
        <div class="cat-grid">${cards}</div>
      </div>
    </section>`;
  }

  // 选择资助类别（只重渲染矩阵这个局部区域）
  function selectFundCategory(key) {
    const c = fundingState.categories.find(x => x.category === key);
    if (!c || c.full) return;
    fundingState.selected = key;
    const box = document.getElementById('fundingMatrix');
    if (box) box.innerHTML = fundingMatrixHTML(fundingState);
  }
  // 选择金额：不改结构，只切按钮高亮 + 更新提交按钮文案
  function selectFundAmount(a) {
    fundingState.amount = a;
    document.querySelectorAll('.amount-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.amount) === a));
    const input = document.getElementById('fundCustom');
    if (input) input.value = a;
    updateFundSubmit();
  }
  function setFundAmount(el) {
    let v = parseInt(el.value, 10);
    if (!Number.isInteger(v) || v < 1) v = 0;
    fundingState.amount = v;
    document.querySelectorAll('.amount-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.amount) === v));
    updateFundSubmit();
  }
  function updateFundSubmit() {
    const btn = document.getElementById('fundSubmit');
    if (!btn) return;
    const selectedCat = fundingState.categories.find(c => c.category === fundingState.selected);
    const a = fundingState.amount;
    const invalidAmount = !Number.isInteger(a) || a < 1 || a > 10000;
    let disabled = false, text = '确认资助 ¥' + a;
    if (!selectedCat) { disabled = true; text = '请选择资助项目'; }
    else if (selectedCat.full) { disabled = true; text = '该项目已筹满'; }
    else if (invalidAmount) { disabled = true; text = '请输入正确的金额'; }
    btn.disabled = disabled;
    btn.textContent = text;
  }
  // 提交资助：成功后仅重渲染 #fundingMatrix（详情页局部区域），进度条/已筹/满额即时刷新
  async function doFund() {
    const st = fundingState;
    if (!st.cat) { toast('请先选择猫咪'); return; }
    const selected = st.categories.find(c => c.category === st.selected);
    if (!selected) { toast('请先选择资助项目'); return; }
    if (selected.full) { toast('该项目已筹满，请选择其它项目'); return; }
    const amount = st.amount;
    if (!Number.isInteger(amount) || amount < 1) { toast('请输入正确的资助金额'); return; }
    if (amount > 10000) { toast('单笔资助上限 10000 元'); return; }
    try {
      const r = await API.fundings.create({ cat_id: st.cat.id, category: selected.category, amount_cents: amount * 100 });
      const updated = r.category;
      const idx = st.categories.findIndex(c => c.category === updated.category);
      if (idx >= 0) st.categories[idx] = updated;
      if (updated.full && st.selected === updated.category) st.selected = ''; // 该类已满，取消选中
      const box = document.getElementById('fundingMatrix');
      if (box) box.innerHTML = fundingMatrixHTML(st);
      toast(r.funding && r.funding.excess_cents > 0
        ? `资助成功，¥${(r.funding.applied_cents / 100).toFixed(2)} 已入账（超额 ¥${(r.funding.excess_cents / 100).toFixed(2)} 已标记）`
        : '资助成功，感谢你的爱心！');
    } catch (e) { toast(e.message); }
  }

  // ---------- 页面：AI 问答 ----------
  function viewAI() {
    const faqs = FAQS.map(f => `
      <div class="faq-item" onclick="App.toggleFaq(this)">
        <div class="faq-q">${esc(f.q)}</div>
        <div class="faq-a">${esc(f.a)}</div>
      </div>`).join('');
    return `
    <section class="page-hero">
      <span class="eyebrow">AI assistant</span>
      <h1>小良在线答疑</h1>
      <p>领养、云养、养护的各种小问号，随时丢给小良，24 小时都在线。</p>
      ${doodle()}
    </section>
    <section class="section" style="padding-top:24px">
      <div class="wrap chat-layout">
        <div class="chat-window">
          <div class="chat-head">
            <div class="chat-bot">${Art.catFace('#A8C99A',{scale:.28})}</div>
            <div><h3>小良 · AI 助手 <span class="online-dot"></span><span style="font-size:12px;color:var(--muted)">在线</span></h3><p>有问题尽管问，答不上来帮你转人工</p></div>
          </div>
          <div class="chat-body" id="chatBody">
            <div class="msg bot">你好呀～我是小良 🐾 关于领养流程、云养资助、猫咪养护，或者想参加活动，都可以问我！</div>
            <div class="msg bot">你可以试试点击右侧的常见问题，或者直接打字问我。</div>
          </div>
          <div class="chat-input">
            <input id="chatInput" placeholder="输入你的问题…" onkeydown="if(event.key==='Enter')App.sendChat()">
            <button onclick="App.sendChat()" aria-label="发送">${I('send')}</button>
          </div>
        </div>
        <div class="faq-panel">
          <h3>常见问题</h3>
          ${faqs}
        </div>
      </div>
    </section>`;
  }

  // ---------- 页面：五级权限 ----------
  function viewRoles() {
    const cards = ROLES.map((r, i) => `
      <div class="role-card reveal" style="background:${r.color};transition-delay:${i*60}ms">
        <div class="role-icon">${I(['paw','chat','star','heart','shield'][i])}</div>
        <div class="role-name">${r.name}</div>
        <div class="role-desc">${r.desc}</div>
      </div>`).join('');
    return `
    <section class="page-hero">
      <span class="eyebrow">User roles</span>
      <h1>五级用户小档案</h1>
      <p>分层管理，各司其职，让猫良社区长久、安心地运转下去。</p>
      ${doodle()}
    </section>
    <section class="section" style="padding-top:24px">
      <div class="wrap">
        <div class="role-grid">${cards}</div>
        <div class="cloud-note reveal" style="margin-top:40px;background:#EAF4F0;border-color:var(--mist);color:var(--ink-soft)">${I('star')} <span>注册时区分 5 个独立入口，注册后自动分配对应权限。会员与志愿者权益将持续拓展，管理员拥有全平台最高权限。</span></div>
      </div>
    </section>`;
  }

  // ---------- 页面：猫良的四季手记 ----------
  function viewSeasons() {
    const cards = SEASONS.map((s, i) => `
      <article class="season-card reveal" style="--sc:${s.color};transition-delay:${i*80}ms">
        <div class="season-photo">
          <img src="${s.photo}" alt="${s.season} · 志愿者与猫咪">
          <span class="season-badge">${s.name}</span>
          <span class="season-photo-tape"></span>
        </div>
        <div class="season-body">
          <span class="season-en">${s.en}</span>
          <h3>${s.title}</h3>
          <p class="season-desc">${s.desc}</p>
          <div class="season-note">${I('paw', 16)} <span>${s.note}</span></div>
          <button type="button" class="btn btn-ghost season-read-btn" onclick="App.openSeasonBook('${s.key}')">翻开绘本 ${I('arrow', 16)}</button>
        </div>
      </article>`).join('');
    const tabs = SEASONS.map(s => `<button class="season-tab" type="button" data-season-jump="${s.key}" style="--sc:${s.color}">${s.name}</button>`).join('');
    return `
    <section class="page-hero seasons-hero">
      <span class="eyebrow">Four Seasons Journal</span>
      <h1>猫良的四季手记</h1>
      <p>一年四季，志愿者与猫咪相伴的点点滴滴。翻开这一页，看看那些藏在时光里的温柔。</p>
      <div class="season-tabs">${tabs}</div>
      ${doodle()}
    </section>
    <section class="section seasons-body">
      <div class="wrap">
        <div class="seasons-list">${cards}</div>
        <div class="seasons-quote reveal">
          <span class="quote-mark">“</span>
          <p>四季流转，陪伴不变。<br>谢谢每一位志愿者，把平凡的日子过成了猫咪的温柔岁月。</p>
          <span class="quote-by">—— 猫良志愿者团队</span>
        </div>
      </div>
    </section>`;
  }

  // ---------- 四季绘本翻页 ----------
  let seasonBookState = { season: null, pages: [], index: 0 };
  // art_key → 手绘 SVG（形如 simpleCat:long / heroScene / catWall / watercolorQuartet / catFace）
  function seasonArt(key) {
    const parts = String(key || '').split(':');
    const method = parts[0], arg = parts[1];
    switch (method) {
      case 'simpleCat': return Art.simpleCat(arg || 'long');
      case 'catFace': return Art.catFace(arg || '#A9D5C6');
      case 'heroScene': return Art.heroScene();
      case 'catWall': return Art.catWall(Store.cats());
      case 'watercolorQuartet': return Art.watercolorQuartet();
      default: return Art.simpleCat('long');
    }
  }
  // 设置绘本画布并强制显示内部 .reveal（watercolorQuartet 等返回带 reveal 的 HTML）
  function setSeasonArt(artBox, artKey) {
    artBox.innerHTML = seasonArt(artKey);
    artBox.querySelectorAll('.reveal').forEach(el => el.classList.add('show'));
  }
  function openSeasonBook(key) {
    openModal(`<p style="text-align:center;color:var(--muted);padding:40px 0">加载中…</p>`);
    API.seasons.detail(key).then(season => {
      seasonBookState = { season, pages: (season && season.pages) || [], index: 0 };
      renderSeasonBook();
    }).catch(e => { toast(e.message); closeModal(); });
  }
  function renderSeasonBook() {
    const st = seasonBookState;
    if (!st.season || !st.pages.length) { toast('这本绘本还没有内容'); closeModal(); return; }
    const p = st.pages[st.index];
    const last = st.pages.length - 1;
    openModal(`
      <button class="modal-close" onclick="App.closeModal()">×</button>
      <div class="season-book" style="--sc:${st.season.color}">
        <div class="season-book-head">
          <span class="season-en">${esc(st.season.en || '')}</span>
          <h3>${esc(st.season.title || '')}</h3>
          <span class="season-book-sub">${esc(st.season.season || '')}</span>
        </div>
        <div class="season-book-stage">
          <button type="button" class="season-flip prev" id="seasonPrev" ${st.index === 0 ? 'disabled' : ''} onclick="App.seasonFlip(-1)">${I('arrow', 22)}</button>
          <div class="season-book-page">
            <div class="season-book-art" id="seasonBookArt"></div>
            <p class="season-book-text" id="seasonBookText">${esc(p.text)}</p>
            <span class="season-book-page-no" id="seasonBookPage">${st.index + 1} / ${st.pages.length}</span>
          </div>
          <button type="button" class="season-flip next" id="seasonNext" ${st.index === last ? 'disabled' : ''} onclick="App.seasonFlip(1)">${I('arrow', 22)}</button>
        </div>
      </div>`);
    const artBox = document.getElementById('seasonBookArt');
    if (artBox) setSeasonArt(artBox, p.art_key);
  }
  // 翻页：只更新绘本局部 DOM（图片 + 文字 + 页码 + 按钮态），绝不整页 render
  function seasonFlip(delta) {
    const st = seasonBookState;
    const next = st.index + delta;
    if (next < 0 || next >= st.pages.length) return;
    st.index = next;
    const p = st.pages[next];
    const artBox = document.getElementById('seasonBookArt');
    const textBox = document.getElementById('seasonBookText');
    const pageBox = document.getElementById('seasonBookPage');
    if (artBox) setSeasonArt(artBox, p.art_key);
    if (textBox) textBox.textContent = p.text;
    if (pageBox) pageBox.textContent = (next + 1) + ' / ' + st.pages.length;
    const prev = document.getElementById('seasonPrev');
    const nextBtn = document.getElementById('seasonNext');
    if (prev) prev.disabled = next === 0;
    if (nextBtn) nextBtn.disabled = next === st.pages.length - 1;
  }

  // ---------- 消息中心 ----------
  let messageState = { type: '' };
  const MESSAGE_TYPES = { system: '系统通知', adoption: '领养', followup: '回访', reply: '回复', like: '点赞', funding: '资助' };
  const MESSAGE_TABS = [['', '全部'], ['system', '系统'], ['adoption', '领养'], ['followup', '回访'], ['reply', '回复'], ['like', '点赞'], ['funding', '资助']];
  function messageItemHTML(m) {
    return `<div class="message-item ${m.is_read ? '' : 'unread'}" data-msg="${m.id}" data-link="${esc(m.link || '')}" onclick="App.readMessage(${m.id}, this)">
      <div class="message-head">
        <span class="message-type">${esc(MESSAGE_TYPES[m.type] || m.type)}</span>
        <span class="message-title">${esc(m.title)}</span>
        ${m.is_read ? '' : '<span class="message-dot"></span>'}
      </div>
      <p class="message-content">${esc(m.content)}</p>
      <span class="message-time">${esc(relTime(m.created_at))}</span>
    </div>`;
  }
  function viewMessages() {
    const u = Store.user();
    const tabs = MESSAGE_TABS.map(([k, v]) => `<span class="topic-chip ${messageState.type === k ? 'active' : ''}" data-msgtype="${k}" onclick="App.pickMsgType('${k}')">${v}</span>`).join('');
    if (!u) {
      return `<section class="page-hero"><span class="eyebrow">Message center</span><h1>消息中心</h1><p>登录后即可查看领养、回访、点赞、评论等消息。</p>${doodle()}</section>
      <section class="section"><div class="wrap"><div class="empty"><div class="em">🔔</div><h3>请先登录</h3><p>登录后就能看到你的消息啦</p><button type="button" class="btn btn-primary" onclick="App.openLogin()">去登录</button></div></div></section>`;
    }
    return `
    <section class="page-hero">
      <span class="eyebrow">Message center</span>
      <h1>消息中心</h1>
      <p>领养进度、回访提醒、点赞评论，都在这里轻轻提醒你。</p>
      ${doodle()}
    </section>
    <section class="section" style="padding-top:24px">
      <div class="wrap">
        <div class="message-toolbar reveal">
          <div class="topic-row" style="margin-bottom:0">${tabs}</div>
          <button type="button" class="btn btn-ghost" onclick="App.readAllMessages()">全部已读</button>
        </div>
        <div class="message-list" id="messageList"><div class="empty"><div class="em">🔔</div><h3>加载中…</h3></div></div>
      </div>
    </section>`;
  }
  async function loadMessages() {
    const box = document.getElementById('messageList');
    if (!box) return;
    box.innerHTML = `<div class="empty"><div class="em">🔔</div><h3>加载中…</h3></div>`;
    try {
      const d = await API.messages.list({ type: messageState.type, pageSize: 100 });
      const list = (d && d.list) || [];
      box.innerHTML = list.length ? list.map(messageItemHTML).join('') : `<div class="empty"><div class="em">📭</div><h3>没有消息</h3><p>这里空空如也</p></div>`;
    } catch (e) {
      box.innerHTML = `<div class="empty"><div class="em">😿</div><h3>加载失败</h3><p>${esc(e.message)}</p></div>`;
    }
  }
  function pickMsgType(key) {
    messageState.type = key;
    document.querySelectorAll('.topic-chip[data-msgtype]').forEach(ch => ch.classList.toggle('active', ch.dataset.msgtype === key));
    loadMessages();
  }
  async function readMessage(id, el) {
    if (!el) return;
    if (el.classList.contains('unread')) {
      try {
        await API.messages.read(id);
        el.classList.remove('unread');
        const dot = el.querySelector('.message-dot'); if (dot) dot.remove();
        // 本地扣减未读总数并更新红点
        const unread = Store.unread();
        if (unread && unread.total > 0) { unread.total--; if (unread[messageState.type] > 0) unread[messageState.type]--; }
        updateNavUnread();
      } catch (e) { toast(e.message); }
    }
    const link = el.dataset.link;
    if (link) location.hash = link;
  }
  async function readAllMessages() {
    try {
      await API.messages.readAll();
      const unread = Store.unread();
      if (unread) { unread.total = 0; MESSAGE_TABS.forEach(([k]) => { if (k) unread[k] = 0; }); }
      document.querySelectorAll('.message-item.unread').forEach(el => { el.classList.remove('unread'); const d = el.querySelector('.message-dot'); if (d) d.remove(); });
      updateNavUnread();
      toast('已全部标记为已读');
    } catch (e) { toast(e.message); }
  }
  // 顶部「消息」红点：total>0 亮起
  function updateNavUnread() {
    const badge = document.getElementById('navUnread');
    if (!badge) return;
    const unread = Store.unread();
    const total = unread && unread.total ? unread.total : 0;
    badge.textContent = total > 99 ? '99+' : (total > 0 ? total : '');
    badge.classList.toggle('show', total > 0);
  }

  // ---------- 管理工作台（志愿者/管理员） ----------
  let adminState = { tab: '' };
  const ADOPTION_STATUS = { pending: '待审核', approved: '已通过', rejected: '已婉拒', completed: '已完成' };
  function viewAdmin() {
    const u = Store.user();
    const isStaff = u && (u.role === 'volunteer' || u.role === 'admin');
    const isAdmin = u && u.role === 'admin';
    if (!isStaff) {
      return `<section class="page-hero"><span class="eyebrow">Workbench</span><h1>管理工作台</h1><p>此页面仅对志愿者和管理员开放。</p>${doodle()}</section>
      <section class="section"><div class="wrap"><div class="empty"><div class="em">🔒</div><h3>无权限</h3><p>请用 volunteer 或 admin 账号登录后访问</p><button type="button" class="btn btn-primary" onclick="App.openLogin()">去登录</button></div></div></section>`;
    }
    const tabs = [
      { key: 'adoptions', label: '领养审核', show: true },
      { key: 'followups', label: '回访追踪', show: true },
      { key: 'fundings', label: '资金看板', show: isAdmin },
      { key: 'users', label: '用户管理', show: isAdmin },
    ].filter(t => t.show);
    const keys = tabs.map(t => t.key);
    if (!keys.includes(adminState.tab)) adminState.tab = keys[0]; // 角色切换后若残留越权 Tab，自动回退
    const active = adminState.tab;
    return `
    <section class="page-hero">
      <span class="eyebrow">Workbench</span>
      <h1>管理工作台</h1>
      <p>领养审核、回访追踪、资金统计与用户管理，一站式打理。</p>
      ${doodle()}
    </section>
    <section class="section" style="padding-top:24px">
      <div class="wrap">
        <div class="topic-row">${tabs.map(t => `<span class="topic-chip ${active === t.key ? 'active' : ''}" data-admintab="${t.key}" onclick="App.pickAdminTab('${t.key}')">${t.label}</span>`).join('')}</div>
        <div id="adminContent"><div class="empty"><div class="em">📋</div><h3>加载中…</h3></div></div>
      </div>
    </section>`;
  }
  async function loadAdminTab() {
    const box = document.getElementById('adminContent');
    if (!box) return;
    const tab = adminState.tab || 'adoptions';
    box.innerHTML = `<div class="empty"><div class="em">📋</div><h3>加载中…</h3></div>`;
    try {
      if (tab === 'adoptions') await renderAdoptionsTab(box);
      else if (tab === 'followups') await renderFollowupsTab(box);
      else if (tab === 'fundings') await renderFundingsTab(box);
      else if (tab === 'users') await renderUsersTab(box);
    } catch (e) {
      box.innerHTML = `<div class="empty"><div class="em">😿</div><h3>加载失败</h3><p>${esc(e.message)}</p></div>`;
      toast(e.message);
    }
  }
  function pickAdminTab(key) {
    adminState.tab = key;
    document.querySelectorAll('.topic-chip[data-admintab]').forEach(ch => ch.classList.toggle('active', ch.dataset.admintab === key));
    loadAdminTab();
  }
  // 领养审核
  function adoptionRowHTML(a) {
    const pending = a.status === 'pending';
    return `<div class="admin-item" data-adoption="${a.id}">
      <div class="admin-item-head">
        <span class="admin-item-title">${esc(a.nickname || a.username)} 申请领养 ${esc(a.cat_name)}</span>
        <span class="admin-status ${pending ? 'pending' : 'done'}">${esc(ADOPTION_STATUS[a.status] || a.status)}</span>
      </div>
      <div class="admin-item-meta">猫咪编号 ${esc(a.cat_code)} · 联系方式 ${esc(a.contact)}</div>
      ${a.message ? `<p class="admin-item-msg">${esc(a.message)}</p>` : ''}
      ${pending ? `<div class="admin-item-actions">
        <button type="button" class="btn btn-primary" onclick="App.approveAdoption(${a.id}, this)">通过</button>
        <button type="button" class="btn btn-ghost" onclick="App.rejectAdoption(${a.id}, this)">婉拒</button>
      </div>` : ''}
    </div>`;
  }
  async function renderAdoptionsTab(box) {
    const d = await API.adoptions.list();
    const list = (d && d.list) || [];
    const pending = list.filter(a => a.status === 'pending');
    if (!list.length) { box.innerHTML = `<div class="empty"><div class="em">📭</div><h3>暂无申请</h3><p>还没有人提交领养申请</p></div>`; return; }
    box.innerHTML = (pending.length
      ? `<div class="admin-hint">待审核 ${pending.length} 条</div>` + pending.map(adoptionRowHTML).join('')
      : `<div class="empty"><div class="em">✅</div><h3>暂无待审核</h3><p>所有申请都已处理完毕</p></div>`)
      + (list.some(a => a.status !== 'pending') ? `<h4 class="admin-subtitle">已处理</h4>` + list.filter(a => a.status !== 'pending').map(adoptionRowHTML).join('') : '');
  }
  async function approveAdoption(id, btn) {
    const row = btn ? btn.closest('.admin-item') : null;
    try {
      await API.adoptions.update(id, { status: 'approved' });
      if (row) {
        const s = row.querySelector('.admin-status'); if (s) { s.textContent = '已通过'; s.classList.remove('pending'); s.classList.add('done'); }
        const acts = row.querySelector('.admin-item-actions'); if (acts) acts.remove();
      }
      toast('已生成回访计划');
    } catch (e) { toast(e.message); }
  }
  async function rejectAdoption(id, btn) {
    const row = btn ? btn.closest('.admin-item') : null;
    try {
      await API.adoptions.update(id, { status: 'rejected' });
      if (row) {
        const s = row.querySelector('.admin-status'); if (s) { s.textContent = '已婉拒'; s.classList.remove('pending'); s.classList.add('done'); }
        const acts = row.querySelector('.admin-item-actions'); if (acts) acts.remove();
      }
      toast('已婉拒该申请');
    } catch (e) { toast(e.message); }
  }
  // 回访追踪
  function followupRowHTML(f) {
    const overdue = f.status === 'overdue';
    const evidence = (f.note || f.photo)
      ? `<div class="followup-evidence">${f.photo ? `<img class="followup-photo" src="${f.photo}" alt="回访照片" loading="lazy">` : ''}${f.note ? `<p class="followup-note">${esc(f.note)}</p>` : ''}</div>`
      : `<span class="muted" style="font-size:12px">暂无回访提交</span>`;
    return `<div class="admin-item ${overdue ? 'overdue' : ''}" data-followup="${f.id}">
      <div class="admin-item-head">
        <span class="admin-item-title">${esc(f.cat_name)} · 第 ${f.day} 天回访</span>
        <span class="admin-status ${overdue ? 'overdue' : 'pending'}">${overdue ? '已逾期' : '待回访'}</span>
      </div>
      <div class="admin-item-meta">编号 ${esc(f.cat_code)} · 应回访 ${esc(f.due_date)}</div>
      ${evidence}
    </div>`;
  }
  async function renderFollowupsTab(box) {
    const d = await API.followups.list();
    const list = (d && d.list) || [];
    const shown = list.filter(f => f.status === 'overdue' || f.status === 'pending');
    box.innerHTML = shown.length
      ? shown.map(followupRowHTML).join('')
      : `<div class="empty"><div class="em">🐾</div><h3>暂无待处理回访</h3><p>所有回访都已完成或未到时间</p></div>`;
  }
  // 资金看板（仅 admin）
  function fundCellHTML(c) {
    return `<div class="fund-cell ${c.full ? 'full' : ''}">
      <div class="fund-cell-name">${esc(c.name)}</div>
      <div class="fund-cell-bar"><div class="fund-cell-fill" style="width:${c.percent}%"></div></div>
      <div class="fund-cell-nums">已筹 ¥${centsToYuan(c.raised_cents)} / ¥${centsToYuan(c.goal_cents)}</div>
      ${c.excess_cents > 0 ? `<div class="fund-cell-excess">超额 ¥${centsToYuan(c.excess_cents)}</div>` : ''}
    </div>`;
  }
  function fundCatHTML(row) {
    return `<div class="admin-fund-card">
      <div class="admin-fund-head"><span class="admin-item-title">${esc(row.cat_name)}</span><span class="muted">${esc(row.cat_code)}</span></div>
      <div class="admin-fund-grid">${row.categories.map(fundCellHTML).join('')}</div>
      <div class="admin-fund-total">合计：已筹 ¥${centsToYuan(row.total_raised_cents)} / 目标 ¥${centsToYuan(row.total_goal_cents)}${row.total_excess_cents > 0 ? ` · 超额 ¥${centsToYuan(row.total_excess_cents)}` : ''}</div>
    </div>`;
  }
  async function renderFundingsTab(box) {
    const d = await API.admin.fundings();
    const list = (d && d.list) || [];
    box.innerHTML = list.length
      ? list.map(fundCatHTML).join('')
      : `<div class="empty"><div class="em">💰</div><h3>暂无资金数据</h3></div>`;
  }
  // 用户管理（仅 admin）
  const ROLE_LABELS = { user: '普通用户', member: '会员', volunteer: '志愿者', admin: '管理员' };
  function userRowHTML(u) {
    const roleOptions = Object.keys(ROLE_LABELS).map(k => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${ROLE_LABELS[k]}</option>`).join('');
    return `<div class="admin-item" data-user="${u.id}">
      <div class="admin-item-head">
        <span class="admin-item-title">${esc(u.nickname || u.username)} <span class="muted" style="font-size:12px">@${esc(u.username)}</span></span>
        <span class="admin-status ${u.is_disabled ? 'overdue' : 'done'}">${u.is_disabled ? '已禁用' : '正常'}</span>
      </div>
      <div class="admin-item-actions">
        <select class="admin-role-select" onchange="App.changeUserRole(${u.id}, this.value)">${roleOptions}</select>
        <button type="button" class="btn btn-ghost user-toggle" data-disabled="${u.is_disabled ? 1 : 0}" onclick="App.toggleUserDisabled(${u.id}, this)">${u.is_disabled ? '启用' : '禁用'}</button>
      </div>
    </div>`;
  }
  async function renderUsersTab(box) {
    const d = await API.admin.users();
    const list = (d && d.list) || [];
    box.innerHTML = list.length
      ? list.map(userRowHTML).join('')
      : `<div class="empty"><div class="em">👥</div><h3>暂无用户</h3></div>`;
  }
  async function changeUserRole(id, role) {
    try {
      await API.admin.updateUser(id, { role });
      toast('角色已更新为「' + (ROLE_LABELS[role] || role) + '」');
    } catch (e) { toast(e.message); }
  }
  async function toggleUserDisabled(id, btn) {
    const current = btn && btn.dataset.disabled === '1';
    try {
      const u = await API.admin.updateUser(id, { is_disabled: current ? 0 : 1 });
      const row = document.querySelector(`[data-user="${id}"]`);
      if (row) {
        const status = row.querySelector('.admin-status');
        if (status) { status.textContent = u.is_disabled ? '已禁用' : '正常'; status.classList.toggle('done', !u.is_disabled); status.classList.toggle('overdue', !!u.is_disabled); }
        const b = row.querySelector('.user-toggle');
        if (b) { b.textContent = u.is_disabled ? '启用' : '禁用'; b.dataset.disabled = u.is_disabled ? '1' : '0'; }
      }
      toast(u.is_disabled ? '已禁用该用户' : '已启用该用户');
    } catch (e) { toast(e.message); }
  }

  function emojiFor(k) {
    return { sun:'☀️', heart:'🤍', paw:'🐾', book:'📖', cat:'🐱', home:'🏠', moon:'🌙' }[k] || '🐾';
  }

  // ---------- 路由 ----------
  function parseRoute() {
    const h = location.hash.replace(/^#\/?/, '');
    const p = h.split('/').filter(Boolean);
    return { page: p[0] || 'home', param: p[1] || '' };
  }
  function render() {
    const { page, param } = parseRoute();
    const views = {
      home: viewHome, adopt: viewAdopt, community: viewCommunity, events: viewEvents,
      cloud: viewCloud, ai: viewAI, roles: viewRoles, seasons: viewSeasons, messages: viewMessages, admin: viewAdmin,
    };
    app.innerHTML = (views[page] || viewHome)(param);
    window.scrollTo(0, 0);
    const labels = { home:'首页', adopt:'领养平台', community:'社区贴吧', events:'公益预约', cloud:'云养猫咪', ai:'AI 问答', roles:'权限体系', seasons:'四季手记', messages:'消息中心', admin:'工作台' };
    document.title = (labels[page] || '首页') + ' · 猫良猫咪社区';
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.toggle('active', a.dataset.nav === page));
    navLinks.classList.remove('open');
    bindEvents();
    observeReveals();
    if (page === 'community' && (communityState.category || communityState.keyword)) loadPosts();
    if (page === 'cloud' && param) loadFunding(param);
    if (page === 'messages' && Store.user()) loadMessages();
    if (page === 'admin') loadAdminTab();
  }
  function bindEvents() {
    document.querySelectorAll('[data-route]').forEach(el => el.addEventListener('click', () => { location.hash = '#/' + el.dataset.route; }));
    document.querySelectorAll('[data-cat]').forEach(el => el.addEventListener('click', () => openCat(el.dataset.cat)));
    document.querySelectorAll('[data-filter]').forEach(el => el.addEventListener('click', () => {
      const f = el.dataset.filter;
      location.hash = f === 'all' ? '#/adopt' : '#/adopt/' + f;
    }));
    document.querySelectorAll('[data-season-jump]').forEach((el, i) => el.addEventListener('click', () => {
      const cards = document.querySelectorAll('.season-card');
      if (cards[i]) cards[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  }
  function observeReveals() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('show')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('show'); io.unobserve(en.target); } });
    }, { threshold: .05, rootMargin: '0px 0px 80px 0px' });
    els.forEach(e => io.observe(e));
    // 保险：无论滚动是否触发，2.5 秒后强制显示全部，避免快速滚动导致内容隐藏
    clearTimeout(observeReveals._f);
    observeReveals._f = setTimeout(() => els.forEach(e => e.classList.add('show')), 2500);
  }

  // ---------- 交互 ----------
  function closeModal() { const m = document.querySelector('.modal-mask'); if (m) m.remove(); }

  // 通用弹窗：登录/注册/领养/云养共用，先关旧弹窗避免叠加多个
  function openModal(html) {
    closeModal();
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.innerHTML = `<div class="modal">${html}</div>`;
    document.body.appendChild(mask);
    mask.addEventListener('click', e => { if (e.target === mask) closeModal(); });
    return mask;
  }

  // 登录弹窗
  function openLogin() {
    openModal(`
      <button class="modal-close" onclick="App.closeModal()">×</button>
      <form onsubmit="event.preventDefault(); App.doLogin(); return false;">
        <h3 style="margin-bottom:12px">登录猫良</h3>
        <div class="form-field"><label>用户名</label><input id="loginName" placeholder="用户名"></div>
        <div class="form-field"><label>密码</label><input id="loginPass" type="password" placeholder="密码"></div>
        <div class="form-error" id="loginErr"></div>
        <button type="submit" class="btn btn-primary btn-block">登录</button>
        <p style="text-align:center;margin:12px 0 0;font-size:13px">还没有账号？<a href="javascript:void(0)" onclick="App.openRegister()">去注册</a></p>
        <p style="text-align:center;margin-top:6px;font-size:12px;color:var(--muted)">演示账号 guest/member/volunteer/admin，密码 maoliang123</p>
      </form>
    `);
  }

  // 注册弹窗
  function openRegister() {
    openModal(`
      <button class="modal-close" onclick="App.closeModal()">×</button>
      <form onsubmit="event.preventDefault(); App.doRegister(); return false;">
        <h3 style="margin-bottom:12px">注册猫良</h3>
        <div class="form-field"><label>用户名</label><input id="regName" placeholder="2-20 位字母/数字/中文"></div>
        <div class="form-field"><label>密码</label><input id="regPass" type="password" placeholder="6-64 位"></div>
        <div class="form-error" id="regErr"></div>
        <button type="submit" class="btn btn-primary btn-block">注册</button>
        <p style="text-align:center;margin-top:12px;font-size:13px">已有账号？<a href="javascript:void(0)" onclick="App.openLogin()">去登录</a></p>
      </form>
    `);
  }

  // 登录提交
  async function doLogin() {
    const name = ((document.getElementById('loginName') || {}).value || '').trim();
    const pass = (document.getElementById('loginPass') || {}).value || '';
    const err = document.getElementById('loginErr');
    if (!name || !pass) { if (err) err.textContent = '请填写用户名和密码'; return; }
    try {
      const u = await API.auth.login(name, pass);
      Store.apply({ user: u });
      Store.refreshUnread().then(updateNavUnread);
      toast('欢迎回来，' + (u.nickname || u.username));
      closeModal();
    } catch (e) { toast(e.message); if (err) err.textContent = e.message; }
  }

  // 注册提交（注册后自动登录）
  async function doRegister() {
    const name = ((document.getElementById('regName') || {}).value || '').trim();
    const pass = (document.getElementById('regPass') || {}).value || '';
    const err = document.getElementById('regErr');
    if (!name || !pass) { if (err) err.textContent = '请填写用户名和密码'; return; }
    try {
      await API.auth.register(name, pass);
      const u = await API.auth.login(name, pass);
      Store.apply({ user: u });
      Store.refreshUnread().then(updateNavUnread);
      toast('注册成功，欢迎加入猫良！');
      closeModal();
    } catch (e) { toast(e.message); if (err) err.textContent = e.message; }
  }

  // 退出登录
  async function doLogout() {
    try { await API.auth.logout(); } catch (e) {}
    Store.apply({ user: null, unread: null });
    toast('已退出登录');
  }

  // 顶部导航登录态：游客显示「登录」，登录显示昵称+退出
  function updateNavUser() {
    const u = Store.user();
    let el = document.getElementById('navUser');
    if (!el) {
      el = document.createElement('div');
      el.id = 'navUser';
      el.style.cssText = 'display:flex;align-items:center;gap:8px;';
      navToggle.parentNode.insertBefore(el, navToggle);
    }
    if (u) {
      const staff = u.role === 'volunteer' || u.role === 'admin';
      el.innerHTML = `${staff ? `<a href="#/admin" class="btn btn-ghost" style="padding:6px 12px;font-size:13px">工作台</a>` : ''}
        <span style="font-size:13px;color:var(--ink-soft)">${esc(u.nickname || u.username)}</span>
        <button type="button" class="btn btn-ghost" style="padding:6px 12px;font-size:13px" onclick="App.doLogout()">退出</button>`;
    } else {
      el.innerHTML = `<button type="button" class="btn btn-primary" style="padding:6px 14px;font-size:13px" onclick="App.openLogin()">登录</button>`;
    }
    updateNavUnread();
  }
  function openCat(id) {
    const c = CATS.find(x => String(x.id) === String(id));
    if (!c) return;
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.innerHTML = `
      <div class="modal">
        <button class="modal-close" onclick="App.closeModal()">×</button>
        <div class="modal-top">
          <div class="modal-cat-art polaroid" style="background:${c.cover}">${catPhoto(c)}</div>
          <div><div class="modal-name">${esc(c.name)}</div><div class="modal-meta">${c.code} · ${esc(c.age)} · ${esc(c.gender)} · ${esc(c.breed)}</div>
            <div style="margin-top:14px"><span class="cat-status-dot ${c.mode==='cloud'?'wait':'ok'}">${c.mode==='cloud'?'云养中':'待领养'}</span></div>
          </div>
        </div>
        <div class="modal-section"><h4>性格与小习惯</h4><p>${esc(c.personality)}。${esc(c.habit)}。</p></div>
        <div class="modal-section"><h4>它的故事</h4><p>${esc(c.story)}</p></div>
        <div class="modal-section">
          <h4>基础档案</h4>
          <table class="info-table">
            <tr><td>体重</td><td>${esc(c.weight)}</td></tr>
            <tr><td>健康状况</td><td>${esc(c.health)}</td></tr>
            <tr><td>疫苗</td><td>${c.vaccine ? '已接种' : '进行中'}</td></tr>
            <tr><td>绝育</td><td>${c.sterilized ? '已绝育' : '未绝育'}</td></tr>
          </table>
        </div>
        <div class="modal-section" id="actionBox">
          ${c.mode === 'cloud'
            ? `<a class="btn btn-primary btn-block" href="#/cloud/${c.id}">资助这只猫 ${I('arrow',18)}</a>`
            : `<button type="button" class="btn btn-primary btn-block" onclick="App.openForm(${c.id})">申请领养 ${esc(c.name)} ${I('arrow',18)}</button>`}
        </div>
      </div>`;
    document.body.appendChild(mask);
    mask.addEventListener('click', e => { if (e.target === mask) closeModal(); });
  }
  function openForm(id) {
    const c = CATS.find(x => String(x.id) === String(id));
    const box = document.getElementById('actionBox');
    if (!box) return;
    box.innerHTML = `
      <div class="form-field"><label>联系方式 *</label><input id="fPhone" placeholder="手机号或微信"></div>
      <div class="form-field"><label>想对它说的话</label><textarea id="fMsg" placeholder="介绍一下你自己、家里环境，或想对猫咪说的话…"></textarea></div>
      <div class="form-error" id="fErr"></div>
      <button type="button" class="btn btn-green btn-block" onclick="App.submitForm(${c.id})">提交申请 ${I('check',18)}</button>`;
  }
  async function submitForm(id) {
    const c = CATS.find(x => String(x.id) === String(id));
    const phone = (document.getElementById('fPhone') || {}).value?.trim() || '';
    const msg = (document.getElementById('fMsg') || {}).value?.trim() || '';
    const err = document.getElementById('fErr');
    if (!Store.user()) { openLogin(); toast('请先登录再申请领养'); return; }
    if (!phone) { if (err) err.textContent = '请填写联系方式'; return; }
    try {
      await API.adoptions.create({ cat_id: id, contact: phone, message: msg });
      const box = document.getElementById('actionBox');
      box.innerHTML = `<div class="success-view"><div class="big-emoji">🎉</div><h3>提交成功！</h3>
        <p>谢谢你想给 ${esc(c.name)} 一个家～<br>志愿者审核通过后会通过「${esc(phone)}」与你联系，请留意消息。</p>
        <button type="button" class="btn btn-ghost" style="margin-top:20px" onclick="App.closeModal()">好的</button></div>`;
      toast('申请已提交，等待审核');
    } catch (e) {
      if (err) err.textContent = e.message;
      toast(e.message);
    }
  }

  // 气泡：source=human 时显示志愿者头像 + 「等待人工」标识
  function chatBubbleHTML(reply, source) {
    if (source === 'human') {
      return `<div class="msg bot human">
        <div class="msg-avatar">${Art.catFace('#E9AFC0', { scale: .22 })}</div>
        <div class="msg-inner"><span class="human-tag">等待人工志愿者</span><div class="msg-text">${esc(reply)}</div></div>
      </div>`;
    }
    return `<div class="msg bot">${esc(reply)}</div>`;
  }
  async function sendChat() {
    const input = document.getElementById('chatInput');
    const body = document.getElementById('chatBody');
    if (!input || !body) return;
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    body.insertAdjacentHTML('beforeend', `<div class="msg me">${esc(q)}</div>`);
    body.insertAdjacentHTML('beforeend', `<div class="msg bot typing" id="typing"><span></span><span></span><span></span></div>`);
    body.scrollTop = body.scrollHeight;
    try {
      const r = await API.chat.send(q);
      const t = document.getElementById('typing');
      if (t) t.remove();
      body.insertAdjacentHTML('beforeend', chatBubbleHTML((r && r.reply) || '……', r && r.source));
      body.scrollTop = body.scrollHeight;
    } catch (e) {
      const t = document.getElementById('typing');
      if (t) t.remove();
      if (e.code === 429 || e.status === 429) toast('提问太快，休息一下');
      else toast(e.message || '发送失败，请稍后再试');
      body.insertAdjacentHTML('beforeend', `<div class="msg bot">${esc(e.message || '抱歉，出了点小问题，请稍后再试')}</div>`);
      body.scrollTop = body.scrollHeight;
    }
  }
  function toggleFaq(el) { el.classList.toggle('open'); }
  // TNR 科普与共治弹窗
  function openTnr() {
    openModal(`
      <button class="modal-close" onclick="App.closeModal()">×</button>
      <div class="tnr-pop">
        <span class="eyebrow">TNR · Trap Neuter Return</span>
        <h3 class="tnr-title">科学绝育，让城市生态回到平衡</h3>
        <p class="tnr-lead">TNR 即「抓捕—绝育—放归」，是国际公认的流浪猫科学救助方式，也是社区共治、人与自然和谐共生的关键一环。</p>
        <div class="tnr-steps">
          <div class="tnr-step"><span class="tnr-step-no">T</span><div><b>抓捕 Trap</b><p>人道诱捕流浪猫，减少对猫和居民的惊扰。</p></div></div>
          <div class="tnr-step"><span class="tnr-step-no">N</span><div><b>绝育 Neuter</b><p>科学绝育 + 疫苗驱虫，从源头控制流浪猫无序繁殖。</p></div></div>
          <div class="tnr-step"><span class="tnr-step-no">R</span><div><b>放归 Return</b><p>健康个体放回原栖息地，种群稳定，生态可控。</p></div></div>
        </div>
        <div class="cloud-note" style="margin-top:18px">${I('shield', 20)} <span>绝育一只流浪猫，可能减少数十只后续流浪小猫的诞生。控制泛滥、降低疾病传播、保护城市生物多样性，TNR 让善意更科学、更可持续。</span></div>
      </div>`);
  }
  function compose() {
    if (!Store.user()) { openLogin(); toast('请先登录再发帖'); return; }
    const catOptions = TOPIC_TABS.slice(1).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    openModal(`
      <button class="modal-close" onclick="App.closeModal()">×</button>
      <h3 style="margin-bottom:12px">发布新帖子</h3>
      <div class="form-field"><label>标题 *</label><input id="postTitle" placeholder="给帖子起个标题"></div>
      <div class="form-field"><label>分类</label><select id="postCategory">${catOptions}</select></div>
      <div class="form-field"><label>内容 *</label><textarea id="postContent" rows="5" placeholder="分享你和猫咪的故事…"></textarea></div>
      <div class="form-field"><label>配图（可选）</label><input id="postImage" type="file" accept="image/*" onchange="App.previewPostImage(this)"></div>
      <img id="postImagePreview" class="post-image-preview" alt="预览">
      <div class="form-error" id="postErr"></div>
      <button type="button" class="btn btn-primary btn-block" onclick="App.doCompose()">发布</button>
    `);
  }
  function previewPostImage(el) {
    const img = document.getElementById('postImagePreview');
    const file = el && el.files && el.files[0];
    if (!img || !file) return;
    img.src = URL.createObjectURL(file);
    img.style.display = 'block';
  }
  async function doCompose() {
    const title = (document.getElementById('postTitle') || {}).value?.trim() || '';
    const content = (document.getElementById('postContent') || {}).value?.trim() || '';
    const category = (document.getElementById('postCategory') || {}).value || 'daily';
    const fileInput = document.getElementById('postImage');
    const err = document.getElementById('postErr');
    if (!Store.user()) { openLogin(); toast('请先登录再发帖'); return; }
    if (!title) { if (err) err.textContent = '请填写标题'; return; }
    if (!content) { if (err) err.textContent = '请填写内容'; return; }
    try {
      let image = null;
      const file = fileInput && fileInput.files && fileInput.files[0];
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        const up = await API.upload(fd);
        image = up && up.url ? up.url : null;
      }
      await API.posts.create({ title, content, category, image });
      closeModal();
      toast('发布成功');
      loadPosts(); // 只刷新帖子列表容器，不整页 render
    } catch (e) {
      if (err) err.textContent = e.message;
      toast(e.message);
    }
  }
  async function joinEvent(id, btn) {
    if (!Store.user()) { openLogin(); toast('请先登录再报名'); return; }
    try {
      const r = await API.events.join(id);
      const e = EVENTS.find(x => String(x.id) === String(id));
      const joined = r && r.joined != null ? r.joined : (e ? e.joined + 1 : 0);
      if (e) e.joined = joined;
      btn.textContent = '✓ 已报名';
      btn.disabled = true;
      const card = btn.closest('.event-card');
      const fill = card.querySelector('.progress-fill');
      if (fill && e) fill.style.width = Math.round(joined / e.slots * 100) + '%';
      const pt = card.querySelector('.progress-text span');
      if (pt) pt.textContent = '已报名 ' + joined + ' 人';
      toast('报名成功！我们会尽快联系你');
    } catch (e) { toast(e.message); }
  }
  // 暴露给 onclick
  window.App = { closeModal, openModal, openLogin, openRegister, doLogin, doRegister, doLogout, openForm, submitForm, sendChat, toggleFaq, openTnr, pickTopic, onPostSearch, doSearch, clearSearch, toggleLike, toggleFavorite, openPost, submitComment, deleteComment, deletePost, compose, doCompose, previewPostImage, joinEvent, openCloudCat, selectFundCategory, selectFundAmount, setFundAmount, doFund, openSeasonBook, seasonFlip, pickMsgType, readMessage, readAllMessages, pickAdminTab, approveAdoption, rejectAdoption, changeUserRole, toggleUserDisabled };

  // ---------- 初始化 ----------
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  window.addEventListener('hashchange', render);
  window.addEventListener('scroll', () => header.classList.toggle('scrolled', window.scrollY > 10));
  // 登录/提示钩子 + 数据变更局部刷新（数据到达 / 登录态变化时触发）
  window.toast = toast;
  window.onAuthRequired = () => openLogin();
  Store.onChange = () => { render(); updateNavUser(); };
  updateNavUser();
  // 首屏已有会话时，拉取未读消息并点亮顶部红点
  Store.init().then(() => { if (Store.user()) Store.refreshUnread().then(updateNavUnread); });
  if (!location.hash) location.hash = '#/home';
  render();
})();

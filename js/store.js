/* 猫良 · 数据存储 —— 静态数据兜底 + 后端并发覆盖 + 会话状态
 * 首屏时序：
 *   1) data.js 把静态常量挂到 window（CATS/POSTS/...），app.js 用它们立刻渲染首屏（0 等待）。
 *   2) 本文件 init() 在脚本加载时即发起并发 fetch（绝不 await 阻塞首屏）。
 *   3) 数据返回后 apply() 写回内存副本并同步 window，再触发 Store.onChange 做局部刷新。
 */
(function (global) {
  'use strict';

  // 内存副本：先用 data.js 的静态数据做首屏兜底
  const state = {
    cats: global.CATS || [],
    posts: global.POSTS || [],
    events: global.EVENTS || [],
    faqs: global.FAQS || [],
    seasons: global.SEASONS || [],
    roles: global.ROLES || [],
    stats: global.PLATFORM_STATS || [],
    user: null,   // 当前登录用户（null=游客）
    unread: null, // 未读消息计数（供顶栏小铃铛）
    ready: false, // 后端数据是否已加载完成
  };

  // 读接口（模块 9 渲染函数把 window.CATS 等引用换成这些）
  const Store = {
    cats: () => state.cats,
    posts: () => state.posts,
    events: () => state.events,
    faqs: () => state.faqs,
    seasons: () => state.seasons,
    roles: () => state.roles,
    stats: () => state.stats,
    user: () => state.user,
    unread: () => state.unread,
    ready: () => state.ready,
    onChange: null, // 模块 9 注册：数据更新后按当前路由局部刷新
  };

  // 更新内存副本 + 同步回 window（兼容 app.js 顶部 const { CATS, ... } = window 的既有解构）
  function applyState(patch, silent) {
    Object.assign(state, patch);
    global.CATS = state.cats;
    global.POSTS = state.posts;
    global.EVENTS = state.events;
    global.FAQS = state.faqs;
    global.SEASONS = state.seasons;
    global.ROLES = state.roles;
    global.PLATFORM_STATS = state.stats;
    if (!silent && typeof Store.onChange === 'function') Store.onChange(patch);
  }

  // 并发拉取后端数据（每个请求各自 catch，任一失败都不影响其它）
  function init() {
    if (Store._initPromise) return Store._initPromise;
    const tasks = [
      global.API.auth.me().then(u => applyState({ user: u }, true)).catch(() => applyState({ user: null }, true)),
      global.API.cats.list().then(d => applyState({ cats: d.list || [] }, true)).catch(() => {}),
      global.API.posts.list({ pageSize: 100 }).then(d => applyState({ posts: d.list || [] }, true)).catch(() => {}),
      global.API.events.list().then(d => applyState({ events: d.list || [] }, true)).catch(() => {}),
      global.API.seasons.list().then(d => applyState({ seasons: d.list || [] }, true)).catch(() => {}),
      global.API.faqs.list().then(d => applyState({ faqs: d.list || [] }, true)).catch(() => {}),
    ];
    Store._initPromise = Promise.all(tasks).then(() => applyState({ ready: true })); // 最后非 silent，只触发一次 onChange
    return Store._initPromise;
  }

  // 登录/登出后刷新会话与未读
  function refreshUser() {
    return global.API.auth.me().then(u => applyState({ user: u || null })).catch(() => applyState({ user: null }));
  }
  function refreshUnread() {
    return global.API.messages.unread().then(d => applyState({ unread: d }, true)).catch(() => {});
  }

  global.Store = Store;
  global.Store.init = init;
  global.Store.refreshUser = refreshUser;
  global.Store.refreshUnread = refreshUnread;
  global.Store.apply = applyState;

  // 脚本加载即启动并发拉取（异步，不阻塞 app.js 首屏渲染）
  init();
})(window);

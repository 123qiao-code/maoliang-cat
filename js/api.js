/* 猫良 · API 封装 —— fetch + 同源 cookie + 统一错误拦截
 * 用法（模块 9 会这样调用）：
 *   await API.auth.login(username, password)
 *   await API.posts.list({ category, keyword })
 *   await API.fundings.create({ cat_id, category, amount_cents })
 * 约定：成功后 resolve 成后端 data 字段；失败 throw 一个带 code 的 Error。
 */
(function (global) {
  'use strict';

  const BASE = ''; // 前后端同源（localhost:3000），空前缀即可

  // 统一响应处理：code===0 返回 data；否则抛错；401→登录钩子，403→无权限提示
  function handle(status, json, silent) {
    if (json && json.code === 0) return json.data;
    const message = (json && json.message) || '请求失败';
    if (status === 401 || (json && json.code === 401)) {
      if (!silent && typeof global.onAuthRequired === 'function') global.onAuthRequired();
    } else if (status === 403 || (json && json.code === 403)) {
      if (typeof global.toast === 'function') global.toast('无权限');
    }
    const err = new Error(message);
    err.code = (json && json.code) || status;
    err.status = status;
    throw err;
  }

  // 底层请求：自动带 cookie、JSON 序列化、FormData 直传
  async function request(path, options) {
    options = options || {};
    const opts = {
      method: options.method || 'GET',
      headers: Object.assign({}, options.headers),
      credentials: 'include', // 同源也显式带上，确保 httpOnly cookie 每次随请求发送
    };
    if (options.body !== undefined) {
      if (!(options.body instanceof FormData)) {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(options.body);
      } else {
        opts.body = options.body; // FormData 不手动设 Content-Type，交给浏览器带 boundary
      }
    }
    let resp;
    try {
      resp = await fetch(BASE + path, opts);
    } catch (e) {
      const err = new Error('网络错误，请检查连接');
      err.code = -1;
      throw err;
    }
    let json;
    try { json = await resp.json(); } catch (e) { json = null; }
    return handle(resp.status, json, options.silent);
  }

  const get = (p, o) => request(p, Object.assign({}, o));
  const post = (p, body, o) => request(p, Object.assign({ method: 'POST', body }, o));
  const patch = (p, body, o) => request(p, Object.assign({ method: 'PATCH', body }, o));
  const del = (p, o) => request(p, Object.assign({ method: 'DELETE' }, o));

  // 查询串（忽略空值，中文用 encodeURIComponent）
  function qs(q) {
    if (!q) return '';
    const parts = Object.keys(q)
      .filter(k => q[k] !== undefined && q[k] !== null && q[k] !== '')
      .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(q[k]));
    return parts.length ? '?' + parts.join('&') : '';
  }

  // 清晰的方法命名空间
  const API = {
    auth: {
      // 登录/注册的 401 = 「用户名或密码错误」等正常错误，必须交给表单显示，不能触发全局登录弹窗
      login: (username, password) => post('/api/auth/login', { username, password }, { silent: true }),
      register: (username, password) => post('/api/auth/register', { username, password }, { silent: true }),
      logout: () => post('/api/auth/logout'),
      me: () => request('/api/auth/me', { silent: true }).catch(() => null), // 静默：401 当游客，不触发登录弹窗
    },
    users: {
      me: () => get('/api/users/me'),
      update: (data) => patch('/api/users/me', data),
    },
    cats: {
      list: (q) => get('/api/cats' + qs(q)),
      detail: (id) => get('/api/cats/' + id),
      funding: (id) => get('/api/cats/' + id + '/funding'),
    },
    posts: {
      list: (q) => get('/api/posts' + qs(q)),
      detail: (id) => get('/api/posts/' + id),
      create: (data) => post('/api/posts', data),
      update: (id, data) => patch('/api/posts/' + id, data),
      remove: (id) => del('/api/posts/' + id),
      like: (id) => post('/api/posts/' + id + '/like'),
      unlike: (id) => del('/api/posts/' + id + '/like'),
      favorite: (id) => post('/api/posts/' + id + '/favorite'),
      unfavorite: (id) => del('/api/posts/' + id + '/favorite'),
      comments: (id) => get('/api/posts/' + id + '/comments'),
      comment: (id, content) => post('/api/posts/' + id + '/comments', { content }),
      removeComment: (id) => del('/api/comments/' + id),
    },
    comments: {
      list: (postId) => get('/api/posts/' + postId + '/comments'),
      create: (postId, content) => post('/api/posts/' + postId + '/comments', { content }),
      delete: (id) => del('/api/comments/' + id),
    },
    events: {
      list: () => get('/api/events'),
      join: (id) => post('/api/events/' + id + '/join'),
    },
    fundings: {
      aggregate: (catId) => get('/api/cats/' + catId + '/funding'),
      create: (data) => post('/api/fundings', data),
      mine: (q) => get('/api/fundings/mine' + qs(q)),
      diaries: (catId) => get('/api/funding-diaries' + qs({ cat_id: catId })),
    },
    adoptions: {
      create: (data) => post('/api/adoptions', data),
      list: () => get('/api/adoptions'),
      review: (id, status) => patch('/api/adoptions/' + id, { status }),
      update: (id, data) => patch('/api/adoptions/' + id, data),
    },
    followups: {
      list: () => get('/api/followups'),
      submit: (id, formData) => post('/api/followups/' + id + '/submit', formData), // FormData
    },
    messages: {
      list: (q) => get('/api/messages' + qs(q)),
      unread: () => get('/api/messages/unread-count'),
      read: (id) => post('/api/messages/' + id + '/read'),
      readAll: () => post('/api/messages/read-all'),
    },
    chat: { send: (message) => post('/api/chat', { message }) },
    seasons: {
      list: () => get('/api/seasons'),
      detail: (key) => get('/api/seasons/' + key),
    },
    faqs: { list: () => get('/api/faqs') },
    upload: (formData) => post('/api/upload', formData),
    admin: {
      fundings: () => get('/api/admin/fundings'),
      users: (q) => get('/api/admin/users' + qs(q)),
      updateUser: (id, data) => patch('/api/admin/users/' + id, data),
    },
  };

  // 登录/提示钩子（模块 9 里 app.js 会注册：onAuthRequired→弹登录、toast→提示）
  global.onAuthRequired = null;
  global.toast = null;

  global.API = API;
})(window);

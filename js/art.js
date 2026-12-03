/* 猫良 · 手绘插画库 — 全部 SVG 代码绘制，无外部图片依赖 */
(function (global) {
  'use strict';

  // 手绘感猫脸（蜡笔抖动线条 + 粉鼻子 + 多种表情，用于卡片头像）
  function catFace(color, opts) {
    opts = opts || {};
    const scale = opts.scale || 1;
    const nose = opts.nose || '#E8919F';           // 粉鼻子（呼应参考图）
    const ears = opts.ears === false ? '' :
      `<path d="M27 39 L23 15 Q33 22 45 29 Z" fill="${color}" stroke="#3D2C2E" stroke-width="1.8" stroke-linejoin="round"/>
       <path d="M73 39 L77 15 Q67 22 55 29 Z" fill="${color}" stroke="#3D2C2E" stroke-width="1.8" stroke-linejoin="round"/>
       <path d="M30 33 L27 21 L38 29 Z" fill="#F4C0D1"/>
       <path d="M70 33 L73 21 L62 29 Z" fill="#F4C0D1"/>`;
    const blush = opts.blush === false ? '' :
      `<ellipse cx="31" cy="61" rx="7.5" ry="4.2" fill="rgba(232,145,159,.35)"/>
       <ellipse cx="69" cy="61" rx="7.5" ry="4.2" fill="rgba(232,145,159,.35)"/>`;
    let eyes;
    if (opts.sleepy) {
      eyes = `<path d="M35 52 q6 5 12 0" fill="none" stroke="#3D2C2E" stroke-width="2.2" stroke-linecap="round"/>
              <path d="M53 52 q6 5 12 0" fill="none" stroke="#3D2C2E" stroke-width="2.2" stroke-linecap="round"/>`;
    } else if (opts.wink) {
      eyes = `<ellipse cx="41" cy="52" rx="3.6" ry="4.8" fill="#3D2C2E"/><circle cx="42" cy="50" r="1.3" fill="#fff"/>
              <path d="M53 52 q6 5 12 0" fill="none" stroke="#3D2C2E" stroke-width="2.2" stroke-linecap="round"/>`;
    } else {
      eyes = `<ellipse cx="41" cy="52" rx="3.6" ry="4.8" fill="#3D2C2E"/>
              <ellipse cx="59" cy="52" rx="3.6" ry="4.8" fill="#3D2C2E"/>
              <circle cx="42.2" cy="50" r="1.3" fill="#fff"/><circle cx="60.2" cy="50" r="1.3" fill="#fff"/>`;
    }
    const mouth = opts.tongue
      ? `<path d="M50 67 q-5 5 -9 0 M50 67 q5 5 9 0" fill="none" stroke="#3D2C2E" stroke-width="1.6" stroke-linecap="round"/>
         <path d="M46 68 q4 10 8 0 Z" fill="#E8919F" stroke="#3D2C2E" stroke-width="1"/>`
      : `<path d="M50 67 q-5 6 -9 1 M50 67 q5 6 9 1" fill="none" stroke="#3D2C2E" stroke-width="1.6" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 100 100" width="${100 * scale}" height="${100 * scale}" xmlns="http://www.w3.org/2000/svg">
      ${ears}
      <path d="M50 30 Q79 30 80 57 Q81 83 50 83 Q19 83 20 57 Q21 30 50 30 Z" fill="${color}" stroke="#3D2C2E" stroke-width="1.8" stroke-linejoin="round"/>
      ${blush}${eyes}
      <path d="M45.5 62 Q50 59 54.5 62 Q50 68 45.5 62 Z" fill="${nose}"/>
      ${mouth}
      <path d="M24 60 L9 56 M24 65 L10 67 M76 60 L91 56 M76 65 L90 67" stroke="#3D2C2E" stroke-width="1" stroke-linecap="round" opacity=".55"/>
    </svg>`;
  }

  // 水彩晕染色块（SVG 滤镜做毛边，呼应参考图的水彩质感）
  let uid = 0;
  function watercolor(color, w, h, seed) {
    w = w || 200; h = h || 120; seed = seed || (++uid);
    const id = 'wc' + seed;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="position:absolute;pointer-events:none">
      <defs><filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed}" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="18" xChannelSelector="R" yChannelSelector="G"/></filter></defs>
      <ellipse cx="${w/2}" cy="${h/2}" rx="${w/2 - 12}" ry="${h/2 - 12}" fill="${color}" opacity=".55" filter="url(#${id})"/>
    </svg>`;
  }

  // 简笔水彩小动物（呼应参考图4：绿长身猫 / 躺着橘猫 / 樱桃猫 / 燕子）
  function simpleCat(type) {
    const b = 'viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg" class="wc-animal"';
    if (type === 'long') {
      return `<svg ${b}>
        <path d="M22 82 q34 -10 58 -22 q22 -10 42 -3 q16 5 28 -8" fill="none" stroke="#9CBE8C" stroke-width="17" stroke-linecap="round"/>
        <path d="M120 58 q10 -20 30 -15 q20 5 17 22 q-3 17 -22 16 q-19 -1 -25 -23 Z" fill="#A8C99A" stroke="#7A8F6A" stroke-width="1.6"/>
        <path d="M126 44 l4 -12 l10 9 M158 44 l6 -11 l3 13" fill="#A8C99A" stroke="#7A8F6A" stroke-width="1.4"/>
        <circle cx="138" cy="55" r="2.6" fill="#3D2C2E"/><circle cx="152" cy="55" r="2.6" fill="#3D2C2E"/>
        <path d="M143 64 q4 4 8 0" fill="none" stroke="#3D2C2E" stroke-width="1.3" stroke-linecap="round"/>
        <ellipse cx="132" cy="62" rx="5" ry="3" fill="rgba(232,145,159,.4)"/><ellipse cx="158" cy="62" rx="5" ry="3" fill="rgba(232,145,159,.4)"/>
        <path d="M22 82 q-12 -18 -16 -9" fill="none" stroke="#9CBE8C" stroke-width="8" stroke-linecap="round"/>
      </svg>`;
    }
    if (type === 'orange') {
      return `<svg ${b}>
        <path d="M52 78 q-24 -6 -30 -22 q-3 -10 6 -8 q10 2 16 16" fill="none" stroke="#EEC178" stroke-width="11" stroke-linecap="round"/>
        <ellipse cx="104" cy="76" rx="48" ry="25" fill="#F0C576" stroke="#D9A84E" stroke-width="1.6"/>
        <path d="M118 56 q-6 -16 -20 -8 M138 58 q4 -16 18 -8" fill="#F0C576" stroke="#D9A84E" stroke-width="1.4"/>
        <circle cx="150" cy="66" r="20" fill="#F4CE86" stroke="#D9A84E" stroke-width="1.6"/>
        <path d="M140 52 l2 -12 l11 8 M160 52 l9 -10 l3 13" fill="#F4CE86" stroke="#D9A84E" stroke-width="1.4"/>
        <circle cx="145" cy="64" r="2.6" fill="#3D2C2E"/><circle cx="158" cy="64" r="2.6" fill="#3D2C2E"/>
        <path d="M148 72 l6 0 l-3 4 Z" fill="#E8919F"/>
        <path d="M-2 0" opacity="0"/>
      </svg>`;
    }
    if (type === 'cherry') {
      return `<svg ${b}>
        <path d="M74 34 q22 -20 44 -4 M118 30 q16 -14 30 -2" fill="none" stroke="#7A8F6A" stroke-width="3" stroke-linecap="round"/>
        <circle cx="72" cy="74" r="30" fill="#E86A7A" stroke="#C95262" stroke-width="1.6"/>
        <circle cx="136" cy="78" r="27" fill="#EE7A8A" stroke="#C95262" stroke-width="1.6"/>
        <circle cx="63" cy="68" r="5" fill="#fff"/><circle cx="63" cy="68" r="2.3" fill="#3D2C2E"/>
        <circle cx="83" cy="68" r="5" fill="#fff"/><circle cx="83" cy="68" r="2.3" fill="#3D2C2E"/>
        <circle cx="128" cy="72" r="4.6" fill="#fff"/><circle cx="128" cy="72" r="2.1" fill="#3D2C2E"/>
        <circle cx="145" cy="72" r="4.6" fill="#fff"/><circle cx="145" cy="72" r="2.1" fill="#3D2C2E"/>
        <ellipse cx="73" cy="82" rx="5" ry="3" fill="#F4C0D1"/><ellipse cx="136" cy="84" rx="4.5" ry="2.6" fill="#F4C0D1"/>
      </svg>`;
    }
    // 燕子
    return `<svg ${b}>
      <path d="M60 46 q26 -22 46 -2 q22 -22 46 -2" fill="none" stroke="#5C7FA8" stroke-width="4" stroke-linecap="round"/>
      <path d="M84 44 q-4 12 6 16 q10 -4 12 -14" fill="#8BA8C4" stroke="#5C7FA8" stroke-width="1.4"/>
      <path d="M132 46 q-4 12 6 16 q10 -4 12 -14" fill="#8BA8C4" stroke="#5C7FA8" stroke-width="1.4"/>
    </svg>`;
  }

  // 四格水彩手账卡片（呼应参考图4：淡彩晕染 + 简笔动物 + 英文小诗 + 竖排小字）
  function watercolorQuartet() {
    const cards = [
      { tone: 'green',  animal: 'long',   label: 'SPRING!!',  poem: 'Spring breeze embraces,<br>blossoms drift into dreams.' },
      { tone: 'yellow', animal: 'orange', label: 'CAT DREAM', poem: 'Spring Blossoms &#38; Cat Dreams<br>A gentle encounter between spring and kittens.' },
      { tone: 'pink',   animal: 'cherry', label: 'BLOOM',     poem: 'Flowers bloom along the path,<br>cat shadows soft and light.' },
      { tone: 'blue',   animal: 'swallow',label: 'HEALING',   poem: 'In this brilliant spring glow,<br>meet a sweet and healing spring dream.' },
    ];
    return `<div class="wc-quartet">${cards.map((c, i) => `
      <article class="wc-card wc-${c.tone} reveal" style="transition-delay:${i * 90}ms">
        <div class="wc-poem">${c.poem}</div>
        <span class="wc-side">/// &#8226; LOVE &#8226; PEACE &#8226; FOR YOU ///</span>
        <div class="wc-art">${simpleCat(c.animal)}</div>
        <span class="wc-label">${c.label}</span>
      </article>`).join('')}</div>`;
  }

  // 拍立得拼贴猫咪墙（呼应参考图2：真实照片 + 手写名字标签 + 歪斜胶带）
  function catWall(cats) {
    const poses = [
      { rot: -5, tape: '#F0DC96' }, { rot: 4, tape: '#A9D5C6' },
      { rot: -3, tape: '#D9E4F5' }, { rot: 6, tape: '#F4C0D1' },
      { rot: -4, tape: '#A8C99A' }, { rot: 3, tape: '#8BA8C4' },
    ];
    const items = cats.slice(0, 6).map((c, i) => {
      const p = poses[i % poses.length];
      const photo = c.photo
        ? `<img class="sticker-photo" src="${c.photo}" alt="${c.name}" loading="lazy">`
        : catFace(c.cover);
      return `<div class="cat-sticker" style="transform:rotate(${p.rot}deg)">
        <span class="sticker-tape" style="background:${p.tape}"></span>
        <div class="cat-sticker-art" style="background:${c.cover}">${photo}</div>
        <span class="cat-sticker-name">${c.name}</span>
      </div>`;
    }).join('');
    return `<div class="cat-wall">${items}</div>`;
  }

  // 全身小猫（坐姿，用于 hero 场景）
  function catBody(color, opts) {
    opts = opts || {};
    const tail = opts.tail
      ? `<path class="draw-tail" d="M74 108 q26 -6 22 -34 q-2 -12 -12 -10" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round"/>`
      : `<path d="M74 110 q24 0 22 -26" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round"/>`;
    return `<g>
      ${tail}
      <path d="M30 70 L26 40 L50 58 Z" fill="${color}" stroke="#3D2C2E" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M80 70 L84 40 L60 58 Z" fill="${color}" stroke="#3D2C2E" stroke-width="1.8" stroke-linejoin="round"/>
      <ellipse cx="55" cy="66" rx="34" ry="31" fill="${color}" stroke="#3D2C2E" stroke-width="1.8"/>
      <ellipse cx="55" cy="104" rx="26" ry="22" fill="${color}" stroke="#3D2C2E" stroke-width="1.8"/>
      <ellipse cx="33" cy="72" rx="6" ry="3.5" fill="rgba(224,122,95,.3)"/>
      <ellipse cx="77" cy="72" rx="6" ry="3.5" fill="rgba(224,122,95,.3)"/>
      <ellipse cx="45" cy="62" rx="3" ry="4" fill="#3D2C2E"/><ellipse cx="65" cy="62" rx="3" ry="4" fill="#3D2C2E"/>
      <circle cx="46" cy="60" r="1" fill="#fff"/><circle cx="66" cy="60" r="1" fill="#fff"/>
      <path d="M51 70 L59 70 L55 74 Z" fill="#3E9E8B"/>
      <path d="M55 74 q-4 5 -8 1 M55 74 q4 5 8 1" fill="none" stroke="#3D2C2E" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M24 68 L8 65 M24 72 L9 74 M86 68 L102 65 M86 72 L101 74" stroke="#3D2C2E" stroke-width="1" stroke-linecap="round" opacity=".5"/>
    </g>`;
  }

  // Hero 主插画：田园山丘 + 猫咪 + 树 + 云 + 房子（手绘风格）
  function heroScene() {
    return `<svg class="hero-scene" viewBox="0 0 640 500" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
      <!-- 天空 -->
      <rect x="0" y="0" width="640" height="500" fill="#FBF6EC"/>
      <!-- 水彩晕染色块（柔和粉/蓝/黄） -->
      <defs>
        <filter id="wcSky"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter>
      </defs>
      <ellipse cx="120" cy="120" rx="85" ry="62" fill="#D9E4F5" opacity=".55" filter="url(#wcSky)"/>
      <ellipse cx="540" cy="180" rx="70" ry="52" fill="#F4C0D1" opacity=".4" filter="url(#wcSky)"/>
      <!-- 手绘太阳涂鸦（参考图风） -->
      <g transform="translate(565,80)" class="sun-doodle" stroke="#E0B84A" stroke-width="3.4" stroke-linecap="round" fill="none">
        <circle cx="0" cy="0" r="17" fill="#F0DC96" stroke="#E0B84A"/>
        <path d="M0 -28 l0 -10 M0 28 l0 10 M-28 0 l-10 0 M28 0 l10 0 M-20 -20 l-7 -7 M20 20 l7 7 M20 -20 l7 -7 M-20 20 l-7 7"/>
      </g>
      <!-- 竖排手写小字 LOVE & PEACE FOR YOU（呼应参考图） -->
      <text x="22" y="150" class="hero-mini-text">LOVE</text>
      <text x="22" y="172" class="hero-mini-text">&#38; PEACE</text>
      <text x="22" y="194" class="hero-mini-text">FOR YOU</text>
      <path d="M20 100 l0 4 M16 102 l8 0" stroke="#8BA8C4" stroke-width="1.5" stroke-linecap="round"/>
      <!-- 云朵 -->
      <g class="cloud cloud-1" fill="#FFFDF8" stroke="#D8E4E0" stroke-width="1.5">
        <path d="M70 90 q-4 -18 14 -18 q6 -16 24 -8 q14 -10 22 6 q18 -2 14 18 Z"/>
      </g>
      <g class="cloud cloud-2" fill="#FFFDF8" stroke="#D8E4E0" stroke-width="1.5">
        <path d="M430 60 q-3 -14 11 -14 q5 -12 18 -6 q11 -8 17 5 q14 -1 11 14 Z"/>
      </g>
      <!-- 手绘燕子（呼应参考图4） -->
      <g class="swallow-fly" transform="translate(250,110) scale(.55)" fill="none" stroke="#5C7FA8" stroke-width="4" stroke-linecap="round">
        <path d="M0 12 q16 -16 30 -2 q16 -16 32 -2"/>
      </g>
      <g class="swallow-fly" transform="translate(320,140) scale(.42)" fill="none" stroke="#5C7FA8" stroke-width="4" stroke-linecap="round" style="animation-delay:-1.5s">
        <path d="M0 12 q16 -16 30 -2 q16 -16 32 -2"/>
      </g>
      <!-- 远山 -->
      <path d="M0 250 Q120 200 240 245 T480 235 T640 250 L640 500 L0 500 Z" fill="#DCE9CF"/>
      <!-- 远树 -->
      <g opacity=".7">
        <path d="M90 250 l0 -46 M90 218 l-18 -22 M90 224 l20 -26" stroke="#7A8F6A" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="90" cy="196" rx="26" ry="22" fill="#A8C99A"/>
        <ellipse cx="74" cy="204" rx="16" ry="14" fill="#B9D6AC"/>
        <path d="M560 250 l0 -40" stroke="#7A8F6A" stroke-width="3" fill="none"/>
        <ellipse cx="560" cy="202" rx="22" ry="18" fill="#A8C99A"/>
      </g>
      <!-- 主草地 -->
      <path d="M0 300 Q160 265 320 295 T640 290 L640 500 L0 500 Z" fill="#A8C99A"/>
      <path d="M0 300 Q160 265 320 295 T640 290" fill="none" stroke="#8FB07F" stroke-width="2"/>
      <!-- 小花 -->
      <g class="flowers">
        <g transform="translate(60,360)"><path d="M0 0 l0 -12" stroke="#7A8F6A" stroke-width="1.5"/><circle cx="0" cy="-14" r="4" fill="#F0DC96"/><circle cx="0" cy="-14" r="1.5" fill="#3E9E8B"/></g>
        <g transform="translate(140,400)"><path d="M0 0 l0 -12" stroke="#7A8F6A" stroke-width="1.5"/><circle cx="0" cy="-14" r="4" fill="#A9D5C6"/><circle cx="0" cy="-14" r="1.5" fill="#fff"/></g>
        <g transform="translate(520,380)"><path d="M0 0 l0 -12" stroke="#7A8F6A" stroke-width="1.5"/><circle cx="0" cy="-14" r="4" fill="#ED93B1"/><circle cx="0" cy="-14" r="1.5" fill="#fff"/></g>
        <g transform="translate(600,420)"><path d="M0 0 l0 -12" stroke="#7A8F6A" stroke-width="1.5"/><circle cx="0" cy="-14" r="4" fill="#F0DC96"/><circle cx="0" cy="-14" r="1.5" fill="#3E9E8B"/></g>
      </g>
      <!-- 小房子 -->
      <g transform="translate(470,255)">
        <rect x="0" y="20" width="72" height="52" fill="#FFFDF8" stroke="#3D2C2E" stroke-width="2"/>
        <path d="M-8 22 L36 -8 L80 22 Z" fill="#8BA8C4" stroke="#3D2C2E" stroke-width="2" stroke-linejoin="round"/>
        <rect x="28" y="42" width="18" height="30" fill="#D9E4F5" stroke="#3D2C2E" stroke-width="1.8"/>
        <rect x="8" y="30" width="14" height="14" fill="#D9E4F5" stroke="#3D2C2E" stroke-width="1.5"/>
        <rect x="50" y="30" width="14" height="14" fill="#D9E4F5" stroke="#3D2C2E" stroke-width="1.5"/>
        <path d="M36 42 l0 30 M28 57 l18 0" stroke="#3D2C2E" stroke-width="1.2"/>
      </g>
      <!-- 大树 -->
      <g transform="translate(250,250)">
        <path d="M40 90 l0 -50 M40 55 l-22 -20 M40 62 l24 -22" stroke="#8A6E52" stroke-width="7" fill="none" stroke-linecap="round"/>
        <ellipse cx="40" cy="30" rx="42" ry="34" fill="#9CBE8C" stroke="#7A8F6A" stroke-width="2"/>
        <ellipse cx="18" cy="38" rx="24" ry="20" fill="#A8C99A"/>
        <ellipse cx="62" cy="38" rx="24" ry="20" fill="#A8C99A"/>
        <ellipse cx="40" cy="14" rx="26" ry="20" fill="#B9D6AC"/>
      </g>
      <!-- 三只猫咪 -->
      <g transform="translate(78,300) scale(1)">${catBody('#F0DC96', { tail: true })}</g>
      <g transform="translate(258,318) scale(0.82)">${catBody('#FFFDF8', { tail: false })}</g>
      <g transform="translate(392,306) scale(0.92)">${catBody('#8D99AE', { tail: true })}</g>
      <!-- 蝴蝶（天空中） -->
      <g transform="translate(360,150) scale(1.4)"><g class="butterfly" fill="#3E9E8B">
        <path d="M0 0 q-13 -16 -20 -3 q-5 11 20 7 Z"/>
        <path d="M0 0 q13 -16 20 -3 q5 11 -20 7 Z"/>
        <path d="M-14 -4 q-8 -12 -14 -4 q-2 8 14 6 Z" fill="#F0DC96"/>
        <path d="M14 -4 q8 -12 14 -4 q2 8 -14 6 Z" fill="#F0DC96"/>
        <ellipse cx="0" cy="2" rx="2.5" ry="8" fill="#3D2C2E"/>
        <path d="M-1 -6 q-5 -7 -8 -4 M1 -6 q5 -7 8 -4" fill="none" stroke="#3D2C2E" stroke-width="1"/>
      </g></g>
    </svg>`;
  }

  // 装饰性小图标
  function icon(name, size) {
    size = size || 24;
    const s = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"`;
    const paths = {
      paw: '<circle cx="7" cy="8" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="8" r="2"/><path d="M12 11c-3 0-5 3-5 5s2 3 5 3 5-1 5-3-2-5-5-5z"/>',
      heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/>',
      chat: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-4-.9L3 21l1.9-4.9A8.4 8.4 0 0 1 3.6 11.5a8.4 8.4 0 0 1 8.4-8.4 8.4 8.4 0 0 1 9 8.4z"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
      book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
      home: '<path d="M3 9.5 12 3l9 6.5V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22v-7h6v7"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
      bowl: '<path d="M3 12h18a9 9 0 0 1-18 0zM12 12V6M8 6c0-2 1.5-3 4-3s4 1 4 3"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
      moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
      check: '<path d="M20 6 9 17l-5-5"/>',
      send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
    };
    return `<svg ${s}>${paths[name] || paths.paw}</svg>`;
  }

  global.Art = { catFace, catBody, heroScene, icon, watercolor, catWall, simpleCat, watercolorQuartet };
})(window);

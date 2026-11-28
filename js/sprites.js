/*
 * SUPER LIFTING '94 - sprites.js
 * Canvas の矩形描画だけで作る 16-bit 風ドット絵（選手・ボール・スタジアム・観客・HUD・UIパネル）。
 */
(function () {
  'use strict';
  const SL = window.SL;
  const C = SL.C;
  const S = (SL.sprites = {});

  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return [c, x];
  }
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  S.pad = (n, len) => String(Math.max(0, Math.floor(n))).padStart(len, '0');

  /* ================= テキスト ================= */
  S.font = (size) => size + 'px "Press Start 2P", "DotGothic16", monospace';

  S.text = function (ctx, str, x, y, color, opt) {
    const o = opt || {};
    const size = o.size || 8;
    ctx.font = S.font(size);
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = 'top';
    if (o.outline) {
      ctx.fillStyle = o.outline;
      const d = size >= 16 ? 2 : 1;
      for (let dx = -d; dx <= d; dx++)
        for (let dy = -d; dy <= d; dy++) if (dx || dy) ctx.fillText(str, x + dx, y + dy);
    }
    if (o.shadow !== false) {
      ctx.fillStyle = o.shadowColor || '#000';
      const sd = size >= 16 ? 2 : 1;
      ctx.fillText(str, x + sd, y + sd + (o.outline ? 1 : 0));
    }
    ctx.fillStyle = color || '#fff';
    ctx.fillText(str, x, y);
  };

  /* SFC RPG風のウィンドウ枠 */
  S.panel = function (ctx, x, y, w, h, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 0.92 : alpha;
    for (let i = 0; i < h; i += 2) {
      ctx.fillStyle = i < h / 2 ? '#14246c' : '#0e1a52';
      ctx.fillRect(x + 2, y + 2 + i, w - 4, Math.min(2, h - 4 - i));
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f8f8f8';
    ctx.fillRect(x + 2, y, w - 4, 2);
    ctx.fillRect(x + 2, y + h - 2, w - 4, 2);
    ctx.fillRect(x, y + 2, 2, h - 4);
    ctx.fillRect(x + w - 2, y + 2, 2, h - 4);
    ctx.fillStyle = '#7890d8';
    ctx.fillRect(x + 2, y + 2, w - 4, 1);
    ctx.fillRect(x + 2, y + 2, 1, h - 4);
    ctx.fillStyle = '#060c28';
    ctx.fillRect(x + 2, y + h - 3, w - 4, 1);
    ctx.fillRect(x + w - 3, y + 2, 1, h - 4);
    ctx.restore();
  };

  /* ================= 選手 ================= */
  const PAL = {
    skin: '#f8b878',
    skinD: '#c87840',
    hair: '#302018',
    shirt: '#2058d8',
    shirtD: '#103898',
    shorts: '#f8f8f8',
    shortsD: '#b0b0c8',
    sock: '#2058d8',
    shoe: '#202020',
    eye: '#101010',
    white: '#f8f8f8',
    red: '#e83828',
  };
  const OUT = '#181020';
  const R = (c, x, y, w, h) => ({ c, x, y, w, h });
  const mirror = (list) => list.map((r) => ({ c: r.c, x: -r.x - r.w, y: r.y, w: r.w, h: r.h }));

  const HEAD_BASE = [
    R('hair', -4, -38, 8, 2),
    R('hair', -5, -36, 10, 2),
    R('skin', -4, -34, 8, 7),
    R('hair', -5, -34, 2, 4),
    R('hair', -4, -35, 8, 1),
    R('skinD', -4, -28, 8, 1),
  ];
  const HEAD = HEAD_BASE.concat([R('eye', 2, -32, 1, 2), R('skinD', 2, -29, 2, 1)]);
  const HEAD_WINK = HEAD_BASE.concat([R('eye', 1, -31, 3, 1), R('red', 2, -29, 2, 1)]);
  const HEAD_SHOCK = HEAD_BASE.concat([R('eye', 2, -33, 2, 2), R('eye', 2, -30, 2, 2)]);
  const HEAD_BACK = [R('hair', -4, -38, 8, 2), R('hair', -5, -36, 10, 8), R('skinD', -4, -28, 8, 1)];

  const TORSO = [
    R('shirt', -5, -27, 10, 11),
    R('shirtD', -5, -26, 1, 9),
    R('white', -2, -27, 4, 1),
    R('white', -1, -24, 2, 4),
    R('shirtD', -5, -17, 10, 1),
  ];
  const SHORTS = [R('shorts', -5, -16, 10, 5), R('shortsD', -5, -12, 10, 1)];

  const BACK_STAND = [R('skin', -4, -11, 3, 4), R('sock', -4, -7, 3, 5), R('shoe', -5, -2, 4, 2)];
  const LEGS = {
    stand: BACK_STAND.concat([R('skin', 1, -11, 3, 4), R('sock', 1, -7, 3, 5), R('shoe', 1, -2, 5, 2)]),
    runA: [
      R('skin', -5, -11, 3, 4), R('sock', -6, -7, 3, 4), R('shoe', -8, -3, 4, 2),
      R('skin', 2, -11, 3, 4), R('sock', 3, -7, 3, 5), R('shoe', 3, -2, 5, 2),
    ],
    runB: [
      R('skin', -3, -11, 3, 4), R('sock', -3, -7, 3, 5), R('shoe', -4, -2, 4, 2),
      R('skin', 1, -11, 3, 3), R('sock', 3, -9, 3, 4), R('shoe', 5, -7, 4, 2),
    ],
    kick: BACK_STAND.concat([R('skin', 2, -12, 5, 3), R('sock', 7, -12, 3, 3), R('shoe', 10, -13, 4, 3)]),
    high: BACK_STAND.concat([R('skin', 3, -16, 3, 5), R('sock', 5, -21, 3, 5), R('shoe', 6, -25, 3, 4)]),
    tuck: [
      R('skin', -4, -12, 4, 3), R('sock', -1, -10, 3, 3), R('shoe', 1, -8, 3, 2),
      R('skin', 1, -12, 4, 3), R('sock', 4, -10, 3, 3), R('shoe', 6, -8, 3, 2),
    ],
    wide: [
      R('skin', -6, -11, 3, 4), R('sock', -7, -7, 3, 5), R('shoe', -9, -2, 4, 2),
      R('skin', 3, -11, 3, 4), R('sock', 4, -7, 3, 5), R('shoe', 5, -2, 5, 2),
    ],
    jump: [
      R('skin', -5, -12, 3, 4), R('sock', -6, -8, 3, 4), R('shoe', -8, -5, 4, 2),
      R('skin', 2, -13, 3, 3), R('sock', 4, -11, 3, 4), R('shoe', 6, -8, 4, 2),
    ],
    star: [
      R('skin', -7, -13, 4, 3), R('sock', -10, -10, 4, 3), R('shoe', -13, -8, 4, 3),
      R('skin', 3, -13, 4, 3), R('sock', 6, -10, 4, 3), R('shoe', 9, -8, 4, 3),
    ],
  };
  const ARMF = {
    down: [R('shirt', 5, -26, 2, 3), R('skin', 5, -23, 2, 5)],
    out: [R('shirt', 5, -26, 3, 2), R('skin', 8, -26, 5, 2)],
    up: [R('shirt', 5, -30, 2, 4), R('skin', 5, -36, 2, 6)],
    fist: [R('shirt', 5, -27, 3, 2), R('skin', 7, -31, 2, 4), R('skin', 6, -35, 4, 4)],
    wave: [R('shirt', 5, -27, 2, 2), R('skin', 6, -31, 2, 4), R('skin', 7, -35, 3, 4)],
    diag: [R('shirt', 5, -28, 2, 2), R('skin', 7, -32, 2, 3), R('skin', 9, -35, 2, 3)],
  };
  const POSES = {
    idle: { head: HEAD, b: 'down', f: 'down', legs: 'stand' },
    runA: { head: HEAD, b: 'out', f: 'down', legs: 'runA' },
    runB: { head: HEAD, b: 'down', f: 'out', legs: 'runB' },
    jump: { head: HEAD, b: 'diag', f: 'out', legs: 'jump' },
    kick: { head: HEAD, b: 'out', f: 'down', legs: 'kick' },
    high: { head: HEAD, b: 'diag', f: 'out', legs: 'high' },
    guts: { head: HEAD, b: 'down', f: 'fist', legs: 'wide' },
    wink: { head: HEAD_WINK, b: 'down', f: 'wave', legs: 'stand' },
    back: { head: HEAD_BACK, b: 'down', f: 'down', legs: 'stand' },
    crowdA: { head: HEAD, b: 'up', f: 'up', legs: 'wide' },
    crowdB: { head: HEAD, b: 'diag', f: 'diag', legs: 'wide' },
    tuck: { head: HEAD, b: 'out', f: 'out', legs: 'tuck' },
    brk: { head: HEAD, b: 'up', f: 'up', legs: 'wide' },
    star: { head: HEAD, b: 'diag', f: 'diag', legs: 'star' },
    twistF: { head: HEAD, b: 'out', f: 'out', legs: 'jump' },
    twistB: { head: HEAD_BACK, b: 'out', f: 'out', legs: 'jump' },
    hurr: { head: HEAD, b: 'out', f: 'out', legs: 'star' },
    shock: { head: HEAD_SHOCK, b: 'up', f: 'up', legs: 'wide' },
    slide: {
      custom: [
        // 地面を支える後ろ腕
        R('shirtD', -11, -11, 3, 3), R('skinD', -13, -8, 3, 6),
        // 曲げた後ろ足
        R('skinD', -3, -5, 5, 3), R('sock', 1, -4, 4, 3), R('shoe', 4, -2, 4, 2),
        // 胴体・ショーツ（地面すれすれ）
        R('shirt', -10, -12, 10, 7), R('shirtD', -10, -6, 10, 1), R('white', -7, -10, 4, 2),
        R('shorts', -1, -9, 7, 6), R('shortsD', -1, -4, 7, 1),
        // 前に突き出した足
        R('skin', 6, -7, 6, 3), R('sock', 12, -7, 5, 3), R('shoe', 17, -8, 4, 4),
        // 頭
        R('hair', -15, -21, 8, 2), R('hair', -16, -19, 10, 2),
        R('skin', -15, -17, 8, 7), R('hair', -16, -17, 2, 4),
        R('hair', -15, -18, 8, 1), R('skinD', -15, -11, 8, 1),
        R('eye', -9, -15, 1, 2), R('skinD', -9, -12, 2, 1),
        // バランスを取る前腕
        R('shirt', -6, -13, 3, 2), R('skin', -4, -17, 2, 5),
      ],
    },
    getup: {
      custom: [
        // 後ろ腕（地面を押す）
        R('shirtD', -7, -18, 2, 4), R('skinD', -8, -14, 2, 7),
        // 後ろ足（膝立ち）
        R('skin', -6, -7, 4, 4), R('sock', -9, -4, 4, 3), R('shoe', -11, -2, 4, 2),
        // 前足（立て膝）
        R('skin', 2, -9, 4, 3), R('sock', 4, -6, 3, 4), R('shoe', 4, -2, 5, 2),
        // ショーツ・胴体（低めの前傾）
        R('shorts', -5, -11, 10, 5), R('shortsD', -5, -7, 10, 1),
        R('shirt', -5, -21, 10, 10), R('shirtD', -5, -20, 1, 8),
        R('white', -2, -21, 4, 1), R('white', -1, -18, 2, 4), R('shirtD', -5, -12, 10, 1),
        // 頭
        R('hair', -3, -32, 8, 2), R('hair', -4, -30, 10, 2),
        R('skin', -3, -28, 8, 7), R('hair', -4, -28, 2, 4),
        R('hair', -3, -29, 8, 1), R('skinD', -3, -22, 8, 1),
        R('eye', 3, -26, 1, 2), R('skinD', 3, -23, 2, 1),
        // 前腕（膝に添える）
        R('shirt', 4, -19, 3, 3), R('skin', 6, -16, 2, 6),
      ],
    },
  };
  const poseCache = {};
  const PW = 48;
  const PH = 56;
  const POX = 24;
  const POY = 50;

  function getPose(name) {
    if (poseCache[name]) return poseCache[name];
    const p = POSES[name] || POSES.idle;
    let parts;
    if (p.custom) {
      parts = p.custom;
    } else {
      const backArm = mirror(ARMF[p.b]).map((r) => ({ ...r, c: r.c === 'skin' ? 'skinD' : 'shirtD' }));
      parts = [].concat(backArm, LEGS[p.legs], SHORTS, TORSO, p.head, ARMF[p.f]);
    }
    const [c, x] = mk(PW, PH);
    x.fillStyle = OUT;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (const r of parts) x.fillRect(POX + r.x + dx, POY + r.y + dy, r.w, r.h);
    }
    for (const r of parts) {
      x.fillStyle = PAL[r.c];
      x.fillRect(POX + r.x, POY + r.y, r.w, r.h);
    }
    poseCache[name] = c;
    return c;
  }

  /** (x, y) は足元。rot はピボット（腰付近）周りの回転 */
  S.drawPlayer = function (ctx, x, y, pose, facing, rot) {
    const cv = getPose(pose);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (rot) {
      ctx.translate(0, -20);
      ctx.rotate(rot);
      ctx.translate(0, 20);
    }
    ctx.scale(facing < 0 ? -1 : 1, 1);
    ctx.drawImage(cv, -POX, -POY);
    ctx.restore();
  };

  /* ================= ボール ================= */
  const BALL_MAP = [
    '..xxxx..',
    '.xwwbwx.',
    'xwwbbbwx',
    'xwwwbwwx',
    'xbwwwwbx',
    'xbbwwbbx',
    '.xwwwwx.',
    '..xxxx..',
  ];
  const BALL_COL = { x: '#202028', w: '#f8f8f8', b: '#303040' };
  const ballFrames = [];
  (function buildBall() {
    const variants = [
      (cx, cy) => [cx, cy],
      (cx, cy) => [7 - cx, cy],
      (cx, cy) => [7 - cx, 7 - cy],
      (cx, cy) => [cx, 7 - cy],
    ];
    for (const v of variants) {
      const [c, x] = mk(8, 8);
      for (let yy = 0; yy < 8; yy++) {
        for (let xx = 0; xx < 8; xx++) {
          const ch = BALL_MAP[yy][xx];
          if (ch === '.') continue;
          const [px, py] = v(xx, yy);
          x.fillStyle = BALL_COL[ch];
          x.fillRect(px, py, 1, 1);
        }
      }
      x.fillStyle = 'rgba(255,255,255,0.9)';
      x.fillRect(2, 2, 1, 1); // ハイライトは常に左上
      ballFrames.push(c);
    }
  })();

  S.drawBall = function (ctx, x, y, rot) {
    const a = ((rot % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const f = Math.floor(a / (Math.PI / 2)) % 4;
    ctx.drawImage(ballFrames[f], Math.round(x) - 4, Math.round(y) - 4);
  };

  /** ボールが HUD より上空にある間、HUD 直下に横位置を示す上向きマーカーを描画する */
  S.drawBallIndicator = function (ctx, x, t) {
    const mx = Math.max(8, Math.min(C.W - 8, Math.round(x)));
    const my = 24;
    // 黒縁
    ctx.fillStyle = '#101838';
    ctx.fillRect(mx - 1, my, 3, 1);
    ctx.fillRect(mx - 2, my + 1, 5, 1);
    ctx.fillRect(mx - 3, my + 2, 7, 1);
    ctx.fillRect(mx - 4, my + 3, 9, 2);
    ctx.fillRect(mx - 4, my + 5, 9, 1);
    // 本体（上向き三角）
    ctx.fillStyle = t % 12 < 6 ? '#f8d800' : '#f8f8f8';
    ctx.fillRect(mx, my + 1, 1, 1);
    ctx.fillRect(mx - 1, my + 2, 3, 1);
    ctx.fillRect(mx - 2, my + 3, 5, 1);
    ctx.fillRect(mx - 3, my + 4, 7, 1);
  };

  S.drawShadow = function (ctx, x, w) {
    const ww = Math.max(2, Math.round(w));
    const sx = Math.round(x - ww / 2);
    const gy = C.GROUND;
    ctx.fillStyle = 'rgba(8,40,8,0.38)';
    ctx.fillRect(sx + 1, gy - 2, ww - 2, 1);
    ctx.fillRect(sx, gy - 1, ww, 2);
    ctx.fillRect(sx + 1, gy + 1, ww - 2, 1);
  };

  /* ================= スタジアム ================= */
  function line(x, x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      x.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /** 空より手前の静的背景（照明塔・屋根・スタンド・看板・ピッチ）。フォント読込後に1回だけ生成 */
  S.buildBackground = function () {
    const [c, x] = mk(C.W, C.H);
    const r = rng(42);

    // 照明塔
    const tower = (tx) => {
      x.fillStyle = '#505868';
      x.fillRect(tx - 1, 32, 3, 22);
      x.fillStyle = '#2a3040';
      x.fillRect(tx - 8, 23, 17, 11);
      x.fillStyle = '#fff8c8';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) x.fillRect(tx - 7 + i * 4, 24 + j * 5, 3, 4);
    };
    tower(12);
    tower(308);

    // 屋根
    x.fillStyle = '#4a4a5c';
    x.fillRect(0, 52, 320, 10);
    x.fillStyle = '#7c7c94';
    x.fillRect(0, 52, 320, 1);
    x.fillStyle = '#5c5c74';
    for (let i = 4; i < 320; i += 16) x.fillRect(i, 54, 2, 7);
    x.fillStyle = '#2c2c3a';
    x.fillRect(0, 61, 320, 1);

    // スタンド（段）
    for (let row = 0; row < 8; row++) {
      x.fillStyle = row % 2 ? '#5c5c6e' : '#68687c';
      x.fillRect(0, 62 + row * 8, 320, 8);
      x.fillStyle = '#48485a';
      x.fillRect(0, 62 + row * 8 + 7, 320, 1);
    }
    // 通路（階段）
    for (const ax of [78, 240]) {
      x.fillStyle = '#82829a';
      x.fillRect(ax, 62, 7, 64);
      x.fillStyle = '#a0a0b8';
      for (let yy = 62; yy < 126; yy += 4) x.fillRect(ax, yy, 7, 1);
    }
    x.fillStyle = '#222a3a';
    x.fillRect(0, 126, 320, 4);

    // 広告看板
    const ads = [
      ['SUPER', '#e83828', '#f8f8f8'],
      ['16-BIT', '#f8d800', '#1c3090'],
      ['LIFT!', '#2058d8', '#f8f8f8'],
      ['GOAL', '#209838', '#f8f8f8'],
      ['SFC', '#f8f8f8', '#e83828'],
    ];
    ads.forEach(([t, bgc, fg], i) => {
      const ax = i * 64;
      x.fillStyle = bgc;
      x.fillRect(ax, 130, 64, 12);
      x.fillStyle = 'rgba(255,255,255,0.25)';
      x.fillRect(ax, 130, 64, 1);
      x.fillStyle = 'rgba(0,0,0,0.25)';
      x.fillRect(ax, 140, 64, 2);
      x.fillStyle = '#101018';
      x.fillRect(ax + 63, 130, 1, 12);
      x.font = S.font(8);
      x.textAlign = 'center';
      x.textBaseline = 'top';
      x.fillStyle = fg;
      x.fillText(t, ax + 32, 132);
    });

    // ピッチ（遠近感のある芝の縞）
    let y = 142;
    [4, 5, 6, 7, 8, 9, 10, 11, 12, 10].forEach((h, i) => {
      x.fillStyle = i % 2 ? '#309830' : '#40b040';
      x.fillRect(0, y, 320, h);
      y += h;
    });
    for (let i = 0; i < 260; i++) {
      const ty = 148 + Math.floor(r() * 76);
      const tx = Math.floor(r() * 320);
      x.fillStyle = r() < 0.5 ? '#288828' : '#58c058';
      x.fillRect(tx, ty, 1, 1);
      if (ty > 180) x.fillRect(tx + 1, ty - 1, 1, 1);
    }
    // ライン
    x.fillStyle = '#e8f8e8';
    x.fillRect(0, 147, 320, 1);
    line(x, 96, 147, 66, 176);
    line(x, 224, 147, 254, 176);
    x.fillRect(66, 176, 189, 1);
    // ペナルティアーク
    for (let a = 0; a <= Math.PI; a += 0.02) {
      const px = Math.round(160 + Math.cos(a) * 34);
      const py = Math.round(176 + Math.sin(a) * 9);
      x.fillRect(px, py, 1, 1);
    }
    return c;
  };

  const SKY = ['#2058d8', '#2868e0', '#3078e8', '#3888f0', '#4898f0', '#58a8f8', '#70b8f8'];
  const SKY_FEVER = ['#3828a0', '#6030b0', '#9038b0', '#c04898', '#e06080', '#f08870', '#f8b070'];
  S.drawSky = function (ctx, fever) {
    const pal = fever ? SKY_FEVER : SKY;
    pal.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * 8, C.W, 8);
    });
    ctx.fillStyle = pal[pal.length - 1];
    ctx.fillRect(0, 56, C.W, 8);
  };

  const CLOUDS = [
    { x: 20, y: 26, s: 1 },
    { x: 140, y: 38, s: 0.7 },
    { x: 250, y: 28, s: 0.9 },
  ];
  S.drawClouds = function (ctx, t, wind) {
    for (const cl of CLOUDS) {
      const sp = (0.06 + wind * 0.08) * cl.s;
      const x = Math.round((((cl.x + t * sp) % 380) + 380) % 380) - 30;
      const y = cl.y;
      ctx.fillStyle = '#f8f8f8';
      ctx.fillRect(x + 4, y, 10, 4);
      ctx.fillRect(x + 12, y + 2, 9, 3);
      ctx.fillRect(x, y + 4, 26, 4);
      ctx.fillStyle = '#c8d8f0';
      ctx.fillRect(x + 2, y + 8, 22, 1);
    }
  };

  // 観客データ（固定シード）
  const fans = [];
  (function buildFans() {
    const r = rng(7);
    const shirts = ['#e83828', '#f8d800', '#2058d8', '#f8f8f8', '#28a838', '#f87818', '#e858a0', '#40c8e8'];
    const skins = ['#f8b878', '#e8a060', '#c07840'];
    for (let row = 0; row < 8; row++) {
      for (let fx = 1 + (row % 2) * 3; fx < 316; fx += 6) {
        if ((fx > 72 && fx < 86) || (fx > 234 && fx < 248)) continue;
        if (r() < 0.06) continue; // 空席
        fans.push({
          x: fx,
          y: 63 + row * 8,
          shirt: shirts[Math.floor(r() * shirts.length)],
          skin: skins[Math.floor(r() * skins.length)],
          hair: r() < 0.8 ? '#302018' : '#a06030',
          ph: r() * 6.28,
          sp: 0.8 + r() * 0.6,
          flag: r() < 0.035 ? shirts[Math.floor(r() * 4)] : null,
        });
      }
    }
  })();

  /** heat: 0..1 の盛り上がり / fever: 総立ちウェーブ */
  S.drawCrowd = function (ctx, t, heat, fever) {
    for (const f of fans) {
      let off;
      let arms = false;
      if (fever) {
        off = -Math.max(0, Math.sin(t * 0.15 - f.x * 0.05)) * 4 - Math.abs(Math.sin(t * 0.3 * f.sp + f.ph));
        arms = true;
      } else {
        off = -Math.max(0, Math.sin(t * 0.12 * f.sp + f.ph)) * (0.6 + heat * 2.4);
        arms = heat > 0.65 && Math.sin(t * 0.08 + f.ph) > 0.2;
      }
      const y = f.y + Math.round(off);
      ctx.fillStyle = f.shirt;
      ctx.fillRect(f.x, y + 3, 5, 4);
      ctx.fillStyle = f.skin;
      ctx.fillRect(f.x + 1, y, 3, 3);
      ctx.fillStyle = f.hair;
      ctx.fillRect(f.x + 1, y, 3, 1);
      if (arms) {
        ctx.fillStyle = f.skin;
        ctx.fillRect(f.x - 1, y - 1, 1, 4);
        ctx.fillRect(f.x + 5, y - 1, 1, 4);
      }
      if (f.flag && (fever || heat > 0.4)) {
        const w = Math.round(Math.sin(t * 0.25 + f.ph) * 2);
        ctx.fillStyle = '#d0d0d0';
        ctx.fillRect(f.x + 5, y - 6, 1, 8);
        ctx.fillStyle = f.flag;
        ctx.fillRect(f.x + 6, y - 6 + (w > 0 ? 1 : 0), 5, 3);
      }
    }
  };

  S.drawGoal = function (ctx) {
    const gx = 14;
    const gy = 118;
    const gw = 44;
    const gh = 29;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = gx + 3; i < gx + gw - 1; i += 3) ctx.fillRect(i, gy + 2, 1, gh - 2);
    for (let j = gy + 4; j < gy + gh; j += 3) ctx.fillRect(gx + 2, j, gw - 4, 1);
    ctx.fillStyle = '#f8f8f8';
    ctx.fillRect(gx, gy, gw, 2);
    ctx.fillRect(gx, gy, 2, gh);
    ctx.fillRect(gx + gw - 2, gy, 2, gh);
    ctx.fillStyle = '#a0a0b8';
    ctx.fillRect(gx + 1, gy + 2, 1, gh - 2);
    ctx.fillRect(gx + gw - 1, gy + 2, 1, gh - 2);
  };

  /** 風見のコーナーフラッグ */
  S.drawFlag = function (ctx, t, wind) {
    const px = 302;
    const top = 152;
    ctx.fillStyle = '#f8f8f8';
    ctx.fillRect(px, top, 1, 24);
    ctx.fillStyle = 'rgba(8,40,8,0.35)';
    ctx.fillRect(px - 1, top + 24, 4, 1);
    ctx.fillStyle = '#f8d800';
    if (!wind) {
      ctx.fillRect(px + 1, top, 2, 7);
      ctx.fillRect(px + 3, top + 1, 1, 4);
      return;
    }
    const dir = Math.sign(wind);
    const lv = Math.abs(wind);
    const len = 4 + lv * 2;
    for (let i = 0; i < len; i++) {
      const wav = Math.round(Math.sin(t * (0.2 + lv * 0.08) - i * 0.9) * (lv * 0.5));
      const hh = Math.max(1, 6 - Math.floor((i * 6) / len));
      ctx.fillStyle = i % 4 < 2 ? '#f8d800' : '#e83828';
      ctx.fillRect(px + dir * (i + 1), top + wav + Math.floor((6 - hh) / 2), 1, hh);
    }
  };

  /** 電光掲示板 */
  S.drawScoreboard = function (ctx, t, info) {
    const x = 112;
    const y = 24;
    const w = 96;
    const h = 30;
    ctx.fillStyle = '#5a5a70';
    ctx.fillRect(x + 10, y + h, 4, 52 - y - h);
    ctx.fillRect(x + w - 14, y + h, 4, 52 - y - h);
    ctx.fillStyle = '#2a2a38';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#80809a';
    ctx.fillRect(x - 3, y - 3, w + 6, 1);
    ctx.fillStyle = '#05060c';
    ctx.fillRect(x, y, w, h);

    if (info.fever) {
      const cols = ['#f83828', '#f8d800', '#38f838', '#38c8f8', '#f878f8'];
      S.text(ctx, 'FEVER!!', x + w / 2, y + 4, cols[Math.floor(t / 4) % cols.length], {
        align: 'center',
        shadow: false,
      });
    } else {
      S.text(ctx, 'LIFT ' + S.pad(info.lifts, 3), x + w / 2, y + 4, '#f8d800', {
        align: 'center',
        shadow: false,
      });
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, y + 16, w - 4, 12);
    ctx.clip();
    ctx.font = S.font(8);
    const msg = info.msg || '';
    const mw = ctx.measureText(msg).width;
    const ox = x + w - ((t * 0.6) % (mw + w));
    S.text(ctx, msg, Math.round(ox), y + 18, '#f89838', { shadow: false });
    ctx.restore();
  };

  /* ================= HUD ================= */
  const RAINBOW = ['#f83828', '#f89818', '#f8e818', '#38e838', '#38b8f8', '#7878f8', '#f878d8'];
  S.drawHUD = function (ctx, g) {
    ctx.fillStyle = '#0c1438';
    ctx.fillRect(0, 0, C.W, 22);
    ctx.fillStyle = '#384890';
    ctx.fillRect(0, 21, C.W, 1);
    ctx.fillStyle = '#f8f8f8';
    ctx.fillRect(0, 22, C.W, 1);

    S.text(ctx, 'SCORE', 4, 3, '#f8d800');
    S.text(ctx, S.pad(g.score, 7), 48, 3, '#ffffff');
    S.text(ctx, 'HI', 190, 3, '#f87858');
    S.text(ctx, S.pad(Math.max(g.hi, g.score), 7), 210, 3, '#ffffff');

    S.text(ctx, 'LIFT', 4, 12, '#58d8f8');
    S.text(ctx, S.pad(g.lifts, 3), 40, 12, '#ffffff');

    // 観客ゲージ
    S.text(ctx, 'FEV', 72, 12, g.fever > 0 ? RAINBOW[Math.floor(g.t / 3) % 7] : '#f878c8');
    const bx = 98;
    const by = 12;
    const bw = 82;
    ctx.fillStyle = '#f8f8f8';
    ctx.fillRect(bx, by, bw, 8);
    ctx.fillStyle = '#000';
    ctx.fillRect(bx + 1, by + 1, bw - 2, 6);
    if (g.fever > 0) {
      const fw = Math.round(((bw - 2) * g.fever) / C.FEVER_FRAMES);
      for (let i = 0; i < fw; i += 2) {
        ctx.fillStyle = RAINBOW[Math.floor((i + g.t) / 6) % 7];
        ctx.fillRect(bx + 1 + i, by + 1, Math.min(2, fw - i), 6);
      }
    } else {
      const fw = Math.round(((bw - 2) * g.gauge) / 100);
      ctx.fillStyle = g.gauge > 75 && g.t % 16 < 8 ? '#f8f878' : '#f85898';
      ctx.fillRect(bx + 1, by + 1, fw, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(bx + 1, by + 1, fw, 1);
    }

    // 風
    S.text(ctx, 'WIND', 190, 12, '#a8e8ff');
    let ws = 'CALM';
    let wc = '#80a0b0';
    if (g.wind) {
      ws = (g.wind > 0 ? '>' : '<').repeat(Math.abs(g.wind));
      wc = ['#a8f8a8', '#f8e858', '#f87858'][Math.abs(g.wind) - 1];
    }
    S.text(ctx, ws, 232, 12, wc);
  };
})();

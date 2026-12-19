// 9 秒搞笑拳击开场 —— 纯 Canvas 渲染。render(ctx, t, state) 是时间 t 的纯函数，所以可以任意跳帧、截图检查。
export const W = 1920, H = 1080;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eOut = t => 1 - Math.pow(1 - clamp(t), 3);
const eOut5 = t => 1 - Math.pow(1 - clamp(t), 5);
const eIn = t => clamp(t) ** 3;
const eInOut = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = (t, s = 1.70158) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (a, b = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

export const TITLES = { quarter: 'QUARTER-FINAL', semi: 'SEMI-FINAL', bronze: 'BRONZE-MEDAL MATCH', gold: 'GOLD-MEDAL MATCH' };
export const BEATS = (() => { const a = []; let t = 6.0, gap = 0.78; while (t < 7.9) { a.push(t); t += gap; gap = Math.max(0.3, gap * 0.9); } return a; })();
const DINGS = [8.0, 8.24, 8.48];

const COL = {
  r: { main: '#d4222b', dark: '#7a0e15', light: '#ff8585', tank: '#ff5a52', glove: '#e3262f', gloveD: '#6f0a10', rgb: '255,70,70' },
  b: { main: '#2158d8', dark: '#0c2a78', light: '#8fbaff', tank: '#5a90ff', glove: '#2b66ee', gloveD: '#0a2678', rgb: '70,150,255' },
};

let BG, VIG, VS, SPR = {};

// =========================== 初始化（只做一次的预渲染） ===========================
export function initArena() {
  BG = buildBackground();
  VIG = buildVignette();
  VS = buildVS();
  SPR.w = smokeSprite('236,242,255', 3); SPR.r = smokeSprite('255,70,70', 5); SPR.b = smokeSprite('70,150,255', 9);
  SPR.k = smokeSprite('16,16,22', 12); SPR.y = smokeSprite('255,196,110', 15); SPR.w2 = smokeSprite('236,242,255', 21);
}

function smokeSprite(rgb, seed) {
  const c = mk(256, 256), g = c.getContext('2d'), r = rng(seed);
  for (let i = 0; i < 18; i++) {
    const a = r() * TAU, d = r() * 62, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, rad = 38 + r() * 52;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${rgb},0.30)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
  return c;
}
function buildVignette() {
  const c = mk(W, H), g = c.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.62)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  return c;
}

const LAMPS = [150, 370, 590, 790, 1130, 1330, 1550, 1770];
const FLOOR = { bl: [330, 640], br: [1590, 640], fr: [2230, 1040], fl: [-310, 1040] };
function fpt(u, v) { // 地板双线性插值：u 左右 0..1，v 后..前 0..1
  const L = [lerp(FLOOR.bl[0], FLOOR.fl[0], v), lerp(FLOOR.bl[1], FLOOR.fl[1], v)];
  const R = [lerp(FLOOR.br[0], FLOOR.fr[0], v), lerp(FLOOR.br[1], FLOOR.fr[1], v)];
  return [lerp(L[0], R[0], u), lerp(L[1], R[1], u)];
}

function buildBackground() {
  const c = mk(W, H), g = c.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#03040b'); gr.addColorStop(0.42, '#0a0f2e'); gr.addColorStop(1, '#060a1a');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createRadialGradient(W / 2, 380, 0, W / 2, 380, 950);
  gr.addColorStop(0, 'rgba(90,60,170,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);

  // LED 灯带
  for (let i = 0; i < 2; i++) {
    const y = 238 + i * 14, lg = g.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, '#ff2b3a'); lg.addColorStop(0.5, '#ffffff'); lg.addColorStop(1, '#2b7bff');
    g.globalAlpha = 0.85 - i * 0.4; g.fillStyle = lg; g.fillRect(0, y, W, 5);
  }
  g.globalAlpha = 1;
  // 观众席
  const r = rng(7);
  for (let row = 0; row < 11; row++) {
    const y0 = 290 + row * 30, rad = 6.5 + row * 1.4, step = rad * 2.15, l = 6 + row * 1.0;
    for (let x = -30 + (row % 2) * step / 2; x < W + 30; x += step) {
      const jx = (r() - 0.5) * step * 0.55, jy = (r() - 0.5) * 9, ll = l + r() * 6;
      g.fillStyle = `hsl(${222 + r() * 40},34%,${ll}%)`;
      g.beginPath(); g.ellipse(x + jx, y0 + jy + rad * 1.9, rad * 1.55, rad * 1.5, 0, 0, TAU); g.fill();
      g.beginPath(); g.arc(x + jx, y0 + jy, rad, 0, TAU); g.fill();
      if (r() < 0.035) { // 举起的手 + 荧光棒
        g.strokeStyle = g.fillStyle; g.lineWidth = rad * 0.5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x + jx + rad, y0 + jy + rad * 1.5); g.lineTo(x + jx + rad * 1.5, y0 + jy - rad * 1.6); g.stroke();
        g.globalCompositeOperation = 'lighter';
        const col = ['255,60,80', '80,160,255', '255,200,90', '255,255,255'][(r() * 4) | 0];
        const gg = g.createRadialGradient(x + jx + rad * 1.5, y0 + jy - rad * 2, 0, x + jx + rad * 1.5, y0 + jy - rad * 2, rad * 3);
        gg.addColorStop(0, `rgba(${col},0.9)`); gg.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gg; g.fillRect(x + jx - 40, y0 + jy - 80, 120, 120);
        g.globalCompositeOperation = 'source-over';
      }
    }
  }
  gr = g.createLinearGradient(0, 260, 0, 640);
  gr.addColorStop(0, 'rgba(4,6,18,0.7)'); gr.addColorStop(1, 'rgba(4,6,18,0.05)');
  g.fillStyle = gr; g.fillRect(0, 260, W, 400);

  // 灯架
  const steel = g.createLinearGradient(0, 50, 0, 100); steel.addColorStop(0, '#59616f'); steel.addColorStop(1, '#1b1f27');
  g.fillStyle = steel; g.fillRect(-20, 56, W + 40, 18); g.fillRect(-20, 96, W + 40, 10);
  g.strokeStyle = '#2f3540'; g.lineWidth = 3; g.beginPath();
  for (let x = -20; x < W + 40; x += 46) { g.moveTo(x, 74); g.lineTo(x + 23, 96); g.lineTo(x + 46, 74); }
  g.stroke();
  [[100, 130], [1790, 1830]].forEach(([a, b]) => {
    g.fillStyle = '#20252e'; g.fillRect(a, 56, 8, 590); g.fillRect(b - 8, 56, 8, 590);
    g.strokeStyle = '#323a47'; g.lineWidth = 2; g.beginPath();
    for (let y = 70; y < 640; y += 34) { g.moveTo(a + 8, y); g.lineTo(b - 8, y + 34); g.moveTo(b - 8, y); g.lineTo(a + 8, y + 34); }
    g.stroke();
  });
  LAMPS.forEach(x => {
    g.fillStyle = '#10131a'; rr(g, x - 20, 92, 40, 30, 8); g.fill();
    g.fillStyle = '#c9d2e0'; g.beginPath(); g.ellipse(x, 124, 15, 6, 0, 0, TAU); g.fill();
  });

  // 擂台外地面
  gr = g.createLinearGradient(0, 600, 0, H); gr.addColorStop(0, '#0a1024'); gr.addColorStop(1, '#05070f');
  g.fillStyle = gr; g.fillRect(0, 600, W, H - 600);
  // 擂台地板
  const [a, b, c2, d] = [FLOOR.bl, FLOOR.br, FLOOR.fr, FLOOR.fl];
  g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c2); g.lineTo(...d); g.closePath();
  gr = g.createLinearGradient(0, 640, 0, 1040); gr.addColorStop(0, '#12326f'); gr.addColorStop(1, '#2f66c9');
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 2;
  for (let i = 0; i <= 10; i++) { const p = fpt(i / 10, 0), q = fpt(i / 10, 1); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
  for (let j = 0; j <= 8; j++) { const p = fpt(0, j / 8), q = fpt(1, j / 8); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
  // 中央圆形标志（不带文字）
  const cc = fpt(0.5, 0.52);
  g.save(); g.translate(cc[0], cc[1]); g.scale(1, 0.26);
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 330, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 270, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.14)';
  g.beginPath(); for (let i = 0; i < 10; i++) { const rad = i % 2 ? 90 : 200, ang = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); } g.closePath(); g.fill();
  g.restore();
  gr = g.createLinearGradient(0, 640, 0, 760); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 640, W, 130);
  g.restore();
  g.fillStyle = '#0b1e4d'; g.fillRect(0, 1040, W, 40);
  g.fillStyle = '#e9eef8'; g.fillRect(0, 1040, W, 4);

  // 围绳
  const post = v => 300 * (0.62 + 0.38 * v);
  const cols = ['#ff2b2b', '#f4f4f4', '#2b63e6'], lv = [0.97, 0.7, 0.43];
  const rope = (p, q, vp, vq) => {
    for (let k = 0; k < 3; k++) {
      const hp = post(vp) * lv[k], hq = post(vq) * lv[k], w = 5 + 6 * (vp + vq) / 2;
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = w + 5; g.beginPath(); g.moveTo(p[0], p[1] - hp); g.lineTo(q[0], q[1] - hq); g.stroke();
      g.strokeStyle = cols[k]; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1] - hp); g.lineTo(q[0], q[1] - hq); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = w * 0.28; g.beginPath(); g.moveTo(p[0], p[1] - hp - w * 0.2); g.lineTo(q[0], q[1] - hq - w * 0.2); g.stroke();
    }
  };
  rope(fpt(0, 0), fpt(1, 0), 0, 0);
  rope(fpt(0, 0), fpt(0, 1), 0, 1);
  rope(fpt(1, 0), fpt(1, 1), 0, 1);
  [[0, '#d4222b'], [1, '#2158d8']].forEach(([u, col]) => {
    const p = fpt(u, 0), h = post(0);
    g.fillStyle = '#242a33'; g.fillRect(p[0] - 11, p[1] - h - 20, 22, h + 20);
    g.fillStyle = col; rr(g, p[0] - 22, p[1] - h * 1.0, 44, h * 0.9, 12); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; rr(g, p[0] - 14, p[1] - h * 0.97, 10, h * 0.8, 5); g.fill();
  });
  return c;
}

function buildVS() {
  const c = mk(900, 780), g = c.getContext('2d');
  g.font = '400 600px Anton, Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const cx = 450, by = 640;
  for (let i = 30; i >= 1; i--) {
    const k = i / 30;
    g.fillStyle = `rgb(${24 + 38 * (1 - k) | 0},${27 + 42 * (1 - k) | 0},${33 + 50 * (1 - k) | 0})`;
    g.fillText('VS', cx + i * 0.9, by + i * 1.15);
  }
  g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#0a0c10'; g.strokeText('VS', cx, by);
  const gr = g.createLinearGradient(0, by - 520, 0, by);
  gr.addColorStop(0, '#fbfcfe'); gr.addColorStop(0.28, '#c4ccd8'); gr.addColorStop(0.47, '#8b94a2');
  gr.addColorStop(0.5, '#4d5560'); gr.addColorStop(0.56, '#b9c1cd'); gr.addColorStop(0.8, '#e1e6ee'); gr.addColorStop(1, '#79828f');
  g.fillStyle = gr; g.fillText('VS', cx, by);
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.strokeText('VS', cx - 1, by - 1);
  g.globalCompositeOperation = 'source-atop';
  const r = rng(99);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.04 + r() * 0.07})`; g.lineWidth = 1; const y = 120 + r() * 560; g.beginPath(); g.moveTo(60 + r() * 300, y); g.lineTo(500 + r() * 380, y + (r() - 0.5) * 3); g.stroke(); }
  for (let i = 0; i < 16; i++) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5; const x = 120 + r() * 640, y = 160 + r() * 440; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 60, y - 20 - r() * 50); g.stroke(); }
  return c;
}

// =========================== 小工具：相机 / 烟雾 / 火花 / 闪电 ===========================
function applyCam(ctx, c) {
  const z = c.z, x = clamp(c.x, W / 2 / z, W - W / 2 / z), y = clamp(c.y, H / 2 / z, H - H / 2 / z);
  ctx.translate(W / 2 + (c.sx || 0), H / 2 + (c.sy || 0)); ctx.rotate(c.rot || 0); ctx.scale(z, z); ctx.translate(-x, -y);
}

function puffs(ctx, t, e) {
  const t1 = e.t1 ?? 1e9, kMax = Math.floor((Math.min(t, t1) - e.t0) * e.rate);
  const kMin = Math.max(0, Math.ceil((t - e.life - e.t0) * e.rate));
  const spr = SPR[e.spr];
  ctx.globalCompositeOperation = e.add ? 'lighter' : 'source-over';
  for (let k = kMin; k <= kMax; k++) {
    const age = t - (e.t0 + k / e.rate); if (age < 0 || age > e.life) continue;
    const u = age / e.life, h1 = hash(k, e.seed), h2 = hash(k, e.seed + 1), h3 = hash(k, e.seed + 2);
    const px = lerp(e.x0, e.x1, h1) + (e.vx || 0) * age + Math.sin(age * 1.7 + k) * 16;
    const py = lerp(e.y0, e.y1, h2) + (e.vy || 0) * age;
    const s = lerp(e.s0, e.s1, eOut(u)) * (0.8 + h3 * 0.5);
    ctx.globalAlpha = e.alpha * sm(0, 0.15, u) * (1 - sm(0.35, 1, u));
    ctx.save(); ctx.translate(px, py); ctx.rotate(h1 * TAU + age * (h2 - 0.5) * 0.7); ctx.drawImage(spr, -s / 2, -s / 2, s, s); ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function burst(ctx, t, o) { // 径向爆开的烟 / 能量团
  const age0 = t - o.t0; if (age0 < 0) return;
  ctx.globalCompositeOperation = o.add ? 'lighter' : 'source-over';
  for (let i = 0; i < o.n; i++) {
    const age = age0 - hash(i, o.seed + 3) * 0.12, life = o.life * (0.7 + hash(i, o.seed + 4) * 0.5);
    if (age < 0 || age > life) continue;
    const u = age / life, a = hash(i, o.seed) * TAU, sp = o.speed * (0.35 + hash(i, o.seed + 1));
    const d = sp * (1 - Math.exp(-age * 3.2)) / 3.2 * 3;
    const s = lerp(o.s0, o.s1, eOut(u)) * (0.75 + hash(i, o.seed + 2) * 0.6);
    ctx.globalAlpha = o.alpha * sm(0, 0.08, u) * (1 - sm(0.45, 1, u));
    ctx.save(); ctx.translate(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d * (o.squish ?? 0.8) - age * (o.rise ?? 0));
    ctx.rotate(a + age * 0.6); ctx.drawImage(SPR[o.spr], -s / 2, -s / 2, s, s); ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
const SPARK_COL = ['255,224,130', '255,170,70', '255,255,255', '255,110,60'];
function sparks(ctx, t, o) {
  const age = t - o.t0; if (age < 0 || age > o.dur) return;
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < o.n; i++) {
    const life = o.dur * (0.45 + hash(i, o.seed + 2) * 0.55); if (age > life) continue;
    const a = lerp(o.a0 ?? 0, o.a1 ?? TAU, hash(i, o.seed)), sp = o.sp * (0.25 + hash(i, o.seed + 1));
    const vx = Math.cos(a) * sp, vy = Math.sin(a) * sp, g = o.g ?? 900;
    const pos = ag => [o.x + vx * ag, o.y + vy * ag + g * ag * ag / 2];
    const p = pos(age), q = pos(Math.max(0, age - 0.045));
    const col = o.col ? o.col : SPARK_COL[i % 4];
    ctx.strokeStyle = `rgba(${col},${1 - age / life})`; ctx.lineWidth = 1.5 + hash(i, o.seed + 5) * 2.5;
    ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}
function bolt(ctx, x1, y1, x2, y2, seed, rgb = '170,215,255', w = 1) {
  const r = rng(seed), pts = [[x1, y1]];
  const sub = (ax, ay, bx, by, d, off) => {
    if (d === 0) { pts.push([bx, by]); return; }
    const mx = (ax + bx) / 2 + (r() - 0.5) * off, my = (ay + by) / 2 + (r() - 0.5) * off;
    sub(ax, ay, mx, my, d - 1, off / 2); sub(mx, my, bx, by, d - 1, off / 2);
  };
  const len = Math.hypot(x2 - x1, y2 - y1);
  sub(x1, y1, x2, y2, 6, len * 0.28);
  const path = () => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
  ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(${rgb},0.16)`; ctx.lineWidth = 26 * w; path();
  ctx.strokeStyle = `rgba(${rgb},0.4)`; ctx.lineWidth = 9 * w; path();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3 * w; path();
  const m = pts[(pts.length / 2) | 0];
  if (len > 200) { const ex = m[0] + (r() - 0.5) * len * 0.7, ey = m[1] + (r() - 0.2) * len * 0.5; bolt(ctx, m[0], m[1], ex, ey, seed + 77, rgb, w * 0.5); }
  ctx.globalCompositeOperation = 'source-over';
}

// =========================== 灯光 ===========================
function beamSpec(mode, i, t, foc, pulse) {
  const left = i < 4;
  const L = 0.5 + 0.5 * Math.sin(t * 7 + i * 1.9);
  switch (mode) {
    case 'red': return left ? ['255,60,70', 1, foc.A + (i - 1.5) * 90] : ['70,140,255', 0.22, 1300 + (i - 5.5) * 120];
    case 'blue': {
      const st = 0.75 + 0.25 * Math.sin(t * 34 + i);
      return left ? ['255,60,70', 0.18, 600 + i * 80] : ['70,150,255', st, foc.B + (i - 5.5) * 90];
    }
    case 'mix': {
      const c = ['255,60,70', '70,150,255', '255,255,255'][(i + Math.floor(t * 9)) % 3];
      return [c, 0.55 + 0.45 * L, 960 + Math.sin(t * 3 + i * 1.3) * 650];
    }
    case 'duel': return left ? ['255,60,70', 0.7 + 0.5 * pulse, foc.A + (i - 1.5) * 70] : ['70,150,255', 0.7 + 0.5 * pulse, foc.B + (i - 5.5) * 70];
    default: return [i % 2 ? '120,200,255' : '255,255,255', 0.5, 960 + Math.sin(t * 0.7 + i * 0.9) * 760];
  }
}
function beams(ctx, t, mode, foc = { A: 600, B: 1320 }, pulse = 0) {
  ctx.globalCompositeOperation = 'lighter';
  LAMPS.forEach((lx, i) => {
    const [rgb, k, tx] = beamSpec(mode, i, t, foc, pulse), ly = 118, ty = 930, wB = 105;
    let g = ctx.createLinearGradient(lx, ly, tx, ty);
    g.addColorStop(0, `rgba(${rgb},${0.62 * k})`); g.addColorStop(1, `rgba(${rgb},${0.1 * k})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(lx - 9, ly); ctx.lineTo(lx + 9, ly); ctx.lineTo(tx + wB, ty); ctx.lineTo(tx - wB, ty); ctx.closePath(); ctx.fill();
    g = ctx.createRadialGradient(tx, ty + 20, 0, tx, ty + 20, 230);
    g.addColorStop(0, `rgba(${rgb},${0.5 * k})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.save(); ctx.translate(tx, ty + 20); ctx.scale(1, 0.28); ctx.translate(-tx, -(ty + 20)); ctx.fillStyle = g; ctx.fillRect(tx - 240, ty - 220, 480, 480); ctx.restore();
    g = ctx.createRadialGradient(lx, ly + 6, 0, lx, ly + 6, 46);
    g.addColorStop(0, `rgba(${rgb},${0.95 * Math.min(1, k + 0.3)})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(lx - 50, ly - 40, 100, 100);
  });
  ctx.globalCompositeOperation = 'source-over';
}
function crowdFlash(ctx, t, amount = 1) {
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 30; i++) {
    const slot = Math.floor(t * 7 + i * 3.7);
    if (hash(slot, i) < 0.14 * amount) {
      const x = hash(i, 11) * W, y = 300 + hash(i, 12) * 300, r = 16 + hash(slot, i + 40) * 22;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}
const haze = (ctx, t, a = 0.5) => puffs(ctx, t, { spr: 'w2', x0: -100, x1: W + 100, y0: 700, y1: 960, t0: -10, rate: 1.3, life: 11, s0: 380, s1: 560, vx: 30, vy: -6, alpha: 0.085 * a, seed: 1 });
function energy(ctx, t, side, k) {
  if (k <= 0) return;
  const spr = side === 'l' ? 'r' : 'b';
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const ph = ((t * 0.28 + i * 0.137) % 1), x = side === 'l' ? 40 + hash(i, 3) * 460 + Math.sin(t * 2 + i) * 30 : W - 40 - hash(i, 3) * 460 - Math.sin(t * 2 + i) * 30;
    const y = lerp(1020, 120, ph), s = 280 + hash(i, 5) * 260;
    ctx.globalAlpha = k * 0.55 * Math.sin(ph * Math.PI);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * (hash(i, 7) - 0.5) * 2 + i); ctx.drawImage(SPR[spr], -s / 2, -s / 2, s, s); ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

function drawVS(ctx, x, y, k, rot = 0, alpha = 1, glow = 0.5) {
  if (alpha <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 520 * k);
  g.addColorStop(0, `rgba(255,214,150,${0.75 * glow * alpha})`); g.addColorStop(0.4, `rgba(255,120,60,${0.25 * glow * alpha})`); g.addColorStop(1, 'rgba(255,80,40,0)');
  ctx.fillStyle = g; ctx.fillRect(-600 * k, -600 * k, 1200 * k, 1200 * k);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha;
  ctx.scale(k, k); ctx.drawImage(VS, -450, -400);
  ctx.restore();
}

// =========================== 拳手（大头 + 卡通身体） ===========================
function limb(ctx, x1, y1, x2, y2, w, fill, edge) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = edge; ctx.lineWidth = w + 8; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = w * 0.22; ctx.beginPath(); ctx.moveTo(x1 - 8, y1 - 8); ctx.lineTo(x2 - 8, y2 - 8); ctx.stroke();
}
function ik(sx, sy, gx, gy, L1 = 118, L2 = 108) {
  let dx = gx - sx, dy = gy - sy, d = Math.hypot(dx, dy);
  const maxd = L1 + L2 - 2; if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; gx = sx + dx; gy = sy + dy; }
  d = Math.max(d, 30);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const mx = sx + dx * a / d, my = sy + dy * a / d, px = -dy / d, py = dx / d;
  const e1 = [mx + px * h, my + py * h], e2 = [mx - px * h, my - py * h];
  const e = e1[1] > e2[1] ? e1 : e2;
  return { ex: e[0], ey: e[1], gx, gy };
}
function glove(ctx, C, x, y, sc, ang) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(ang);
  ctx.fillStyle = '#f3f3f3'; ctx.strokeStyle = '#9aa0aa'; ctx.lineWidth = 3; rr(ctx, -92, -38, 50, 76, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.main; ctx.fillRect(-82, -38, 10, 76);
  const g = ctx.createRadialGradient(-16, -20, 8, 0, 0, 72);
  g.addColorStop(0, C.light); g.addColorStop(0.35, C.glove); g.addColorStop(1, C.gloveD);
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(6, 0, 68, 60, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-4, 46, 34, 22, 0.35, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(18, -44); ctx.quadraticCurveTo(34, 0, 18, 44); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(-8, -26, 24, 10, -0.5, 0, TAU); ctx.fill();
  ctx.restore();
}
const skinCss = s => `rgb(${s[0]},${s[1]},${s[2]})`;
function drawBoxer(ctx, b) {
  const C = COL[b.team], s = b.s ?? 1, flip = b.flip ?? 1, sq = b.squash || 0;
  const skin = b.head?.skin || [224, 180, 150];
  ctx.save(); ctx.globalAlpha *= b.alpha ?? 1;
  if (b.shadow !== false) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(s, s * 0.22);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 180); g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 180, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.translate(b.x, b.y); ctx.scale(s * flip * (b.xs ?? 1), s);
  ctx.scale(1 + sq * 0.5, 1 - sq);
  ctx.translate(0, -(b.bob || 0));
  ctx.translate(0, -160); ctx.rotate(b.lean || 0); ctx.translate(0, 160);

  // 腿
  const walk = b.walk || 0;
  for (const i of [-1, 1]) {
    const lift = walk ? Math.max(0, Math.sin(walk + (i > 0 ? 0 : Math.PI))) * 30 : 0, cx = i * 44, ox = i * 5;
    ctx.fillStyle = '#f6f6f6'; ctx.strokeStyle = '#8b919c'; ctx.lineWidth = 3; rr(ctx, cx - 21, -88, 42, 56 - lift, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.main; ctx.fillRect(cx - 20, -86, 40, 9);
    const bg = ctx.createLinearGradient(0, -46 - lift, 0, -6 - lift); bg.addColorStop(0, C.light); bg.addColorStop(0.3, C.main); bg.addColorStop(1, C.dark);
    ctx.fillStyle = bg; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4; rr(ctx, cx + ox - 34, -48 - lift, 68, 42, 15); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fafafa'; rr(ctx, cx + ox - 38, -10 - lift, 76, 12, 5); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(cx + ox - 12, -42 - lift + k * 9); ctx.lineTo(cx + ox + 12, -42 - lift + k * 9); ctx.stroke(); }
  }
  // 短裤
  let g = ctx.createLinearGradient(0, -190, 0, -60); g.addColorStop(0, C.light); g.addColorStop(0.25, C.main); g.addColorStop(1, C.dark);
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-88, -178); ctx.lineTo(88, -178); ctx.lineTo(100, -62); ctx.quadraticCurveTo(52, -48, 6, -60); ctx.lineTo(0, -112); ctx.lineTo(-6, -60); ctx.quadraticCurveTo(-52, -48, -100, -62); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-90, -168); ctx.lineTo(-98, -66); ctx.moveTo(90, -168); ctx.lineTo(98, -66); ctx.stroke();
  ctx.fillStyle = '#f8f8f8'; ctx.strokeStyle = '#8b919c'; ctx.lineWidth = 3; rr(ctx, -94, -204, 188, 36, 10); ctx.fill(); ctx.stroke();
  // 背心
  g = ctx.createLinearGradient(-70, 0, 70, 0); g.addColorStop(0, C.main); g.addColorStop(0.5, C.tank); g.addColorStop(1, C.main);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-74, -334); ctx.lineTo(74, -334); ctx.lineTo(70, -196); ctx.lineTo(-70, -196); ctx.closePath(); ctx.fill();
  ctx.fillStyle = skinCss(skin); ctx.beginPath(); ctx.moveTo(-38, -336); ctx.lineTo(38, -336); ctx.lineTo(0, -282); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.beginPath(); ctx.moveTo(-38, -336); ctx.lineTo(38, -336); ctx.lineTo(0, -282); ctx.closePath(); ctx.fill();
  // 拳击袍（前襟）
  const robe = (sgn) => {
    ctx.beginPath(); ctx.moveTo(sgn * 114, -326); ctx.bezierCurveTo(sgn * 128, -260, sgn * 134, -190, sgn * 128, -104);
    ctx.lineTo(sgn * 54, -108); ctx.bezierCurveTo(sgn * 58, -190, sgn * 52, -260, sgn * 50, -330); ctx.closePath();
    const gg = ctx.createLinearGradient(sgn * 50, 0, sgn * 130, 0); gg.addColorStop(0, C.light); gg.addColorStop(0.35, C.main); gg.addColorStop(1, C.dark);
    ctx.fillStyle = gg; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#111'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(sgn * 50, -330); ctx.bezierCurveTo(sgn * 52, -260, sgn * 58, -190, sgn * 54, -108); ctx.stroke();
    ctx.strokeStyle = '#f5cf5c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(sgn * 56, -326); ctx.bezierCurveTo(sgn * 58, -260, sgn * 64, -190, sgn * 60, -112); ctx.stroke();
    ctx.strokeStyle = '#111'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(sgn * 54, -108); ctx.lineTo(sgn * 128, -104); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(sgn * 90, -300); ctx.bezierCurveTo(sgn * 98, -240, sgn * 100, -180, sgn * 96, -130); ctx.stroke();
  };
  robe(-1); robe(1);
  g = ctx.createLinearGradient(0, -340, 0, -296); g.addColorStop(0, C.light); g.addColorStop(1, C.main);
  ctx.fillStyle = g; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 4; rr(ctx, -122, -344, 244, 50, 24); ctx.fill(); ctx.stroke();

  // 手臂（袍袖）
  const gl = b.gL || { x: -150, y: -370, s: 1 }, gr = b.gR || { x: 150, y: -372, s: 1 };
  const aL = ik(-104, -318, gl.x, gl.y), aR = ik(104, -318, gr.x, gr.y);
  [[-104, aL], [104, aR]].forEach(([sx, a]) => {
    limb(ctx, sx, -318, a.ex, a.ey, 70, C.main, 'rgba(0,0,0,0.72)');
    limb(ctx, a.ex, a.ey, a.gx, a.gy, 62, C.main, 'rgba(0,0,0,0.72)');
  });
  // 脖子 + 头
  g = ctx.createLinearGradient(0, -350, 0, -296); g.addColorStop(0, skinCss(skin)); g.addColorStop(1, skinCss(skin.map(v => v * 0.72 | 0)));
  ctx.fillStyle = g; rr(ctx, -34, -352, 68, 58, 14); ctx.fill();
  if (b.head) {
    const hs = b.headS ?? 1; let Hh = 250 * hs; if (Hh * b.head.aspect > 340 * hs) Hh = 340 * hs / b.head.aspect;
    ctx.save(); ctx.scale(flip * (b.xs ?? 1) < 0 ? -1 : 1, 1); // 抵消镜像，脸不会被翻转
    ctx.translate(0, -318); ctx.rotate((b.headRot || 0) * flip);
    ctx.drawImage(b.head.canvas, -Hh * b.head.aspect / 2, -Hh, Hh * b.head.aspect, Hh);
    ctx.restore();
  }
  // 领口
  const flap = sgn => {
    ctx.beginPath(); ctx.moveTo(sgn * 74, -328); ctx.lineTo(sgn * 24, -328); ctx.lineTo(sgn * 30, -296); ctx.lineTo(sgn * 62, -286); ctx.lineTo(sgn * 108, -314); ctx.closePath();
    ctx.fillStyle = C.dark; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#f5cf5c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sgn * 28, -322); ctx.lineTo(sgn * 33, -296); ctx.lineTo(sgn * 62, -290); ctx.stroke();
  };
  flap(-1); flap(1);
  // 拳套
  const angOf = (a) => Math.atan2(a.gy - a.ey, a.gx - a.ex);
  glove(ctx, C, aL.gx, aL.gy, gl.s || 1, angOf(aL));
  glove(ctx, C, aR.gx, aR.gy, gr.s || 1, angOf(aR));
  ctx.restore();
}

const POSE = {
  relaxed: { gL: [-140, -215, 1], gR: [140, -215, 1] },
  guard: { gL: [-168, -372, 1], gR: [168, -378, 1] },
  tight: { gL: [-152, -352, 1], gR: [160, -360, 1] },
  flex: { gL: [-195, -452, 1.05], gR: [195, -452, 1.05] },
  jabFar: { gL: [-168, -372, 1], gR: [330, -402, 1.1] },
  jabCam: { gL: [-168, -372, 1], gR: [96, -430, 2.5] },
  cross: { gL: [-168, -372, 1], gR: [265, -398, 1.1] },
};
function pose(a, b = a, k = 0) {
  const A = POSE[a], B = POSE[b], L = (p, q) => ({ x: lerp(p[0], q[0], k), y: lerp(p[1], q[1], k), s: lerp(p[2], q[2], k) });
  return { gL: L(A.gL, B.gL), gR: L(A.gR, B.gR) };
}

// =========================== 标题横幅 ===========================
function star(ctx, x, y, r, rot = 0) {
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } ctx.closePath();
}
function banner(ctx, t, title) {
  const text = TITLES[title] || TITLES.semi;
  const pal = { quarter: ['#d9f6e6', '#58c98f', '#1f7a4e', '#06251a'], semi: ['#f6f9fd', '#b3bfd2', '#6a778f', '#18202e'], bronze: ['#ffdcb0', '#dc8f4c', '#8e4c1c', '#2b1407'], gold: ['#fff8b8', '#f4c431', '#b47b06', '#3a2500'] }[title] || ['#f6f9fd', '#b3bfd2', '#6a778f', '#18202e'];
  const k = t < 0.2 ? 0 : eBack((t - 0.2) / 0.55, 1.9);
  if (k <= 0.001) return;
  ctx.save();
  ctx.font = '400 60px Anton, Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  const tw = ctx.measureText(text).width, w = Math.max(520, tw + 190), h = 100, y = lerp(-170, 26, k), x = W / 2;
  ctx.translate(x, y);
  const path = () => { ctx.beginPath(); ctx.moveTo(-w / 2 + 34, 0); ctx.lineTo(w / 2 - 34, 0); ctx.lineTo(w / 2, h / 2); ctx.lineTo(w / 2 - 34, h); ctx.lineTo(-w / 2 + 34, h); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); };
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  path(); const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[2]);
  ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#0c0f16'; ctx.stroke();
  ctx.save(); path(); ctx.clip();
  const sx = ((t * 0.45) % 1.9 - 0.4) * (w + 200) - w / 2 - 100;
  const sg = ctx.createLinearGradient(sx - 60, 0, sx + 60, h); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.7)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(-w / 2, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-w / 2, 0, w, 7);
  ctx.restore();
  ctx.translate(0, h / 2 + 3);
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillText(text, 2, 3);
  ctx.fillStyle = pal[3]; ctx.fillText(text, 0, 0);
  ctx.translate(0, -(h / 2 + 3));
  ctx.fillStyle = title === 'semi' ? '#5d6b86' : pal[2];
  [-1, 1].forEach(sgn => { ctx.strokeStyle = '#0c0f16'; ctx.lineWidth = 3; star(ctx, sgn * (w / 2 - 38), h / 2, 13, 0); ctx.fillStyle = pal[0]; ctx.fill(); ctx.stroke(); });
  ctx.restore();
}

// =========================== 各幕 ===========================
function world(ctx, tl, cam, beamMode, foc, pulse, drawChars, drawFx, flash = 1) {
  ctx.save(); applyCam(ctx, cam);
  ctx.drawImage(BG, 0, 0);
  crowdFlash(ctx, tl, flash);
  beams(ctx, tl, beamMode, foc, pulse);
  haze(ctx, tl, 1);
  drawChars && drawChars(ctx);
  drawFx && drawFx(ctx);
  ctx.restore();
}
const shakeCam = (cam, tl, amp) => { cam.sx = Math.sin(tl * 91) * amp; cam.sy = Math.cos(tl * 77) * amp; cam.rot = Math.sin(tl * 63) * amp * 0.0007; return cam; };

function act1(ctx, T, tl, S) {
  const u = T / 2, z = 1.25 + 0.5 * Math.pow(u, 2.2);
  const cam = { x: lerp(780, 650, eInOut(u)), y: lerp(540, 575, u), z };
  const p = eOut(clamp(T / 1.65));
  const guard = sm(1.25, 1.7, T);
  const jab = sm(1.55, 1.72, T) * (1 - sm(1.78, 1.97, T));
  let po = pose('relaxed', 'guard', guard); const pj = pose('guard', 'jabCam', jab);
  if (jab > 0) po = pj;
  const A = {
    x: lerp(430, 655, p), y: lerp(905, 988, p), s: lerp(0.6, 1.04, p), team: 'r', head: S.A, alpha: sm(0.05, 0.75, T),
    walk: T * 7.5 * (1 - sm(1.25, 1.65, T)), bob: Math.abs(Math.sin(T * 7.5)) * 10 * (1 - guard) + Math.sin(T * 9) * 4 * guard,
    lean: 0.05 * guard + 0.1 * jab, headRot: Math.sin(T * 5) * 0.05, headS: 1 + 0.12 * jab, ...po,
  };
  world(ctx, tl, cam, 'red', { A: 650, B: 1300 }, 0, c => drawBoxer(c, A), c => {
    puffs(c, T, { spr: 'w', x0: 120, x1: 900, y0: 880, y1: 1010, t0: 0, t1: 2, rate: 14, life: 2.4, s0: 360, s1: 620, vx: 20, vy: -30, alpha: 0.5, seed: 11 });
    puffs(c, T, { spr: 'r', x0: 120, x1: 800, y0: 860, y1: 1000, t0: 0, t1: 2, rate: 8, life: 2.2, s0: 360, s1: 560, vx: 15, vy: -25, alpha: 0.4, seed: 12, add: true });
    puffs(c, T, { spr: 'w', x0: 300, x1: 760, y0: 820, y1: 980, t0: 0, t1: 0.9, rate: 16, life: 1.4, s0: 380, s1: 640, vx: 60, vy: -10, alpha: 0.5, seed: 13 });
    sparks(c, T, { x: 655, y: 700, t0: 1.7, dur: 0.7, n: 40, sp: 700, g: 700, seed: 3, a0: Math.PI * 1.05, a1: Math.PI * 1.95 });
  });
}

function act2(ctx, T, tl, S) {
  const u = T - 2, slideP = clamp(u / 1.15);
  const cam = { x: lerp(1160, 1240, eInOut(u / 2)), y: lerp(560, 540, u / 2), z: 1.3 + 0.6 * sm(1.15, 1.95, u) };
  const bx = lerp(2350, 1360, eOut5(slideP)), settle = sm(1.1, 1.25, u);
  const flail = (1 - settle) * 1, th = tl * 14;
  let po = { gL: { x: -150 + Math.cos(th) * 130 * flail, y: -330 + Math.sin(th) * 140 * flail, s: 1 }, gR: { x: 150 + Math.cos(th + 2) * 130 * flail, y: -330 + Math.sin(th + 2) * 140 * flail, s: 1 } };
  const fl = sm(1.2, 1.4, u), pulse = Math.max(Math.exp(-((u - 1.45) % 0.36) * 9), 0) * sm(1.4, 1.5, u);
  if (u > 1.0) po = pose(settle < 1 ? 'guard' : 'guard', 'flex', fl);
  const B = {
    x: bx, y: 990, s: 1.05, flip: -1, team: 'b', head: S.B, ...po,
    lean: -0.28 * (1 - eOut(slideP)) + 0.05 * Math.sin(u * 12) * settle, squash: 0.12 * Math.max(0, Math.exp(-(u - 1.15) * 10)) * (u > 1.15 ? 1 : 0) - 0.04 * pulse,
    headS: 1 + 0.28 * fl + 0.18 * pulse, headRot: Math.sin(u * 10) * 0.08 * settle, bob: 6 * Math.sin(u * 16) * settle,
  };
  cam.y += -20 * sm(1.4, 1.95, u);
  shakeCam(cam, tl, 6 * sm(1.4, 1.95, u) + 20 * Math.exp(-(u - 1.15) * 9) * (u > 1.15 ? 1 : 0));
  world(ctx, tl, cam, 'blue', { A: 600, B: 1360 }, 0, c => {
    // 滑行拖影
    if (u < 1.2) for (let i = 4; i >= 1; i--) { c.save(); c.globalAlpha = 0.14 * (1 - slideP * 0.5); drawBoxer(c, { ...B, x: B.x + i * 70 * (1 - slideP * 0.8), alpha: 1, shadow: false, head: S.B }); c.restore(); }
    drawBoxer(c, B);
  }, c => {
    puffs(c, T, { spr: 'b', x0: 1000, x1: 2100, y0: 900, y1: 1020, t0: 2, t1: 3.2, rate: 14, life: 1.8, s0: 300, s1: 520, vx: -120, vy: -25, alpha: 0.45, seed: 21, add: true });
    puffs(c, T, { spr: 'w', x0: 1000, x1: 2000, y0: 880, y1: 1010, t0: 2, t1: 3.2, rate: 10, life: 1.8, s0: 300, s1: 520, vx: -100, vy: -20, alpha: 0.4, seed: 22 });
    // 速度线
    if (u < 1.25) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(160,210,255,0.5)'; c.lineWidth = 3; for (let i = 0; i < 22; i++) { const y = 420 + hash(i, 5) * 560, x0 = bx + 150 + hash(i, 6) * 700, ln = 200 + hash(i, 7) * 500; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + ln, y); c.stroke(); } c.globalCompositeOperation = 'source-over'; }
    sparks(c, T, { x: 1360, y: 940, t0: 3.15, dur: 0.8, n: 50, sp: 800, g: 800, seed: 7, col: '150,210,255', a0: Math.PI * 1.1, a1: Math.PI * 1.9 });
    sparks(c, T, { x: 1360, y: 700, t0: 3.5, dur: 0.6, n: 36, sp: 600, g: 300, seed: 8, col: '255,255,255' });
    // 放大后的星星闪光
    if (u > 1.4) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const a = tl * 2 + i * 1.26, x = 1360 + Math.cos(a) * 280, y = 560 + Math.sin(a * 1.3) * 200, r = 20 + 12 * Math.sin(tl * 12 + i); c.fillStyle = 'rgba(255,255,255,0.9)'; star(c, x, y, r, tl * 3); c.fill(); } c.globalCompositeOperation = 'source-over'; }
  });
}

function act3(ctx, T, tl, S) {
  const u = T - 4, rec = Math.exp(-u * 4);
  const cam = { x: 960, y: 560, z: lerp(1.16, 1.0, eOut(u / 1.3)) };
  shakeCam(cam, tl, 28 * Math.exp(-u * 2.3) + 2.5);
  const mk2 = (x, team, head, flip) => ({
    x: x - flip * 75 * rec, y: 975, s: 0.86, flip, team, head, ...pose('guard', 'tight', 0.5 + 0.5 * Math.sin(tl * 5)),
    lean: -0.13 * rec + 0.03 * Math.sin(tl * 4), headRot: Math.sin(u * 34) * 0.14 * rec, bob: 8 * Math.sin(tl * 5 + (flip > 0 ? 0 : 1)), squash: 0.05 * rec,
  });
  const A = mk2(520, 'r', S.A, 1), B = mk2(1400, 'b', S.B, -1);
  const vp = clamp(u / 0.3), vsK = 0.76 * (1 + 4.2 * Math.pow(1 - eOut(vp), 1.5)) * (1 + (u > 0.3 ? 0.14 * Math.exp(-(u - 0.3) * 7) * Math.sin((u - 0.3) * 26) : 0)), vsA = sm(0, 0.04, u);
  world(ctx, tl, cam, 'mix', { A: 560, B: 1360 }, 0, c => { drawBoxer(c, A); drawBoxer(c, B); }, c => {
    energy(c, tl, 'l', sm(0, 0.4, u)); energy(c, tl, 'r', sm(0, 0.4, u));
    burst(c, T, { spr: 'k', x: 960, y: 560, t0: 4.0, n: 40, life: 2.4, speed: 560, s0: 220, s1: 480, alpha: 0.55, seed: 31, rise: 40 });
    burst(c, T, { spr: 'y', x: 960, y: 500, t0: 4.0, n: 10, life: 0.7, speed: 800, s0: 180, s1: 420, alpha: 0.45, seed: 32, add: true });
    // 冲击波
    [0, 0.14].forEach((d, i) => { const a = clamp((u - d) / 0.75); if (a > 0 && a < 1) { c.strokeStyle = `rgba(255,${230 - i * 50},${200 - i * 60},${0.8 * (1 - a)})`; c.lineWidth = 70 * (1 - a) + 4; c.beginPath(); c.ellipse(960, 560, 1100 * eOut(a), 520 * eOut(a), 0, 0, TAU); c.stroke(); } });
    drawVS(c, 960, 470, vsK, lerp(-0.25, 0, eOut(vp)), vsA, 0.6 + 0.5 * Math.exp(-u * 2));
    // 碎片
    for (let i = 0; i < 26; i++) {
      const age = T - 4.0 - hash(i, 2) * 0.05; if (age < 0 || age > 1.9) continue;
      const a = hash(i, 1) * TAU, sp = 600 + hash(i, 3) * 1100, x = 960 + Math.cos(a) * sp * age, y = 500 + Math.sin(a) * sp * age * 0.8 + 900 * age * age;
      c.save(); c.translate(x, y); c.rotate(age * (hash(i, 4) - 0.5) * 16); c.fillStyle = `rgba(22,22,28,${1 - age / 1.9})`; const s = 8 + hash(i, 5) * 26;
      c.beginPath(); c.moveTo(-s, -s * 0.4); c.lineTo(s * 0.3, -s); c.lineTo(s, 0); c.lineTo(0, s * 0.8); c.closePath(); c.fill(); c.restore();
    }
    sparks(c, T, { x: 960, y: 500, t0: 4.0, dur: 1.5, n: 240, sp: 1500, g: 1100, seed: 41 });
    sparks(c, T, { x: 160, y: 760, t0: 4.2, dur: 1.4, n: 60, sp: 700, g: 500, seed: 42, col: '255,90,70', a0: Math.PI * 1.1, a1: Math.PI * 1.9 });
    sparks(c, T, { x: 1760, y: 760, t0: 4.2, dur: 1.4, n: 60, sp: 700, g: 500, seed: 43, col: '110,180,255', a0: Math.PI * 1.1, a1: Math.PI * 1.9 });
    // 闪电
    const on = u < 1.9 ? 1 - sm(0.8, 1.9, u) : 0, f = Math.floor(tl * 22);
    if (on > 0.02) [[0, 220, '255,110,110'], [1920, 200, '110,180,255'], [960, -20, '200,230,255'], [200, 980, '255,110,110'], [1730, 980, '110,180,255'], [560, 20, '255,170,170'], [1380, 10, '170,200,255']]
      .forEach(([x2, y2, rgb], i) => { if (hash(f, i) < on) bolt(c, 960 + (hash(f, i + 9) - 0.5) * 120, 470, x2, y2, f * 13 + i * 101, rgb, 1.05); });
  });
}

function wedges(ctx, t, rgb, a0, speed) {
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(t * speed);
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a1 = i * TAU / n, a2 = a1 + TAU / n / 2;
    ctx.fillStyle = `rgba(${rgb},${a0})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a1) * 1700, Math.sin(a1) * 1700); ctx.lineTo(Math.cos(a2) * 1700, Math.sin(a2) * 1700); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function sweat(ctx, x, y, r, ph) {
  ctx.save(); ctx.translate(x, y + ph * r * 6); ctx.globalAlpha = 1 - ph * 0.6;
  ctx.fillStyle = 'rgba(140,200,255,0.95)'; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = r * 0.12;
  ctx.beginPath(); ctx.moveTo(0, -r * 1.7); ctx.bezierCurveTo(r * 1.1, -r * 0.3, r * 1.0, r * 0.9, 0, r * 0.95); ctx.bezierCurveTo(-r * 1.0, r * 0.9, -r * 1.1, -r * 0.3, 0, -r * 1.7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-r * 0.3, r * 0.1, r * 0.14, r * 0.3, 0.2, 0, TAU); ctx.fill();
  ctx.restore();
}
function vein(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#e3202a'; ctx.lineWidth = r * 0.2; ctx.lineCap = 'round';
  [[-1, -1, 0.0], [1, -1, 1.57], [1, 1, 3.14], [-1, 1, 4.71]].forEach(([sx, sy, a0]) => { ctx.beginPath(); ctx.arc(sx * r * 0.7, sy * r * 0.7, r * 0.7, a0, a0 + Math.PI / 2); ctx.stroke(); });
  ctx.restore();
}

function closeup(ctx, tl, T, who, u, S, pulse) {
  const team = who === 'A' ? 'r' : 'b', C = COL[team];
  ctx.fillStyle = '#05060c'; ctx.fillRect(0, 0, W, H);
  let g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 1100); g.addColorStop(0, `rgba(${C.rgb},0.55)`); g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  wedges(ctx, tl, C.rgb, 0.16, who === 'A' ? 0.25 : -0.25);
  ctx.save();
  const sh = 6 + 22 * pulse; ctx.translate(Math.sin(tl * 83) * sh, Math.cos(tl * 71) * sh);
  const k = lerp(2.75, 3.1, u) * (1 + 0.04 * pulse), cx = who === 'A' ? 800 : 1120, neckY = 840;
  const head = who === 'A' ? S.A : S.B;
  drawBoxer(ctx, {
    x: cx, y: neckY + 318 * k, s: k, flip: who === 'A' ? 1 : -1, team, head, shadow: false, ...pose('tight', 'guard', 0.5), headRot: (who === 'A' ? 1 : -1) * (-0.07 + 0.03 * Math.sin(tl * 9)), lean: 0,
    gL: { x: -185, y: -340, s: 1 }, gR: { x: 185, y: -340, s: 1 },
  });
  const hx = cx + (who === 'A' ? 1 : -1) * 250 * k * 0.55;
  sweat(ctx, hx, neckY - 250 * k * 0.8, 20 * k, (tl * 0.9) % 1);
  sweat(ctx, hx - (who === 'A' ? 1 : -1) * 120, neckY - 250 * k * 0.7, 13 * k, ((tl * 0.9) + 0.5) % 1);
  vein(ctx, cx - (who === 'A' ? 1 : -1) * 250 * k * 0.5, neckY - 250 * k * 1.02, 34 * k * (1 + 0.2 * pulse));
  ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) { const x = hash(i, 1) * W, y = ((hash(i, 2) * H - tl * (60 + hash(i, 3) * 140)) % H + H) % H; ctx.fillStyle = `rgba(${C.rgb},${0.25 + hash(i, 4) * 0.4})`; ctx.fillRect(x, y, 3, 3 + hash(i, 5) * 14); }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.28 * pulse + 0.12; ctx.fillStyle = `rgb(${C.rgb})`; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
}

function act4(ctx, T, tl, S) {
  const u = T - 6;
  let pulse = 0; BEATS.forEach(b => { if (T >= b) pulse = Math.max(pulse, Math.exp(-(T - b) * 8)); });
  if (u < 0.65) {
    const z = lerp(1.0, 1.2, eInOut(u / 0.65)), cam = { x: 960, y: lerp(540, 590, u), z };
    shakeCam(cam, tl, 1.5 + 4 * pulse);
    const mkB = (x, team, head, flip) => ({
      x, y: 1000, s: 1.1, flip, team, head, ...pose('tight', 'guard', 0.5 + 0.5 * Math.sin(tl * 3)), lean: 0.07 + 0.02 * pulse, headRot: 0.04, bob: 5 * Math.sin(tl * 3), headS: 1 + 0.04 * pulse,
    });
    world(ctx, tl, cam, 'duel', { A: 620, B: 1300 }, pulse, c => { drawBoxer(c, mkB(610, 'r', S.A, 1)); drawBoxer(c, mkB(1310, 'b', S.B, -1)); }, c => {
      drawVS(c, 960, 450, 0.6 * (1 + 0.03 * pulse), 0, 1, 0.45 + 0.4 * pulse);
      puffs(c, tl, { spr: 'w', x0: 200, x1: 1700, y0: 930, y1: 1040, t0: -5, rate: 2.5, life: 5, s0: 380, s1: 560, vx: 18, vy: -8, alpha: 0.3, seed: 61 });
      energy(c, tl, 'l', 0.5); energy(c, tl, 'r', 0.5);
    }, 0.7);
  } else if (u < 1.25) closeup(ctx, tl, T, 'A', (u - 0.65) / 0.6, S, pulse);
  else if (u < 1.85) closeup(ctx, tl, T, 'B', (u - 1.25) / 0.6, S, pulse);
  else {
    const q = (u - 1.85) / 0.15;
    ctx.fillStyle = '#05060c'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(255,70,70,0.6)'); g.addColorStop(0.5, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(70,150,255,0.6)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(Math.sin(tl * 120) * 14, Math.cos(tl * 100) * 14);
    const k = lerp(2.2, 2.6, q);
    drawBoxer(ctx, { x: 470, y: 780 + 318 * k, s: k, flip: 1, team: 'r', head: S.A, shadow: false, ...pose('tight'), headRot: -0.08 });
    drawBoxer(ctx, { x: 1450, y: 780 + 318 * k, s: k, flip: -1, team: 'b', head: S.B, shadow: false, ...pose('tight'), headRot: 0.08 });
    ctx.restore();
    const f = Math.floor(tl * 30); bolt(ctx, 960, 200, 960, 900, f * 7, '255,255,255', 1.5); bolt(ctx, 900, 540, 1020, 560, f * 3 + 1, '255,220,150', 1.2);
  }
}

function act5(ctx, T, tl, S) {
  const u = T - 8;
  let dp = 0; DINGS.forEach(d => { if (T >= d) dp = Math.max(dp, Math.exp(-(T - d) * 12)); });
  const cam = { x: 960, y: 570, z: lerp(1.12, 1.0, eOut(u / 0.5)) };
  shakeCam(cam, tl, 3 + 14 * dp);
  const mkB = (x, team, head, flip) => ({
    x, y: 995, s: 0.98, flip, team, head, ...pose('guard', 'cross', sm(0.0, 0.18, u)), lean: 0.1 + 0.03 * Math.sin(tl * 18) * (tl > 9 ? 0.5 : 1), headRot: 0.05, bob: 3 * Math.sin(tl * 6), headS: 1 + 0.03 * dp,
  });
  world(ctx, tl, cam, 'duel', { A: 600, B: 1320 }, dp, c => { drawBoxer(c, mkB(545, 'r', S.A, 1)); drawBoxer(c, mkB(1375, 'b', S.B, -1)); }, c => {
    energy(c, tl, 'l', 0.8); energy(c, tl, 'r', 0.8);
    puffs(c, tl, { spr: 'k', x0: 700, x1: 1220, y0: 480, y1: 640, t0: -5, rate: 3, life: 4, s0: 250, s1: 420, vy: -30, alpha: 0.35, seed: 71 });
    drawVS(c, 960, 430, 0.8 * (1 + 0.08 * dp), 0, 1, 0.5 + 0.7 * dp);
    const f = Math.floor(tl * 20);
    for (let i = 0; i < 4; i++) if (hash(f, i) < 0.75) bolt(c, 960, 640, [120, 1800, 960, 1500][i] + (hash(f, i + 5) - 0.5) * 200, [250, 260, -10, 900][i], f * 11 + i * 53, i % 2 ? '110,180,255' : '255,110,110', 1);
    sparks(c, tl, { x: 960, y: 640, t0: 8.0, dur: 1.0, n: 120, sp: 1000, g: 900, seed: 81 });
    DINGS.slice(1).forEach((d, i) => sparks(c, tl, { x: 960, y: 640, t0: d, dur: 0.7, n: 70, sp: 900, g: 900, seed: 82 + i }));
    if (tl > 9) sparks(c, tl % 1.2 + 1000, { x: 960, y: 640, t0: 1000, dur: 0.6, n: 26, sp: 500, g: 700, seed: Math.floor(tl / 1.2) });
  });
}

function idleScene(ctx, tl) {
  world(ctx, tl, { x: 960, y: 540, z: 1 }, 'idle', {}, 0, null, c => {
    puffs(c, tl, { spr: 'w', x0: 0, x1: W, y0: 820, y1: 1020, t0: -8, rate: 2, life: 8, s0: 380, s1: 600, vx: 25, vy: -8, alpha: 0.3, seed: 91 });
    puffs(c, tl, { spr: 'b', x0: 900, x1: W, y0: 800, y1: 1000, t0: -8, rate: 2, life: 8, s0: 380, s1: 600, vx: -15, vy: -8, alpha: 0.35, seed: 92, add: true });
    puffs(c, tl, { spr: 'r', x0: 0, x1: 1000, y0: 800, y1: 1000, t0: -8, rate: 2, life: 8, s0: 380, s1: 600, vx: 15, vy: -8, alpha: 0.35, seed: 93, add: true });
  });
}

const CUTS = [[2.0, '190,220,255', 0.9, 0.22], [4.0, '255,255,255', 1.0, 0.3], [6.0, '255,255,255', 0.5, 0.15], [8.0, '255,255,255', 1.0, 0.25]];
export function render(ctx, t, S) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (S.mode === 'idle') { idleScene(ctx, t); ctx.drawImage(VIG, 0, 0); return; }
  const T = clamp(t, 0, 9);
  if (T < 2) act1(ctx, T, t, S); else if (T < 4) act2(ctx, T, t, S); else if (T < 6) act3(ctx, T, t, S); else if (T < 8) act4(ctx, T, t, S); else act5(ctx, T, t, S);
  CUTS.forEach(([ct, rgb, a, d]) => { const age = T - ct; if (age >= 0 && age < d) { ctx.fillStyle = `rgba(${rgb},${a * (1 - age / d)})`; ctx.fillRect(0, 0, W, H); } });
  DINGS.slice(1).forEach(d => { const age = T - d; if (age >= 0 && age < 0.1) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - age / 0.1)})`; ctx.fillRect(0, 0, W, H); } });
  ctx.drawImage(VIG, 0, 0);
  banner(ctx, t, S.title);
}

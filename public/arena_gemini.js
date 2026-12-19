// 9 秒搞笑拳击开场（街头霓虹复古街机风）—— 纯 Canvas 2D 渲染。
// render(ctx, t, S) 是时间 t 的纯函数，可任意跳帧截图。
export const W = 1920, H = 1080;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eOut = t => 1 - Math.pow(1 - clamp(t), 3);
const eOut5 = t => 1 - Math.pow(1 - clamp(t), 5);
const eInOut = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = (t, s = 1.70158) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (a, b = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function rr(ctx, x, y, w, h, r) {
ctx.beginPath();
ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export const TITLES = { quarter: 'QUARTER-FINAL', semi: 'SEMI-FINAL', bronze: 'BRONZE-MEDAL MATCH', gold: 'GOLD-MEDAL MATCH' };
export const BEATS = (() => { const a = []; let t = 6.0, gap = 0.78; while (t < 7.9) { a.push(t); t += gap; gap = Math.max(0.3, gap * 0.9); } return a; })();
const DINGS = [8.0, 8.24, 8.48];

// 鲜亮的美式复古街机红蓝配色（对比极强，和真人头像拼在一起极具喜剧效果）
const COL = {
r: {
main: '#ff2a3c', dark: '#8f0d1b', light: '#ff9aa4', accent: '#ffd43b',
robe: '#e6192e', robeD: '#6e0712', shorts: '#ff3344', stripe: '#fff066',
glove: '#ff1e32', gloveD: '#7a0612', rgb: '255,58,72'
},
b: {
main: '#009dff', dark: '#00428a', light: '#8ae2ff', accent: '#4dffb8',
robe: '#0077e6', robeD: '#002c66', shorts: '#0088ff', stripe: '#59ffd0',
glove: '#0099ff', gloveD: '#003880', rgb: '0,165,255'
}
};

let BG, VIG, VS, SPR = {};

export function initArena() {
BG = buildBackground();
VIG = buildVignette();
VS = buildVS();
SPR.w = smokeSprite('255,244,218', 3);
SPR.r = smokeSprite('255,60,75', 5);
SPR.b = smokeSprite('0,170,255', 9);
SPR.k = smokeSprite('24,14,32', 12);
SPR.y = smokeSprite('255,216,74', 15);
SPR.w2 = smokeSprite('255,240,225', 21);
}

function smokeSprite(rgb, seed) {
const c = mk(256, 256), g = c.getContext('2d'), r = rng(seed);
for (let i = 0; i < 16; i++) {
const a = r() * TAU, d = r() * 58, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, rad = 40 + r() * 50;
const gr = g.createRadialGradient(x, y, 0, x, y, rad);
gr.addColorStop(0, `rgba(${rgb},0.32)`); gr.addColorStop(1, `rgba(${rgb},0)`);
g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}
return c;
}

function buildVignette() {
const c = mk(W, H), g = c.getContext('2d');
const gr = g.createRadialGradient(W / 2, H / 2, H * 0.48, W / 2, H / 2, H * 1.12);
gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(12,6,22,0.58)');
g.fillStyle = gr; g.fillRect(0, 0, W, H);
return c;
}

const LAMPS = [140, 350, 560, 770, 1150, 1360, 1570, 1780];
const FLOOR = { bl: [310, 645], br: [1610, 645], fr: [2240, 1042], fl: [-320, 1042] };
function fpt(u, v) {
const L = [lerp(FLOOR.bl[0], FLOOR.fl[0], v), lerp(FLOOR.bl[1], FLOOR.fl[1], v)];
const R = [lerp(FLOOR.br[0], FLOOR.fr[0], v), lerp(FLOOR.br[1], FLOOR.fr[1], v)];
return [lerp(L[0], R[0], u), lerp(L[1], R[1], u)];
}

function buildBackground() {
const c = mk(W, H), g = c.getContext('2d');

// 暖紫日落 + 地下拳馆霓虹天际背景
let gr = g.createLinearGradient(0, 0, 0, 660);
gr.addColorStop(0, '#140826');
gr.addColorStop(0.45, '#2b124c');
gr.addColorStop(0.85, '#471b59');
gr.addColorStop(1, '#1d0d30');
g.fillStyle = gr; g.fillRect(0, 0, W, H);

// 左右红蓝氛围光晕
gr = g.createRadialGradient(260, 340, 0, 260, 340, 760);
gr.addColorStop(0, 'rgba(255,45,70,0.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
g.fillStyle = gr; g.fillRect(0, 0, W, 720);
gr = g.createRadialGradient(1660, 340, 0, 1660, 340, 760);
gr.addColorStop(0, 'rgba(0,175,255,0.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
g.fillStyle = gr; g.fillRect(0, 0, W, 720);

// 复古半调波点墙面纹理
g.fillStyle = 'rgba(255,220,160,0.035)';
for (let y = 40; y < 320; y += 28) {
for (let x = ((y / 28) % 2) * 14; x < W; x += 28) {
g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill();
}
}

// 顶部串灯 + 工业铁架
const steel = g.createLinearGradient(0, 48, 0, 102);
steel.addColorStop(0, '#5a4d6d'); steel.addColorStop(1, '#1f162b');
g.fillStyle = steel; g.fillRect(-20, 56, W + 40, 16); g.fillRect(-20, 96, W + 40, 10);
g.strokeStyle = '#382a4d'; g.lineWidth = 3; g.beginPath();
for (let x = -20; x < W + 40; x += 48) { g.moveTo(x, 72); g.lineTo(x + 24, 96); g.lineTo(x + 48, 72); }
g.stroke();

// 暖色串灯弧线（嘉年华街头拳赛氛围）
g.strokeStyle = '#180f24'; g.lineWidth = 3;
g.beginPath(); g.moveTo(0, 145); g.quadraticCurveTo(W * 0.25, 225, W * 0.5, 160); g.quadraticCurveTo(W * 0.75, 225, W, 145); g.stroke();
for (let i = 0; i <= 26; i++) {
const u = i / 26, x = u * W;
const local = u < 0.5 ? u * 2 : (u - 0.5) * 2;
const y = (1 - local) * (1 - local) * 145 + 2 * (1 - local) * local * 225 + local * local * 155;
const col = i % 3 === 0 ? '#ffd84d' : i % 3 === 1 ? '#ff4d6d' : '#40d6ff';
g.fillStyle = col; g.beginPath(); g.arc(x, y + 6, 7, 0, TAU); g.fill();
g.globalCompositeOperation = 'lighter';
const bg = g.createRadialGradient(x, y + 6, 0, x, y + 6, 26);
bg.addColorStop(0, col + '88'); bg.addColorStop(1, 'rgba(0,0,0,0)');
g.fillStyle = bg; g.fillRect(x - 26, y - 20, 52, 52);
g.globalCompositeOperation = 'source-over';
}

// 复古霓虹横杠灯带
for (let i = 0; i < 2; i++) {
const y = 248 + i * 16;
const lg = g.createLinearGradient(0, 0, W, 0);
lg.addColorStop(0, '#ff2a3c'); lg.addColorStop(0.35, '#ffbe0b');
lg.addColorStop(0.5, '#fff6d6'); lg.addColorStop(0.65, '#ffbe0b'); lg.addColorStop(1, '#00a6ff');
g.globalAlpha = 0.85 - i * 0.45; g.fillStyle = lg; g.fillRect(0, y, W, 6);
}
g.globalAlpha = 1;

// 夸张可爱的剪影观众席（有人举牌、有人举拳头、有人戴帽子/兔耳/爆炸头）
const r = rng(42);
for (let row = 0; row < 10; row++) {
const y0 = 305 + row * 32, rad = 8 + row * 1.5, step = rad * 2.3;
for (let x = -30 + (row % 2) * step / 2; x < W + 30; x += step) {
const jx = (r() - 0.5) * step * 0.45, jy = (r() - 0.5) * 10;
const cx = x + jx, cy = y0 + jy;
const hue = 258 + r() * 48, light = 10 + row * 1.4 + r() * 5;
g.fillStyle = `hsl(${hue},38%,${light}%)`;
// 肩膀
g.beginPath(); g.ellipse(cx, cy + rad * 2.0, rad * 1.65, rad * 1.4, 0, 0, TAU); g.fill();
// 头
g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill();
// 搞笑小特征：高帽/爆炸头/举拳
const feat = r();
if (feat < 0.08) { // 爆炸头
g.beginPath(); g.arc(cx - rad * 0.5, cy - rad * 0.45, rad * 0.72, 0, TAU);
g.arc(cx + rad * 0.5, cy - rad * 0.45, rad * 0.72, 0, TAU);
g.arc(cx, cy - rad * 0.7, rad * 0.78, 0, TAU); g.fill();
} else if (feat < 0.14) { // 兔耳/角
g.beginPath(); g.ellipse(cx - rad * 0.45, cy - rad * 1.4, rad * 0.25, rad * 0.75, -0.2, 0, TAU);
g.ellipse(cx + rad * 0.45, cy - rad * 1.4, rad * 0.25, rad * 0.75, 0.2, 0, TAU); g.fill();
}
if (r() < 0.09) { // 举手打 call + 荧光棒
const side = r() < 0.5 ? -1 : 1;
g.strokeStyle = g.fillStyle; g.lineWidth = rad * 0.5; g.lineCap = 'round';
g.beginPath(); g.moveTo(cx + side * rad * 0.9, cy + rad * 1.4); g.lineTo(cx + side * rad * 1.35, cy - rad * 1.5); g.stroke();
g.globalCompositeOperation = 'lighter';
const col = ['255,70,90', '0,190,255', '255,220,70', '110,255,180'][(r() * 4) | 0];
const gg = g.createRadialGradient(cx + side * rad * 1.35, cy - rad * 1.7, 0, cx + side * rad * 1.35, cy - rad * 1.7, rad * 3.2);
gg.addColorStop(0, `rgba(${col},0.9)`); gg.addColorStop(1, `rgba(${col},0)`);
g.fillStyle = gg; g.fillRect(cx + side * rad * 1.35 - 50, cy - rad * 1.7 - 50, 100, 100);
g.globalCompositeOperation = 'source-over';
}
}
}

// 观众席下部渐变遮罩
gr = g.createLinearGradient(0, 280, 0, 645);
gr.addColorStop(0, 'rgba(20,8,38,0.55)'); gr.addColorStop(1, 'rgba(20,8,38,0.08)');
g.fillStyle = gr; g.fillRect(0, 280, W, 370);

// 灯架与立柱
[[95, 130], [1790, 1825]].forEach(([a, b]) => {
g.fillStyle = '#251a36'; g.fillRect(a, 56, 8, 595); g.fillRect(b - 8, 56, 8, 595);
g.strokeStyle = '#402f5c'; g.lineWidth = 2.5; g.beginPath();
for (let y = 70; y < 640; y += 34) { g.moveTo(a + 8, y); g.lineTo(b - 8, y + 34); g.moveTo(b - 8, y); g.lineTo(a + 8, y + 34); }
g.stroke();
});
LAMPS.forEach((x, idx) => {
g.fillStyle = '#140c21'; rr(g, x - 22, 92, 44, 32, 8); g.fill();
g.fillStyle = idx < 4 ? '#ff8fa3' : '#9be7ff';
g.beginPath(); g.ellipse(x, 125, 16, 6.5, 0, 0, TAU); g.fill();
});

// 擂台外深色地面
gr = g.createLinearGradient(0, 610, 0, H);
gr.addColorStop(0, '#140a24'); gr.addColorStop(1, '#090412');
g.fillStyle = gr; g.fillRect(0, 610, W, H - 610);

// 复古奶油金 + 红蓝双拼擂台帆布地板（极具辨识度）
const [a, b, c2, d] = [FLOOR.bl, FLOOR.br, FLOOR.fr, FLOOR.fl];
g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c2); g.lineTo(...d); g.closePath();
gr = g.createLinearGradient(0, 645, 0, 1042);
gr.addColorStop(0, '#2a2238'); gr.addColorStop(0.5, '#3b2e50'); gr.addColorStop(1, '#4f3f69');
g.fillStyle = gr; g.fill();

g.save(); g.clip();
// 红蓝角斜向撞色三角区
const pML = fpt(0, 0), pMR = fpt(1, 0), pMidB = fpt(0.5, 0), pMidF = fpt(0.5, 1);
g.fillStyle = 'rgba(255,42,60,0.22)';
g.beginPath(); g.moveTo(...pML); g.lineTo(...pMidB); g.lineTo(...pMidF); g.lineTo(...FLOOR.fl); g.closePath(); g.fill();
g.fillStyle = 'rgba(0,160,255,0.22)';
g.beginPath(); g.moveTo(...pMidB); g.lineTo(...pMR); g.lineTo(...FLOOR.fr); g.lineTo(...pMidF); g.closePath(); g.fill();

// 棋盘格帆布拼接线
g.strokeStyle = 'rgba(255,244,210,0.08)'; g.lineWidth = 2;
for (let i = 0; i <= 10; i++) { const p = fpt(i / 10, 0), q = fpt(i / 10, 1); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }
for (let j = 0; j <= 8; j++) { const p = fpt(0, j / 8), q = fpt(1, j / 8); g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }

// 中央放射星环徽章（纯几何无文字）
const cc = fpt(0.5, 0.53);
g.save(); g.translate(cc[0], cc[1]); g.scale(1, 0.25);
g.strokeStyle = 'rgba(255,216,77,0.78)'; g.lineWidth = 18; g.beginPath(); g.arc(0, 0, 340, 0, TAU); g.stroke();
g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 290, 0, TAU); g.stroke();
g.fillStyle = 'rgba(255,216,77,0.18)';
g.beginPath();
for (let i = 0; i < 16; i++) {
const rad = i % 2 ? 120 : 250, ang = -Math.PI / 2 + i * Math.PI / 8;
g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
}
g.closePath(); g.fill();
g.restore();

// 后排阴影增强纵深
gr = g.createLinearGradient(0, 645, 0, 760);
gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
g.fillStyle = gr; g.fillRect(0, 645, W, 120);
g.restore();

// 擂台前围裙（黄黑条纹 + 亮白边缘）
g.fillStyle = '#1b1326'; g.fillRect(0, 1042, W, 38);
g.fillStyle = '#ffd84d'; g.fillRect(0, 1042, W, 6);
g.fillStyle = 'rgba(255,42,60,0.55)'; g.fillRect(0, 1048, W / 2, 32);
g.fillStyle = 'rgba(0,160,255,0.55)'; g.fillRect(W / 2, 1048, W / 2, 32);

// 三层弹力围绳（暖金、亮白、红蓝双色）
const post = v => 305 * (0.62 + 0.38 * v);
const ropeCols = ['#ffd84d', '#ffffff', '#ff3b5c'], lv = [0.96, 0.68, 0.40];
const drawRope = (p, q, vp, vq) => {
for (let k = 0; k < 3; k++) {
const hp = post(vp) * lv[k], hq = post(vq) * lv[k], w = 6 + 6 * (vp + vq) / 2;
g.lineCap = 'round';
g.strokeStyle = '#12081f'; g.lineWidth = w + 7; g.beginPath(); g.moveTo(p[0], p[1] - hp); g.lineTo(q[0], q[1] - hq); g.stroke();
g.strokeStyle = k === 2 && q[0] > W / 2 ? '#00a6ff' : ropeCols[k];
g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1] - hp); g.lineTo(q[0], q[1] - hq); g.stroke();
g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = w * 0.28; g.beginPath(); g.moveTo(p[0], p[1] - hp - w * 0.2); g.lineTo(q[0], q[1] - hq - w * 0.2); g.stroke();
}
};
drawRope(fpt(0, 0), fpt(1, 0), 0, 0);
drawRope(fpt(0, 0), fpt(0, 1), 0, 1);
drawRope(fpt(1, 0), fpt(1, 1), 0, 1);

// 卡通加粗护角柱
[[0, COL.r.main, COL.r.accent], [1, COL.b.main, COL.b.accent]].forEach(([u, col, acc]) => {
const p = fpt(u, 0), h = post(0);
g.fillStyle = '#181024'; g.fillRect(p[0] - 14, p[1] - h - 22, 28, h + 22);
g.fillStyle = col; g.strokeStyle = '#11071a'; g.lineWidth = 5;
rr(g, p[0] - 26, p[1] - h * 1.02, 52, h * 0.94, 14); g.fill(); g.stroke();
g.fillStyle = acc; rr(g, p[0] - 18, p[1] - h * 0.88, 36, 16, 6); g.fill();
rr(g, p[0] - 18, p[1] - h * 0.36, 36, 16, 6); g.fill();
g.fillStyle = 'rgba(255,255,255,0.3)'; rr(g, p[0] - 16, p[1] - h * 0.98, 10, h * 0.82, 5); g.fill();
});

return c;
}

function buildVS() {
const c = mk(940, 800), g = c.getContext('2d');
g.font = '400 610px Anton, Impact, "Arial Black", sans-serif';
g.textAlign = 'center'; g.textBaseline = 'alphabetic';
const cx = 470, by = 645;
// 漫画厚重立体投影
for (let i = 34; i >= 1; i--) {
g.fillStyle = i > 18 ? '#130722' : (i % 2 === 0 ? '#ff2a3c' : '#009dff');
g.fillText('VS', cx + i * 0.95, by + i * 1.15);
}
g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#0e0618'; g.strokeText('VS', cx, by);
const gr = g.createLinearGradient(0, by - 540, 0, by);
gr.addColorStop(0, '#fff7a8');
gr.addColorStop(0.28, '#ffd43b');
gr.addColorStop(0.5, '#ff922b');
gr.addColorStop(0.55, '#fff3bf');
gr.addColorStop(0.85, '#fcc419');
gr.addColorStop(1, '#d9480f');
g.fillStyle = gr; g.fillText('VS', cx, by);
g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.strokeText('VS', cx - 2, by - 2);
// 斜向高光条
g.globalCompositeOperation = 'source-atop';
g.fillStyle = 'rgba(255,255,255,0.28)';
g.beginPath(); g.moveTo(120, 80); g.lineTo(290, 80); g.lineTo(140, 740); g.lineTo(-20, 740); g.closePath(); g.fill();
g.beginPath(); g.moveTo(460, 80); g.lineTo(540, 80); g.lineTo(390, 740); g.lineTo(310, 740); g.closePath(); g.fill();
return c;
}

// =========================== 相机 / 特效工具 ===========================
function applyCam(ctx, c) {
const z = c.z, x = clamp(c.x, W / 2 / z, W - W / 2 / z), y = clamp(c.y, H / 2 / z, H - H / 2 / z);
ctx.translate(W / 2 + (c.sx || 0), H / 2 + (c.sy || 0)); ctx.rotate(c.rot || 0); ctx.scale(z, z); ctx.translate(-x, -y);
}
const shakeCam = (cam, tl, amp) => { cam.sx = Math.sin(tl * 91) * amp; cam.sy = Math.cos(tl * 77) * amp; cam.rot = Math.sin(tl * 63) * amp * 0.0007; return cam; };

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

function burst(ctx, t, o) {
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

const SPARK_COL = ['255,232,102', '255,146,43', '255,255,255', '255,64,96'];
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
ctx.strokeStyle = `rgba(${col},${1 - age / life})`; ctx.lineWidth = 2 + hash(i, o.seed + 5) * 3;
ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
}
ctx.globalCompositeOperation = 'source-over';
}

function bolt(ctx, x1, y1, x2, y2, seed, rgb = '255,230,100', w = 1) {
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
ctx.strokeStyle = `rgba(${rgb},0.22)`; ctx.lineWidth = 26 * w; path();
ctx.strokeStyle = `rgba(${rgb},0.55)`; ctx.lineWidth = 10 * w; path();
ctx.strokeStyle = 'rgba(255,255,255,0.98)'; ctx.lineWidth = 3.5 * w; path();
const m = pts[(pts.length / 2) | 0];
if (len > 220) {
const ex = m[0] + (r() - 0.5) * len * 0.65, ey = m[1] + (r() - 0.2) * len * 0.45;
bolt(ctx, m[0], m[1], ex, ey, seed + 77, rgb, w * 0.48);
}
ctx.globalCompositeOperation = 'source-over';
}

// =========================== 灯光 ===========================
function beamSpec(mode, i, t, foc, pulse) {
const left = i < 4;
const L = 0.5 + 0.5 * Math.sin(t * 7 + i * 1.9);
switch (mode) {
case 'red': return left ? ['255,60,80', 1, foc.A + (i - 1.5) * 90] : ['0,165,255', 0.22, 1300 + (i - 5.5) * 120];
case 'blue': {
const st = 0.78 + 0.22 * Math.sin(t * 34 + i);
return left ? ['255,60,80', 0.18, 600 + i * 80] : ['0,180,255', st, foc.B + (i - 5.5) * 90];
}
case 'mix': {
const c = ['255,60,80', '0,180,255', '255,216,77'][(i + Math.floor(t * 9)) % 3];
return [c, 0.55 + 0.45 * L, 960 + Math.sin(t * 3 + i * 1.3) * 650];
}
case 'duel': return left ? ['255,60,80', 0.7 + 0.5 * pulse, foc.A + (i - 1.5) * 70] : ['0,180,255', 0.7 + 0.5 * pulse, foc.B + (i - 5.5) * 70];
default: return [i % 2 ? '255,216,77' : (i < 4 ? '255,80,100' : '0,190,255'), 0.48, 960 + Math.sin(t * 0.7 + i * 0.9) * 760];
}
}

function beams(ctx, t, mode, foc = { A: 600, B: 1320 }, pulse = 0) {
ctx.globalCompositeOperation = 'lighter';
LAMPS.forEach((lx, i) => {
const [rgb, k, tx] = beamSpec(mode, i, t, foc, pulse), ly = 118, ty = 935, wB = 110;
let g = ctx.createLinearGradient(lx, ly, tx, ty);
g.addColorStop(0, `rgba(${rgb},${0.58 * k})`); g.addColorStop(1, `rgba(${rgb},${0.08 * k})`);
ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(lx - 10, ly); ctx.lineTo(lx + 10, ly); ctx.lineTo(tx + wB, ty); ctx.lineTo(tx - wB, ty); ctx.closePath(); ctx.fill();
g = ctx.createRadialGradient(tx, ty + 20, 0, tx, ty + 20, 230);
g.addColorStop(0, `rgba(${rgb},${0.45 * k})`); g.addColorStop(1, `rgba(${rgb},0)`);
ctx.save(); ctx.translate(tx, ty + 20); ctx.scale(1, 0.28); ctx.translate(-tx, -(ty + 20)); ctx.fillStyle = g; ctx.fillRect(tx - 240, ty - 220, 480, 480); ctx.restore();
g = ctx.createRadialGradient(lx, ly + 6, 0, lx, ly + 6, 48);
g.addColorStop(0, `rgba(${rgb},${0.92 * Math.min(1, k + 0.3)})`); g.addColorStop(1, `rgba(${rgb},0)`);
ctx.fillStyle = g; ctx.fillRect(lx - 52, ly - 42, 104, 104);
});
ctx.globalCompositeOperation = 'source-over';
}

function crowdFlash(ctx, t, amount = 1) {
ctx.globalCompositeOperation = 'lighter';
for (let i = 0; i < 28; i++) {
const slot = Math.floor(t * 7 + i * 3.7);
if (hash(slot, i) < 0.14 * amount) {
const x = hash(i, 11) * W, y = 310 + hash(i, 12) * 300, r = 16 + hash(slot, i + 40) * 24;
const g = ctx.createRadialGradient(x, y, 0, x, y, r);
g.addColorStop(0, 'rgba(255,250,220,0.95)'); g.addColorStop(1, 'rgba(255,250,220,0)');
ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
}
ctx.globalCompositeOperation = 'source-over';
}

const haze = (ctx, t, a = 0.5) => puffs(ctx, t, { spr: 'w2', x0: -100, x1: W + 100, y0: 710, y1: 960, t0: -10, rate: 1.2, life: 11, s0: 380, s1: 560, vx: 30, vy: -6, alpha: 0.08 * a, seed: 1 });

function energy(ctx, t, side, k) {
if (k <= 0) return;
const spr = side === 'l' ? 'r' : 'b';
ctx.globalCompositeOperation = 'lighter';
for (let i = 0; i < 14; i++) {
const ph = ((t * 0.3 + i * 0.137) % 1);
const x = side === 'l' ? 40 + hash(i, 3) * 460 + Math.sin(t * 2 + i) * 30 : W - 40 - hash(i, 3) * 460 - Math.sin(t * 2 + i) * 30;
const y = lerp(1020, 120, ph), s = 260 + hash(i, 5) * 240;
ctx.globalAlpha = k * 0.52 * Math.sin(ph * Math.PI);
ctx.save(); ctx.translate(x, y); ctx.rotate(t * (hash(i, 7) - 0.5) * 2 + i); ctx.drawImage(SPR[spr], -s / 2, -s / 2, s, s); ctx.restore();
}
ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

function drawVS(ctx, x, y, k, rot = 0, alpha = 1, glow = 0.5) {
if (alpha <= 0) return;
ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
ctx.globalCompositeOperation = 'lighter';
const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 520 * k);
g.addColorStop(0, `rgba(255,220,90,${0.72 * glow * alpha})`);
g.addColorStop(0.45, `rgba(255,110,50,${0.25 * glow * alpha})`);
g.addColorStop(1, 'rgba(255,80,40,0)');
ctx.fillStyle = g; ctx.fillRect(-600 * k, -600 * k, 1200 * k, 1200 * k);
ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha;
ctx.scale(k, k); ctx.drawImage(VS, -470, -400);
ctx.restore();
}

// =========================== 搞笑大头卡通猛男拳击手 ===========================
const skinCss = s => Array.isArray(s) ? `rgb(${s[0]},${s[1]},${s[2]})` : (s || 'rgb(224,180,150)');
function limb(ctx, x1, y1, x2, y2, w, fill, edge = '#12081f') {
ctx.lineCap = 'round';
ctx.strokeStyle = edge; ctx.lineWidth = w + 10; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = w * 0.24; ctx.beginPath(); ctx.moveTo(x1 - 6, y1 - 6); ctx.lineTo(x2 - 6, y2 - 6); ctx.stroke();
}
function ik(sx, sy, gx, gy, L1 = 112, L2 = 104) {
let dx = gx - sx, dy = gy - sy, d = Math.hypot(dx, dy);
const maxd = L1 + L2 - 2;
if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; gx = sx + dx; gy = sy + dy; }
d = Math.max(d, 28);
const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
const mx = sx + dx * a / d, my = sy + dy * a / d, px = -dy / d, py = dx / d;
const e1 = [mx + px * h, my + py * h], e2 = [mx - px * h, my - py * h];
const e = e1[1] > e2[1] ? e1 : e2;
return { ex: e[0], ey: e[1], gx, gy };
}

function glove(ctx, C, x, y, sc, ang) {
ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(ang);
// 腕部加粗绷带
ctx.fillStyle = '#fff9eb'; ctx.strokeStyle = '#12081f'; ctx.lineWidth = 5;
rr(ctx, -96, -38, 52, 76, 12); ctx.fill(); ctx.stroke();
ctx.fillStyle = C.accent; ctx.fillRect(-84, -36, 14, 72);
// 夸张大泡棉漫画拳套
const g = ctx.createRadialGradient(-18, -22, 8, 6, 0, 78);
g.addColorStop(0, C.light); g.addColorStop(0.32, C.glove); g.addColorStop(1, C.gloveD);
ctx.fillStyle = g; ctx.strokeStyle = '#12081f'; ctx.lineWidth = 6;
ctx.beginPath(); ctx.ellipse(8, 0, 74, 65, 0, 0, TAU); ctx.fill(); ctx.stroke();
// 大拇指
ctx.beginPath(); ctx.ellipse(-2, 48, 36, 24, 0.35, 0, TAU); ctx.fill(); ctx.stroke();
// 亮白漫画高光豆豆
ctx.fillStyle = 'rgba(255,255,255,0.68)';
ctx.beginPath(); ctx.ellipse(-10, -28, 28, 12, -0.45, 0, TAU); ctx.fill();
ctx.beginPath(); ctx.arc(28, -26, 7, 0, TAU); ctx.fill();
ctx.restore();
}

function drawBoxer(ctx, b) {
const C = COL[b.team], s = b.s ?? 1, flip = b.flip ?? 1, sq = b.squash || 0;
const skin = b.head?.skin || [224, 180, 150];
const sk = skinCss(skin);
ctx.save(); ctx.globalAlpha *= b.alpha ?? 1;

// 脚下接地阴影
if (b.shadow !== false) {
ctx.save(); ctx.translate(b.x, b.y); ctx.scale(s, s * 0.22);
const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 190);
g.addColorStop(0, 'rgba(10,4,20,0.65)'); g.addColorStop(1, 'rgba(10,4,20,0)');
ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 190, 0, TAU); ctx.fill();
ctx.restore();
}

ctx.translate(b.x, b.y);
ctx.scale(s * flip * (b.xs ?? 1), s);
ctx.scale(1 + sq * 0.48, 1 - sq);
ctx.translate(0, -(b.bob || 0));
ctx.translate(0, -160); ctx.rotate(b.lean || 0); ctx.translate(0, 160);

// Q 弹小短腿 + 超大高帮卡通拳击靴
const walk = b.walk || 0;
for (const i of [-1, 1]) {
const lift = walk ? Math.max(0, Math.sin(walk + (i > 0 ? 0 : Math.PI))) * 32 : 0;
const cx = i * 44, ox = i * 6;
// 裸露小腿
ctx.fillStyle = sk; ctx.strokeStyle = '#12081f'; ctx.lineWidth = 5;
rr(ctx, cx - 22, -98, 44, 62 - lift, 10); ctx.fill(); ctx.stroke();
// 运动条纹护袜
ctx.fillStyle = '#fff9eb'; rr(ctx, cx - 24, -70 - lift * 0.3, 48, 28, 6); ctx.fill(); ctx.stroke();
ctx.fillStyle = C.main; ctx.fillRect(cx - 21, -63 - lift * 0.3, 42, 7);
// 夸张大拳击靴
const bg = ctx.createLinearGradient(0, -48 - lift, 0, -4 - lift);
bg.addColorStop(0, C.light); bg.addColorStop(0.3, C.main); bg.addColorStop(1, C.dark);
ctx.fillStyle = bg; ctx.strokeStyle = '#12081f'; ctx.lineWidth = 5.5;
rr(ctx, cx + ox - 38, -50 - lift, 78, 44, 18); ctx.fill(); ctx.stroke();
// 鞋底
ctx.fillStyle = '#fff9eb';
rr(ctx, cx + ox - 42, -11 - lift, 84, 13, 6); ctx.fill(); ctx.stroke();
// 亮色鞋带
ctx.strokeStyle = C.accent; ctx.lineWidth = 3.5;
for (let k = 0; k < 3; k++) {
ctx.beginPath(); ctx.moveTo(cx + ox - 12, -43 - lift + k * 9); ctx.lineTo(cx + ox + 12, -43 - lift + k * 9); ctx.stroke();
}
}

// 滑稽的蓬蓬拳击大短裤 + 闪亮冠军金腰带
let g = ctx.createLinearGradient(0, -195, 0, -68);
g.addColorStop(0, C.light); g.addColorStop(0.28, C.shorts); g.addColorStop(1, C.dark);
ctx.fillStyle = g; ctx.strokeStyle = '#12081f'; ctx.lineWidth = 5.5;
ctx.beginPath();
ctx.moveTo(-92, -182); ctx.lineTo(92, -182);
ctx.quadraticCurveTo(116, -125, 108, -70);
ctx.quadraticCurveTo(56, -54, 10, -70);
ctx.lineTo(0, -115); ctx.lineTo(-10, -70);
ctx.quadraticCurveTo(-56, -54, -108, -70);
ctx.quadraticCurveTo(-116, -125, -92, -182);
ctx.closePath(); ctx.fill(); ctx.stroke();
// 侧边亮色闪电条纹
ctx.fillStyle = C.stripe;
ctx.beginPath(); ctx.moveTo(-88, -172); ctx.lineTo(-68, -172); ctx.lineTo(-82, -74); ctx.lineTo(-100, -74); ctx.closePath(); ctx.fill();
ctx.beginPath(); ctx.moveTo(88, -172); ctx.lineTo(68, -172); ctx.lineTo(82, -74); ctx.lineTo(100, -74); ctx.closePath(); ctx.fill();

// 夸张倒三角卡通小肌肉上身（裸露上身+背心带，配合真人头超好笑！）
g = ctx.createLinearGradient(-95, -335, 95, -185);
g.addColorStop(0, sk); g.addColorStop(0.5, sk); g.addColorStop(1, skinCss(Array.isArray(skin) ? skin.map(v => v * 0.85 | 0) : skin));
ctx.fillStyle = g; ctx.strokeStyle = '#12081f'; ctx.lineWidth = 5.5;
ctx.beginPath();
ctx.moveTo(-106, -326); ctx.quadraticCurveTo(0, -342, 106, -326);
ctx.quadraticCurveTo(112, -260, 74, -186);
ctx.lineTo(-74, -186);
ctx.quadraticCurveTo(-112, -260, -106, -326);
ctx.closePath(); ctx.fill(); ctx.stroke();

// 卡通画上去的胸肌 & 六块腹肌线条（喜剧反差感拉满）
ctx.strokeStyle = 'rgba(70,32,20,0.42)'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
ctx.beginPath(); ctx.moveTo(-64, -278); ctx.quadraticCurveTo(-34, -258, -6, -274); ctx.stroke();
ctx.beginPath(); ctx.moveTo(64, -278); ctx.quadraticCurveTo(34, -258, 6, -274); ctx.stroke();
ctx.beginPath(); ctx.moveTo(0, -272); ctx.lineTo(0, -206); ctx.stroke();
[-1, 1].forEach(sgn => {
for (let k = 0; k < 2; k++) {
ctx.beginPath(); ctx.moveTo(sgn * 10, -250 + k * 22); ctx.lineTo(sgn * 34, -248 + k * 22); ctx.stroke();
}
});

// 闪亮浮夸金腰带扣
ctx.fillStyle = '#181024'; ctx.strokeStyle = '#12081f'; ctx.lineWidth = 5;
rr(ctx, -96, -206, 192, 34, 12); ctx.fill(); ctx.stroke();
const bgold = ctx.createLinearGradient(0, -214, 0, -162);
bgold.addColorStop(0, '#fff7a8'); bgold.addColorStop(0.5, '#ffd43b'); bgold.addColorStop(1, '#d97706');
ctx.fillStyle = bgold; rr(ctx, -44, -214, 88, 50, 14); ctx.fill(); ctx.stroke();
ctx.fillStyle = C.main; ctx.beginPath(); ctx.arc(0, -189, 12, 0, TAU); ctx.fill();

// 敞开飘逸的短款复古披风/战袍边
const robeWing = sgn => {
ctx.beginPath();
ctx.moveTo(sgn * 116, -326);
ctx.bezierCurveTo(sgn * 138, -265, sgn * 144, -195, sgn * 130, -110);
ctx.lineTo(sgn * 74, -124);
ctx.bezierCurveTo(sgn * 82, -195, sgn * 80, -265, sgn * 74, -326);
ctx.closePath();
const gg = ctx.createLinearGradient(sgn * 70, 0, sgn * 140, 0);
gg.addColorStop(0, C.light); gg.addColorStop(0.4, C.robe); gg.addColorStop(1, C.robeD);
ctx.fillStyle = gg; ctx.fill(); ctx.strokeStyle = '#12081f'; ctx.lineWidth = 5; ctx.stroke();
// 金色镶边
ctx.strokeStyle = C.accent; ctx.lineWidth = 5;
ctx.beginPath(); ctx.moveTo(sgn * 76, -322); ctx.bezierCurveTo(sgn * 82, -265, sgn * 84, -195, sgn * 76, -128); ctx.stroke();
};
robeWing(-1); robeWing(1);

// 脖子
ctx.fillStyle = sk; rr(ctx, -36, -356, 72, 62, 16); ctx.fill();

// 粗壮卡通裸臂（带运动护腕）
const gl = b.gL || { x: -150, y: -370, s: 1 }, gr = b.gR || { x: 150, y: -372, s: 1 };
const aL = ik(-106, -314, gl.x, gl.y), aR = ik(106, -314, gr.x, gr.y);
[[-106, aL], [106, aR]].forEach(([sx, a]) => {
limb(ctx, sx, -314, a.ex, a.ey, 62, sk, '#12081f');
limb(ctx, a.ex, a.ey, a.gx, a.gy, 54, sk, '#12081f');
// 肩甲垫布条
ctx.fillStyle = C.robe; ctx.strokeStyle = '#12081f'; ctx.lineWidth = 5;
ctx.beginPath(); ctx.arc(sx, -314, 38, 0, TAU); ctx.fill(); ctx.stroke();
});

// 夸张大比例真人头像（永远不水平镜像）
if (b.head) {
const hs = b.headS ?? 1;
let Hh = 268 * hs;
if (Hh * b.head.aspect > 360 * hs) Hh = 360 * hs / b.head.aspect;
ctx.save();
ctx.scale(flip * (b.xs ?? 1) < 0 ? -1 : 1, 1);
ctx.translate(0, -320);
ctx.rotate((b.headRot || 0) * flip);
ctx.drawImage(b.head.canvas, -Hh * b.head.aspect / 2, -Hh, Hh * b.head.aspect, Hh);
ctx.restore();
}

// 搞笑领口蝴蝶结/小披肩扣
ctx.fillStyle = C.robe; ctx.strokeStyle = '#12081f'; ctx.lineWidth = 5;
ctx.beginPath(); ctx.moveTo(-64, -330); ctx.lineTo(0, -296); ctx.lineTo(64, -330); ctx.lineTo(54, -304); ctx.lineTo(0, -278); ctx.lineTo(-54, -304); ctx.closePath();
ctx.fill(); ctx.stroke();
ctx.fillStyle = C.accent; ctx.beginPath(); ctx.arc(0, -292, 11, 0, TAU); ctx.fill(); ctx.stroke();

// 拳套
const angOf = a => Math.atan2(a.gy - a.ey, a.gx - a.ex);
glove(ctx, C, aL.gx, aL.gy, gl.s || 1, angOf(aL));
glove(ctx, C, aR.gx, aR.gy, gr.s || 1, angOf(aR));
ctx.restore();
}

const POSE = {
relaxed: { gL: [-144, -210, 1], gR: [144, -210, 1] },
guard: { gL: [-168, -372, 1], gR: [168, -378, 1] },
tight: { gL: [-152, -352, 1], gR: [160, -360, 1] },
flex: { gL: [-202, -456, 1.08], gR: [202, -456, 1.08] },
jabCam: { gL: [-168, -372, 1], gR: [92, -428, 2.55] },
cross: { gL: [-168, -372, 1], gR: [272, -398, 1.15] },
};
function pose(a, b = a, k = 0) {
const A = POSE[a], B = POSE[b], L = (p, q) => ({ x: lerp(p[0], q[0], k), y: lerp(p[1], q[1], k), s: lerp(p[2], q[2], k) });
return { gL: L(A.gL, B.gL), gR: L(A.gR, B.gR) };
}

// =========================== 顶部标题横幅 ===========================
function star(ctx, x, y, r, rot = 0) {
ctx.beginPath();
for (let i = 0; i < 10; i++) {
const a = rot - Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
}
ctx.closePath();
}

function banner(ctx, t, title) {
const text = TITLES[title] || TITLES.semi;
const pal = {
quarter: ['#d3f9d8', '#40c057', '#1b6e2d', '#06260d'],
semi: ['#fff9db', '#ffd43b', '#e67700', '#2b1600'],
bronze: ['#ffe8cc', '#fd7e14', '#9c3600', '#2e0f00'],
gold: ['#fff9b0', '#fcc419', '#c26d00', '#381e00'],
}[title] || ['#fff9db', '#ffd43b', '#e67700', '#2b1600'];
const k = t < 0.2 ? 0 : eBack((t - 0.2) / 0.55, 1.9);
if (k <= 0.001) return;
ctx.save();
ctx.font = '400 60px Anton, Impact, "Arial Black", sans-serif';
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
const tw = ctx.measureText(text).width, w = Math.max(520, tw + 190), h = 98, y = lerp(-170, 26, k), x = W / 2;
ctx.translate(x, y);
const path = () => {
ctx.beginPath();
ctx.moveTo(-w / 2 + 34, 0); ctx.lineTo(w / 2 - 34, 0); ctx.lineTo(w / 2, h / 2);
ctx.lineTo(w / 2 - 34, h); ctx.lineTo(-w / 2 + 34, h); ctx.lineTo(-w / 2, h / 2); ctx.closePath();
};
ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
path();
const g = ctx.createLinearGradient(0, 0, 0, h);
g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[2]);
ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent';
ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#12081f'; ctx.stroke();
ctx.save(); path(); ctx.clip();
const sx = ((t * 0.45) % 1.9 - 0.4) * (w + 200) - w / 2 - 100;
const sg = ctx.createLinearGradient(sx - 60, 0, sx + 60, h);
sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.75)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
ctx.fillStyle = sg; ctx.fillRect(-w / 2, 0, w, h);
ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-w / 2, 0, w, 8);
ctx.restore();
ctx.translate(0, h / 2 + 3);
ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText(text, 2, 3);
ctx.fillStyle = pal[3]; ctx.fillText(text, 0, 0);
ctx.translate(0, -(h / 2 + 3));
[-1, 1].forEach(sgn => {
ctx.strokeStyle = '#12081f'; ctx.lineWidth = 3.5;
star(ctx, sgn * (w / 2 - 38), h / 2, 14, 0);
ctx.fillStyle = pal[0]; ctx.fill(); ctx.stroke();
});
ctx.restore();
}

// =========================== 各幕（严格保持 9 秒时间轴） ===========================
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

function act1(ctx, T, tl, S) {
const u = T / 2, z = 1.25 + 0.5 * Math.pow(u, 2.2);
const cam = { x: lerp(780, 650, eInOut(u)), y: lerp(540, 575, u), z };
const p = eOut(clamp(T / 1.65));
const guard = sm(1.25, 1.7, T);
const jab = sm(1.55, 1.72, T) * (1 - sm(1.78, 1.97, T));
let po = pose('relaxed', 'guard', guard);
if (jab > 0) po = pose('guard', 'jabCam', jab);
const A = {
x: lerp(430, 655, p), y: lerp(905, 988, p), s: lerp(0.6, 1.04, p), team: 'r', head: S.A, alpha: sm(0.05, 0.75, T),
walk: T * 7.5 * (1 - sm(1.25, 1.65, T)), bob: Math.abs(Math.sin(T * 7.5)) * 12 * (1 - guard) + Math.sin(T * 9) * 4 * guard,
lean: 0.05 * guard + 0.1 * jab, headRot: Math.sin(T * 5) * 0.06, headS: 1 + 0.14 * jab, ...po,
};
world(ctx, tl, cam, 'red', { A: 650, B: 1300 }, 0, c => drawBoxer(c, A), c => {
puffs(c, T, { spr: 'w', x0: 120, x1: 900, y0: 880, y1: 1010, t0: 0, t1: 2, rate: 14, life: 2.4, s0: 360, s1: 620, vx: 20, vy: -30, alpha: 0.5, seed: 11 });
puffs(c, T, { spr: 'r', x0: 120, x1: 800, y0: 860, y1: 1000, t0: 0, t1: 2, rate: 8, life: 2.2, s0: 360, s1: 560, vx: 15, vy: -25, alpha: 0.42, seed: 12, add: true });
puffs(c, T, { spr: 'w', x0: 300, x1: 760, y0: 820, y1: 980, t0: 0, t1: 0.9, rate: 16, life: 1.4, s0: 380, s1: 640, vx: 60, vy: -10, alpha: 0.5, seed: 13 });
sparks(c, T, { x: 655, y: 700, t0: 1.7, dur: 0.7, n: 44, sp: 760, g: 700, seed: 3, a0: Math.PI * 1.05, a1: Math.PI * 1.95 });
});
}

function act2(ctx, T, tl, S) {
const u = T - 2, slideP = clamp(u / 1.15);
const cam = { x: lerp(1160, 1240, eInOut(u / 2)), y: lerp(560, 540, u / 2), z: 1.3 + 0.6 * sm(1.15, 1.95, u) };
const bx = lerp(2350, 1360, eOut5(slideP)), settle = sm(1.1, 1.25, u);
const flail = (1 - settle), th = tl * 14;
let po = {
gL: { x: -150 + Math.cos(th) * 130 * flail, y: -330 + Math.sin(th) * 140 * flail, s: 1 },
gR: { x: 150 + Math.cos(th + 2) * 130 * flail, y: -330 + Math.sin(th + 2) * 140 * flail, s: 1 }
};
const fl = sm(1.2, 1.4, u), pulse = Math.max(Math.exp(-((u - 1.45) % 0.36) * 9), 0) * sm(1.4, 1.5, u);
if (u > 1.0) po = pose('guard', 'flex', fl);
const B = {
x: bx, y: 990, s: 1.05, flip: -1, team: 'b', head: S.B, ...po,
lean: -0.28 * (1 - eOut(slideP)) + 0.05 * Math.sin(u * 12) * settle,
squash: 0.14 * Math.max(0, Math.exp(-(u - 1.15) * 10)) * (u > 1.15 ? 1 : 0) - 0.05 * pulse,
headS: 1 + 0.30 * fl + 0.18 * pulse, headRot: Math.sin(u * 10) * 0.09 * settle, bob: 7 * Math.sin(u * 16) * settle,
};
cam.y += -20 * sm(1.4, 1.95, u);
shakeCam(cam, tl, 6 * sm(1.4, 1.95, u) + 20 * Math.exp(-(u - 1.15) * 9) * (u > 1.15 ? 1 : 0));
world(ctx, tl, cam, 'blue', { A: 600, B: 1360 }, 0, c => {
if (u < 1.2) for (let i = 4; i >= 1; i--) {
c.save(); c.globalAlpha = 0.14 * (1 - slideP * 0.5);
drawBoxer(c, { ...B, x: B.x + i * 70 * (1 - slideP * 0.8), alpha: 1, shadow: false, head: S.B });
c.restore();
}
drawBoxer(c, B);
}, c => {
puffs(c, T, { spr: 'b', x0: 1000, x1: 2100, y0: 900, y1: 1020, t0: 2, t1: 3.2, rate: 14, life: 1.8, s0: 300, s1: 520, vx: -120, vy: -25, alpha: 0.48, seed: 21, add: true });
puffs(c, T, { spr: 'w', x0: 1000, x1: 2000, y0: 880, y1: 1010, t0: 2, t1: 3.2, rate: 10, life: 1.8, s0: 300, s1: 520, vx: -100, vy: -20, alpha: 0.4, seed: 22 });
if (u < 1.25) {
c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(130,225,255,0.55)'; c.lineWidth = 3.5;
for (let i = 0; i < 22; i++) {
const y = 420 + hash(i, 5) * 560, x0 = bx + 150 + hash(i, 6) * 700, ln = 200 + hash(i, 7) * 500;
c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + ln, y); c.stroke();
}
c.globalCompositeOperation = 'source-over';
}
sparks(c, T, { x: 1360, y: 940, t0: 3.15, dur: 0.8, n: 50, sp: 800, g: 800, seed: 7, col: '120,220,255', a0: Math.PI * 1.1, a1: Math.PI * 1.9 });
sparks(c, T, { x: 1360, y: 700, t0: 3.5, dur: 0.6, n: 36, sp: 600, g: 300, seed: 8, col: '255,255,255' });
if (u > 1.4) {
c.globalCompositeOperation = 'lighter';
for (let i = 0; i < 5; i++) {
const a = tl * 2 + i * 1.26, x = 1360 + Math.cos(a) * 280, y = 560 + Math.sin(a * 1.3) * 200, r = 22 + 12 * Math.sin(tl * 12 + i);
c.fillStyle = 'rgba(255,235,120,0.95)'; star(c, x, y, r, tl * 3); c.fill();
}
c.globalCompositeOperation = 'source-over';
}
});
}

function act3(ctx, T, tl, S) {
const u = T - 4, rec = Math.exp(-u * 4);
const cam = { x: 960, y: 560, z: lerp(1.16, 1.0, eOut(u / 1.3)) };
shakeCam(cam, tl, 28 * Math.exp(-u * 2.3) + 2.5);
const mk2 = (x, team, head, flip) => ({
x: x - flip * 75 * rec, y: 975, s: 0.86, flip, team, head, ...pose('guard', 'tight', 0.5 + 0.5 * Math.sin(tl * 5)),
lean: -0.13 * rec + 0.03 * Math.sin(tl * 4), headRot: Math.sin(u * 34) * 0.14 * rec, bob: 8 * Math.sin(tl * 5 + (flip > 0 ? 0 : 1)), squash: 0.06 * rec,
});
const A = mk2(520, 'r', S.A, 1), B = mk2(1400, 'b', S.B, -1);
const vp = clamp(u / 0.3);
const vsK = 0.76 * (1 + 4.2 * Math.pow(1 - eOut(vp), 1.5)) * (1 + (u > 0.3 ? 0.14 * Math.exp(-(u - 0.3) * 7) * Math.sin((u - 0.3) * 26) : 0));
const vsA = sm(0, 0.04, u);
world(ctx, tl, cam, 'mix', { A: 560, B: 1360 }, 0, c => { drawBoxer(c, A); drawBoxer(c, B); }, c => {
energy(c, tl, 'l', sm(0, 0.4, u)); energy(c, tl, 'r', sm(0, 0.4, u));
burst(c, T, { spr: 'k', x: 960, y: 560, t0: 4.0, n: 40, life: 2.4, speed: 560, s0: 220, s1: 480, alpha: 0.55, seed: 31, rise: 40 });
burst(c, T, { spr: 'y', x: 960, y: 500, t0: 4.0, n: 12, life: 0.7, speed: 800, s0: 180, s1: 420, alpha: 0.5, seed: 32, add: true });
[0, 0.14].forEach((d, i) => {
const a = clamp((u - d) / 0.75);
if (a > 0 && a < 1) {
c.strokeStyle = `rgba(255,${225 - i * 45},${110 - i * 40},${0.85 * (1 - a)})`;
c.lineWidth = 70 * (1 - a) + 4;
c.beginPath(); c.ellipse(960, 560, 1100 * eOut(a), 520 * eOut(a), 0, 0, TAU); c.stroke();
}
});
drawVS(c, 960, 470, vsK, lerp(-0.25, 0, eOut(vp)), vsA, 0.65 + 0.5 * Math.exp(-u * 2));
for (let i = 0; i < 26; i++) {
const age = T - 4.0 - hash(i, 2) * 0.05; if (age < 0 || age > 1.9) continue;
const a = hash(i, 1) * TAU, sp = 600 + hash(i, 3) * 1100;
const x = 960 + Math.cos(a) * sp * age, y = 500 + Math.sin(a) * sp * age * 0.8 + 900 * age * age;
c.save(); c.translate(x, y); c.rotate(age * (hash(i, 4) - 0.5) * 16);
c.fillStyle = i % 3 === 0 ? `rgba(255,216,77,${1 - age / 1.9})` : `rgba(24,14,32,${1 - age / 1.9})`;
const s = 8 + hash(i, 5) * 26;
c.beginPath(); c.moveTo(-s, -s * 0.4); c.lineTo(s * 0.3, -s); c.lineTo(s, 0); c.lineTo(0, s * 0.8); c.closePath(); c.fill();
c.restore();
}
sparks(c, T, { x: 960, y: 500, t0: 4.0, dur: 1.5, n: 240, sp: 1500, g: 1100, seed: 41 });
sparks(c, T, { x: 160, y: 760, t0: 4.2, dur: 1.4, n: 60, sp: 700, g: 500, seed: 42, col: '255,90,70', a0: Math.PI * 1.1, a1: Math.PI * 1.9 });
sparks(c, T, { x: 1760, y: 760, t0: 4.2, dur: 1.4, n: 60, sp: 700, g: 500, seed: 43, col: '110,195,255', a0: Math.PI * 1.1, a1: Math.PI * 1.9 });
const on = u < 1.9 ? 1 - sm(0.8, 1.9, u) : 0, f = Math.floor(tl * 22);
if (on > 0.02) {
[[0, 220, '255,100,110'], [1920, 200, '0,195,255'], [960, -20, '255,235,130'], [200, 980, '255,100,110'], [1730, 980, '0,195,255'], [560, 20, '255,180,140'], [1380, 10, '140,220,255']]
.forEach(([x2, y2, rgb], i) => { if (hash(f, i) < on) bolt(c, 960 + (hash(f, i + 9) - 0.5) * 120, 470, x2, y2, f * 13 + i * 101, rgb, 1.05); });
}
});
}

function wedges(ctx, t, rgb, a0, speed) {
ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(t * speed);
const n = 26;
for (let i = 0; i < n; i++) {
const a1 = i * TAU / n, a2 = a1 + TAU / n / 2;
ctx.fillStyle = `rgba(${rgb},${a0})`;
ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a1) * 1700, Math.sin(a1) * 1700); ctx.lineTo(Math.cos(a2) * 1700, Math.sin(a2) * 1700); ctx.closePath(); ctx.fill();
}
ctx.restore();
}
function sweat(ctx, x, y, r, ph) {
ctx.save(); ctx.translate(x, y + ph * r * 6); ctx.globalAlpha = 1 - ph * 0.6;
ctx.fillStyle = 'rgba(130,220,255,0.95)'; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = r * 0.14;
ctx.beginPath(); ctx.moveTo(0, -r * 1.7); ctx.bezierCurveTo(r * 1.1, -r * 0.3, r * 1.0, r * 0.9, 0, r * 0.95); ctx.bezierCurveTo(-r * 1.0, r * 0.9, -r * 1.1, -r * 0.3, 0, -r * 1.7); ctx.fill(); ctx.stroke();
ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(-r * 0.3, r * 0.1, r * 0.14, r * 0.3, 0.2, 0, TAU); ctx.fill();
ctx.restore();
}
function vein(ctx, x, y, r) {
ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#ff2a3c'; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round';
[[-1, -1, 0.0], [1, -1, 1.57], [1, 1, 3.14], [-1, 1, 4.71]].forEach(([sx, sy, a0]) => {
ctx.beginPath(); ctx.arc(sx * r * 0.7, sy * r * 0.7, r * 0.7, a0, a0 + Math.PI / 2); ctx.stroke();
});
ctx.restore();
}

function closeup(ctx, tl, T, who, u, S, pulse) {
const team = who === 'A' ? 'r' : 'b', C = COL[team];
ctx.fillStyle = '#12081f'; ctx.fillRect(0, 0, W, H);
let g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 1100);
g.addColorStop(0, `rgba(${C.rgb},0.65)`); g.addColorStop(1, 'rgba(18,8,31,1)');
ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
wedges(ctx, tl, C.rgb, 0.2, who === 'A' ? 0.25 : -0.25);
ctx.save();
const sh = 6 + 22 * pulse; ctx.translate(Math.sin(tl * 83) * sh, Math.cos(tl * 71) * sh);
const k = lerp(2.7, 3.05, u) * (1 + 0.04 * pulse), cx = who === 'A' ? 800 : 1120, neckY = 840;
const head = who === 'A' ? S.A : S.B;
drawBoxer(ctx, {
x: cx, y: neckY + 320 * k, s: k, flip: who === 'A' ? 1 : -1, team, head, shadow: false,
...pose('tight', 'guard', 0.5), headRot: (who === 'A' ? 1 : -1) * (-0.07 + 0.03 * Math.sin(tl * 9)), lean: 0,
gL: { x: -185, y: -340, s: 1 }, gR: { x: 185, y: -340, s: 1 },
});
const hx = cx + (who === 'A' ? 1 : -1) * 250 * k * 0.55;
sweat(ctx, hx, neckY - 250 * k * 0.8, 20 * k, (tl * 0.9) % 1);
sweat(ctx, hx - (who === 'A' ? 1 : -1) * 120, neckY - 250 * k * 0.7, 13 * k, ((tl * 0.9) + 0.5) % 1);
vein(ctx, cx - (who === 'A' ? 1 : -1) * 250 * k * 0.5, neckY - 250 * k * 1.02, 34 * k * (1 + 0.2 * pulse));
ctx.restore();
ctx.globalCompositeOperation = 'lighter';
for (let i = 0; i < 34; i++) {
const x = hash(i, 1) * W, y = ((hash(i, 2) * H - tl * (60 + hash(i, 3) * 140)) % H + H) % H;
ctx.fillStyle = `rgba(${C.rgb},${0.25 + hash(i, 4) * 0.4})`; ctx.fillRect(x, y, 3, 3 + hash(i, 5) * 14);
}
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
x, y: 1000, s: 1.1, flip, team, head, ...pose('tight', 'guard', 0.5 + 0.5 * Math.sin(tl * 3)),
lean: 0.07 + 0.02 * pulse, headRot: 0.04, bob: 5 * Math.sin(tl * 3), headS: 1 + 0.04 * pulse,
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
ctx.fillStyle = '#12081f'; ctx.fillRect(0, 0, W, H);
const g = ctx.createLinearGradient(0, 0, W, 0);
g.addColorStop(0, 'rgba(255,42,60,0.68)'); g.addColorStop(0.5, 'rgba(18,8,31,0.92)'); g.addColorStop(1, 'rgba(0,165,255,0.68)');
ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
ctx.save(); ctx.translate(Math.sin(tl * 120) * 14, Math.cos(tl * 100) * 14);
const k = lerp(2.2, 2.6, q);
drawBoxer(ctx, { x: 470, y: 780 + 320 * k, s: k, flip: 1, team: 'r', head: S.A, shadow: false, ...pose('tight'), headRot: -0.08 });
drawBoxer(ctx, { x: 1450, y: 780 + 320 * k, s: k, flip: -1, team: 'b', head: S.B, shadow: false, ...pose('tight'), headRot: 0.08 });
ctx.restore();
const f = Math.floor(tl * 30);
bolt(ctx, 960, 200, 960, 900, f * 7, '255,255,255', 1.5);
bolt(ctx, 900, 540, 1020, 560, f * 3 + 1, '255,216,77', 1.2);
}
}

function act5(ctx, T, tl, S) {
const u = T - 8;
let dp = 0; DINGS.forEach(d => { if (T >= d) dp = Math.max(dp, Math.exp(-(T - d) * 12)); });
const cam = { x: 960, y: 570, z: lerp(1.12, 1.0, eOut(u / 0.5)) };
shakeCam(cam, tl, 3 + 14 * dp);
const mkB = (x, team, head, flip) => ({
x, y: 995, s: 0.98, flip, team, head, ...pose('guard', 'cross', sm(0.0, 0.18, u)),
lean: 0.1 + 0.03 * Math.sin(tl * 18) * (tl > 9 ? 0.5 : 1), headRot: 0.05, bob: 3 * Math.sin(tl * 6), headS: 1 + 0.03 * dp,
});
world(ctx, tl, cam, 'duel', { A: 600, B: 1320 }, dp, c => { drawBoxer(c, mkB(545, 'r', S.A, 1)); drawBoxer(c, mkB(1375, 'b', S.B, -1)); }, c => {
energy(c, tl, 'l', 0.8); energy(c, tl, 'r', 0.8);
puffs(c, tl, { spr: 'k', x0: 700, x1: 1220, y0: 480, y1: 640, t0: -5, rate: 3, life: 4, s0: 250, s1: 420, vy: -30, alpha: 0.35, seed: 71 });
drawVS(c, 960, 430, 0.8 * (1 + 0.08 * dp), 0, 1, 0.5 + 0.7 * dp);
const f = Math.floor(tl * 20);
for (let i = 0; i < 4; i++) if (hash(f, i) < 0.75) bolt(c, 960, 640, [120, 1800, 960, 1500][i] + (hash(f, i + 5) - 0.5) * 200, [250, 260, -10, 900][i], f * 11 + i * 53, i % 2 ? '0,195,255' : '255,100,110', 1);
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

const CUTS = [[2.0, '180,225,255', 0.9, 0.22], [4.0, '255,255,255', 1.0, 0.3], [6.0, '255,255,255', 0.5, 0.15], [8.0, '255,255,255', 1.0, 0.25]];
export function render(ctx, t, S) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (S.mode === 'idle') { idleScene(ctx, t); ctx.drawImage(VIG, 0, 0); return; }
  const T = clamp(t, 0, 9);
  if (T < 2) act1(ctx, T, t, S);
  else if (T < 4) act2(ctx, T, t, S);
  else if (T < 6) act3(ctx, T, t, S);
  else if (T < 8) act4(ctx, T, t, S);
  else act5(ctx, T, t, S);
  CUTS.forEach(([ct, rgb, a, d]) => {
    const age = T - ct;
    if (age >= 0 && age < d) { ctx.fillStyle = `rgba(${rgb},${a * (1 - age / d)})`; ctx.fillRect(0, 0, W, H); }
  });
  DINGS.slice(1).forEach(d => {
    const age = T - d;
    if (age >= 0 && age < 0.1) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - age / 0.1)})`; ctx.fillRect(0, 0, W, H); }
  });
  ctx.drawImage(VIG, 0, 0);
  banner(ctx, t, S.title);
}

// 头像处理：浏览器端去背景 -> 截出「头+脖子」-> 加白色贴纸描边 -> 归一化成 600px 高的头像画布
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const HEAD_H = 600;     // 归一化头像高度（像素）
const OUTLINE = 6;      // 贴纸描边宽度（相对 600px 高）

let bgModule = null;
// 可选：?bgpath=https://你自己的地址/ 把抠图模型改成自己托管（默认走官方 CDN）
const BG_PATH = new URLSearchParams(location.search).get('bgpath') || undefined;
const BG_CFG = () => (BG_PATH ? { publicPath: BG_PATH } : {});
export const modelState = { state: 'idle' };   // idle | loading | ready | failed

async function loadLib() {
  if (!bgModule) bgModule = await import('./vendor/background-removal.mjs');
  return bgModule;
}
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

// 预热：在待机时先把模型下载好，第一张照片就不用等
export async function warmup(onState) {
  modelState.state = 'loading'; onState && onState('loading');
  try {
    const lib = await loadLib();
    const c = mk(96, 96); const g = c.getContext('2d');
    g.fillStyle = '#888'; g.fillRect(0, 0, 96, 96); g.fillStyle = '#d9b39a'; g.beginPath(); g.arc(48, 48, 28, 0, 7); g.fill();
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    await withTimeout(lib.removeBackground(blob, { model: 'small', output: { format: 'image/png' }, ...BG_CFG() }), 240000);
    modelState.state = 'ready'; onState && onState('ready');
  } catch (e) {
    console.warn('model warmup failed', e);
    modelState.state = 'failed'; onState && onState('failed');
  }
}

export function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

// 去背景；失败则返回 null
export async function cutout(img) {
  try {
    const lib = await loadLib();
    const c = mk(img.naturalWidth, img.naturalHeight); c.getContext('2d').drawImage(img, 0, 0);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const out = await withTimeout(lib.removeBackground(blob, { model: 'small', output: { format: 'image/png' }, ...BG_CFG() }), 120000);
    const bmp = await createImageBitmap(out);
    const oc = mk(bmp.width, bmp.height); oc.getContext('2d').drawImage(bmp, 0, 0);
    return oc;
  } catch (e) { console.warn('cutout failed', e); return null; }
}

// 在抠好的人像里截出头部：从头顶往下，头的高度 ≈ 1.5 × 头宽；头宽只在上半段（耳朵以上）量，避开肩膀和拳套
function cropHead(cut) {
  const sw = 200, sh = Math.max(8, Math.round(cut.height * sw / cut.width));
  const sc = mk(sw, sh); const sg = sc.getContext('2d', { willReadFrequently: true });
  sg.drawImage(cut, 0, 0, sw, sh);
  const d = sg.getImageData(0, 0, sw, sh).data;
  const minX = new Array(sh).fill(-1), maxX = new Array(sh).fill(-1);
  let top = -1, bot = -1;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    if (d[(y * sw + x) * 4 + 3] > 110) { if (minX[y] < 0) minX[y] = x; maxX[y] = x; }
  }
  for (let y = 0; y < sh; y++) if (minX[y] >= 0) { if (top < 0) top = y; bot = y; }
  if (top < 0) return null;
  const hgt = bot - top + 1;
  const pmin = [], pmax = []; let a = 1e9, b = -1;
  for (let y = 0; y < sh; y++) { if (minX[y] >= 0) { a = Math.min(a, minX[y]); b = Math.max(b, maxX[y]); } pmin[y] = a; pmax[y] = b; }
  const R = 1.5;
  let h = Math.max(8, Math.round(0.1 * hgt)), lim = top;
  for (; h < hgt; h++) {
    lim = Math.min(bot, top + Math.floor(h * 0.55));
    const w = pmax[lim] - pmin[lim] + 1;
    if (h >= R * w) break;
  }
  h = Math.min(h, hgt);
  lim = Math.min(bot, top + Math.floor(h * 0.55));
  const padX = (pmax[lim] - pmin[lim] + 1) * 0.04;
  const k = cut.width / sw;
  const x0 = Math.max(0, Math.floor((pmin[lim] - padX) * k)), x1 = Math.min(cut.width, Math.ceil((pmax[lim] + padX + 1) * k));
  return { x: x0, y: Math.floor(top * k), w: x1 - x0, h: Math.min(cut.height - Math.floor(top * k), Math.ceil(h * k)) };
}

// 抠图失败时的备用：从照片中间截一个椭圆（边缘羽化）
function ovalFromPhoto(img) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const side = Math.min(iw, ih * 0.85);
  const sx = (iw - side) / 2, sy = Math.max(0, ih * 0.5 - side * 0.58);
  const c = mk(Math.round(side), Math.round(side * 1.15)); const g = c.getContext('2d');
  g.drawImage(img, sx, sy, side, side * 1.15, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.save(); g.translate(c.width / 2, c.height * 0.5); g.scale(0.47, 0.5);
  const gr = g.createRadialGradient(0, 0, c.width * 0.8, 0, 0, c.width * 1.0);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, c.width, 0, 7); g.fill(); g.restore();
  return c;
}

function sampleSkin(c) {
  const g = c.getContext('2d', { willReadFrequently: true });
  const x = Math.floor(c.width * 0.35), y = Math.floor(c.height * 0.4), w = Math.floor(c.width * 0.3), h = Math.floor(c.height * 0.3);
  const d = g.getImageData(x, y, Math.max(1, w), Math.max(1, h)).data;
  const px = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) px.push([d[i], d[i + 1], d[i + 2], d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11]);
  if (px.length < 10) return [224, 180, 150];
  px.sort((p, q) => p[3] - q[3]);
  const s = px.slice(Math.floor(px.length * 0.3), Math.floor(px.length * 0.8));
  const m = [0, 0, 0]; s.forEach(p => { m[0] += p[0]; m[1] += p[1]; m[2] += p[2]; });
  return m.map(v => Math.round(v / s.length));
}

// 归一化 + 贴纸描边 + 底部渐隐
function finishHead(src, sx, sy, sw, sh) {
  const scale = HEAD_H / sh;
  const w = Math.round(sw * scale), h = HEAD_H;
  const pad = OUTLINE + 4;
  const body = mk(w, h); body.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
  const out = mk(w + pad * 2, h + pad * 2); const g = out.getContext('2d');
  const sil = mk(w, h); const sg = sil.getContext('2d');
  sg.drawImage(body, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#fff'; sg.fillRect(0, 0, w, h);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.drawImage(sil, pad + Math.cos(a) * OUTLINE, pad + Math.sin(a) * OUTLINE); }
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10; g.drawImage(body, pad, pad); g.shadowBlur = 0;
  // 底部 16% 渐隐，方便接到袍子领口
  g.globalCompositeOperation = 'destination-in';
  const gr = g.createLinearGradient(0, 0, 0, out.height);
  gr.addColorStop(0, '#000'); gr.addColorStop(0.84, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, out.width, out.height);
  return { canvas: out, aspect: out.width / out.height, skin: sampleSkin(body) };
}

export function headFromCutout(cut) {
  const r = cropHead(cut);
  if (!r) return null;
  return finishHead(cut, r.x, r.y, r.w, r.h);
}
export function headFromPhoto(img) {
  const c = ovalFromPhoto(img);
  return finishHead(c, 0, 0, c.width, c.height);
}

// 没有照片时的卡通占位头（彩排用）
export function placeholderHead(i = 0) {
  const w = 420, h = 520; const c = mk(w, h); const g = c.getContext('2d');
  const skins = ['#f1c9a5', '#e8b88f', '#c98f66', '#f5d7bd'];
  const hair = ['#1a1412', '#3a2418', '#111', '#5a3a1e'];
  const sk = skins[i % 4], hr = hair[i % 4];
  g.fillStyle = sk; g.beginPath(); g.ellipse(w / 2, 270, 150, 190, 0, 0, 7); g.fill();
  g.fillStyle = hr; g.beginPath(); g.ellipse(w / 2, 130, 160, 100, 0, Math.PI, 0); g.fill();
  g.beginPath(); g.ellipse(w / 2, 150, 150, 70, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#fff'; [-62, 62].forEach(dx => { g.beginPath(); g.ellipse(w / 2 + dx, 250, 34, 26, 0, 0, 7); g.fill(); });
  g.fillStyle = '#111'; [-62, 62].forEach(dx => { g.beginPath(); g.arc(w / 2 + dx + (dx > 0 ? -4 : 4), 252, 13, 0, 7); g.fill(); });
  g.strokeStyle = hr; g.lineWidth = 14; g.lineCap = 'round';
  g.beginPath(); g.moveTo(w / 2 - 100, 205); g.lineTo(w / 2 - 28, 224); g.moveTo(w / 2 + 100, 205); g.lineTo(w / 2 + 28, 224); g.stroke();
  g.strokeStyle = '#7a3b2a'; g.lineWidth = 10; g.beginPath(); g.moveTo(w / 2 - 50, 370); g.quadraticCurveTo(w / 2, 340, w / 2 + 50, 370); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(w / 2, 318, 14, 20, 0, 0, 7); g.fill();
  if (i % 2 === 0) { g.strokeStyle = '#222'; g.lineWidth = 6; [-62, 62].forEach(dx => { g.beginPath(); g.ellipse(w / 2 + dx, 250, 46, 38, 0, 0, 7); g.stroke(); }); g.beginPath(); g.moveTo(w / 2 - 16, 248); g.lineTo(w / 2 + 16, 248); g.stroke(); }
  const r = finishHead(c, 0, 0, w, 470);
  return r;
}

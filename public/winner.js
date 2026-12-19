// 胜者揭晓画面：叠加在 VS 定格画面之上。drawWinner(ctx, tw, head, side) 是 tw（揭晓后秒数）的纯函数。
const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eOut = t => 1 - Math.pow(1 - t, 3);
const eBack = t => { const s = 1.9; t -= 1; return t * t * ((s + 1) * t + s) + 1; };
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const COL = { left: ['255,70,80', '#ff4d57', '#7a0f1a'], right: ['70,140,255', '#4d8dff', '#0f2f7a'] };
const CONF = ['#ffd23f', '#ff4d57', '#4d8dff', '#35e08a', '#ffffff', '#ff8a3d'];

function crown(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-120, 0); c.lineTo(-135, -120); c.lineTo(-62, -60); c.lineTo(0, -150); c.lineTo(62, -60); c.lineTo(135, -120); c.lineTo(120, 0); c.closePath();
  const g = c.createLinearGradient(0, -150, 0, 0); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.5, '#ffc928'); g.addColorStop(1, '#b97a00');
  c.fillStyle = g; c.fill(); c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#2b1800'; c.stroke();
  c.fillStyle = '#ff3b4d'; [[-135, -120], [0, -150], [135, -120]].forEach(([px, py]) => { c.beginPath(); c.arc(px, py, 16, 0, TAU); c.fill(); c.stroke(); });
  c.fillStyle = '#5bd2ff'; c.beginPath(); c.arc(0, -50, 14, 0, TAU); c.fill(); c.stroke();
  c.restore();
}

export function drawWinner(ctx, tw, head, side) {
  const [rgb, hi, lo] = COL[side] || COL.left;
  ctx.save();
  // 压暗背景
  ctx.fillStyle = `rgba(4,6,16,${0.7 * eOut(clamp(tw / 0.45))})`; ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = 700;
  // 光芒
  const k = eOut(clamp((tw - 0.1) / 0.5));
  ctx.globalCompositeOperation = 'lighter';
  const rg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 760 * k + 1); rg.addColorStop(0, `rgba(${rgb},0.55)`); rg.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  ctx.translate(cx, cy); ctx.rotate(tw * 0.18);
  for (let i = 0; i < 18; i++) {
    const a = i * TAU / 18; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1500, a, a + TAU / 36); ctx.closePath();
    ctx.fillStyle = `rgba(255,214,90,${0.11 * k})`; ctx.fill();
  }
  ctx.rotate(-tw * 0.18); ctx.translate(-cx, -cy);
  ctx.globalCompositeOperation = 'source-over';

  // 选手头像（大）
  const hp = clamp((tw - 0.15) / 0.65), hs = hp <= 0 ? 0 : eBack(hp);
  if (head && hs > 0.001) {
    const hh = 480 * hs, hw = hh * (head.aspect || 0.8), bob = Math.sin(tw * 3.2) * 6;
    const hy = cy + 10 + bob;
    ctx.save(); ctx.shadowColor = `rgba(${rgb},0.9)`; ctx.shadowBlur = 60;
    ctx.translate(cx, hy); ctx.rotate(Math.sin(tw * 2.4) * 0.035);
    ctx.drawImage(head.canvas, -hw / 2, -hh / 2, hw, hh);
    ctx.restore();
    // 皇冠
    const cp = clamp((tw - 0.7) / 0.5), cs = cp <= 0 ? 0 : eBack(cp);
    if (cs > 0.001) crown(ctx, cx, hy - hh / 2 + 34 - (1 - cs) * 120, 0.9 * cs);
  }
  // WINNER 字
  const tp = clamp((tw - 0.25) / 0.45), ts = tp <= 0 ? 0 : 1 + 2.6 * Math.pow(1 - eOut(tp), 1.4);
  if (tp > 0) {
    ctx.save(); ctx.translate(cx, 222); ctx.scale(ts, ts); ctx.globalAlpha = clamp(tp * 3);
    ctx.font = '400 200px Anton, Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
    for (let d = 22; d > 0; d -= 2) { ctx.fillStyle = d > 12 ? '#2a0f00' : '#6b3500'; ctx.fillText('WINNER', 0, d); }
    const g = ctx.createLinearGradient(0, -110, 0, 110); g.addColorStop(0, '#fffbd0'); g.addColorStop(0.45, '#ffd23f'); g.addColorStop(1, '#e08a00');
    ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a0f00'; ctx.strokeText('WINNER', 0, 0);
    ctx.fillStyle = g; ctx.fillText('WINNER', 0, 0);
    ctx.restore();
  }
  // 彩带（循环）
  for (let i = 0; i < 170; i++) {
    const sp = 140 + rnd(i, 1) * 260, ph = rnd(i, 2) * 12, x0 = rnd(i, 3) * W;
    const y = ((tw * sp + ph * 100) % (H + 200)) - 100;
    if (tw < 0.2 + rnd(i, 4) * 0.5) continue;
    const x = x0 + Math.sin(tw * (1.5 + rnd(i, 5) * 2) + i) * 60, rot = tw * (3 + rnd(i, 6) * 6) + i;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = CONF[i % CONF.length];
    const w = 14 + rnd(i, 7) * 14, h = 8 + rnd(i, 8) * 8; ctx.scale(1, Math.cos(rot * 1.3)); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
  }
  // 开场闪光
  if (tw < 0.25) { ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - tw / 0.25)})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

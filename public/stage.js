import { Sfx } from './sfx.js';
import { drawWinner } from './winner.js';
import { warmup, loadImage, cutout, headFromCutout, headFromPhoto, placeholderHead } from './heads.js';

const q = new URLSearchParams(location.search);
// 默认用 Gemini 版场地/人物；?v=claude 切回 Claude 版
const { initArena, render, W, H, TITLES } = await import(q.get('v') === 'claude' ? './arena.js' : './arena_gemini.js');
const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const sfx = new Sfx();

// ---------- 口令 ----------
let PIN = q.get('pin') || localStorage.getItem('arena_pin') || '';
if (!PIN && !q.has('still')) { PIN = prompt('请输入活动口令（EVENT_PIN）') || ''; }
if (PIN) localStorage.setItem('arena_pin', PIN);

// ---------- 状态 ----------
const heads = {};          // id -> headObj（抠好的头像）
const rev = {};            // id -> 当前处理的版本
const placeholders = {};
const ph = i => placeholders[i] || (placeholders[i] = placeholderHead(Number(i) || 0));
let state = { mode: 'idle', title: 'semi', A: null, B: null };
let t0 = 0, playing = false, entered = false, lastStart = null, modelState = 'idle';

const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-pin': PIN }, body: JSON.stringify(body || {}) }).catch(() => {});

// ---------- 渲染循环 ----------
function clock() {
  if (sfx.ac && sfx.ac.state === 'running' && sfx.t0) return sfx.ac.currentTime - sfx.t0;
  return (performance.now() - t0) / 1000;
}
function frame() {
  if (state.mode === 'idle') render(ctx, performance.now() / 1000, state);
  else if (state.win) {
    const tw = (performance.now() - state.win.t0) / 1000;
    render(ctx, 9.05 + tw, state);
    drawWinner(ctx, tw, state.win.side === 'left' ? state.A : state.B, state.win.side);
  } else {
    const t = clock();
    render(ctx, Math.max(0, t), state);
    if (playing && t >= 9) { playing = false; post('/api/stage/playing', { playing: false }); }
  }
  requestAnimationFrame(frame);
}

function play(title, left, right) {
  lastStart = [title, left, right];
  state = { mode: 'play', title, A: heads[left] || ph(left), B: heads[right] || ph(right) };
  t0 = performance.now();
  sfx.t0 = 0;
  if (sfx.ac) { sfx.t0 = sfx.playIntro(); }
  playing = true; post('/api/stage/playing', { playing: true });
}
function winner(side) {
  if (state.mode !== 'play' || clock() < 8.4) return;
  state.win = { side, t0: performance.now() };
  if (sfx.ac) sfx.playWin();
}
function standby() { sfx.stop(); sfx.t0 = 0; state = { mode: 'idle', title: 'semi' }; if (playing) { playing = false; post('/api/stage/playing', { playing: false }); } }

// ---------- 照片处理队列 ----------
const queue = []; let busy = false;
function enqueue(job) { const i = queue.findIndex(j => j.id === job.id); if (i >= 0) queue.splice(i, 1); queue.push(job); pump(); updateGate(); }
async function pump() {
  if (busy) return; busy = true;
  while (queue.length) {
    const job = queue.shift();
    try {
      const img = await loadImage(job.data);
      let head = null, mode = 'cutout';
      const cut = await cutout(img);
      if (cut) head = headFromCutout(cut);
      if (!head) { head = headFromPhoto(img); mode = 'oval'; }
      if (rev[job.id] === job.rev) { heads[job.id] = head; post('/api/stage/ready', { id: job.id, rev: job.rev, mode }); }
    } catch (e) { console.warn('process photo failed', e); }
    updateGate();
  }
  busy = false; updateGate();
}

// ---------- 联网 ----------
function connect() {
  const es = new EventSource(`/api/events?role=stage&pin=${encodeURIComponent(PIN)}`);
  es.onopen = () => { $('dot').classList.add('on'); updateGate(true); if (entered) post('/api/stage/info', { entered: true }); };
  es.onerror = () => { $('dot').classList.remove('on'); updateGate(false); };
  es.addEventListener('photo', e => { const d = JSON.parse(e.data); rev[d.id] = d.rev; delete heads[d.id]; enqueue(d); });
  es.addEventListener('clear', () => { for (const k of Object.keys(heads)) delete heads[k]; for (const k of Object.keys(rev)) delete rev[k]; queue.length = 0; updateGate(); });
  es.addEventListener('start', e => { const d = JSON.parse(e.data); if (!entered) return; play(d.title, d.left, d.right); });
  es.addEventListener('winner', e => { if (entered) winner(JSON.parse(e.data).side); });
  es.addEventListener('stop', standby);
  es.addEventListener('test', () => sfx.ac && sfx.playTest());
  return es;
}
let connected = null;
function updateGate(c) {
  if (typeof c === 'boolean') connected = c;
  const set = (id, txt, cls) => { const el = $(id); el.textContent = txt; el.className = 'row ' + cls; };
  set('s-conn', connected ? '服务器：已连接 ✓' : (connected === false ? '服务器：连接中断，正在重连…（口令不对？）' : '服务器：连接中…'), connected ? 'ok' : (connected === false ? 'bad' : 'wait'));
  const ms = { idle: ['抠图模型：等待中', 'wait'], loading: ['抠图模型：下载中…（首次约 50MB，请稍候）', 'wait'], ready: ['抠图模型：就绪 ✓', 'ok'], failed: ['抠图模型：下载失败（会改用椭圆裁切，仍可使用）', 'bad'] }[modelState];
  set('s-model', ms[0], ms[1]);
  set('s-photos', `选手照片：${Object.keys(heads).length} 位已处理${queue.length || busy ? '（处理中…）' : ''}`, Object.keys(heads).length ? 'ok' : 'wait');
}

// ---------- 进入舞台 ----------
async function enter() {
  $('go').disabled = true;
  try { await sfx.init(); } catch (e) { console.warn(e); }
  try { await document.documentElement.requestFullscreen(); } catch (e) {}
  entered = true; $('gate').style.display = 'none'; post('/api/stage/info', { entered: true });
  if (sfx.ac) sfx.playTest();
}
$('go').onclick = enter;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'f') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
  else if (k === ' ' && entered) { e.preventDefault(); lastStart ? play(...lastStart) : play('semi', '1', '2'); }
  else if (k === 'd' && entered) { const order = ['quarter', 'semi', 'bronze', 'gold']; const i = (order.indexOf(state.title) + 1) % 4; play(order[state.mode === 'idle' ? 0 : i], '1', '2'); }
  else if (k === 'escape') standby();
  else if (k === 't' && sfx.ac) sfx.playTest();
});
setInterval(() => fetch('/api/ping').catch(() => {}), 60000);

// ---------- 启动 ----------
(async function boot() {
  try { await document.fonts.load('400 100px Anton'); } catch (e) {}
  initArena();
  // 开发/测试用：?still=秒数&title=gold&cutA=/x.png&cutB=/y.png 只渲染一帧
  if (q.has('still')) {
    const [a, b] = await Promise.all(['cutA', 'cutB'].map(async k => { if (!q.get(k)) return null; const im = await loadImage(q.get(k)); return headFromCutout((() => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c; })()); }));
    const st = { mode: q.get('still') === 'idle' ? 'idle' : 'play', title: q.get('title') || 'semi', A: a || ph(1), B: b || ph(2) };
    window.__still = t => render(ctx, t, st);
    window.__win = (tw, side) => { render(ctx, 9.05 + tw, st); drawWinner(ctx, tw, side === 'left' ? st.A : st.B, side); };
    window.__still(parseFloat(q.get('still')) || 0); window.__ready = true; $('gate').style.display = 'none'; return;
  }
  frame();
  if (PIN) { connect(); }
  updateGate();
  warmup(s => { modelState = s; updateGate(); post('/api/stage/info', { model: s }); });
})();

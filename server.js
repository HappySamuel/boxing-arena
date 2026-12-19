// Boxing Arena — 零依赖中继服务。
// 照片只存在内存里：服务重启 / 休眠 / 点「清除所有照片」就没有了，不写磁盘。
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PIN = String(process.env.EVENT_PIN || '8888');
if (!process.env.EVENT_PIN) console.warn('[warn] 没有设置 EVENT_PIN，暂用默认口令 8888，请在 Render 的 Environment 里设置。');

const PUB = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.txt': 'text/plain; charset=utf-8',
};

// ---- 内存状态 ----
const roster = { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null, 8: null };   // id -> { data, rev }
const ready = {};                                          // id -> { rev, mode }  由舞台回报
let playing = false;
let modelState = 'idle';
let entered = false;
const stages = new Set();
const hosts = new Set();
let revCounter = 0;

function send(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}
function toStages(event, data) { for (const r of stages) send(r, event, data); }
function toHosts(event, data) { for (const r of hosts) send(r, event, data); }
function status() {
  return { stages: stages.size, ready, playing, model: modelState, entered, photos: Object.fromEntries(Object.entries(roster).map(([k, v]) => [k, v ? v.rev : null])) };
}
function pushStatus() { toHosts('status', status()); }

function readBody(req, limit = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function authed(req, url) {
  return (req.headers['x-pin'] || url.searchParams.get('pin')) === PIN;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  // ---------- API ----------
  if (p.startsWith('/api/')) {
    if (p === '/api/ping') return json(res, 200, { ok: true });
    if (!authed(req, url)) return json(res, 401, { error: 'pin' });

    if (p === '/api/auth') return json(res, 200, { ok: true });
    if (p === '/api/events') {
      const role = url.searchParams.get('role') === 'stage' ? 'stage' : 'host';
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 2000\n\n');
      const set = role === 'stage' ? stages : hosts;
      set.add(res);
      for (const [id, v] of Object.entries(roster)) if (v) send(res, 'photo', { id, data: v.data, rev: v.rev });
      send(res, 'status', status());
      pushStatus();
      const hb = setInterval(() => res.write(': hb\n\n'), 15000);
      req.on('close', () => { clearInterval(hb); set.delete(res); if (role === 'stage') { playing = false; if (!stages.size) entered = false; } pushStatus(); });
      return;
    }

    try {
      if (p === '/api/photo' && req.method === 'POST') {
        const b = await readBody(req);
        const id = String(b.id);
        if (!(id in roster) || typeof b.data !== 'string' || !b.data.startsWith('data:image/')) return json(res, 400, { error: 'bad' });
        const rev = ++revCounter;
        roster[id] = { data: b.data, rev };
        delete ready[id];
        toStages('photo', { id, data: b.data, rev }); toHosts('photo', { id, data: b.data, rev });
        pushStatus();
        return json(res, 200, { ok: true, rev });
      }
      if (p === '/api/clear' && req.method === 'POST') {
        for (const k of Object.keys(roster)) roster[k] = null;
        for (const k of Object.keys(ready)) delete ready[k];
        toStages('clear', {}); toHosts('clear', {});
        pushStatus();
        return json(res, 200, { ok: true });
      }
      if (p === '/api/start' && req.method === 'POST') {
        const b = await readBody(req);
        const title = ['quarter', 'semi', 'bronze', 'gold'].includes(b.title) ? b.title : 'semi';
        toStages('start', { title, left: String(b.left), right: String(b.right), nonce: Date.now() });
        return json(res, 200, { ok: true, stages: stages.size });
      }
      if (p === '/api/winner' && req.method === 'POST') {
        const b = await readBody(req);
        const side = b.side === 'right' ? 'right' : 'left';
        toStages('winner', { side, nonce: Date.now() });
        return json(res, 200, { ok: true, stages: stages.size });
      }
      if (p === '/api/stop' && req.method === 'POST') { toStages('stop', {}); return json(res, 200, { ok: true }); }
      if (p === '/api/test' && req.method === 'POST') { toStages('test', {}); return json(res, 200, { ok: true }); }
      if (p === '/api/stage/ready' && req.method === 'POST') {
        const b = await readBody(req);
        const id = String(b.id);
        if (roster[id] && roster[id].rev === b.rev) ready[id] = { rev: b.rev, mode: b.mode };
        pushStatus();
        return json(res, 200, { ok: true });
      }
      if (p === '/api/stage/info' && req.method === 'POST') {
        const b = await readBody(req);
        if (['idle', 'loading', 'ready', 'failed'].includes(b.model)) modelState = b.model;
        if (typeof b.entered === 'boolean') entered = b.entered;
        pushStatus();
        return json(res, 200, { ok: true });
      }
      if (p === '/api/stage/playing' && req.method === 'POST') {
        const b = await readBody(req);
        playing = !!b.playing; pushStatus();
        return json(res, 200, { ok: true });
      }
    } catch (e) {
      return json(res, 400, { error: String(e.message || e) });
    }
    return json(res, 404, { error: 'nf' });
  }

  // ---------- 静态文件 ----------
  let rel = p === '/' ? '/host.html' : p === '/stage' ? '/stage.html' : p === '/host' ? '/host.html' : p;
  const file = path.normalize(path.join(PUB, rel));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': rel.startsWith('/vendor') || rel.startsWith('/fonts') ? 'public, max-age=86400' : 'no-cache' });
    res.end(buf);
  });
});

server.listen(PORT, () => console.log(`Boxing Arena on :${PORT}`));

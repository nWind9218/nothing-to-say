/**
 * Máy chủ trò chơi: tệp tĩnh và phòng hai người qua WebSocket.
 *
 *   npm run play                       → http://127.0.0.1:4200/
 *   npm run play:lan                   mở cho máy khác trong mạng nội bộ
 *   PORT, HOST, ORIGIN, ROOM_SECRET    đổi cổng, địa chỉ nghe, nguồn được phép
 *
 * Mọi phòng nằm trong bộ nhớ của một tiến trình. Không ghi địa chỉ mạng.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompress, constants } from 'node:zlib';
import { promisify } from 'node:util';
import { networkInterfaces } from 'node:os';
import { WebSocketServer } from 'ws';
import { createRoom } from './room.mjs';
import { LIMIT, ROLES, VERSION } from '../net/protocol.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
// Chỉ những thư mục này ra ngoài. Mã máy chủ dùng chung (room.mjs) cho chế độ luyện tập.
const OPEN = ['web', 'src/game', 'src/net', 'src/map', 'src/characters', 'src/environment/core', 'src/environment/shared', 'src/environment/obstacles', 'src/environment/maps', 'art/characters/export/glb'].map(p => resolve(root, p) + sep);
const FILES = new Set(['src/server/room.mjs', 'art/characters/export/crew-babylon.mjs', 'art/characters/export/trio-babylon.mjs', 'art/characters/play/scene.mjs', 'art/characters/play/tether.mjs',
  'node_modules/babylonjs/babylon.js', 'node_modules/babylonjs-loaders/babylonjs.loaders.min.js'].map(p => resolve(root, p)));
const HEADERS = { 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN',
  'content-security-policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss: data: blob:; worker-src 'self' blob:" };

const brotli = promisify(brotliCompress), cache = new Map();
/** Đọc và nén một lần, giữ trong bộ nhớ tới khi tệp đổi. */
async function load(file) {
  const { mtimeMs, size } = await stat(file), old = cache.get(file);
  if (old?.mtimeMs === mtimeMs && old.size === size) return old;
  const raw = await readFile(file);
  const small = await brotli(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: size > 2e6 ? 6 : 9 } });
  const item = { mtimeMs, size, raw, small, tag: `"${mtimeMs.toString(36)}-${size.toString(36)}"` };
  cache.set(file, item);
  return item;
}

export function start({ port = 4200, host = '127.0.0.1', origins = null, secret = randomBytes(32), quiet = false, makeLimit = 5 } = {}) {
  const boot = randomBytes(4), rooms = new Map(), makers = new Map();
  const web = createServer(async (req, res) => {
    let path;
    try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return res.writeHead(400).end(); }
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    if (path === '/health') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, rooms: rooms.size }));
    if (path === '/' || path === '/r') path = '/web/index.html';
    const file = resolve(root, '.' + path);
    if (!(FILES.has(file) || OPEN.some(p => file.startsWith(p))) || !TYPES[extname(file)]) return res.writeHead(404, HEADERS).end();
    try {
      const item = await load(file), head = { ...HEADERS, 'content-type': TYPES[extname(file)], etag: item.tag, 'cache-control': 'no-cache', vary: 'accept-encoding' };
      if (req.headers['if-none-match'] === item.tag) return res.writeHead(304, head).end();
      const zip = /\bbr\b/.test(req.headers['accept-encoding'] ?? '');
      const body = zip ? item.small : item.raw;
      res.writeHead(200, { ...head, ...(zip && { 'content-encoding': 'br' }), 'content-length': body.length }).end(req.method === 'HEAD' ? undefined : body);
    } catch { res.writeHead(404, HEADERS).end(); }
  });

  // ---- Mã phòng: 128 bit ngẫu nhiên, mã khởi động, chữ ký ----
  const sign = body => createHmac('sha256', secret).update(body).digest().subarray(0, 8);
  function newCode() { const body = Buffer.concat([randomBytes(16), boot]); return Buffer.concat([body, sign(body)]).toString('base64url'); }
  function check(code) {
    if (typeof code !== 'string' || code.length !== 38) return 'bad';
    const raw = Buffer.from(code, 'base64url');
    if (raw.length !== 28 || !timingSafeEqual(raw.subarray(20), sign(raw.subarray(0, 20)))) return 'bad';
    return raw.subarray(16, 20).equals(boot) ? 'ok' : 'restarted';
  }

  function open(code = newCode()) {
    const box = { code, links: { P1: null, P2: null }, tokens: { P1: null, P2: null }, lost: { P1: 0, P2: 0 } };
    box.room = createRoom({ random: () => randomInt(2 ** 40) / 2 ** 40, onEnd: () => rooms.delete(code),
      send(role, msg) {
        const ws = box.links[role];
        if (ws?.readyState !== 1) return;
        // Lược khung trung gian khi đường truyền chậm. Giữ chuyển pha, sự kiện và khung kết thúc.
        if (ws.bufferedAmount >= 65536 && Array.isArray(msg) && box.room.phase === 'run' && !box.room.run.state.result) return;
        ws.send(JSON.stringify(msg));
      } });
    box.room.swapped = () => {
      for (const key of ['links', 'tokens', 'lost']) box[key] = { P1: box[key].P2, P2: box[key].P1 };
      for (const role of ROLES) { const ws = box.links[role]; if (ws) { ws.seat.role = role; ws.send(JSON.stringify({ t: 'you', role })); } }
    };
    rooms.set(code, box);
    return box;
  }

  const socket = new WebSocketServer({ noServer: true, maxPayload: LIMIT.bytes, perMessageDeflate: false });
  web.on('upgrade', (req, tcp, head) => {
    const from = req.headers.origin, same = from && new URL(from).host === req.headers.host;
    if (!req.url.startsWith('/ws') || !(origins ? origins.includes(from) : same)) return tcp.destroy();
    tcp.setNoDelay(true);
    socket.handleUpgrade(req, tcp, head, ws => link(ws, req.socket.remoteAddress));
  });

  const kick = (ws, why) => { if (ws.readyState === 1) { ws.send(JSON.stringify({ t: 'kick', why })); ws.close(4000, why); } };
  function mayOpen(from) {                    // mặc định 5 phòng mỗi phút cho một địa chỉ, chỉ nhớ trong bộ nhớ
    const now = Date.now(), list = (makers.get(from) ?? []).filter(t => now - t < 60000);
    if (list.length >= makeLimit) return false;
    makers.set(from, [...list, now]);
    return true;
  }

  function link(ws, from) {
    let tokens = LIMIT.burst, last = performance.now(), window = last, count = 0;
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {});
    const hello = setTimeout(() => !ws.seat && ws.close(), 10000);
    ws.on('close', () => {
      clearTimeout(hello);
      const { box, role } = ws.seat ?? {};
      if (!box || box.links[role] !== ws) return;
      box.links[role] = null; box.lost[role] = Date.now();
      box.room.leave(role);
    });
    ws.on('message', data => {
      const now = performance.now();
      tokens = Math.min(LIMIT.burst, tokens + (now - last) / 1000 * LIMIT.perSecond); last = now;
      if (now - window > LIMIT.window * 1000) { window = now; count = 0; }
      if (++count > LIMIT.kick * 1.5) return kick(ws, 'flood');
      if (tokens < 1) return;
      tokens--;
      let msg;
      try { msg = JSON.parse(data); } catch { return; }
      if (msg?.t === 'ping') return ws.send(JSON.stringify({ t: 'pong', at: msg.at }));
      if (ws.seat) return ws.seat.box.room.receive(ws.seat.role, msg);
      if (msg?.t === 'hello') enter(ws, msg, from);
    });
  }

  function enter(ws, msg, from) {
    if (msg.version !== VERSION) return kick(ws, 'version');
    let box;
    if (msg.create) {
      if (!mayOpen(from)) return kick(ws, 'busy');
      box = open();
    } else {
      const state = check(msg.code);
      if (state === 'bad') return kick(ws, 'link');
      box = rooms.get(msg.code);
      if (!box && state === 'restarted') box = open(msg.code);        // máy chủ vừa khởi động lại, giữ nguyên link
      if (!box) return kick(ws, 'gone');
    }
    let role = msg.token && ROLES.find(r => box.tokens[r] === msg.token);
    if (role && box.links[role]) {
      if (!msg.takeover) return ws.send(JSON.stringify({ t: 'taken' }));
      const old = box.links[role]; box.links[role] = null; kick(old, 'moved');
    }
    if (!role) role = ROLES.find(r => !box.tokens[r]) ?? ROLES.find(r => !box.links[r] && Date.now() - box.lost[r] > 60000);
    if (!role) return kick(ws, 'full');
    if (box.tokens[role] !== msg.token) { if (box.tokens[role]) box.room.free(role); box.tokens[role] = randomBytes(16).toString('base64url'); }
    box.links[role] = ws; ws.seat = { box, role };
    ws.send(JSON.stringify({ t: 'welcome', role, code: box.code, token: box.tokens[role], version: VERSION }));
    box.room.join(role);
  }

  // Một bộ hẹn cho cả tiến trình. Thời gian thật được cộng dồn trong từng phòng.
  let then = performance.now();
  const beat = setInterval(() => {
    const now = performance.now(), dt = (now - then) / 1000; then = now;
    for (const [code, box] of rooms) try { box.room.advance(dt); } catch (error) {
      // Một phòng hỏng không được kéo cả máy chủ xuống.
      console.error('Phòng hỏng:', error);
      for (const role of ROLES) if (box.links[role]) kick(box.links[role], 'broken');
      rooms.delete(code);
    }
  }, 4);
  const pulse = setInterval(() => { for (const ws of socket.clients) { if (!ws.alive) ws.terminate(); else { ws.alive = false; ws.ping(); } } }, 3000);
  const sweep = setInterval(() => { for (const [k, v] of makers) if (Date.now() - v.at(-1) > 60000) makers.delete(k); }, 60000);

  return new Promise((done, fail) => {
    web.once('error', error => { clearInterval(beat); clearInterval(pulse); clearInterval(sweep); fail(error); });
    web.listen(port, host, () => {
      const at = `http://${host}:${web.address().port}/`;
      if (!quiet) console.log(at);
      done({ at, port: web.address().port, rooms, close: () => new Promise(end => { clearInterval(beat); clearInterval(pulse); clearInterval(sweep); for (const ws of socket.clients) ws.terminate(); web.close(end); }) });
    });
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { PORT = 4200, HOST = '127.0.0.1', ORIGIN, ROOM_SECRET } = process.env;
  const lan = process.argv.includes('--lan');
  const { port } = await start({ port: +PORT, host: lan ? '0.0.0.0' : HOST, quiet: lan, origins: ORIGIN ? ORIGIN.split(',') : null, ...(ROOM_SECRET && { secret: ROOM_SECRET }) });
  if (lan) for (const a of Object.values(networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`http://${a.address}:${port}/`);
}

/**
 * Đo sức chứa: mở N phòng thật trên một tiến trình máy chủ riêng, mỗi phòng hai
 * máy khách WebSocket gửi thao tác 60 lần mỗi giây.
 *
 *   node scripts/game/load.mjs 40 15      (số phòng, số giây)
 */
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { VERSION, packInput } from '../../src/net/protocol.mjs';

if (process.argv[2] === 'server') {
  const { start } = await import('../../src/server/index.mjs');
  const { rooms, port, close } = await start({ port: 0, quiet: true, makeLimit: Infinity });
  process.send({ port });
  let cpu = process.cpuUsage(), then = performance.now();
  process.on('message', m => {
    if (m === 'mark') { cpu = process.cpuUsage(); then = performance.now(); return; }
    const used = process.cpuUsage(cpu), ms = performance.now() - then;
    process.send({ load: (used.user + used.system) / 1000 / ms, rss: process.memoryUsage().rss / 2 ** 20, rooms: rooms.size, live: [...rooms.values()].filter(b => b.room.phase === 'run').length });
    close().then(() => process.exit());
  });
} else {
  const [count = 40, seconds = 15] = process.argv.slice(2).map(Number);
  const child = fork(fileURLToPath(import.meta.url), ['server']), next = () => new Promise(r => child.once('message', r));
  const { port } = await next(), at = `ws://127.0.0.1:${port}/ws`, origin = `http://127.0.0.1:${port}`;
  const gaps = [], late = [], links = [];
  let bytes = 0, frames = 0, measuring = false;
  function player(hello) {
    return new Promise((done, fail) => {
      const ws = new WebSocket(at, { origin }), me = { ws, epoch: 0, seq: 0, last: 0, tick: 0, role: null };
      ws.on('error', fail); ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', version: VERSION, ...hello })));
      ws.on('message', data => {
        const m = JSON.parse(data);
        if (Array.isArray(m)) { const now = performance.now(); if (measuring) { bytes += data.length; frames++; if (me.last && m[2] > me.tick) gaps.push(now - me.last); } me.last = now; me.tick = m[2]; me.epoch = m[1]; return; }
        if (m.t === 'welcome') { me.role = m.role; me.code = m.code; links.push(me); done(me); }
        if (m.t === 'kick') fail(new Error('Bị mời ra: ' + m.why));
        if (m.t === 'room') { me.epoch = m.epoch; me.phase = m.phase; }
      });
    });
  }
  for (let i = 0; i < count; i += 10) await Promise.all(Array.from({ length: Math.min(10, count - i) }, async () => {
    const a = await player({ create: true }), b = await player({ code: a.code });
    for (const p of [a, b]) p.ws.send(JSON.stringify({ t: 'ready' }));
  }));
  let n = 0, due = performance.now();
  const beat = setInterval(() => {
    const now = performance.now();
    while (due < now) { due += 1000 / 60; n++; for (const p of links) if (p.ws.readyState === 1) p.ws.send(JSON.stringify(packInput(p.epoch, ++p.seq, { view: p.tick, left: false, right: p.role === 'P2' && n % 180 < 70, presses: n > 60 && p.role === 'P2' ? 1 : Math.floor(n / 60), angle: 20 * Math.sin(n / 90), pulls: 0, weakPulls: 0, calls: 0, callKind: 1, callX: 0, callY: 0 }))); }
    late.push(performance.now() - now);
  }, 5);
  await new Promise(r => setTimeout(r, 4500));
  measuring = true; child.send('mark');
  await new Promise(r => setTimeout(r, seconds * 1000));
  child.send('stop'); const r = await next(); clearInterval(beat);
  gaps.sort((a, b) => a - b);
  const q = f => gaps[Math.floor(f * (gaps.length - 1))]?.toFixed(1);
  console.log(JSON.stringify({ rooms: r.rooms, live: r.live, serverCpu: +(100 * r.load).toFixed(0) + '% một nhân', rssMB: +r.rss.toFixed(0), gapMs: { p50: q(.5), p95: q(.95), p99: q(.99) }, bytesPerFrame: Math.round(bytes / frames), kbpsPerPlayer: +(bytes / links.length / seconds * 8 / 1000).toFixed(0) }));
  for (const p of links) p.ws.terminate();
}

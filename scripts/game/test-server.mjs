/** Máy chủ thật trước người dùng thật: gói bẩn, vào ra liên tục, người thứ ba, đường dẫn lạ. */
import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { VERSION } from '../../src/net/protocol.mjs';
import { start } from '../../src/server/index.mjs';

const wait = ms => new Promise(r => setTimeout(r, ms));
async function server(t, options) {
  const s = await start({ port: 0, quiet: true, makeLimit: Infinity, ...options }); t.after(() => s.close());
  const origin = `http://127.0.0.1:${s.port}`;
  const open = hello => new Promise((done, fail) => {
    const ws = new WebSocket(`ws://127.0.0.1:${s.port}/ws`, { origin }), seen = [], me = { ws, seen, closed: false };
    ws.on('error', fail); ws.on('close', () => { me.closed = true; });
    ws.on('open', () => { if (hello) ws.send(JSON.stringify({ t: 'hello', version: VERSION, ...hello })); else done(me); });
    ws.on('message', d => { const m = JSON.parse(d); seen.push(m); if (m.t === 'welcome') { Object.assign(me, m); done(me); } if (m.t === 'kick' || m.t === 'taken') done(me); });
  });
  return { ...s, origin, open };
}

test('gói bẩn không làm hỏng phòng của người khác', async t => {
  const s = await server(t), a = await s.open({ create: true }), b = await s.open({ code: a.code });
  const dirty = ['', '{', 'null', '[]', '[1]', '7', '"x"', '{"t":"level","id":1e99}', '{"t":"level","id":"2"}', '{"t":"ready","on":{}}', '{"t":"vote","kind":"__proto__"}', '{"t":"constructor"}', '[null,null,null]', JSON.stringify(Array(40).fill(1e308)), JSON.stringify(Array(12).fill('NaN'))];
  for (const text of dirty) { const c = await s.open({ create: true }); c.ws.send(text); }
  const mute = await s.open(null); for (const text of dirty) if (mute.ws.readyState === 1) mute.ws.send(text);
  await wait(200);
  for (const p of [a, b]) p.ws.send(JSON.stringify({ t: 'ready' }));
  await wait(3600);
  assert.equal(s.rooms.get(a.code).room.phase, 'run');
  assert.ok(a.seen.some(Array.isArray) && b.seen.some(Array.isArray));
});

test('vào ra năm mươi lần không để lại phòng hay ghế kẹt', async t => {
  const s = await server(t), a = await s.open({ create: true }); let token;
  for (let i = 0; i < 50; i++) { const b = await s.open({ code: a.code, ...(token && { token }) }); assert.equal(b.role, 'P2', 'lần ' + i); token = b.token; b.ws.close(); await wait(5); }
  assert.equal(s.rooms.size, 1);
});

test('người thứ ba không chiếm được ghế, mã sai bị từ chối', async t => {
  const s = await server(t), a = await s.open({ create: true }); await s.open({ code: a.code });
  const c = await s.open({ code: a.code }), d = await s.open({ code: 'AAAAAA' });
  assert.equal(c.role, undefined); assert.equal(d.role, undefined);
});

test('chỉ phục vụ tệp trong danh sách, từ chối nguồn lạ', async t => {
  const s = await server(t);
  for (const path of ['/package.json', '/../package.json', '/%2e%2e/package.json', '/web/..%2f..%2fpackage.json', '/src/server/index.mjs', '/.git/config']) assert.notEqual((await fetch(s.origin + path)).status, 200, path);
  assert.equal((await fetch(s.origin + '/')).status, 200);
  await assert.rejects(new Promise((done, fail) => { const ws = new WebSocket(`ws://127.0.0.1:${s.port}/ws`, { origin: 'https://evil.example' }); ws.on('open', done); ws.on('error', fail); }));
});

test('giới hạn tạo phòng theo địa chỉ', async t => {
  const s = await server(t, { makeLimit: 2 }); await s.open({ create: true }); await s.open({ create: true });
  assert.equal((await s.open({ create: true })).role, undefined);
});

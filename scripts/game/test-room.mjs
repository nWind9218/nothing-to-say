// Phòng và máy chủ: chạy qua WebSocket thật, hai bên gửi đúng gói của người chơi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createRoom, TIMES } from '../../src/server/room.mjs';
import { start } from '../../src/server/index.mjs';
import { NEUTRAL, openInput, openState, packInput, VERSION } from '../../src/net/protocol.mjs';

const DT = 1 / 60;
function place(run, s, n = 0) {
  const spot = run.river.place(s, n);
  Object.assign(run.hull.state, { ...spot, s, n, yaw: spot.a, vx: 0, vy: 0, omega: 0 });
  run.hull.settle();
}

function table(options) {
  const inbox = { P1: [], P2: [] };
  const room = createRoom({ random: (() => { let i = 1; return () => (i = i * 48271 % 2147483647) / 2147483647; })(), send: (role, msg) => inbox[role].push(JSON.parse(JSON.stringify(msg))), ...options });
  const seq = { P1: 0, P2: 0 }, hands = { P1: { ...NEUTRAL }, P2: { ...NEUTRAL } };
  const go = (seconds, active = ['P1', 'P2'], each) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      each?.(i);
      for (const role of active) room.receive(role, packInput(room.epoch, ++seq[role], hands[role]));
      room.advance(DT);
    }
  };
  const last = role => inbox[role].findLast(m => m.t === 'room');
  const both = () => { room.join('P1'); room.join('P2'); room.receive('P1', { t: 'level', id: 0 }); room.receive('P1', { t: 'ready' }); room.receive('P2', { t: 'ready' }); };
  return { room, inbox, hands, go, last, both };
}

test('Màn 3 · hai ghế thấy đúng lực, cú hụt và nhả ngay khi đạt nấc', () => {
  const t = table(), {room, hands, inbox} = t;
  room.join('P1'); room.join('P2');
  room.receive('P1', {t:'level',id:3});
  room.receive('P1', {t:'ready'}); room.receive('P2', {t:'ready'});
  room.advance(TIMES.count);
  const engine = role => openState(inbox[role].findLast(m => m[0] === 's'),room.run.river).trio.P2;
  Object.assign(hands.P2, {right:true,pullPower:.53});
  t.go(.2);
  assert.equal(engine('P1').pullPower,.53);
  Object.assign(hands.P2, {pulls:1,pullPeak:.79});
  t.go(.1);
  for (const role of ['P1','P2']) {
    assert.equal(engine(role).pulls,0);
    assert.equal(engine(role).clip,'P2.weakPull');
  }
  t.go(.35);
  Object.assign(hands.P2, {right:false,pulls:2,pullPeak:.8,pullPower:.8});
  t.go(.1);
  for (const role of ['P1','P2']) {
    assert.equal(engine(role).pulls,1);
    assert.equal(engine(role).clip,'P2.pull');
    assert.equal(engine(role).pullPower,.8);
  }
  t.go(.4);
  assert.equal(engine('P1').pulls,1);
  assert.equal(engine('P1').pullPower,0);
});

test('Hai người sẵn sàng thì đếm 3 giây rồi chạy', () => {
  const t = table(); t.room.join('P1');
  assert.equal(t.last('P1').level, 0, 'Phòng mới chọn Bến tập');
  t.room.receive('P1', { t: 'ready' });
  assert.equal(t.room.phase, 'lobby', 'Một người thì chưa chạy');
  t.both();
  assert.equal(t.room.phase, 'count');
  t.go(TIMES.count - .1); assert.equal(t.room.phase, 'count');
  t.go(.2); assert.equal(t.room.phase, 'run');
  assert.ok(t.inbox.P1.some(m => m[0] === 's') && t.inbox.P2.some(m => m[0] === 's'));
});

test('Gói trạng thái mở ra khớp mô phỏng', () => {
  const t = table(); t.both(); t.go(3.1);
  Object.assign(t.hands.P2, { right: true, presses: 1 });
  t.go(4);
  const got = openState(t.inbox.P1.findLast(m => m[0] === 's'), t.room.run.river), real = t.room.run.state;
  assert.ok(real.speed > 1, 'Xuồng phải chạy');
  assert.ok(Math.abs(got.x - real.x) < .2 && got.trio.P2.clip === real.trio.P2.clip && got.trio.NPC.state === real.trio.NPC.state);
  const size = JSON.stringify(t.inbox.P1.findLast(m => m[0] === 's')).length;
  assert.ok(size < 700, 'Gói trạng thái ' + size + ' byte');
});

test('Cú bấm giữa hai gói bị mất vẫn được tính đúng một lần', () => {
  const t = table(); t.both(); t.go(3.1);
  const depth = () => t.room.run.state.trio.P2.depth;
  t.hands.P2.presses = 1; t.go(.5); assert.equal(depth(), 1);
  t.go(.5); assert.equal(depth(), 1, 'Không lặp lại cú bấm');
  t.hands.P2.presses = 2; t.go(.5); assert.equal(depth(), 0);
});

test('Tạm dừng: đứng hình, trừ lượt khi quá 3 giây, epoch mới, thả ga cũ', () => {
  const t = table(); t.both(); t.go(3.1);
  Object.assign(t.hands.P2, { right: true, presses: 1 }); t.go(1);
  t.room.receive('P1', { t: 'pause', reason: 'esc' });
  const { tick } = t.room.run.state, { epoch } = t.room;
  t.go(4); assert.equal(t.room.run.state.tick, tick);
  t.hands.P2.right = false;
  t.room.receive('P1', { t: 'resume' });
  assert.equal(t.room.epoch, epoch + 1); assert.equal(t.room.phase, 'count');
  assert.equal(t.room.seats.P1.pauses, 2); assert.equal(t.room.seats.P2.pauses, 3);
  const gas = t.room.run.state.trio.P2.throttle;
  t.go(3.2); assert.ok(t.room.run.state.trio.P2.throttle <= gas);
  // Dừng ngắn được miễn.
  t.room.receive('P2', { t: 'pause', reason: 'esc' }); t.go(1); t.room.receive('P2', { t: 'resume' });
  assert.equal(t.room.seats.P2.pauses, 3);
});

test('Tạm dừng quá 30 giây thì chạy tiếp, người vắng thả tay', () => {
  const t = table(); t.both(); t.go(3.1);
  t.room.receive('P2', { t: 'pause', reason: 'hidden' });
  t.go(TIMES.pause + .1, ['P1']); assert.equal(t.room.phase, 'count');
  t.go(5, ['P1']); assert.equal(t.room.phase, 'run', 'Vai vắng không bị coi là mất mạng');
  t.room.receive('P2', { t: 'resume' }); assert.equal(t.room.seats.P2.away, false);
});

test('Mất mạng: chờ, vào lại thì chạy tiếp; quá 30 giây thì giữ ở trạm', () => {
  const t = table(); t.both(); t.go(3.1);
  t.go(1.2, ['P1']); assert.equal(t.room.phase, 'pause'); assert.equal(t.last('P1').pause.reason, 'net');
  t.room.leave('P2'); t.go(5, ['P1']); t.room.join('P2'); t.room.receive('P2', { t: 'resume' });
  assert.equal(t.room.phase, 'count'); t.go(3.1); assert.equal(t.room.phase, 'run');
  t.room.leave('P2'); t.go(TIMES.net + .1, ['P1']); assert.equal(t.room.phase, 'held');
  t.room.join('P2'); assert.equal(t.room.phase, 'count', 'Đủ hai người thì chơi tiếp từ trạm');
});

test('Bến tập · giữ mã lượt khi dừng, đổi mã khi chơi lại và khi chuyển màn', () => {
  const t = table(), { room } = t;
  t.both();
  const first = t.last('P1').run;
  room.advance(TIMES.count);
  room.receive('P2', { t: 'pause' });
  room.receive('P2', { t: 'resume' });
  assert.equal(t.last('P1').run.id, first.id);
  for (const level of [0, 1]) {
    const prev = t.last('P1').run;
    place(room.run, 315);
    room.advance(TIMES.count);
    t.go(2.1);
    assert.equal(room.phase, 'result');
    for (const role of ['P1', 'P2']) {
      room.receive(role, { t: 'level', id: level });
      room.receive(role, { t: 'ready', role, level });
    }
    const next = t.last('P1').run;
    assert.equal(room.phase, 'count');
    assert.notEqual(next.id, prev.id);
    assert.equal(next.level, level);
    assert.deepEqual(next, t.last('P2').run);
    assert.equal(next.start, null);
  }
});

test('Mất mạng lúc phát lại · giữ mốc, tính thua một lần và dùng đúng seed đã báo', () => {
  // Cả hai lượt đều rút trúng hạt cuối, lượt sau phải tìm hạt mới trong khoảng hợp lệ.
  const t = table({ random: () => .999999999 }), { room } = t;
  room.join('P1'); room.join('P2');
  room.receive('P1', { t: 'level', id: 3 });
  room.receive('P1', { t: 'ready' }); room.receive('P2', { t: 'ready' });
  const { run } = room;
  const rest = run.level.sections.find(z => z.kind === 'rest');
  const whirl = run.river.whirls.find(w => w.s > rest.end);
  place(run, rest.start + 15);
  room.advance(TIMES.count);
  t.go(2.1);
  const saved = structuredClone(run.state.checkpoint);
  place(run, whirl.s, whirl.n);
  t.go(.1);
  assert.equal(room.phase, 'run', 'Còn thời gian thoát lõi bậc III');
  t.go(whirl.grace);
  assert.equal(room.phase, 'fail');
  const { next } = t.last('P1');
  assert.equal(run.seed, 99_999_998);
  assert.equal(next.seed, 100_000);
  assert.deepEqual(next.start, { ...saved, fails: 1 });
  room.leave('P2');
  room.advance(TIMES.freeze + TIMES.replay + TIMES.card);
  assert.equal(room.phase, 'held');
  assert.deepEqual(run.state.checkpoint, saved);
  room.join('P2');
  assert.equal(room.phase, 'count');
  assert.equal(room.run.state.s, rest.start + 15);
  assert.equal(room.run.state.fails, 1);
  for (const role of ['P1', 'P2']) {
    assert.equal(t.last(role).run.seed, next.seed);
    assert.deepEqual(t.last(role).run.start, next.start);
  }
});

test('Thua: phát lại rồi tự hồi sinh với seed mới; cả hai bỏ qua thì nhanh hơn', () => {
  const t = table(); t.both(); t.go(3.1);
  t.room.receive('P1', { t: 'pause' }); t.room.receive('P1', { t: 'vote', kind: 'lobby' }); t.room.receive('P2', { t: 'vote', kind: 'lobby' });
  assert.equal(t.room.phase, 'lobby');
  t.room.receive('P1', { t: 'level', id: 1 }); t.room.receive('P1', { t: 'ready' }); t.room.receive('P2', { t: 'ready' }); t.go(3.1);
  const { run } = t.room, { seed } = t.last('P1').run;
  const sink = () => { const h = t.room.run.hull.state; h.cracks = 2; Object.assign(h, t.room.run.river.place(87, 0), { s: 87, n: 0, yaw: h.river, vx: 5, vy: 0 }); };
  void run; sink();
  for (let i = 0; i < 60 * 40 && t.room.phase === 'run'; i++) { t.hands.P1.angle = 40; Object.assign(t.hands.P2, { right: true, presses: 1 }); t.go(DT); }
  assert.equal(t.room.phase, 'fail');
  assert.match(t.last('P1').fail.code, /^F\d$/);
  t.room.receive('P1', { t: 'vote', kind: 'skip' }); t.go(.5); assert.equal(t.room.phase, 'fail');
  t.room.receive('P2', { t: 'vote', kind: 'skip' }); t.go(.2); assert.equal(t.room.phase, 'count');
  assert.notEqual(t.last('P1').run.seed, seed); assert.equal(t.last('P1').run.start.fails, 1);
});

test('Đổi vai cần người kia đồng ý', () => {
  const t = table(); t.room.join('P1'); t.room.join('P2');
  let swapped = 0; t.room.swapped = () => swapped++;
  t.room.receive('P1', { t: 'swap' }); assert.equal(swapped, 0); assert.equal(t.last('P2').swap, 'P1');
  t.room.receive('P2', { t: 'swap' }); assert.equal(swapped, 1);
});

test('Một mình với Bạn Máy đi hết Bến tập', () => {
  const t = table({ bot: 'P1' });
  t.room.join('P2'); t.room.receive('P2', { t: 'level', id: 0 }); t.room.receive('P2', { t: 'ready' });
  assert.equal(t.room.phase, 'count');
  t.go(4, ['P2']); assert.equal(t.room.phase, 'run');
});

test('Gói bẩn không làm hỏng phòng', () => {
  const t = table(); t.both(); t.go(3.1);
  for (const bad of [null, 1, 'x', [], ['i'], ['i', ...Array(12).fill(null)], ['i', ...Array(12).fill('9')], { t: 'level', id: 1e9 }, { t: 'level', id: 'x' }, { t: 'vote' }, { t: '__proto__' }, { t: 'pause', reason: {} }]) t.room.receive('P1', bad);
  assert.equal(openInput(['i', 1, 2, 3, 1, 5, 9999, 0, 0, 0, 7, -1e9, 1e9]).angle, 180);
});

// ---- Qua mạng thật ----
function player(at, hello) {
  const ws = new WebSocket(at.replace('http', 'ws') + 'ws', { origin: at.slice(0, -1) }), log = [], waits = [];
  ws.on('message', data => { const m = JSON.parse(data); log.push(m); for (const w of [...waits]) if (w.test(m)) { waits.splice(waits.indexOf(w), 1); w.done(m); } });
  ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', version: VERSION, ...hello })));
  const until = (check, ms = 4000) => { const old = log.find(check); if (old) return Promise.resolve(old); return new Promise((done, fail) => { const w = { test: check, done }; waits.push(w); setTimeout(() => fail(new Error('Hết giờ chờ, tin cuối ' + JSON.stringify(log.at(-1))?.slice(0, 200))), ms).unref(); }); };
  return { ws, log, until, send: m => ws.send(JSON.stringify(m)) };
}

test('WebSocket · cả hai ghế nhận đúng mốc lúc đi qua cờ, nghỉ đủ hai giây và cập bến', async t => {
  const server = await start({ port: 0, quiet: true });
  t.after(() => server.close());
  const a = player(server.at, { create: true });
  const { code } = await a.until(m => m.t === 'welcome');
  const b = player(server.at, { code });
  await b.until(m => m.t === 'welcome');
  for (const peer of [a, b]) peer.send({ t: 'ready' });
  const { epoch } = await a.until(m => m.phase === 'count');
  const { room } = server.rooms.get(code);
  place(room.run, 185);
  room.advance(TIMES.count);
  for (let seq = 1; seq <= 240; seq++) {
    if (seq === 121) place(room.run, 315);
    for (const role of ['P1', 'P2']) room.receive(role, packInput(epoch, seq, NEUTRAL));
    room.advance(DT);
  }
  for (const peer of [a, b]) {
    await peer.until(m => m.phase === 'result');
    const events = peer.log.filter(m => m.t === 'events' && m.epoch === epoch).flatMap(m => m.list);
    const stops = events.filter(e => e.type === 'stationEnter' || e.type === 'stationRest');
    assert.deepEqual(stops, [
      { type: 'stationEnter', tick: 1, kind: 'rest', section: 2, saved: true },
      { type: 'stationRest', tick: 120, section: 2 },
      { type: 'stationEnter', tick: 121, kind: 'finish', section: 4, saved: false },
    ]);
    assert.equal(events.filter(e => e.type === 'win').length, 1);
  }
});

test('Máy chủ: tạo phòng, vào bằng link, người thứ ba bị từ chối, vào lại đúng ghế', async () => {
  const server = await start({ port: 0, quiet: true });
  try {
    const a = player(server.at, { create: true }), hi = await a.until(m => m.t === 'welcome');
    const b = player(server.at, { code: hi.code }), hey = await b.until(m => m.t === 'welcome');
    assert.notEqual(hi.role, hey.role);
    assert.equal((await player(server.at, { code: hi.code }).until(m => m.t === 'kick')).why, 'full');
    assert.equal((await player(server.at, { code: 'A'.repeat(38) }).until(m => m.t === 'kick')).why, 'link');
    assert.equal((await player(server.at, { code: hi.code, version: 0 }).until(m => m.t === 'kick')).why, 'version');
    await player(server.at, { code: hi.code, token: hey.token }).until(m => m.t === 'taken');
    b.ws.close(); await a.until(m => m.t === 'room' && !m.seats[hey.role].here && m.seats[hi.role].here && a.log.some(x => x.t === 'room' && x.seats[hey.role].here));
    const back = await player(server.at, { code: hi.code, token: hey.token }).until(m => m.t === 'welcome');
    assert.equal(back.role, hey.role);
  } finally { await server.close(); }
});

test('Máy chủ: chỉ mở tệp được phép, chặn nguồn lạ', async () => {
  const server = await start({ port: 0, quiet: true });
  try {
    const code = async p => (await fetch(server.at + p)).status;
    assert.equal(await code('src/server/index.mjs'), 404);
    assert.equal(await code('package.json'), 404);
    assert.equal(await code('web/..%2fpackage.json'), 404);
    assert.equal(await code('src/game/run.mjs'), 200);
    const ws = new WebSocket(server.at.replace('http', 'ws') + 'ws', { origin: 'https://evil.example' });
    await new Promise(done => { ws.on('error', done); ws.on('open', () => done(assert.fail('Nguồn lạ vào được'))); });
  } finally { await server.close(); }
});

test('Nối lại: gói tới sớm khi đang dừng không khoá số thứ tự', () => {
  const t = table(); t.both(); t.go(TIMES.count + 1);
  t.room.leave('P2'); t.room.join('P2');
  t.room.receive('P2', packInput(t.room.epoch, 9000, NEUTRAL));
  t.room.receive('P2', { t: 'resume' }); t.room.receive('P1', { t: 'resume' });
  assert.equal(t.room.phase, 'count'); t.go(TIMES.count + 3);
  assert.equal(t.room.phase, 'run', 'Sau khi nối lại phải chạy liền mạch');
});

test('Người vừa rời thì lời xác nhận cũ không tính, phòng không đếm khi ghế trống', () => {
  const t = table(); t.both(); t.go(TIMES.count + 1);
  t.room.leave('P1'); t.room.leave('P2');
  t.room.join('P1'); t.room.receive('P1', { t: 'resume' }); t.room.leave('P1');
  t.room.join('P2'); t.room.receive('P2', { t: 'resume' });
  assert.equal(t.room.phase, 'pause');
});

test('Mỗi người chỉ giữ một lựa chọn, một mình thì về bến được', () => {
  const t = table(); t.both(); t.go(TIMES.count + 1);
  t.room.receive('P1', { t: 'pause' });
  t.room.receive('P1', { t: 'vote', kind: 'station' }); t.room.receive('P1', { t: 'vote', kind: 'level' });
  assert.deepEqual(t.last('P2').votes, { station: [], level: ['P1'] });
  t.room.receive('P2', { t: 'vote', kind: 'station' }); assert.equal(t.room.phase, 'pause');
  t.room.leave('P2'); t.room.receive('P1', { t: 'vote', kind: 'level' }); assert.equal(t.room.phase, 'pause', 'Thiếu người thì không chơi lại');
  t.room.receive('P1', { t: 'vote', kind: 'lobby' }); assert.equal(t.room.phase, 'lobby');
});

test('Lệnh sai kiểu bị bỏ qua, sẵn sàng cho màn cũ không tính', () => {
  const t = table(); t.room.join('P1'); t.room.join('P2');
  t.room.receive('P1', { t: 'ready', on: 'false' }); assert.equal(t.last('P1').seats.P1.ready, false);
  t.room.receive('P1', { t: 'level', id: 2 }); t.room.receive('P2', { t: 'ready', level: 1 }); assert.equal(t.last('P1').seats.P2.ready, false);
  t.room.receive('P2', { t: 'ready', level: 2 }); assert.equal(t.last('P1').seats.P2.ready, true);
});

test('Ghế vắng không tích lệnh, một lần bấm Chơi tiếp là về', () => {
  const t = table(); t.both(); t.go(TIMES.count + 1);
  t.room.receive('P2', { t: 'pause' }); t.go(TIMES.pause + TIMES.count + 1, ['P1']); assert.equal(t.room.phase, 'run'); assert.equal(t.room.seats.P2.away, true);
  t.go(3); assert.equal(t.room.seats.P2.queue.length, 0, 'Vắng mà vẫn gửi thì bỏ');
  t.room.leave('P2'); t.room.join('P2'); t.room.receive('P2', { t: 'resume' });
  assert.equal(t.room.phase, 'count'); assert.equal(t.room.seats.P2.away, false);
  t.go(TIMES.count + 2); assert.equal(t.room.phase, 'run'); assert.ok(t.room.seats.P2.queue.length < 3);
});

test('Ghế vắng đã nối lại sau khi giữ ở trạm nhận lệnh ngay từ lượt mới', () => {
  const t = table(), { room } = t;
  t.both();
  room.advance(TIMES.count);
  room.receive('P2', { t: 'pause' });
  room.advance(TIMES.pause);
  assert.equal(room.seats.P2.away, true);
  room.leave('P2');
  room.advance(TIMES.net);
  assert.equal(room.phase, 'held');
  room.join('P2');
  assert.equal(t.last('P1').seats.P2.away, false);
  t.go(TIMES.count + .1);
  t.hands.P2.presses++;
  t.go(.5);
  assert.equal(room.run.state.trio.P2.depth, 1);
});

test('Lựa chọn sau huỷ lựa chọn trước, kể cả Chơi tiếp và rời phòng', () => {
  const t = table(); t.both(); t.go(TIMES.count + 1);
  t.room.receive('P1', { t: 'pause' }); t.room.receive('P2', { t: 'pause' });
  t.room.receive('P1', { t: 'vote', kind: 'station' }); t.room.receive('P1', { t: 'resume' }); t.room.receive('P2', { t: 'vote', kind: 'station' });
  assert.equal(t.room.phase, 'pause', 'P1 đã chọn chơi tiếp');
  t.room.receive('P1', { t: 'vote', kind: 'level' }); t.room.leave('P1'); t.room.join('P1'); t.room.receive('P2', { t: 'vote', kind: 'level' });
  assert.equal(t.room.phase, 'pause', 'Rời phòng thì phiếu mất');
});

test('Sẵn sàng theo vai cũ không tính sau khi đổi chỗ', () => {
  const t = table(); t.room.join('P1'); t.room.join('P2');
  t.room.receive('P1', { t: 'swap' }); t.room.receive('P2', { t: 'swap' });
  t.room.receive('P2', { t: 'ready', role: 'P1' }); assert.equal(t.last('P1').seats.P2.ready, false);
  t.room.receive('P2', { t: 'ready', role: 'P2' }); assert.equal(t.last('P1').seats.P2.ready, true);
});

test('Phòng báo trước seed của lượt kế và dùng đúng seed đó', () => {
  const t = table(); t.room.join('P1'); t.room.join('P2');
  t.room.receive('P1', { t: 'level', id: 2 }); const { next } = t.last('P1'); assert.equal(next.level, 2);
  t.room.receive('P1', { t: 'ready' }); t.room.receive('P2', { t: 'ready' });
  assert.equal(t.last('P1').run.seed, next.seed); assert.equal(t.last('P1').next, null);
});

// node --test scripts/game/test-signals.mjs
// Đọc khung hình đã đi qua JSON, giống đường nhận của trình duyệt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../src/game/run.mjs';
import { training } from '../../src/game/training.mjs';
import { createRiver } from '../../src/game/river.mjs';
import { createSignals, practiceCue } from '../../src/game/signals.mjs';
import { failCard } from '../../src/game/text.mjs';
import { createRoom, TIMES } from '../../src/server/room.mjs';
import { NEUTRAL, TICK, openState, packInput, packState } from '../../src/net/protocol.mjs';
import { createHud } from '../../web/hud.mjs';
import { createInput } from '../../web/input.mjs';

const maps = globalThis.MAP_DATA.buildCampaign(100001).levels;
const decode = (packet, river) => openState(JSON.parse(JSON.stringify(packet)), river);
const decimal = n => String(n).replace('.', ',');

// Chỉ đặt xuồng ở đầu tình huống. Mỗi chuyển pha và kết quả do run.step quyết định.
function place(run, s, n = 0, speed = 0) {
  const { x, y, a } = run.river.place(s, n);
  Object.assign(run.hull.state, { s, n, x, y, river: a, yaw: a, speed, omega: 0,
    vx: speed * Math.cos(a), vy: speed * Math.sin(a) });
  run.hull.settle();
}

function readFrame(run, clientRiver = run.river) {
  const real = run.state;
  const v = decode(packState(7, real, run.river), clientRiver);
  assert.equal(v.epoch, 7);
  assert.equal(v.tick, real.tick);
  assert.equal(v.brake, real.brake);
  assert.ok(Math.abs(v.helm - real.helm) <= .050001);
  assert.deepEqual(v.rhythm, real.rhythm);
  for (const key of ['id', 'index', 'tier', 'phase', 'inside', 'spin', 'limit', 'grace', 's']) {
    assert.equal(v.vortex[key], real.vortex[key], key);
  }
  for (const key of ['trap', 'core', 'boost']) {
    assert.ok(Math.abs(v.vortex[key] - real.vortex[key]) <= (key === 'trap' ? .005001 : .000501));
  }
  return v;
}

// Đọc chữ, đồng hồ và trạng thái ẩn của HUD thật. Không giả lập bố cục CSS.
function board(level, role, trial = null) {
  const elements = new Map();
  function get(id) {
    if (!elements.has(id)) elements.set(id, {
      id, style: {}, dataset: {}, classList: { toggle() {} }, replaceChildren() {},
      get firstElementChild() { return get(id + ' first'); },
      get lastElementChild() { return get(id + ' last'); },
      querySelector: selector => get(id + ' ' + selector),
    });
    return elements.get(id);
  }
  const saved = globalThis.document;
  try {
    globalThis.document = { getElementById: get, querySelector: get, querySelectorAll: () => [] };
    const hud = createHud({ store: new Map() });
    hud.begin(level, role, 0, false, trial);
    return v => { hud.draw(v, 2 * TICK, {}); return get; };
  } finally {
    if (saved === undefined) delete globalThis.document;
    else globalThis.document = saved;
  }
}

test('Màn 3 · máy đang tắt, chỉ người cầm máy được nhắc giữ phải và giật dây', () => {
  const run = createRun({ level: maps[2] });
  run.step();
  const v = readFrame(run);
  const bow = board(run.level, 'P1')(v), stern = board(run.level, 'P2')(v);
  assert.match(bow('alert').textContent, /chờ Điều tốc/i);
  assert.doesNotMatch(bow('motorname').textContent, /giữ phải/i);
  assert.match(stern('alert').textContent, /giữ chuột phải.*0\/4/i);
  assert.equal(stern('coach').innerHTML, '');
});

for (const s of [154, 282]) {
  test('Bến tập · giữ đà tới cờ, hạ lại nếu đã hãm sớm ở ' + s + ' m', () => {
    const run = createRun({ level: training() });
    place(run, s, 0, 2.4);
    for (let i = 0; i < 16; i++) run.step({ P2: { left: i === 0 } });
    const going = readFrame(run);
    assert.match(practiceCue(going, 'P1'), /giữ thẳng.*gọi bạn/i);
    assert.match(practiceCue(going, 'P2'), /giữ đà.*vào vùng cờ/i);
    for (let i = 0; i < 16; i++) run.step({ P2: { left: i === 0 } });
    const stopped = readFrame(run);
    assert.equal(stopped.brake, true);
    assert.match(practiceCue(stopped, 'P2'), /hạ chân vịt/i);
  });
}

for (const s of [172, 302]) {
  test('Trong vùng cờ · mũi gọi hãm, đuôi nhấc một lần rồi chờ ở ' + s + ' m', () => {
    const run = createRun({ level: training() });
    const bow = board(run.level, 'P1'), stern = board(run.level, 'P2');
    place(run, s, 0, 2.4);
    for (let i = 0; i < 16; i++) run.step({ P2: { left: i === 0 } });
    const going = readFrame(run);
    assert.match(bow(going)('mooring first').textContent, /gọi bạn hãm/i);
    assert.match(stern(going)('mooring first').textContent, /nhả ga.*nhấc chân vịt/i);
    for (let i = 0; i < 16; i++) run.step({ P2: { left: i === 0 } });
    const braking = readFrame(run);
    assert.ok(braking.brake && braking.speed > 1);
    assert.match(bow(braking)('motorname').textContent, /đuôi.*hãm/i);
    assert.match(stern(braking)('mooring first').textContent, /chờ.*1 m\/s/i);
  });
}

test('Cả 18 xoáy · hai ghế thấy cùng cấp, hướng tránh và nguy cơ lõi còn đúng lúc kẹt', () => {
  let count = 0;
  for (const level of maps) {
    const client = createRiver(structuredClone(level));
    const bow = createSignals(level, 'P1'), stern = createSignals(level, 'P2');
    for (const w of client.whirls) {
      const run = createRun({ level });
      place(run, w.s - 30);
      run.step();
      const v = readFrame(run, client);
      assert.equal(v.vortex.phase, 'warning');
      const a = bow(v), b = stern(v);
      assert.equal(a.tone, w.tier);
      assert.equal(a.badge, ['', 'I', 'II', 'III', 'IV'][w.tier]);
      assert.equal(a.title, b.title);
      assert.equal(a.status, b.status);
      assert.notEqual(a.action, b.action);
      if (w.tier === 1) {
        assert.match(a.detail, /xuyên/i);
        assert.match(b.action, /hạ chân vịt/i);
      } else {
        assert.ok(a.action.includes(w.n > 0 ? 'phải' : 'trái'));
        place(run, w.s, w.n - 3 * Math.sign(w.n));
        run.step();
        const trapped = readFrame(run, client);
        assert.equal(trapped.vortex.phase, 'trap');
        assert.match(bow(trapped).action, /quạt/i);
        assert.match(stern(trapped).action, level.id === 3 ? /cứu máy/i : /hạ chân vịt/i);
        if (w.tier === 3) assert.ok(stern(trapped).detail.includes('Lõi ' + decimal(w.grace) + ' s'));
        if (w.tier === 4) assert.match(bow(trapped).detail, /chạm lõi.*thua/i);
      }
      count++;
    }
  }
  assert.equal(count, 18);
});

test('Chill · xung tăng tốc còn hiệu lực qua gói mạng, có lời nhắc ra cua cho từng vai', () => {
  const run = createRun({ level: maps[0] }), [w] = run.river.whirls;
  place(run, w.s - 3, 0, 2.4);
  run.step({ P2: { left: true, right: true } });
  const v = readFrame(run);
  assert.equal(v.vortex.phase, 'boost');
  assert.equal(v.vortex.boost, .9);
  assert.match(createSignals(run.level, 'P1')(v).action, /đón cua/i);
  assert.match(createSignals(run.level, 'P2')(v).action, /tốc độ/i);
});

test('Màn 2 · trong lõi ghềnh 94 m không nhắc lấy đà cho ghềnh kế tiếp · 20261223', () => {
  const run = createRun({ level: 2, seed: 20261223 });
  const bow = createSignals(run.level, 'P1'), stern = createSignals(run.level, 'P2');
  place(run, 94);
  run.step();
  const v = readFrame(run);
  assert.equal(v.s, 94);
  assert.equal(bow(v).status, 'Đang vượt');
  assert.match(bow(v).action, /giữ mũi thẳng/i);
  assert.equal(stern(v).title, 'Ghềnh ngược');
  assert.match(stern(v).action, /hạ chân vịt.*tăng ga/i);
  for (let i = 0; i < 16; i++) run.step({ P2: { left: i === 0, right: true } });
  const dipped = readFrame(run);
  assert.equal(stern(dipped).status, 'Đang vượt');
  assert.equal(stern(dipped).action, 'Tăng ga');
});

test('Màn 2 · chưa qua hàng đá thứ hai thì vẫn hiện chỉ dẫn của cửa đang đi', () => {
  const run = createRun({ level: 2, seed: 20261223 });
  const [gate] = run.river.gates;
  place(run, (gate.s + gate.end) / 2);
  run.step();
  const v = readFrame(run);
  const a = createSignals(run.level, 'P1')(v), b = createSignals(run.level, 'P2')(v);
  assert.equal(a.status, 'Hàng hai');
  assert.equal(b.status, a.status);
  assert.match(a.action, /khe/i);
  assert.match(b.action, /giữ ga/i);
});

test('Phao nhịp · khi máy nhấc hoặc tắt, không nhắc người cầm máy tăng ga', () => {
  const run = createRun({ level: maps[0] });
  const stern = createSignals(run.level, 'P2');
  place(run, 170);
  run.step();
  assert.match(stern(readFrame(run)).action, /hạ chân vịt/i);
  for (let i = 0; i < 480; i++) {
    run.step({ P2: { right: true } });
    if (run.events.some(e => e.type === 'stall')) break;
  }
  run.step(); // Thả nút giật dây sau khi chết máy.
  const v = readFrame(run);
  assert.equal(v.trio.P2.state, 'dead');
  assert.equal(stern(v), null);
  assert.match(board(run.level, 'P2')(v)('alert').textContent, /giật mạnh/i);
});

for (const [level, index, code, duration] of [[1, 1, 'F3', 11], [4, 1, 'F7', .85], [5, 3, 'F7', 0]]) {
  test(code + ' · đồng hồ và thẻ thua dùng đúng hạn của chặng ' + duration + ' s', () => {
    const run = createRun({ level: maps[level - 1] }), w = run.river.whirls[index];
    const paint = board(run.level, 'P1');
    place(run, w.s, w.n);
    const steps = Math.max(1, Math.round(duration / TICK));
    for (let i = 1; i <= steps; i++) {
      const b = run.step();
      assert.equal(b.result, i === steps ? code : null);
      if (i === steps - 1) {
        const hud = paint(readFrame(run));
        assert.equal(hud('cue').hidden, false);
        assert.equal(hud('#whirl b').textContent, '0,02');
        assert.match(hud('cue last').textContent, /0,02 s/);
      }
    }
    const card = failCard(JSON.parse(JSON.stringify(run.state.record)));
    assert.equal(card.code, code);
    assert.match(card.what, code === 'F3' ? /kẹt.*xoáy/i : /lõi xoáy/i);
    if (duration) assert.ok(card.what.includes(decimal(duration) + ' giây'));
    else assert.doesNotMatch(card.what, /giây/);
    assert.match(card.both, /chèo.*ga/i);
  });
}

test('Chill và ghềnh · P2 đã hạ chân vịt thì không bị nhắc bấm hạ lần nữa', () => {
  const level = globalThis.MAP_DATA.buildCampaign(777123).levels[0];
  const stern = createSignals(level, 'P2');
  for (const kind of ['rapid', 'vortex']) {
    const run = createRun({ level });
    const obj = level.features.find(f => f.type === kind);
    place(run, obj.s - 9, 0, 2.4);
    run.step();
    assert.match(stern(readFrame(run)).action, /hạ chân vịt/i);
    for (let i = 0; i < 16; i++) run.step({ P2: { left: i === 0 } });
    const v = readFrame(run);
    assert.equal(v.trio.P2.depth, 1);
    assert.match(stern(v).action, /ga/i);
    assert.doesNotMatch(stern(v).action, /hạ chân vịt/i);
  }
});

// Người chơi P2 chỉ đọc gói 30 Hz và gửi đầu vào 60 Hz. Bạn Máy ở ghế P1.
function solo(level, seed = 100001) {
  let frame, presses = 0;
  const room = createRoom({ bot: 'P1', random: () => (seed - 100000 + .5) / 99899999,
    send(role, m) { if (m[0] === 's') frame = decode(m, room.run.river); } });
  room.join('P2');
  room.receive('P2', { t: 'level', id: level });
  room.receive('P2', { t: 'ready' });
  room.advance(TIMES.count);
  assert.equal(room.run.seed, level ? seed : 0);
  function tick(i, left, right) {
    if (left) presses++;
    const hand = { ...NEUTRAL, left, right, presses, angle: 40 };
    room.receive('P2', packInput(room.epoch, i, hand));
    room.advance(TICK);
    assert.equal(frame.aim.P2, 0);
    assert.equal(frame.trio.P2.angle, 0);
  }
  return { room, tick, get view() { return frame; } };
}

test('P2 cùng Bạn Máy · giữ 2,4 m/s, hãm tại hai lá cờ, về bến sạch', () => {
  const seat = solo(0);
  let parked = false, rested = false, steered = false;
  for (let i = 0; i < 180 / TICK && seat.room.phase === 'run'; i++) {
    const v = seat.view;
    rested ||= v.zone === 'rest' && v.moored >= 2;
    steered ||= Math.abs(v.helm) > 10;
    const stop = v.zone === 'finish' || v.zone === 'rest' && !rested;
    seat.tick(i, i === 0 || stop !== parked, !stop && v.speed < 2.4);
    parked = stop;
    assert.ok(!seat.room.run.events.some(e => e.type === 'hit'));
  }
  assert.ok(rested && steered && parked);
  assert.equal(seat.room.run.state.result, 'win');
});

for (const seed of [100001, 777123]) {
  test('P2 cùng Bạn Máy · đổi tốc giữa A và B, đúng cặp ở hai hướng phao · ' + seed, () => {
    const seat = solo(1, seed), { level } = seat.room.run;
    const bow = createSignals(level, 'P1'), stern = createSignals(level, 'P2');
    const first = seed === 100001 ? 'trái' : 'phải', seen = new Set();
    for (let i = 0; i < 100 / TICK && seat.room.phase === 'run'; i++) {
      const v = seat.view;
      if (v.rhythm.passed === 3) break;
      const a = bow(v), b = stern(v);
      if (b?.title === 'Phao nhịp 1') {
        const isA = v.rhythm.passed === 0;
        assert.equal(b.badge, isA ? 'A' : 'B');
        assert.equal(a.badge, b.badge);
        assert.equal(b.detail.includes(first), isA);
        assert.ok(a.action.startsWith(b.detail));
        assert.ok(b.action.startsWith(a.detail));
        if (!isA && !seen.has('B')) assert.match(b.action, /lên ga/i);
        seen.add(b.badge);
      }
      const target = v.rhythm.passed === 0 ? 2.4 : 3.35;
      seat.tick(i, i === 0, v.speed < target);
    }
    assert.deepEqual([...seen], ['A', 'B']);
    assert.deepEqual(seat.view.rhythm, { passed: 3, won: 3, hits: 2, pair: true });
  });
}

test('Lái thử M6 · thời gian và tiến độ chỉ tính đoạn đang thử', () => {
  const run = createRun({ level: maps[5] });
  const read = board(run.level,'P2',{start:366,end:414,limit:60});
  const get = read({...readFrame(run),s:390,tick:420,clock:7});
  assert.equal(get('clock').textContent,'0:07 / 1:00');
  assert.equal(get('boat').style.left,'50%');
  assert.equal(get('stops').innerHTML,'');
});

test('Chưa rê chuột P1 · đổi khung hình và vào lại không tự tạo góc lái', async t => {
  const globals = { innerWidth: 720, innerHeight: 860, document: new EventTarget(), addEventListener() {} };
  for (const [key, value] of Object.entries(globals)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => { if (saved) Object.defineProperty(globalThis, key, saved); else delete globalThis[key]; });
    globalThis[key] = value;
  }
  const hand = createInput({});
  const world = {
    spot: () => ({ x: innerWidth / 2, y: 300 }),
    aim: x => ({ angle: (x - innerWidth / 2) / 2 })
  };
  const read = () => hand.readAim(world, 'P1', { x: 10, y: 8, yaw: 0 });
  await hand.lock();
  assert.deepEqual(read(), { angle: 0, point: { x: 20, y: 8 } });
  assert.equal(hand.state.x, 360);
  globalThis.innerWidth = 520;
  assert.equal(read().angle, 0);
  assert.equal(hand.state.x, 260);
  hand.point(340, 300);
  assert.equal(read().angle, 40);
  hand.release();
  await hand.lock();
  assert.equal(hand.aimed, false);
  assert.equal(read().angle, 0);
});

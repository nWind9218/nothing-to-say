// Chỉ dùng tín hiệu công khai. Chân vịt cách tâm 2,6 m theo B-238.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoice } from '../../src/game/lines.mjs';
import { createRun } from '../../src/game/run.mjs';

const seed = 20261223;
const dt = 1 / 60;
const idle = { left: false, right: false, angle: 0 };

for (const level of [1, 2, 4, 5, 6]) {
  test(`B-238 · 0,5 giây cắm cát, giữ im ±1,5 giây quanh C2 · màn ${level} · seed ${seed}`, () => {
    const run = createRun({ level, seed, start: null });
    const voice = createVoice(seed);
    const lines = [];
    let contact, warning;
    for (let k = 1; k <= 540; k++) {
      // Màn 1 đi qua cua đầu, P1 chèo phải để chân vịt cắm cát.
      run.step({ P1: { ...idle, left: level === 1, angle: level === 1 ? -12 : 0 },
        P2: { ...idle, left: k === 1, right: true, pulls: 0 } });
      const line = voice.step(dt, run);
      if (line) lines.push({ tick: k, id: line.id });
      const { x, y, yaw, s, trio } = run.state;
      if (warning) {
        if (k === warning + 90) break;
        continue;
      }
      const p = run.river.project(x - 2.6 * Math.cos(yaw), y - 2.6 * Math.sin(yaw), s);
      const submerged = trio.P2.depth >= .5 && trio.P2.throttle > .3;
      if (submerged && run.river.depth(p.s, p.n) < .15) contact ??= k;
      else contact = undefined;
      if (run.events.some(e => e.type === 'sputter')) {
        assert.deepEqual(trio.P2.causes, ['C2']);
        warning = k;
        assert.equal(warning - contact, 30, `Chân vịt cắm cát ở bước ${contact}, cảnh báo ở ${warning}`);
      }
    }
    assert.ok(warning && run.state.tick >= warning + 90, 'Chưa đi hết khoảng im của C2');
    assert.ok(lines.some(l => l.tick < warning - 90), 'Thiếu câu nói trước khi đến bờ cát');
    assert.deepEqual(lines.filter(l => Math.abs(l.tick - warning) <= 90), [],
      `Có câu chen vào khoảng im của C2, bước ${warning}`);
  });
}

// Cô lập tín hiệu nói khỏi mô phỏng. Chỉ dự báo khi chân vịt sắp quét qua
// vùng nông, không giữ im cho một mình mũi xuồng hoặc khi đã nhấc máy.
test('Máy dìm và còn ga mới giữ câu chờ, hết nguy cơ thì phát lại đúng lượt', () => {
  const make = () => {
    const river = {
      project: (x, y) => ({ s: x, n: y }),
      depth: (s, n) => s >= 1.35 && s <= 3.45 && Math.abs(n) < .5 ? .1 : 1,
    };
    const state = { x: 0, y: 0, yaw: 0, omega: 0, vx: 4, vy: 0, s: 0,
      trio: { P2: { state: 'running', throttle: 1, depth: 1 } } };
    return { state, river, events: [{ type: 'dirty' }] };
  };
  const run = make(), voice = createVoice(seed);
  assert.equal(voice.step(dt, run), null);
  run.events = [];
  run.state.trio.P2.depth = 0;
  const resumed = voice.step(dt, run);
  assert.ok(resumed);
  for (const change of [r => { r.state.trio.P2.throttle = .3; },
    r => { r.state.vx = 1; }, r => { r.state.vy = 2; }, r => { delete r.river; }]) {
    const safe = make();
    change(safe);
    assert.deepEqual(createVoice(seed).step(dt, safe), resumed);
  }
});

// Tại mỗi bước cho một bộ phát mới nhận một yêu cầu thoại. Tách dự báo khỏi
// giãn cách 4 s, tránh kết quả dương giả khi đoạn va không có ai định nói.
function probe(run) {
  return createVoice(seed).step(dt, {
    state: run.state, river: run.river, events: [...run.events, { type: 'dirty' }],
  });
}

for (const cause of ['C1', 'C3']) {
  const level = cause === 'C1' ? 1 : 4;
  test(`Dự báo ${cause} giữ trống đủ 90 bước trước tiếng máy · màn ${level} · seed ${seed}`, () => {
    const start = cause === 'C1' ? null : {
      ...structuredClone(createRun({ level, seed, start: null }).state.checkpoint), section: 4, fails: 1,
    };
    const run = createRun({ level, seed, start });
    const audible = [];
    for (let k = 1; k <= 1450; k++) {
      const { s, n, yaw, omega, trio } = run.state;
      // P1 chèo giữ đường vào đá. P2 chỉ giữ ga.
      const d = run.river.at(s + 13).a - Math.atan(.18 * (n - 2.35)) - yaw - .75 * omega;
      const angle = Math.max(-60, Math.min(60, 88 * Math.atan2(Math.sin(d), Math.cos(d))));
      const P1 = cause === 'C3' ? { ...idle, left: Math.abs(angle) >= 10, angle } : { ...idle };
      const P2 = cause === 'C1' ? { ...idle, right: true, pulls: 0 }
        : { ...idle, left: k === 1, right: trio.P2.throttle < .68, pulls: 0 };
      run.step({ P1, P2 });
      if (probe(run)) audible.push(k);
      if (!run.events.some(e => e.type === 'sputter' && e.causes.includes(cause))) continue;
      assert.ok(audible.some(t => t < k - 90), 'Thoại bị tắt cả khi còn an toàn');
      assert.deepEqual(audible.filter(t => t >= k - 90), [], `Chồng tiếng máy ở bước ${k}`);
      return;
    }
    assert.fail('Không gặp ' + cause);
  });
}

test('C3 · chỉ giữ im khi sắp đâm kè từ màn 3, tránh được kè thì trả câu đang chờ', () => {
  const gate = { kind: 'gate', x: 8, y: 0, a: 0, hl: .675, hw: 2 };
  const river = { level: { id: 3 }, solids: [gate] };
  const state = { x: 0, y: 0, vx: 4, vy: 0, yaw: 0, omega: 0,
    trio: { P2: { state: 'running', throttle: .7, depth: 1 } } };
  const voice = createVoice(seed);
  assert.equal(voice.step(dt, { state, river, events: [{ type: 'dirty' }] }), null);
  river.level.id = 2;
  const safe = probe({ state, river, events: [] });
  assert.ok(safe);
  river.level.id = 3;
  state.y = 3;
  assert.deepEqual(voice.step(dt, { state, river }), safe);
});

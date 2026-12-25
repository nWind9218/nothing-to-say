import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../src/game/run.mjs';
import { propulsion } from '../../src/game/propulsion.mjs';
import { training } from '../../src/game/training.mjs';
import { measureOpening } from './probe-opening.mjs';

test('Cùng trớn, độ nhúng và góc P1, tăng ga chỉ tăng lực dọc thân', () => {
  for (const u of [-1, 0, .7, 2.5, 5]) for (const depth of [0, .2, 1]) for (const helm of [-40, 0, 40]) {
    const coast = propulsion({ state: 'running', throttle: 0, angle: 0, depth }, u, helm);
    for (const throttle of [.1, .5, 1]) for (const angle of [-180, -40, 0, 40, 180]) {
      const p = propulsion({ state: 'running', throttle, angle, depth }, u, helm);
      assert.equal(p.fy, coast.fy);
      assert.equal(p.moment, coast.moment);
      assert.ok(Math.abs(p.fx - coast.fx - 2500 * throttle ** 2 * depth * (1 - u / 12)) < 1e-9);
    }
  }
});

test('Phao khởi động · trượt cả hai yêu cầu chỉ mất đà một lần ở màn 1, Bến tập chỉ báo', () => {
  for (const level of [training(), 1]) {
    const r = createRun({ level });
    function cross() {
      const s = 41.99, p = r.river.place(s, 0);
      Object.assign(r.hull.state, p, { s, n: 0, river: p.a, yaw: p.a, vx: 5 * Math.cos(p.a), vy: 5 * Math.sin(p.a), omega: 0 });
      r.hull.settle();
      const q = r.step();
      assert.equal(q.anger, 10);
      assert.equal(q.cracks, 0);
      assert.equal(q.rhythm.passed, 0);
      return q;
    }
    const a = cross();
    assert.deepEqual(r.events.find(e => e.type === 'warmupRow'),
      { type: 'warmupRow', index: 0, onLine: false, onPace: false, slowed: level === 1 });
    const b = cross();
    assert.ok(!r.events.some(e => e.type === 'warmupRow'));
    assert.ok(Math.abs(a.speed - b.speed * (level === 1 ? .82 : 1)) < 1e-9);
  }
});

test('Màn 1 · phối hợp được ngay ở cặp đầu, giữ ga hoặc thiếu một ghế đều trượt', t => {
  for (const { seed, both, ...controls } of measureOpening()) {
    const pass = q => q.rows.length === 2 && q.rows.every(row => row.onLine && row.onPace);
    t.diagnostic(JSON.stringify({ seed, both, ...controls }));
    assert.ok(pass(both));
    assert.ok(both.notice > 0 && both.notice < both.rows[0].seconds && both.rows[0].seconds < 20);
    for (const q of Object.values(controls)) assert.equal(pass(q), false);
  }
});

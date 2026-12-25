// Tab 3 B-222, B-228, B-232 và B-236. Chỉ bố trí ban đầu trước bước 1.
// Dùng cửa gắt cố định và một sông thử có đá ở trạm để đo việc thay chèo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../src/game/run.mjs';

const seed = 20261223;
const label = 'Sông thử · cửa gắt 194 m';
const dt = 1 / 60;
const neutral = { left: false, right: false, angle: 0 };
function step(run, P1) {
  run.step({ P1: { ...neutral, ...P1 }, P2: { ...neutral, pulls: 0 } });
  return run.state;
}
function near(got, want, name) {
  assert.ok(Math.abs(got - want) < 1e-6, `${name} nhận ${got}, cần ${want}`);
}
function setup(speed, distance = 4.4, skew = 0) {
  // Giữ mặt cắt và dòng tại cửa gắt cũ để tiếp tục kiểm cùng biên va chạm.
  const level = {
    id: 1, seed, length: 330, width: 17, shallowEdge: 1.5, baseFlow: .7 * 15 / 17,
    sections: [{ kind: 'segment', start: 0, end: 330 }], bends: [], encounters: [],
    features: [{ id: 'TEST-GATE', type: 'gate', mirror: 'left-right', s: 194, end: 206,
      params: { branchStart: 174, branchEnd: 231, width: 3, rowSpacing: 12, current: 1.4, ramp: 4 } }],
  };
  const run = createRun({ level, seed, start: null });
  const gate = run.river.gates[0];
  const target = run.river.place(gate.s, 0);
  const yaw = target.a + skew;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const loc = run.river.project(target.x - distance * c, target.y - distance * s, gate.s);
  const point = run.river.place(loc.s, loc.n);
  const { heat, cracks } = run.hull.state;
  Object.assign(run.hull.state, {
    ...point, yaw, s: loc.s, n: loc.n, vx: speed * c, vy: speed * s, omega: 0, heat, cracks,
  });
  run.hull.settle();
  return run;
}

// Cùng vận tốc đầu, thêm 2 cm để lực cản tác động thêm một bước.
// Kiểm cả hai phía của ngưỡng gãy 2,5 m/s trên dòng v0.10.
const edgeSpeed = 2.605;
for (const [speed, raiseAt, held, blocked, broken, distance] of [
  [2.95, 8, 14, false, false],
  [2.95, 7, 15, true, true],
  [edgeSpeed, 1, 24, true, false, 4.42],
  [edgeSpeed, 1, 23, true, true, 4.40],
  [2.03, 1, 30, true, false],
]) {
  test(`${label} · chống ${held} bước với tốc độ đầu ${speed} m/s`, () => {
    const run = setup(speed, distance);
    for (let k = 1; k <= 45; k++) {
      const b = step(run, { right: k >= raiseAt });
      if (k === 1) assert.ok(b.shock < 1 && b.trio.NPC.state !== 'grip');
      const hit = run.events.find(e => e.type === 'hit');
      if (!hit) continue;
      assert.equal(k - raiseAt + 1, held);
      assert.equal(hit.kind, 'gate');
      assert.equal(hit.blocked, blocked);
      const effective = Math.max(0, hit.speed - (blocked ? 2 : 0));
      near(hit.effective, effective, 'Tốc độ va có hiệu lực');
      // Hàng đá phản lực tại điểm va. Khi va lệch tâm, điểm này có
      // thêm vận tốc góc; không lấy riêng vận tốc của tâm xuồng.
      const normalX = Math.cos(b.yaw), normalY = Math.sin(b.yaw);
      const vx = b.vx - (hit.at[1] - b.y) * b.omega;
      const vy = b.vy + (hit.at[0] - b.x) * b.omega;
      near(vx * normalX + vy * normalY, -.2 * hit.speed, 'Bật ngược theo tốc độ gốc');
      assert.equal(hit.broken, broken);
      assert.equal(broken, blocked && hit.speed >= 2.5);
      if (speed === edgeSpeed) assert.ok(Math.abs(hit.speed - 2.5) < .01);
      assert.equal(b.paddleBroken, broken);
      assert.equal(run.events.filter(e => e.type === 'paddleBreak').length, Number(broken));
      assert.equal(b.cracks, Number(effective >= 1.5));
      assert.equal(hit.stall, effective >= 2);
      if (effective > .8) near(b.shock, 1.2 * effective, 'Sốc sau va');
      assert.equal(b.result, blocked ? null : 'F1');
      return;
    }
    assert.fail('Chưa chạm hàng đá');
  });
}

// Hai xuồng giống nhau đến trước khi bấm. Hiệu vận tốc trong đúng một bước
// tách được lực tác động khỏi gió, nước và ma sát, kể cả khi chưa đứng yên.
function impulse(a, b, yaw, x, y, arm = 2.2) {
  const dx = (a.vx - b.vx) / dt, dy = (a.vy - b.vy) / dt;
  near(630 * (dx * Math.cos(yaw) + dy * Math.sin(yaw)), x, 'Lực dọc');
  near(990 * (-dx * Math.sin(yaw) + dy * Math.cos(yaw)), y, 'Lực ngang');
  near(2000 * (a.omega - b.omega) / dt, arm * y, 'Mô men của lực chèo');
}

for (const [distance, skew, aim, expected] of [
  [4.4, 0, 30, true],
  [4.4, Math.PI / 10, -18, true],
  [4.4, -Math.PI / 10, 18, true],
  [5.07, 0, 0, true],
  [5.10, 0, 0, false],
]) {
  test(`${label} · đẩy ${aim}° ở ${distance} m, ${expected ? 'trúng' : 'hụt'}`, () => {
    const run = setup(0, distance, skew);
    const idle = setup(0, distance, skew);
    const hold = { right: true, angle: aim };
    for (let k = 1; k <= 35; k++) {
      step(run, hold);
      step(idle, hold);
    }
    const yaw = run.state.yaw;
    const angle = yaw - run.river.at(run.river.gates[0].s).a;
    for (let i = 1; i <= 72; i++) {
      const b = step(run, { ...hold, left: i === 1 });
      const other = step(idle, hold);
      const paddle = b.trio.P1;
      if (i === 1) {
        assert.equal(paddle.clip, expected ? 'P1.push' : 'P1.miss');
        const force = expected ? 900 : 0;
        impulse(b, other, yaw, -force * Math.cos(angle), force * Math.sin(angle));
      }
      const active = paddle.strokeWindow.filter(w => w.clip === 'P1.push').reduce((total, w) => total + w.weight, 0);
      near(active, expected && i <= 24 ? 1 : 0, `Cửa sổ đẩy bước ${i}`);
      if (!expected) {
        near(b.vx, other.vx, 'Đẩy hụt · vx');
        near(b.vy, other.vy, 'Đẩy hụt · vy');
      }
      if (i >= 24) near(paddle.pushCooldown, (72 - i) * dt, `Hồi đẩy bước ${i}`);
    }
  });
}

for (const [angle, y] of [[20, 560 * 4 / 9], [-20, -560 * 4 / 9], [45, 560], [-45, -560], [155, 0]]) {
  test(`${label} · gãy thật rồi quạt tay góc ${angle}° còn 25% lực`, () => {
    const run = setup(2.95), idle = setup(2.95);
    for (const boat of [run, idle]) {
      for (let i = 1; i <= 60; i++) step(boat, { right: true });
      assert.equal(boat.state.paddleBroken, true);
      for (let i = 1; i <= 36; i++) step(boat, { angle });
    }
    // Cú va hất ngược xuồng. Dùng ga thật để lấy lại trớn trước khi quạt.
    for (let i = 0; i < 240 && run.state.u < 1.18; i++) {
      for (const boat of [run, idle]) boat.step({ P1: { angle }, P2: { left: i === 0, right: true } });
    }
    assert.ok(run.state.u >= 1 && !run.state.result);
    const yaw = run.state.yaw;
    const b = step(run, { left: true, angle });
    assert.equal(b.trio.P1.clip, 'P1.paddle');
    impulse(b, step(idle, { angle }), yaw, 0, .25 * y, 1.75);
  });
}

test(`Sông thử từ màn 4 · seed ${seed} · gãy tại trạm, nhận lại sau 2 giây và chèo ngay`, () => {
  // Đặt đá tại trạm của bản sao màn. Từ bước đầu chỉ điều khiển bằng chuột.
  const level = structuredClone(createRun({ level: 4, seed, start: null }).level);
  const entry = level.sections[2].start;
  const rock = level.features.find(f => f.type === 'rock');
  level.bends = [];
  level.encounters = [];
  level.features = [{ ...rock, id: 'spec-rock', s: entry + 6, y: 0, radius: .95 }];
  const run = createRun({ level, seed, start: null });
  const s = entry + .2;
  const { heat, cracks } = run.hull.state;
  Object.assign(run.hull.state, {
    ...run.river.place(s, 0), s, n: 0, yaw: 0, vx: 3.3, vy: 0, omega: 0, heat, cracks,
  });
  run.hull.settle();
  let broken = false, slow = 0, rested = false;
  for (let k = 1; k <= 200; k++) {
    const b = step(run, { right: !broken });
    assert.equal(b.result, null);
    if (k === 1) assert.ok(b.shock < 1 && b.trio.NPC.state !== 'grip');
    if (run.events.some(e => e.type === 'paddleBreak')) {
      assert.equal(broken, false);
      assert.ok(run.events.some(e => e.type === 'hit' && e.blocked && e.speed >= 2.5));
      broken = true;
    }
    slow = Math.hypot(b.vx, b.vy) <= 1 ? slow + 1 : 0;
    if (run.events.some(e => e.type === 'stationRest')) {
      assert.ok(broken && !rested);
      assert.equal(slow, 120);
      rested = true;
    }
    if (run.events.some(e => e.type === 'paddleNew')) {
      // Trạm xét vận tốc cuối bước, P1 có thể lấy mẫu đầu bước.
      assert.ok(rested && (slow === 120 || slow === 121));
      assert.equal(b.paddleBroken, false);
      assert.equal(b.trio.P1.state, 'idle');
      assert.equal(b.trio.P1.clip, 'P1.replace');
      const next = step(run, { left: true, angle: 20 });
      assert.equal(next.trio.P1.clip, 'P1.row');
      assert.equal(next.paddleBroken, false);
      assert.ok(!run.events.some(e => e.type === 'paddleNew'));
      return;
    }
    assert.equal(b.paddleBroken, broken);
  }
  assert.fail('Chưa nhận chèo tại trạm sau va chạm');
});

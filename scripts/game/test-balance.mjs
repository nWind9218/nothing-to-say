// Hai vai dùng cùng bộ điều khiển ở Bến tập, chiến dịch và khi ghép Bạn Máy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../src/game/run.mjs';
import { createBot } from '../../src/game/bot.mjs';
import { training } from '../../src/game/training.mjs';
import { createRoom, TIMES } from '../../src/server/room.mjs';
import { NEUTRAL, TICK, packInput, packState, openState } from '../../src/net/protocol.mjs';

const idle = { left: false, right: false, angle: 0 };
function aimCenter(b, river, offset = 0) {
  const goal = river.place(b.s + 8, offset);
  const turn = Math.atan2(goal.y - b.y, goal.x - b.x) - b.yaw - 1.5 * b.omega;
  return Math.max(-40, Math.min(40, 120 * turn));
}

// Quạt ngang chỉ ăn nước khi có trớn. Chân vịt nhúng nhưng chưa lên ga
// và máy chưa giật ở màn 3 cũng không cho phép P1 tự rời bến.
for (const level of [0, 1, 2, 3, 4, 5, 6]) {
  for (const dip of [false, true]) {
    test(`P1 một mình không thể rời bến · màn ${level} · P2 ${dip ? 'bấm hạ một lần' : 'buông tay'}`, () => {
      const run = createRun({ level: level || training() });
      const origin = run.state;
      for (const angle of [0, 45, -45, 90, -90, 175, -175]) {
        for (let i = 0; i < 90; i++) {
          const b = run.step({ P1: { left: true, angle }, P2: { left: dip && !run.state.tick } });
          assert.equal(b.result, null);
          assert.equal(b.trio.P2.throttle, 0);
          assert.equal(b.speed, 0);
          assert.equal(b.omega, 0);
          assert.equal(b.x, origin.x);
          assert.equal(b.y, origin.y);
          assert.equal(b.yaw, origin.yaw);
        }
      }
      if (level === 3) assert.equal(run.state.trio.P2.state, 'dead');
      else assert.equal(run.state.trio.P2.depth, Number(dip));
    });
  }
}

// Bài cũ yêu cầu P2 tự đưa xuồng về đích khi P1 buông tay. Nay chỉ P1
// được đổi hướng, kể cả lúc bạn máy muốn đưa mũi về tim luồng.
function release(at, side, change) {
  const run = createRun({ level: training() }), bot = createBot(run);
  const stop = change ? 240 : 60;
  let helm = 0;
  for (let i = 0; i < at * 60 + stop + 60; i++) {
    const t = i - at * 60;
    let P1 = idle;
    if (t > 0 && t < (change ? 90 : 60)) P1 = { ...idle, left: true, angle: 50 * side };
    else if (change && t >= 90 && t < 240) P1 = { ...idle, left: true, angle: -60 * side };
    const { P2 } = bot.act({ P1 });
    const target = Math.max(-40, Math.min(40, P1.angle));
    helm += Math.max(-1.5, Math.min(1.5, target - helm));
    assert.equal(P2.angle, 0);
    const b = run.step({ P1, P2 });
    assert.equal(b.result, null);
    assert.equal(b.helm, helm);
    assert.equal(b.trio.P2.angle, 0);
    if (t === 0) assert.ok(b.speed > 1, 'P2 phải đưa xuồng rời bến');
  }
  assert.equal(run.state.helm, 0);
}

test('Bến tập · P1 đẩy cát, P2 phanh, đợi 20 giây rồi phối hợp qua cua trái', () => {
  const run = createRun({ level: training() });
  const markers = run.level.features.filter(f => f.type === 'softGate');
  let requested = false, pushed = false, braked = false, turned = false;
  let leaveAt = Infinity, parked = false;
  for (let i = 0; i < 240 * 60 && !run.state.result; i++) {
    const before = run.state, { s, speed, tick } = before;
    // Ôm bụng cua trái sớm để tránh đá ở mép phải, sau đó trả về tim luồng.
    const P1 = { ...idle, angle: aimCenter(before, run.river, s >= 207 && s < 235 ? 3 : 0) };
    if (s >= 130 && s < 142) {
      P1.right = true;
      P1.angle = -90;
      // Giữ chống trước, bấm trái một lần khi mũi ngang bãi.
      if (s >= 141 && !requested) { P1.left = true; requested = true; }
    } else if (s >= 216 && s < 218 && !turned) {
      P1.left = true;
      P1.angle = 20;
    }
    const stop = s >= 302 || (s >= 172 && tick < leaveAt);
    const P2 = { ...idle, left: i === 0 || stop !== parked, right: !stop && speed < 2.4 };
    parked = stop;
    run.step({ P1, P2 });
    const after = run.state, paddle = after.trio.P1;
    braked ||= parked && after.brake && after.trio.P2.depth < before.trio.P2.depth && after.speed < before.speed;
    if (leaveAt < Infinity && tick < leaveAt) {
      assert.equal(after.zone, 'rest');
      assert.ok(after.speed <= 1);
    }
    turned ||= after.s >= 215 && after.s < 242 && paddle.clip === 'P1.row' && paddle.angle > 0;
    for (const marker of markers) {
      if (s < marker.s && after.s >= marker.s) assert.ok(Math.abs(after.n - marker.y) <= marker.width / 2);
    }
    for (const event of run.events) {
      assert.notEqual(event.type, 'hit', 'Phải qua hết vật cản mà không va');
      if (event.type === 'push' && event.kind === 'sand') {
        assert.ok(after.vy > before.vy, 'Cú đẩy phải đưa xuồng ra xa bãi bên phải');
        pushed = true;
      }
      if (event.type === 'stationRest') {
        assert.ok(pushed && braked, 'Phải đẩy cát và hãm trước khi nghỉ');
        assert.ok(after.speed <= 1 && after.moored >= 2 - 1e-9);
        leaveAt = after.tick + 20 * 60;
      }
    }
  }
  assert.ok(run.state.tick >= leaveAt && turned, 'Phải rời trạm và chèo chếch trong cua');
  assert.equal(run.state.result, 'win', `${run.state.result ?? 'kẹt'} ở ${run.state.s.toFixed(1)} m`);
});

test('Hai ghế · P1 vắng sau tạm dừng, P2 không thể giành lái bằng con trỏ', () => {
  const frames = {};
  const room = createRoom({ send(role, m) { if (m[0] === 's') frames[role] = m; } });
  room.join('P1'); room.join('P2');
  for (const role of ['P1', 'P2']) room.receive(role, { t: 'ready' });
  room.advance(TIMES.count);
  const epoch = room.epoch;
  for (let i = 0; i < 120; i++) {
    room.receive('P1', packInput(epoch, i, { ...NEUTRAL, angle: 40 }));
    room.receive('P2', packInput(epoch, i, { ...NEUTRAL, left: i === 0, presses: 1, right: true, angle: -40 }));
    room.advance(TICK);
  }
  assert.equal(room.run.state.helm, 40);
  assert.ok(room.run.state.speed > 1);
  room.receive('P1', { t: 'pause', reason: 'hidden' });
  room.advance(TIMES.pause + .1);
  room.advance(TIMES.count);
  assert.ok(room.seats.P1.away);
  assert.notEqual(room.epoch, epoch);
  for (let i = 0; i < 60; i++) {
    room.receive('P1', packInput(epoch, 120 + i, { ...NEUTRAL, angle: 40 }));
    room.receive('P2', packInput(room.epoch, i, { ...NEUTRAL, angle: -40, presses: 1 }));
    room.advance(TICK);
    assert.equal(room.run.state.helm, Math.max(0, 40 - (i + 1) * 1.5));
    if (i % 2 === 1) {
      assert.deepEqual(frames.P1, frames.P2);
      const b = openState(JSON.parse(JSON.stringify(frames.P2)), room.run.river);
      assert.equal(b.helm, room.run.state.helm);
      assert.equal(b.trio.P2.angle, 0);
      assert.deepEqual(b.aim, { P1: 0, P2: 0 });
    }
  }
});

// Ép toàn bộ lệnh lái sang ghế máy, để cả hai nút P1 và góc P1 ở 0.
// Đối chứng đủ hai ghế ở cùng màn, seed và nhánh vòng nằm trong game:test:bots.
for (let level = 1; level <= 6; level++) {
  for (const seed of [100001, 777123]) {
    test(`Màn ${level} · chuyển lệnh góc sang ghế máy không thể thay P1 · ${seed}`, () => {
      const run = createRun({ level, seed }), bot = createBot(run, { gate: 'bypass' });
      let requestedTurn = false, powered = false;
      for (let i = 0; i < 14 * 60 * 60 && !run.state.result; i++) {
        const { P1, P2 } = bot.act();
        requestedTurn ||= Math.abs(P1.angle) > 0;
        const b = run.step({ P1: idle, P2: { ...P2, angle: P1.angle } });
        const engine = b.trio.P2;
        assert.equal(engine.angle, 0);
        assert.equal(b.helm, 0);
        powered ||= engine.depth > .5 && engine.throttle > 0;
      }
      const { result, s } = run.state;
      assert.ok(requestedTurn && powered, 'Phải có lệnh lái bị chặn và chân vịt ăn nước có ga');
      assert.ok(['F1', 'F2', 'F3', 'F4', 'F5', 'F7', 'F8'].includes(result),
        `P1 im lặng mà kết quả là ${result ?? 'kẹt'} ở ${s.toFixed(1)} m`);
    });
  }
}

// Tắt P1 sau khi gọi act() không kiểm được đường điều khiển ghép với người.
for (const seed of [0, 100001, 777123]) {
  test(`${seed ? 'Màn 1' : 'Bến tập'} · Bạn Máy không tự lái khi P1 bỏ chèo · ${seed}`, () => {
    const run = createRun({ level: seed ? 1 : training(), seed }), bot = createBot(run);
    for (let i = 0; i < 14 * 60 * 60 && !run.state.result; i++) {
      const { P2 } = bot.act({ P1: idle });
      assert.equal(P2.angle, 0);
      run.step({ P1: idle, P2 });
      assert.equal(run.state.helm, 0);
    }
    assert.ok(run.state.s > 60, 'Bạn Máy vẫn phải đưa xuồng rời bến');
    assert.notEqual(run.state.result, 'win');
  });
}

// Đầu màn 1, nếu P2 chỉ nhả ga khi sắp cạ bờ, xuồng dễ dừng hẳn trên
// mép cát ở 51 m. Phải hãm sớm, chờ P1 chọn hướng và cấp ga trở lại.
for (const seed of [100001, 777123]) {
  for (const pause of [20, 30, 60]) {
    test(`Màn 1 · P1 lấy lại lái sau ${pause} giây, Bạn Máy nhấc rồi hạ chân vịt · ${seed}`, () => {
      const run = createRun({ level: 1, seed }), bot = createBot(run);
      let lifted = false, back = false;
      for (let i = 0; i < (pause + 30) * 60 && run.state.s < 78; i++) {
        const wait = i < pause * 60;
        const P1 = wait ? idle : { ...idle, angle: aimCenter(run.state, run.river) };
        const { P2 } = bot.act({ P1 });
        const b = run.step({ P1, P2 });
        assert.equal(b.result, null);
        assert.equal(b.sand.points, 0);
        assert.equal(P2.angle, 0);
        if (wait) {
          assert.equal(b.helm, 0);
          lifted ||= b.brake && b.trio.P2.depth === 0;
        } else {
          back ||= lifted && !b.brake && b.trio.P2.depth === 1 && b.thrust > 0;
        }
      }
      assert.ok(lifted && back && run.state.s >= 78, 'Đôi phải rời mép cát trước ghềnh đầu');
    });
  }
}

for (const side of [-1, 1]) {
  const direction = side > 0 ? 'trái' : 'phải';
  for (const at of [5, 9, 15, 25]) {
    test(`Bến tập · giây ${at}, P1 chèo ${direction} 1 giây rồi buông`, () => release(at, side, false));
    test(`Bến tập · giây ${at}, P1 chèo ${direction} 1,5 giây rồi đổi bên 2,5 giây và buông`,
      () => release(at, side, true));
  }
  // Kể cả khi ghế kia do máy chơi, P2 rê trỏ không được đổi lệnh P1.
  for (const [at, initial, angles] of [[9, 0, [0, 7, -7]], [8, 7, [5, 6, 7, 8]]]) {
    for (const angle of angles) {
      test(`Bến tập · giây ${at}, P2 rê hết ${direction} 2 giây rồi trả về ${side * angle}°`,
        () => checkReturn(at, side * initial, side, side * angle));
    }
  }
}

function steerWithBot(at, initial, side, angle) {
  const run = createRun({ level: training() }), bot = createBot(run);
  const commands = [];
  for (let i = 0; i < 26 * 60; i++) {
    const t = i - at * 60;
    const P2 = { left: i === 0, right: run.state.speed < 4.3, pulls: 0,
      angle: t < 0 ? initial : t < 120 ? side * 40 : angle };
    const before = run.state;
    if (t === 0) assert.ok(before.speed > 4.1 && before.speed < 4.8);
    const error = (before.yaw - before.bearing) * 180 / Math.PI;
    if (t === 360) assert.ok(Math.abs(error) < 20, 'Mũi phải gần hướng sông');
    const { P1 } = bot.act({ P2 });
    commands.push([P1.angle, P1.left, P1.right]);
    run.step({ P1, P2 });
    assert.equal(run.state.trio.P2.angle, 0);
    assert.equal(run.state.result, null);
    assert.equal(run.state.sand.points, 0);
  }
  assert.ok(run.state.s > 100, 'Phải qua được đá đầu');
  return commands;
}

let reference;
function checkReturn(at, initial, side, angle) {
  reference ??= steerWithBot(at, 0, 0, 0);
  const commands = steerWithBot(at, initial, side, angle);
  for (let i = 0; i < reference.length; i++) {
    assert.deepEqual(commands[i], reference[i], 'Lệnh Bạn Máy P1 bị góc trỏ P2 chi phối ở bước ' + i);
  }
}

test('Đuôi mắc nhẹ, mũi ngoài tầm chống · P2 máy nhấc chân vịt và đợi P1 quạt về luồng', () => {
  const run = createRun({ level: 1, seed: 100001 });
  const s = 496.30550511578633, n = 5.682547808929896;
  const p = run.river.place(s, n);
  Object.assign(run.hull.state, p, { s, n, yaw: p.a - 36.4120925018 * Math.PI / 180 });
  run.hull.settle();
  const q = run.step();
  assert.equal(q.sand.tail, true);
  assert.equal(openState(packState(1, q, run.river), run.river).sand.tail, true);
  const bot = createBot(run);
  const P1 = { left: true, angle: -40 };
  for (let t = 0; t < 600; t++) {
    const { P2 } = bot.act({ P1 });
    const b = run.step({ P1, P2 });
    if (b.sand.tail) assert.equal(b.trio.P2.throttle, 0);
    assert.equal(b.result, null);
    assert.ok(!run.events.some(e => e.type === 'stall'));
  }
  assert.ok(run.state.n < 4 && !run.state.sand.points);
});

test('Bấm trái thoáng qua trong lúc nâng chèo vẫn đẩy được khi có điểm tựa', () => {
  for (const press of [0, 2, 7, 9]) {
    const run = createRun({ level: training() });
    const p = run.river.place(141, 0);
    Object.assign(run.hull.state, p, { s: 141, n: 0, yaw: p.a });
    run.hull.settle();
    let pushes = 0;
    for (let t = 0; t < 40; t++) {
      run.step({ P1: { right: true, left: t === press, angle: -90 } });
      pushes += run.events.filter(e => e.type === 'push').length;
    }
    assert.equal(pushes, 1);
    assert.ok(run.state.vy > .1);
  }
});

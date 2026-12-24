// Các tình huống người chơi và Bạn Máy phối hợp do evaluator nêu.
// Một lần bấm rồi đọc lời nhắc phải an toàn trên Bến tập.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../src/game/run.mjs';
import { createBot } from '../../src/game/bot.mjs';
import { training } from '../../src/game/training.mjs';

const idle = { left: false, right: false, angle: 0 };
function release(at, side, change) {
  const run = createRun({ level: training() }), bot = createBot(run);
  for (let i = 0; i < 400 * 60 && !run.state.result; i++) {
    const t = i - at * 60;
    let P1 = idle;
    if (t > 0 && t < (change ? 90 : 60)) P1 = { ...idle, left: true, angle: 50 * side };
    else if (change && t >= 90 && t < 240) P1 = { ...idle, left: true, angle: -60 * side };
    run.step({ P1, P2: bot.act({ P1 }).P2 });
  }
  const { result, s } = run.state;
  assert.equal(result, 'win', `${result ?? 'kẹt'} ở ${s.toFixed(1)} m`);
}

test('Bến tập · P1 ngồi yên từ đầu', () => release(Infinity, 0, false));

test('Bến tập · đẩy cát, hãm ở trạm, đọc hướng dẫn 20 giây rồi chèo qua cua trái', () => {
  const run = createRun({ level: training() }), bot = createBot(run);
  let requested = false, pushed = false, braked = false, turned = false;
  let leaveAt = Infinity;
  for (let i = 0; i < 240 * 60 && !run.state.result; i++) {
    const before = run.state, { s, speed, tick } = before;
    const P1 = { ...idle };
    if (s >= 130 && s < 152) {
      P1.right = true;
      P1.angle = -90;
      // Giữ chống trước, bấm trái một lần khi mũi ngang bãi.
      if (s >= 141 && !requested) { P1.left = true; requested = true; }
    } else if (s >= 163 && s < 190 && leaveAt === Infinity && speed > .85) {
      P1.left = true;
      P1.angle = 175;
    } else if (tick >= leaveAt && s < 200) {
      P1.left = true;
    } else if (s >= 216 && s < 218) {
      P1.left = true;
      P1.angle = 20;
    }
    run.step({ P1, P2: bot.act({ P1 }).P2 });
    const after = run.state, paddle = after.trio.P1;
    braked ||= paddle.clip === 'P1.reverse' && after.speed < before.speed;
    turned ||= after.s >= 215 && after.s < 242 && paddle.clip === 'P1.row' && paddle.angle > 0;
    for (const event of run.events) {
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

// N4 theo solo.mjs của evaluator. Giữ nguyên mọi lệnh trừ góc lái P2.
// Đối chứng đủ hai ghế ở cùng màn, seed và nhánh vòng nằm trong game:test:bots.
for (let level = 1; level <= 6; level++) {
  for (const seed of [100001, 777123]) {
    test(`N4 · màn ${level} · P2 giữ ga, khóa góc lái ở 0° · ${seed}`, () => {
      const run = createRun({ level, seed }), bot = createBot(run, { gate: 'bypass' });
      let requestedTurn = false, powered = false, rowed = false;
      for (let i = 0; i < 14 * 60 * 60 && !run.state.result; i++) {
        const { P1, P2 } = bot.act();
        requestedTurn ||= P2.angle !== 0;
        rowed ||= P1.left && !P1.right;
        run.step({ P1, P2: { ...P2, angle: 0 } });
        const engine = run.state.trio.P2;
        powered ||= engine.depth > .5 && engine.throttle > 0;
      }
      const { result, s } = run.state;
      assert.ok(requestedTurn && powered && rowed, 'Phải có lệnh lái bị chặn, chân vịt ăn nước có ga và P1 có chèo');
      assert.ok(['F1', 'F2', 'F3', 'F4', 'F5', 'F7', 'F8'].includes(result),
        `P2 không lái mà kết quả là ${result ?? 'kẹt'} ở ${s.toFixed(1)} m`);
    });
  }
}

// Tắt P1 sau khi gọi act() không kiểm được đường điều khiển ghép với người.
// Ở chiến dịch, bot biết P1 đang ngồi yên vẫn phải để P1 chọn hướng.
for (const seed of [100001, 777123]) {
  test(`Màn 1 · Bạn Máy không tự lái trọn màn khi P1 bỏ chèo · ${seed}`, () => {
    const run = createRun({ level: 1, seed }), bot = createBot(run);
    for (let i = 0; i < 14 * 60 * 60 && !run.state.result; i++) {
      const { P2 } = bot.act({ P1: idle });
      if (run.state.s < 60) assert.ok(Math.abs(P2.angle) <= 20);
      run.step({ P1: idle, P2 });
    }
    assert.ok(run.state.s > 60, 'Bạn Máy vẫn phải đưa xuồng rời bến');
    assert.notEqual(run.state.result, 'win');
  });
}

for (const side of [-1, 1]) {
  const direction = side > 0 ? 'trái' : 'phải';
  for (const at of [5, 9, 15, 25]) {
    test(`Bến tập · giây ${at}, P1 chèo ${direction} 1 giây rồi buông`, () => release(at, side, false));
    test(`Bến tập · giây ${at}, P1 chèo ${direction} 1,5 giây rồi đổi bên 2,5 giây và buông`,
      () => release(at, side, true));
  }
  // Lái hơi lệch từ đầu như trong poke.mjs để mũi vượt 25° lúc trả lái.
  for (const [at, initial, angles] of [[9, 0, [0, 7, -7]], [8, 7, [5, 6, 7, 8]]]) {
    for (const angle of angles) {
      test(`Bến tập · giây ${at}, P2 bẻ hết ${direction} 2 giây rồi trả về ${side * angle}°`,
        () => checkReturn(at, side * initial, side, side * angle));
    }
  }
}

function checkReturn(at, initial, side, angle) {
  const run = createRun({ level: training() }), bot = createBot(run);
  let corrections = 0;
  for (let i = 0; i < 26 * 60; i++) {
    const t = i - at * 60;
    const P2 = { left: i === 0, right: run.state.speed < 4.3, pulls: 0,
      angle: t < 0 ? initial : t < 120 ? side * 40 : angle };
    const before = run.state;
    if (t === 0) assert.ok(before.speed > 4.1 && before.speed < 4.8);
    const error = (before.yaw - before.bearing) * 180 / Math.PI;
    if (initial && t === 120) assert.ok(side * error > 25, 'Phải thử đúng tình huống mũi lệch quá 25°');
    if (t === 360) assert.ok(Math.abs(error) < 20, 'Sau 4 giây mũi phải trở về gần hướng sông');
    const { P1 } = bot.act({ P2 });
    run.step({ P1, P2 });
    // Một lệnh giữ chuột có thể kéo dài nhiều khung hình. Chỉ đếm khi bắt đầu nhịp mới.
    const paddle = run.state.trio.P1;
    if (t >= 120 && t < 300 && before.trio.P1.clip !== 'P1.row' &&
        paddle.clip === 'P1.row' && side * paddle.angle < 0) corrections++;
    assert.equal(run.state.result, null);
    assert.equal(run.state.sand.points, 0);
  }
  assert.ok(corrections >= 2, 'Cần quạt sửa nhiều hơn một lần sau khi trả lái');
  assert.ok(run.state.s > 100, 'Phải qua được đá đầu');
}

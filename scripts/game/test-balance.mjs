// Các tình huống người chơi và Bạn Máy phối hợp do evaluator nêu.
// Từ 2026-12-25 chỉ P1 lái. P2 chỉ nhấc/hạ chân vịt, lên ga và giật dây.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../src/game/run.mjs';
import { createBot } from '../../src/game/bot.mjs';
import { training } from '../../src/game/training.mjs';

const idle = { left: false, right: false, angle: 0 };
// Quyết định 2026-12-25 bỏ quyền lái của P2. Các ca dưới đây đo khi P1 buông chèo
// mà trước đó Bạn Máy ở P2 tự lái về. Giữ nguyên yêu cầu, đánh dấu todo chờ chủ dự án.
const NOBODY_STEERS = 'Chờ chủ dự án quyết định: P2 không còn lái nên khi P1 buông chèo không ai sửa được hướng';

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

test('Bến tập · P1 ngồi yên từ đầu', { todo: NOBODY_STEERS }, () => release(Infinity, 0, false));

test('Bến tập · đẩy cát, hãm ở trạm, đọc hướng dẫn 20 giây rồi chèo qua cua trái', { todo: NOBODY_STEERS }, () => {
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

// Luật mới: góc chuột của P2 không có tác dụng ở bất cứ đâu.
function assertSameMotion(a, b, label) {
  for (const key of ['x', 'y', 'yaw', 'vx', 'vy', 'omega', 'heat', 'result']) {
    if (!Object.is(a.state[key], b.state[key])) assert.fail(`${label} · bước ${a.state.tick} · lệch ${key}`);
  }
}

// Sông thẳng, không vật cản.
const straight = () => createRun({ level: { ...training(), features: [] } });

for (const angle of [-40, 40, 180]) {
  test(`Luật P2 · góc ${angle}°, hết ga, chân vịt dưới nước · giống hệt góc 0° và mũi không đổi`, () => {
    const zero = straight(), turned = straight();
    const { yaw } = zero.state;
    for (let i = 0; i < 6 * 60; i++) {
      const P2 = { left: i === 0, right: true, pulls: 0 };
      zero.step({ P1: idle, P2: { ...P2, angle: 0 } });
      turned.step({ P1: idle, P2: { ...P2, angle } });
      assertSameMotion(zero, turned, 'P2');
    }
    assert.deepStrictEqual(turned.state, zero.state);
    assert.equal(turned.state.trio.P2.angle, 0);
    assert.ok(turned.state.trio.P2.depth > .5 && turned.state.trio.P2.throttle > .9 && turned.state.speed > 1,
      'Máy phải đang đẩy');
    assert.ok(Math.abs(turned.state.yaw - yaw) < 1e-9 && Math.abs(turned.state.omega) < 1e-9, 'Mũi xuồng đổi hướng');
  });
}

for (const side of [-1, 1]) {
  test(`Luật P1 · chèo vẫn bẻ được mũi sang ${side > 0 ? 'trái' : 'phải'} khi máy đẩy`, () => {
    const run = straight();
    const { yaw } = run.state;
    for (let i = 0; i < 2 * 60; i++) {
      run.step({ P1: { ...idle, left: true, angle: 60 * side }, P2: { left: i === 0, right: true, pulls: 0, angle: -40 * side } });
    }
    assert.ok(side * (run.state.yaw - yaw) * 180 / Math.PI >= 20);
  });
}

// Cùng lệnh của Bạn Máy trên cả sáu màn, một bên bị chèn góc P2 bất kỳ.
for (let level = 1; level <= 6; level++) {
  for (const seed of [100001, 777123]) {
    test(`Luật P2 · màn ${level} · góc P2 ±40° không đổi lượt chơi · ${seed}`, () => {
      const zero = createRun({ level, seed }), turned = createRun({ level, seed });
      const bot = createBot(zero, { gate: 'bypass' });
      for (let i = 0; i < 14 * 60 * 60 && !zero.state.result; i++) {
        const { P1, P2 } = bot.act();
        assert.equal(P2.angle, 0);
        zero.step({ P1, P2 });
        turned.step({ P1, P2: { ...P2, angle: (i % 180 < 90 ? 40 : -40) } });
        assertSameMotion(zero, turned, 'P2');
      }
      assert.deepStrictEqual(turned.state, zero.state);
    });
  }
}

// Tắt P1 sau khi gọi act() không kiểm được đường điều khiển ghép với người.
// Ở chiến dịch, bot biết P1 đang ngồi yên vẫn phải để P1 chọn hướng.
for (const seed of [100001, 777123]) {
  test(`Màn 1 · Bạn Máy không tự lái trọn màn khi P1 bỏ chèo · ${seed}`,
    { todo: `${NOBODY_STEERS}. Đo được: F5 ở 50,8 m, chưa qua mốc 60 m` }, () => {
      const run = createRun({ level: 1, seed }), bot = createBot(run);
      for (let i = 0; i < 14 * 60 * 60 && !run.state.result; i++) {
        const { P2 } = bot.act({ P1: idle });
        assert.equal(P2.angle, 0);
        run.step({ P1: idle, P2 });
      }
      assert.ok(run.state.s > 60, 'Bạn Máy vẫn phải đưa xuồng rời bến');
      assert.notEqual(run.state.result, 'win');
    });
}

for (const side of [-1, 1]) {
  const direction = side > 0 ? 'trái' : 'phải';
  for (const at of [5, 9, 15, 25]) {
    test(`Bến tập · giây ${at}, P1 chèo ${direction} 1 giây rồi buông`,
      { todo: NOBODY_STEERS }, () => release(at, side, false));
    test(`Bến tập · giây ${at}, P1 chèo ${direction} 1,5 giây rồi đổi bên 2,5 giây và buông`,
      { todo: NOBODY_STEERS }, () => release(at, side, true));
  }
}

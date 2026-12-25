// Kiểm trọn chuyến qua giao thức hai ghế ở màn 1 và Bến tập.
// Không đo thời gian truyền mạng hoặc thời gian hiển thị trình duyệt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom } from '../../src/server/room.mjs';
import { createBot } from '../../src/game/bot.mjs';
import { createRun } from '../../src/game/run.mjs';
import { training } from '../../src/game/training.mjs';
import { NEUTRAL, ROLES, TICK, packInput, openState } from '../../src/net/protocol.mjs';
import { LINES } from '../../src/game/lines.mjs';

// Phòng chọn trước cả seed của lượt sau khi ở sảnh, khi thua và khi về bến.
// Giữ nguyên các seed kiểm tra, sau đó cấp số khác cho lượt dự kiến tiếp theo.
function roomRandom(...seeds) {
  let spare = 100000;
  return () => ((seeds.shift() ?? spare++) - 100000 + .25) / 99899999;
}

// La bàn của người thật ở tốc độ chạy thường, ngoài ca phòng tập 2,4 m/s.
for (const side of [-1, 1]) test('P1 nắm lái khi chạy trên 3 m/s · ' + side, () => {
  const run = createRun({ level: training() }), pilot = createBot(run, { pace: 3.7 });
  // Giữa A và B của cặp khởi động, khi xuồng đã tăng ga.
  for (let i = 0; i < 980; i++) run.step(pilot.act());
  assert.ok(run.state.speed > 3 && run.state.s < 65);
  const P1 = { left: true, right: false, angle: side * 60 };
  for (let i = 0; i < 90; i++) {
    run.step({ P1, P2: pilot.act({ P1 }).P2 });
    assert.equal(run.state.trio.P2.angle, 0);
    assert.equal(run.state.sand.points, 0);
    assert.equal(run.state.result, null);
  }
  assert.equal(side * run.state.helm, 40);
});

// Phòng chỉ lấy đúng một vai từ Bạn Máy. Vai còn lại phải đi đường gói
// đầu vào như người chơi, kể cả bộ đếm cạnh nhấn của chuột trái.
for (const bot of ROLES) {
  test('Bến tập · Bạn Máy ở ' + bot + ' đi cùng một ghế gửi gói đến đích', () => {
    const human = bot === 'P1' ? 'P2' : 'P1';
    const room = createRoom({ bot, random: roomRandom(), send() {} });
    room.join(human);
    room.receive(human, { t: 'level', id: 0 });
    room.receive(human, { t: 'ready' });
    for (let i = 0; i < 300 && room.phase === 'count'; i++) room.advance(TICK);
    assert.equal(room.phase, 'run');
    assert.equal(room.run.level.id, 0);
    const pilot = createBot(room.run);
    let pressed = false, presses = 0;
    for (let seq = 1; seq <= 15000 && room.phase === 'run'; seq++) {
      const input = { ...NEUTRAL, ...pilot.act()[human] };
      if (input.left && !pressed) presses++;
      pressed = input.left;
      room.receive(human, packInput(room.epoch, seq, { ...input, presses }));
      room.advance(TICK);
    }
    assert.equal(room.phase, 'result', 'Bước ' + room.run.state.tick + ' · ' + room.info().fail?.code);
    assert.equal(room.info().result.fails, 0);
  });

  function turn(sign) {
    const human = bot === 'P1' ? 'P2' : 'P1';
    const room = createRoom({ bot, random: roomRandom(), send() {} });
    room.join(human);
    room.receive(human, { t: 'level', id: 0 });
    room.receive(human, { t: 'ready' });
    for (let i = 0; i < 300 && room.phase === 'count'; i++) room.advance(TICK);
    assert.equal(room.phase, 'run');
    const pilot = createBot(room.run);
    let seq = 0, pressed = false, presses = 0;
    function step(input) {
      if (input.left && !pressed) presses++;
      pressed = input.left;
      room.receive(human, packInput(room.epoch, ++seq, { ...NEUTRAL, ...input, presses }));
      room.advance(TICK);
    }
    // Tìm lúc có trớn và lái đang thẳng, kể cả khi bot đang chuẩn bị đổi làn.
    for (let i = 0; i < 1400; i++) {
      step(pilot.act()[human]);
      const q = room.run.state;
      if (q.speed > 2 && Math.abs(q.helm) < 1 && Math.abs(q.omega) < .08) break;
    }
    const start = room.run.state;
    assert.ok(start.speed > 2 && start.s < 65);
    for (let i = 0; i < 90; i++) {
      step(human === 'P1' ? { left: true, angle: sign * 60 } : { right: true, angle: sign * 40 });
      const state = room.run.state;
      assert.equal(state.result, null);
      assert.equal(state.trio.P2.angle, 0);
      if (bot === 'P2') assert.ok(sign * state.helm > 0);
      else assert.equal(room.seats.P2.last.angle, 0);
    }
    return room.run.state.yaw - start.yaw;
  }
  for (const sign of [-1, 1]) test('Bến tập · Bạn Máy ở ' + bot + ' phân vai khi trỏ ' + (sign > 0 ? 'trái' : 'phải'), () => {
    const yaw = turn(sign);
    if (bot === 'P2') assert.ok(sign * yaw > .1);
    // P1 có thể tự rẽ để đón làn A. So với cùng chuyến khi con trỏ P2 ở giữa.
    else assert.equal(yaw, turn(0), 'Góc P2 không được lôi P1 rẽ theo');
  });
}

test('Hai ghế · thua, hồi sinh, dừng, nối lại và thắng màn 1 · cùng hình và thoại', t => {
  const lines = { P1: [], P2: [] };
  const frames = new Map();
  let pairs = 0, seq = 0;
  const room = createRoom({
    // Chọn hai hạt có thể tái hiện từ đầu vào random() công khai của phòng.
    random: roomRandom(4291057, 20261223),
    send(role, message) {
      if (message.t === 'events') {
        for (const e of message.list) if (e.type === 'line') {
          assert.ok(LINES.some(l => l.id === e.id && l.text.includes(e.text)));
          lines[role].push([message.epoch, e.tick, e.id, e.shout]);
        }
      }
      if (message[0] !== 's' || room.phase !== 'run') return;
      const bytes = JSON.stringify(message);
      const s = openState(JSON.parse(bytes), room.run.river);
      assert.equal(s.tick, room.run.state.tick);
      assert.equal(s.vortex.phase, room.run.state.vortex.phase);
      assert.equal(s.vortex.tier, room.run.state.vortex.tier);
      assert.equal(s.vortex.id, room.run.state.vortex.id);
      assert.ok(Math.abs(s.helm - room.run.state.helm) < .051);
      assert.equal(s.brake, room.run.state.brake);
      assert.deepEqual(s.rhythm, room.run.state.rhythm);
      assert.equal(s.trio.NPC.clip, room.run.state.trio.NPC.clip);
      const key = s.epoch + '/' + s.tick;
      const first = frames.get(key);
      if (!first) frames.set(key, { role, bytes });
      else {
        assert.notEqual(first.role, role);
        assert.equal(first.bytes, bytes, 'Hai ghế lệch ở ' + key);
        pairs++;
        frames.delete(key);
      }
    },
  });

  const both = message => ROLES.forEach(role => room.receive(role, message));
  function awaitRun() {
    for (let i = 0; i < 720 && room.phase !== 'run'; i++) room.advance(TICK);
    assert.equal(room.phase, 'run');
  }
  const pressed = { P1: false, P2: false }, presses = { P1: 0, P2: 0 };
  function step(command) {
    seq++;
    for (const role of ROLES) {
      const input = { ...NEUTRAL, ...command[role] };
      if (input.left && !pressed[role]) presses[role]++;
      pressed[role] = input.left;
      input.presses = presses[role];
      room.receive(role, packInput(room.epoch, seq, input));
    }
    room.advance(TICK);
  }

  for (const role of ROLES) room.join(role);
  both({ t: 'level', id: 1 });
  both({ t: 'ready' });
  awaitRun();
  assert.equal(room.info().run.seed, 4291057);
  for (let i = 0; i < 800 && room.phase === 'run'; i++) {
    step({ P1: { angle: -12 }, P2: { left: i === 0, right: true } });
  }
  assert.equal(room.phase, 'fail');
  assert.equal(room.info().fail.code, 'F5');
  assert.equal(room.info().fail.lag, false);
  both({ t: 'vote', kind: 'skip' });
  awaitRun();
  assert.equal(room.info().run.seed, 20261223);
  const pilot = createBot(room.run);
  let paused = false, rejoined = false, peak = null;
  while (room.phase === 'run' && room.run.state.tick < 60000) {
    const tick = room.run.state.tick;
    if (tick === 1000 || tick === 2020) {
      const role = tick === 1000 ? 'P1' : 'P2';
      if (role === 'P1') room.receive(role, { t: 'pause' });
      else room.leave(role);
      assert.equal(room.phase, 'pause');
      assert.equal(room.info().pause.reason, role === 'P1' ? 'esc' : 'net');
      room.advance(.25);
      if (role === 'P2') room.join(role);
      room.receive(role, { t: 'resume' });
      awaitRun();
      assert.equal(room.run.state.tick, tick);
      if (role === 'P1') paused = true;
      else rejoined = true;
    }
    step(pilot.act());
    const q = room.run.state;
    if (!peak || q.s > peak.s) peak = { s: q.s, tick: q.tick, gas: q.trio.P2.throttle };
  }
  assert.ok(paused && rejoined);
  const last = room.run.state;
  assert.equal(room.phase, 'result',
    `Bước ${last.tick} · ${room.info().fail?.code ?? room.phase} · s=${last.s.toFixed(2)} m` +
    ` n=${last.n.toFixed(2)} m, ${last.speed.toFixed(2)} m/s, nhiệt ${last.heat.toFixed(1)}` +
    ` · xa nhất ${peak.s.toFixed(2)} m ở bước ${peak.tick}, ga ${Math.round(100 * peak.gas)}%`);
  const result = room.info().result;
  assert.equal(result.fails, 1);
  assert.equal(result.stars, 2);
  assert.ok(Math.abs(result.trip - result.clock - 10) < 1e-7);
  assert.equal(frames.size, 0);
  assert.ok(pairs >= Math.floor(room.run.state.tick / 2));
  assert.deepEqual(lines.P1, lines.P2);
  for (let i = 1; i < lines.P1.length; i++) {
    const id = lines.P1[i][2];
    if (id.startsWith('H')) assert.notEqual(id, lines.P1[i - 1][2], 'Kể lặp cùng câu hài');
  }
  assert.ok(new Set(lines.P1.map(([epoch]) => epoch)).size >= 2, 'Thiếu thoại khi hồi sinh');
  t.diagnostic(`${pairs} cặp trạng thái, ${lines.P1.length} câu thoại, về đích ở bước ${room.run.state.tick}`);
});

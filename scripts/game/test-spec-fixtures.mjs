// Dàn cảnh cục bộ qua run.hull.state, chỉ một lần trước bước vật lý đầu tiên.
// Các ca lái thực từ bến/trạm nằm riêng ở test-spec-campaign.mjs.
// Các bài va chạm đồng thời dùng bản sao màn có ghi rõ vị trí đá thử.
// Không sửa kết quả, bộ đếm, khách, danh sách vật cản đang chạy hay run.state.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../src/game/run.mjs';
import { training } from '../../src/game/training.mjs';

const neutral = { left: false, right: false, angle: 0 };
const seed = 20261223;
const dt = 1 / 60;

function step(run, P1 = {}, P2 = {}) {
  run.step({ P1: { ...neutral, ...P1 }, P2: { ...neutral, pulls: 0, ...P2 } });
  return run.state;
}

function place(run, s, n, { yaw, vx = 0, vy = 0, omega = 0 } = {}) {
  assert.equal(run.state.tick, 0);
  const p = run.river.place(s, n);
  const { heat, cracks } = run.hull.state;
  Object.assign(run.hull.state, { ...p, s, n, yaw: yaw ?? p.a, vx, vy, omega, heat, cracks });
  run.hull.settle();
}

function fixture(label, check, level = 1, start = null) {
  const origin = typeof level === 'number' ? `màn ${level}` : `sông thử từ màn ${level.id}`;
  test(`Dàn cảnh · ${label} · ${origin} · seed ${seed}`, () => {
    const run = createRun({ level, seed, start });
    try {
      check(run);
    } catch (error) {
      error.message = `Bước ${run.state.tick} · ${error.message}`;
      throw error;
    }
  });
}

fixture('Bến tập · từ giữa luồng đẩy được khỏi cát bên phải, chưa mắc cạn', run => {
  place(run, 143, 0);
  for (let i = 0; i < 12; i++) step(run, { right: true, angle: -90 });
  assert.equal(run.state.sand.points, 0);
  const before = run.state.vy;
  const after = step(run, { left: true, right: true, angle: -90 });
  assert.ok(run.events.some(e => e.type === 'push' && e.kind === 'sand'));
  assert.ok(after.vy > before);
}, training());

// Dùng vùng nước lặng để tách riêng lực gió và thời điểm trâu trồi.
for (const direction of ['left', 'right']) {
  const wind = { id: 'spec-wind', type: 'wind', s: 12, end: 17, params: { direction, forceN: 90, rampSeconds: 3 } };
  fixture(`Gió sang ${direction === 'left' ? 'trái' : 'phải'} · lực ngang tăng và giảm đều trong 3 giây`, run => {
    const sign = direction === 'left' ? 1 : -1;
    for (let k = 1; k <= 180; k++) {
      const b = step(run);
      assert.equal(b.wind, sign * k / 2);
      assert.ok(sign * b.vy > 0);
    }
    for (let k = 0; k < 400 && run.state.s <= wind.end; k++) step(run, {}, { left: k === 0, right: true });
    assert.ok(run.state.s > wind.end);
    for (let k = 1; k <= 180; k++) {
      const b = step(run);
      assert.ok(Math.abs(b.wind - sign * (90 - k / 2)) < 1e-7);
    }
  }, { ...training(), features: [wind] });
}

fixture('Trâu · bỏ lượt trồi ngay từ bước va chạm đầu tiên khi xuồng đang đè lên', run => {
  for (let k = 1; k <= 180; k++) {
    const b = step(run);
    assert.ok(Math.abs(b.n) < 1e-7 && Math.abs(b.s - 15) < 1e-7);
    assert.ok(!run.events.some(e => e.type === 'hit' || e.stage === 'up'));
  }
  assert.equal(run.river.near(15, 3).length, 0);
}, { ...training(), features: [{ id: 'spec-buffalo', type: 'buffalo', s: 15, y: 0, phase: 5.49 }] });

// Cô lập một điểm va trên sông thẳng trước khi tạo ván. Giữ nguyên các
// trạm, giờ hẹn và thông số vật cản. Không dùng bố trí này để chấm bản đồ.
function collisionCourse(base, s, y = 0, whirlS = null) {
  const level = structuredClone(base.level);
  const rock = level.features.find(f => f.type === 'rock');
  const vortex = level.features.find(f => f.type === 'vortex');
  level.bends = [];
  level.encounters = [];
  level.features = [{ ...rock, id: 'spec-rock', s, y, radius: .95 }];
  if (whirlS !== null) level.features.unshift({ ...vortex, id: 'spec-vortex', s: whirlS, y: 0 });
  return level;
}

function terminal(run, code, also = []) {
  assert.equal(run.state.result, code);
  const failures = run.events.filter(e => e.type === 'fail');
  assert.equal(failures.length, 1);
  assert.equal(failures[0].code, code);
  assert.deepEqual(failures[0].also, also);
  assert.equal(run.events.some(e => e.type === 'win'), false);
}

// Đo riêng bậc IV với cùng bố trí R16 của sông thử cũ. Tử thần ở đầu M6
// dùng lực 4,2 / 1,12 và lọt lõi ngay lập tức. M1/361 hiện cho phép đi xuyên.
const deadlyCourse = { ...structuredClone(createRun({ level: 1, seed }).level), id: 6 };
fixture('F7 · đi từ vành kẹt vào lõi bán kính 1,5 m', run => {
  const w = run.river.whirls[0];
  place(run, w.s, 0);
  for (let k = 1; k <= 90; k++) {
    const b = step(run);
    const radius = Math.hypot(b.x - w.x, b.y - w.y);
    assert.equal(b.vortex.id, w.id);
    if (radius >= 1.5) {
      assert.equal(b.result, null);
    } else {
      assert.ok(k > 1);
      terminal(run, 'F7');
      return;
    }
  }
  assert.fail('Xuồng chưa lọt vào lõi');
}, deadlyCourse);

// Mũi chạm đá khi tâm xuồng cách tâm xoáy 1,48 m. Cả cú sốc và việc
// lọt lõi phải phát sinh cùng bước, sau nhiều bước trôi bình thường.
for (const [speed, also] of [[2.8, ['F1']], [4, ['F2', 'F1']]]) {
  fixture(`Ưu tiên F7 trước ${also.join(' và ')} khi va đá trong xoáy`, run => {
    const w = run.river.whirls[0];
    place(run, 98.2, 0, { vx: speed });
    for (let k = 1; k <= 15; k++) {
      const b = step(run);
      const radius = Math.hypot(b.x - w.x, b.y - w.y);
      const hit = run.events.find(e => e.type === 'hit');
      if (!hit) {
        assert.ok(radius >= 1.5 && b.shock < 1);
        assert.equal(b.result, null);
        continue;
      }
      assert.ok(k > 1 && radius < 1.5);
      assert.equal(hit.kind, 'rock');
      assert.equal(hit.effective >= 3.5, also.includes('F2'));
      assert.ok(b.shock >= 3 && Math.abs(b.shock - 1.2 * hit.effective) < 1e-7);
      assert.equal(b.trio.NPC.grip, 0);
      terminal(run, 'F7', also);
      return;
    }
    assert.fail('Chưa va vào đá trong lõi xoáy');
  }, collisionCourse({ level: deadlyCourse }, 102.22, 0, 100));
}

fixture('F3 · kẹt đủ 5,5 giây giữa lõi 1,5 m và vành 5 m', run => {
  const w = run.river.whirls[0];
  const yaw = w.a + .1;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const start = run.river.project(w.x + 4.8 * s, w.y - 4.8 * c, w.s);
  place(run, start.s, start.n, { yaw, vx: -3.2 * c, vy: -3.2 * s });
  for (let k = 1; k <= 330; k++) {
    const b = step(run);
    const radius = Math.hypot(b.x - w.x, b.y - w.y);
    assert.ok(radius >= 1.5 && radius < 5, `Bán kính ${radius} m`);
    assert.ok(Math.abs(b.vortex.trap - k * dt) < 1e-7);
    if (k < 330) assert.equal(b.result, null);
  }
  terminal(run, 'F3');
}, deadlyCourse);

// Đo 21 điểm theo lưới Tab 3 từ hình học công khai, độc lập với bộ đếm sand.
function shallowPoints(run) {
  const { x, y, yaw, s } = run.hull.state;
  const c = Math.cos(yaw), d = Math.sin(yaw);
  let points = 0;
  for (let i = -3; i <= 3; i++) {
    for (const lateral of [-.4, 0, .4]) {
      const q = run.river.project(x + .8 * i * c - lateral * d, y + .8 * i * d + lateral * c, s);
      if (run.river.depth(q.s, q.n) < .15) points++;
    }
  }
  return points;
}

// Đặt lại khoảng cách tới bờ trên mặt cắt 17 m, cua R90. Vẫn đếm độc lập cả 21 điểm.
for (const [n, angle, points] of [[6.64, .008, 6], [6.85, 0, 7], [7.025, 0, 12], [7.04, .008, 13], [7.6, 0, 21]]) {
  fixture(`Cát · ${points}/21 điểm nông, ${points < 7 ? 'chưa đủ F5' : points < 13 ? 'F5 sau 10 giây' : 'F5 sau 1 giây'}`, run => {
    place(run, 5, n, { yaw: run.river.at(5).a + angle });
    assert.equal(shallowPoints(run), points);
    const { x, y } = run.hull.state;
    for (let k = 1; k <= 605; k++) {
      const b = step(run);
      assert.equal(b.sand.points, points);
      assert.ok(Math.hypot(b.x - x, b.y - y) < .5 && Math.hypot(b.vx, b.vy) < .5);
      if (points < 7) {
        assert.equal(b.result, null);
        continue;
      }
      if (points >= 13) {
        assert.ok(Math.abs(b.sand.hard - k * dt) < 1e-7);
        if (k < 60) {
          assert.equal(b.result, null);
          continue;
        }
      } else {
        if (k < 600) assert.equal(b.result, null);
        // Bộ đo quãng đường có thể lấy mẫu đầu tiên tại t=0 hoặc t=1/60.
        if (k <= 600 && !b.result) continue;
      }
      terminal(run, 'F5');
      return;
    }
  });
}

for (const [section, field] of [[2, 'anger'], [2, 'clock'], [6, 'anger'], [6, 'clock']]) {
  const fresh = createRun({ level: 3, seed, start: null });
  const start = { ...fresh.state.checkpoint, section: 2, anger: 42, clock: 900, rested: [2] };
  const finish = section === 6;
  const target = finish ? 'bến đến' : 'trạm nghỉ';
  const entry = fresh.level.sections[section].start;
  // B-79 · hai chỉ số cùng tiếp tục ở trạm, cùng dừng ở bến trong lúc khách leo.
  fixture(`B-79 · khách leo tại ${target}, kiểm ${field === 'anger' ? 'Giận' : 'đồng hồ'}`, run => {
    place(run, entry + .2, 0, { vx: 1.95 });
    let gripping = false, climbing = false;
    for (let k = 1; k <= 450; k++) {
      const before = run.state[field];
      const b = step(run);
      if (run.events.some(e => e.type === 'gripStart')) {
        assert.ok(k > 1 && run.events.some(e => e.type === 'hit' && e.kind === 'rock'));
        gripping = true;
      }
      if (climbing) {
        assert.ok(Math.hypot(b.vx, b.vy) <= 1);
        const expected = before + (finish ? 0 : dt * (field === 'anger' ? 2 : 1));
        assert.ok(Math.abs(b[field] - expected) < 1e-7, `${field} nhận ${b[field]}, cần ${expected}`);
      }
      if (run.events.some(e => e.type === 'climbDone')) {
        assert.equal(climbing, true);
        assert.equal(b.result, finish ? 'win' : null);
        return;
      }
      if (run.events.some(e => e.type === 'climbStart')) {
        assert.ok(gripping && !climbing);
        climbing = true;
      }
      assert.equal(b.result, null);
    }
    assert.fail('Khách chưa leo lại');
  }, collisionCourse(fresh, entry + 6), start);
}


// Cùng một đường lái, xoay cần ở cuối để đuôi xuồng tránh cạ hàng đá thứ hai.
for (const turn of [false, true]) {
  fixture(turn ? 'Qua hai hàng cửa theo thứ tự, cả thân lọt khe' : 'Đuôi cạ đá sau khi tâm qua cửa phải mất điều kiện qua cửa sạch', run => {
    const gate = run.river.gates[0];
    const sign = gate.mirror === 'left-right' ? 1 : -1;
    const start = gate.s - .1;
    // Dòng ngang 1,4 m/s ở cửa v0.10. Xuồng đã lấy đà lách sang khe thứ
    // hai khi vào hàng đầu. Cả hai lượt dùng cùng vận tốc trong hệ trục thân.
    const yaw = run.river.at(start).a - sign * Math.atan(.8);
    const forward = 2.15, lateral = -sign * 1.1;
    place(run, start, sign * 3.25, {
      yaw,
      vx: forward * Math.cos(yaw) - lateral * Math.sin(yaw),
      vy: forward * Math.sin(yaw) + lateral * Math.cos(yaw),
    });
    let first = false, second = false;
    for (let k = 1; k <= 350; k++) {
      const b = step(run, { angle: turn && k > 218 ? sign * 40 : 0 }, {
        left: k === 1,
        right: run.state.trio.P2.throttle < .7,
      });
      if (k === 1) assert.ok(b.shock < 1 && b.trio.NPC.state !== 'grip');
      assert.equal(b.result, null);
      const status = b.gates[gate.id];
      if (!first && b.s >= gate.s) {
        first = true;
        assert.equal(status, 'half');
      }
      if (!second && b.s >= gate.end) {
        assert.ok(first);
        second = true;
        assert.equal(status, 'clean');
        assert.ok(run.events.some(e => e.type === 'gateClean'));
      }
      if (run.events.some(e => e.type === 'hit')) {
        assert.equal(turn, false);
        assert.ok(second);
        assert.equal(status, 'touched');
        assert.ok(run.events.some(e => e.type === 'gateTouched'));
        return;
      }
      if (b.s >= gate.end + 3.7) {
        assert.ok(first && second && turn);
        assert.equal(status, 'clean');
        return;
      }
    }
    assert.fail('Chưa ra hết cửa gắt');
  }, 2);
}

for (const furthest of [0, 4]) {
  const fresh = createRun({ level: 4, seed, start: null });
  const start = { ...fresh.state.checkpoint, section: furthest, anger: 56, clock: 200 };
  const exit = fresh.level.sections[2].end;
  fixture(furthest ? 'Quay lại trạm cũ vẫn giữ trạm xa nhất' : 'Vụt qua trạm vẫn lưu, khách bám khi rời trạm cộng 40 Giận', run => {
    // Cạ đá bằng mạn trái, khách bám nhưng xuồng vẫn tiến ra khỏi trạm.
    place(run, exit - 2, 0, { vx: 2.6 });
    let enter = false, gripping = false, leave = false;
    for (let k = 1; k <= 65; k++) {
      const prev = run.state.anger;
      const b = step(run);
      assert.ok(Math.hypot(b.vx, b.vy) > 1);
      if (run.events.some(e => e.type === 'gripStart')) {
        assert.ok(enter && !leave);
        assert.ok(run.events.some(e => e.type === 'hit' && e.kind === 'rock'));
        gripping = true;
      }
      if (gripping) assert.equal(b.trio.NPC.state, 'grip');
      assert.equal(b.result, null);
      assert.equal(b.checkpoint.section, Math.max(2, furthest));
      assert.equal(run.events.some(e => e.type === 'stationRest'), false);
      const station = run.events.find(e => e.type === 'stationEnter');
      if (station) {
        assert.equal(station.section, 2);
        assert.equal(station.saved, furthest === 0);
        assert.equal(enter, false);
        enter = true;
        if (furthest > 2) assert.equal(b.checkpoint.clock, start.clock);
        else assert.equal(b.checkpoint.clock, b.clock);
      }
      if (run.events.some(e => e.type === 'stationLeave')) {
        assert.ok(enter && gripping && !leave && b.s >= exit);
        assert.ok(Math.abs(b.anger - prev - 40) < 1e-7);
        leave = true;
      }
    }
    assert.ok(enter && leave);
  }, collisionCourse(fresh, exit + 2.7, 1.34), start);
}

for (const rested of [[], [2]]) {
  const start = { section: 4, anger: 55, clock: 250, cracks: 1, rested };
  fixture(`Quay về trạm cũ · ${rested.length ? 'vá lại' : 'nghỉ lần đầu'} vẫn hồi sinh ở trạm xa nhất`, run => {
    place(run, run.level.sections[2].start + 15, 0);
    for (let k = 1; k <= 120; k++) step(run);
    const rest = run.events.find(e => e.type === 'stationRest');
    if (rested.length) assert.equal(rest, undefined);
    else assert.equal(rest.section, 2);
    assert.equal(run.state.cracks, 0);
    assert.equal(run.state.checkpoint.section, 4);
    assert.equal(run.state.checkpoint.clock, start.clock);
    const next = createRun({ level: 4, seed: seed + 1, start: run.state.checkpoint });
    assert.equal(next.state.s, run.level.sections[4].start + 15);
  }, 4, start);
}

// node --test scripts/game/test-encounters.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, DT } from '../../src/game/run.mjs';
import { createRiver } from '../../src/game/river.mjs';
import { createWhirl, crossRhythm, rhythmRows, rhythmState } from '../../src/game/encounters.mjs';

const seeds = [100001, 777123, 20261223, 4291057];
const maps = seeds.map(seed => globalThis.MAP_DATA.buildCampaign(seed).levels);
const rivers = maps[0].map(createRiver);
const tiers = [[1, 2], [2, 2], [2, 3, 3], [3, 3, 3], [3, 3, 4], [4, 4, 4]];
const profile = ({ segment, tier, speed, inflow, limit, grace }) => ({ segment, tier, speed, inflow, limit, grace });

test('16 chặng tăng dần, 18 xoáy giữ cấp theo vị trí dù đổi seed', () => {
  let prev, count = 0;
  for (const [i, river] of rivers.entries()) {
    const segments = river.level.sections.filter(z => z.kind === 'segment');
    assert.equal(segments.length, tiers[i].length);
    for (const [index, z] of segments.entries()) {
      const group = river.whirls.filter(w => w.s >= z.start && w.s < z.end);
      assert.equal(group.length, i >= 4 && index === 1 ? 2 : 1);
      const w = group[0];
      assert.equal(w.segment, index);
      assert.equal(w.tier, tiers[i][index]);
      for (const other of group.slice(1)) assert.deepEqual(profile(other), profile(w));
      if (prev) {
        assert.ok(w.speed > prev.speed && w.inflow > prev.inflow, w.id);
        assert.ok((w.limit ?? Infinity) <= (prev.limit ?? Infinity), w.id);
        assert.ok((w.grace ?? Infinity) <= (prev.grace ?? Infinity), w.id);
      }
      if (w.tier === 1) assert.equal(w.limit, null);
      else assert.ok(w.limit > 0);
      if (w.tier <= 2) assert.equal(w.grace, null);
      if (w.tier === 3) assert.ok(w.grace > 0);
      if (w.tier === 4) assert.equal(w.grace, 0);
      prev = w;
      count += group.length;
    }
    const route = r => r.whirls.map(w => ({ id: w.id, s: w.s, ...profile(w) }));
    for (const levels of maps.slice(1)) assert.deepEqual(route(createRiver(levels[i])), route(river));
  }
  assert.equal(count, 18);
});

// Giữ thông số thật, đặt tâm trên trục x để kiểm chính xác các biên bán kính.
function fixture(...sources) {
  const whirls = sources.map((w, i) => ({ ...w, x: 100 + i * 200, s: 100 + i * 200, y: 0 }));
  const fsm = createWhirl(whirls), events = [];
  function tick(offset, extra = {}, index = 0) {
    const x = whirls[index].x + offset;
    return fsm.update({ x, y: 0, s: x, river: 0, yaw: 0, vx: 3, vy: 0, speed: 3, thrust: 100, ...extra },
      DT, (type, data) => events.push({ type, ...data }));
  }
  return { tick, events, get state() { return fsm.state; } };
}

test('Cảnh báo ở 45 m, vào dưới 10 m, kẹt dưới 5 m, lõi dưới 1,5 m. Sự kiện đúng thứ tự', () => {
  const f = fixture(rivers[2].whirls[1]);
  const check = (offset, phase) => { f.tick(offset); assert.equal(f.state.phase, phase); };
  check(-45.01, 'clear');
  check(-45, 'warning');
  check(-10, 'warning');
  check(-9.99, 'pull');
  check(-5, 'pull');
  check(-4.99, 'trap');
  check(-1.5, 'trap');
  check(-1.49, 'core');
  check(1.5, 'trap');
  check(5, 'escape');
  for (let i = 1; i < 60; i++) f.tick(6);
  check(9.99, 'pull');
  check(10, 'clear');
  check(11, 'clear');
  assert.deepEqual(f.events.map(e => e.phase ?? e.type),
    ['warning', 'vortexEnter', 'pull', 'trap', 'core', 'trap', 'escape', 'pull', 'vortexLeave']);
});

test('Chill cho đi xuyên lõi. Chỉ thưởng một lần cho máy có lực, đủ tốc và đi xuôi đúng hướng', () => {
  const f = fixture(rivers[0].whirls[0]);
  f.tick(-8);
  assert.equal(f.state.phase, 'surf');
  for (const invalid of [{ thrust: 0 }, { speed: .99, vx: .99 }, { yaw: Math.PI / 2 }, { vx: -3 }]) {
    for (let i = 0; i < 180; i++) {
      const { swallowed, stuck } = f.tick(-.5, invalid);
      assert.ok(!swallowed && !stuck);
      assert.equal(f.state.boost, 0);
      assert.equal(f.state.trap, 0);
    }
  }
  f.tick(-.5, { speed: 1, vx: 1 });
  assert.equal(f.state.boost, .9);
  for (let i = 1; i < 54; i++) {
    f.tick(0);
    assert.equal(f.state.phase, 'boost');
  }
  f.tick(.5);
  assert.equal(f.state.phase, 'surf');
  f.tick(11);
  f.tick(-2);
  assert.equal(f.state.phase, 'surf');
  assert.equal(f.events.filter(e => e.phase === 'boost').length, 1);
});

test('Ra khỏi vùng kẹt 59 bước vẫn cộng dồn, đủ 60 bước mới xóa. Sang xoáy khác bắt đầu lại', () => {
  const pair = rivers[4].whirls.filter(w => w.segment === 1);
  const f = fixture(...pair);
  for (let i = 0; i < 20; i++) f.tick(-4);
  const saved = f.state.trap;
  for (let i = 0; i < 59; i++) f.tick(-5);
  assert.equal(f.state.trap, saved);
  f.tick(-4);
  assert.equal(f.state.trap, saved + DT);
  for (let i = 0; i < 60; i++) f.tick(-5);
  assert.equal(f.state.trap, 0);
  for (let i = 0; i < 10; i++) f.tick(-4);
  f.tick(-4, {}, 1);
  assert.equal(f.state.trap, DT);
  assert.equal(f.state.id, pair[1].id);
  assert.deepEqual(f.events.slice(-3).map(e => [e.type, e.id]), [
    ['vortexLeave', pair[0].id], ['vortexEnter', pair[1].id], ['vortexPhase', pair[1].id],
  ]);
});

test('Mỗi xoáy từ cấp Vừa báo kẹt đúng bước hết hạn, không sớm một bước', () => {
  for (const w of rivers.flatMap(r => r.whirls).filter(w => w.tier >= 2)) {
    const f = fixture(w);
    const steps = Math.ceil(w.limit / DT - 1e-9);
    for (let i = 1; i <= steps; i++) {
      const { swallowed, stuck } = f.tick(w.tier === 2 ? 0 : 2);
      assert.equal(swallowed, false, w.id);
      assert.equal(stuck, i === steps, w.id);
    }
  }
});

test('Xoáy Lớn cho thoát lõi và đếm lại từ đầu. Tử thần nuốt ngay bước đầu tiên trong lõi', () => {
  for (const w of rivers.flatMap(r => r.whirls).filter(w => w.tier >= 3)) {
    const f = fixture(w);
    const steps = Math.max(1, Math.ceil(w.grace / DT - 1e-9));
    for (let i = 1; i < steps; i++) assert.equal(f.tick(-1).swallowed, false, w.id);
    assert.equal(f.tick(-1.5).swallowed, false);
    assert.equal(f.state.core, 0);
    for (let i = 1; i <= steps; i++) assert.equal(f.tick(-1).swallowed, i === steps, w.id);
  }
});

test('Màn 1 có đúng hai cặp đổi làn và đổi ga trên mọi seed. Qua sát biên vẫn tính', () => {
  for (const [first, ...later] of maps) {
    const rows = rhythmRows(first);
    assert.deepEqual(rows.map(m => m.s), [194, 206, 528, 540]);
    for (const level of later) assert.deepEqual(rhythmRows(level), []);
    for (const i of [0, 2]) {
      assert.equal(rows[i].y, -rows[i + 1].y);
      assert.ok(rows[i].high < rows[i + 1].low);
    }
    for (const row of rows) {
      assert.ok(Math.abs(row.y) > row.margin, 'Đi thẳng giữa sông không ăn thưởng');
      for (const [n, speed, onLine, onPace] of [
        [row.y - row.margin, row.low, true, true], [row.y + row.margin, row.high, true, true],
        [row.y - row.margin - .001, row.low, false, true], [row.y, row.high + .001, true, false],
        [row.y, row.low - .001, true, false], [0, 0, false, false],
      ]) {
        const events = [];
        const state = crossRhythm(rows, rhythmState(0, 0), row.s - .1, { s: row.s, n, speed },
          (type, e) => events.push({ type, ...e }));
        const hits = Number(onLine && onPace);
        assert.equal(state.passed, 1 << row.index);
        assert.equal(state.won, hits << row.index);
        assert.deepEqual(events, [{ type: 'rhythmRow', index: row.index, onLine, onPace, pair: false, hits }]);
      }
    }
  }
});

test('Chỉ hai hàng cùng cặp mới được tính. Quay lại không thể sửa hàng hụt hoặc nhận thưởng lần nữa', () => {
  for (let mask = 0; mask < 16; mask++) {
    const wins = mask.toString(2).padStart(4, '0');
    const state = rhythmState(15, mask);
    assert.equal(state.hits, wins.split('1').length - 1);
    assert.equal(state.pair, wins.startsWith('11') || wins.endsWith('11'));
  }
  const rows = rivers[0].markers, { s, y: n, low: speed } = rows[0];
  for (const startLane of [0, n]) {
    const once = crossRhythm(rows, rhythmState(0, 0), s - 1, { s, n: startLane, speed }, () => {});
    for (const [from, to] of [[s, s + 1], [s + 1, s - 1], [s - 1, s + 1]]) {
      assert.deepEqual(crossRhythm(rows, once, from, { s: to, n, speed }, assert.fail), once);
    }
  }
});

// Đặt xuồng trước vạch nửa bước, để run.step tự quyết định việc qua hàng và lưu trạm.
function cross(run, line, n, speed) {
  const s = line - speed * DT / 2;
  const { x, y, a } = run.river.place(s, n);
  Object.assign(run.hull.state, { x, y, s, n, yaw: a, river: a, omega: 0, speed,
    vx: speed * Math.cos(a), vy: speed * Math.sin(a) });
  run.hull.settle();
  const q = run.step();
  assert.ok(q.s >= line && !q.result);
  return q;
}

test('Phao mềm tạt 0,5 rad/s về khe khi sai làn, giảm 18% khi sai tốc, chỉ tác động một lần', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' khác ' + b);
  for (const levels of maps.slice(0, 2)) { // Hai seed có hướng khe đầu ngược nhau.
    const level = levels[0], [row] = rhythmRows(level);
    for (const n of [row.y, 0]) for (const speed of [1, 2, 4.5]) {
      const run = createRun({ level });
      const control = createRun({ level, start: { section: 0, rhythm: { passed: 1, won: 0 } } });
      const baseline = cross(control, row.s, n, speed);
      const q = cross(run, row.s, n, speed);
      near(q.omega - baseline.omega, n === row.y ? 0 : .5 * Math.sign(row.y));
      for (const key of ['speed', 'vx', 'vy']) near(q[key], baseline[key] * (speed === 2 ? 1 : .82));
      const [cx, cy] = run.hull.state.current;
      near(q.water, Math.hypot(q.vx - cx, q.vy - cy));
      near(q.water, Math.hypot(q.u, q.v));
      near(q.gripSpeed, Math.min(q.speed, q.water));
      const repeated = cross(run, row.s, n, speed);
      near(repeated.omega, baseline.omega);
      near(repeated.speed, baseline.speed);
    }
  }
});

test('Giảm tốc ở phao không gây va, nứt hay sốc ảo trong 15 bước kế tiếp', () => {
  const run = createRun({ level: maps[0][0] });
  const [row] = run.river.markers;
  let q = cross(run, row.s, 0, 4.5);
  assert.ok(4.5 - q.speed > .6, 'Chênh lệch phải đủ lớn để lộ lỗi nếu không bù đệm sốc');
  for (let i = 0; i <= 15; i++) {
    if (i) q = run.step();
    assert.ok(q.shock < .6);
    assert.equal(q.trio.NPC.state, 'sit');
    assert.equal(q.cracks, 0);
    assert.equal(run.hull.state.hit, null);
  }
});

test('Hụt một hàng cộng 12 Giận, qua đúng giảm 6 tới sàn 10, vượt lại không đổi Giận', () => {
  const run = createRun({ level: maps[0][0] });
  const [a, ...rest] = run.river.markers;
  const first = cross(run, a.s, 0, a.low + .2);
  assert.equal(first.anger, 22);
  assert.equal(first.sources.rhythm, 12);
  assert.equal(cross(run, a.s, a.y, a.low + .2).anger, 22);
  assert.ok(!run.events.some(e => e.type === 'rhythmRow'));
  for (const [i, row] of rest.entries()) {
    const q = cross(run, row.s, row.y, (row.low + row.high) / 2);
    assert.equal(q.anger, [16, 10, 10][i]);
  }
});

test('Trạm lưu cả hàng đạt và hàng hụt. Đổi seed đổi hướng phao vẫn giữ đúng kết quả cũ', () => {
  const run = createRun({ level: maps[0][0] });
  for (const row of run.river.markers) {
    cross(run, row.s, row.index === 2 ? 0 : row.y, row.index === 3 ? 2 : (row.low + row.high) / 2);
    assert.equal(run.events.filter(e => e.type === 'rhythmRow').length, 1);
  }
  const expected = { passed: 15, won: 3, hits: 2, pair: true };
  assert.deepEqual(run.state.rhythm, expected);
  const { checkpoint } = cross(run, 735, 0, 2);
  assert.equal(checkpoint.section, 2);
  assert.deepEqual(checkpoint.rhythm, expected);
  const resumed = createRun({ level: maps[1][0], start: checkpoint });
  assert.notEqual(run.river.markers[0].y, resumed.river.markers[0].y);
  assert.equal(resumed.state.s, 750);
  assert.deepEqual(resumed.state.rhythm, expected);
  assert.equal(resumed.river.whirls.find(w => w.s > resumed.state.s).tier, 2);
});

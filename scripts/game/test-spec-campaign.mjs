// Kiểm thử hộp đen theo đặc tả v0.5, Map v0.9, dòng nước v0.10 và cân bằng hai vai.
// Không lấy hệ số từ bộ mô phỏng.
// Chạy từ gốc dự án bằng node --test scripts/game/test-spec-campaign.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../src/map/levels.js';
import { createRun } from '../../src/game/run.mjs';
import { createRiver } from '../../src/game/river.mjs';
import { training } from '../../src/game/training.mjs';

const SEED = 20261223;
const DT = 1 / 60;
const levels = globalThis.MAP_DATA.buildCampaign(SEED).levels;
const neutral = { left: false, right: false, angle: 0 };

function tick(run, P1 = {}, P2 = {}) {
  run.step({ P1: { ...neutral, ...P1 }, P2: { ...neutral, pulls: 0, ...P2 } });
  return run.state;
}

function near(actual, expected, label, tolerance = 1e-7) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${label} nhận ${actual}, cần ${expected} ± ${tolerance}`);
}

// Đo tất cả ghềnh khi có cả dốc của các dòng bên cạnh, kể cả khi đổi seed.
for (const seed of [SEED, 100001]) {
  test(`Dòng nước · hai mét lõi mỗi ghềnh giữ đúng −5,04 m/s trên 6 màn · seed ${seed}`, () => {
    for (const level of globalThis.MAP_DATA.buildCampaign(seed).levels) {
      const river = createRiver(level);
      for (const f of river.rapids) {
        for (const s of [f.s + 8, f.s + 9, f.s + 10]) {
          for (const n of [-2, 0, 2]) {
            const p = river.place(s, n);
            const [vx, vy] = river.current(p.x, p.y, s);
            near(vx * Math.cos(p.a) + vy * Math.sin(p.a), -5.04, `${f.id} · s=${s}, n=${n}`);
          }
        }
      }
    }
  });
}

function scenario(label, body, level = 1, seed = SEED, start = null) {
  test(`${label} · màn ${level} · seed ${seed}`, () => {
    const run = createRun({ level, seed, start });
    try {
      body(run, seed === SEED ? levels[level - 1] : globalThis.MAP_DATA.buildCampaign(seed).levels[level - 1]);
    } catch (error) {
      error.message = `Bước ${run.state.tick} · ${error.message}`;
      throw error;
    }
  });
}

// Bến đi dài 30 m và nước lặng. Đo theo trục thân ở đầu bước,
// tránh giả định điểm xuất phát trên khúc cua có yaw bằng 0.
const local = (x, y, a) => [
  x * Math.cos(a) + y * Math.sin(a),
  y * Math.cos(a) - x * Math.sin(a),
];

for (const level of levels) {
  scenario('Bến đi · không thao tác thì xuồng đứng yên', run => {
    const { s, n, x, y, yaw, tick: initialTick } = run.state;
    assert.ok(s >= 0 && s <= 30);
    near(n, 0, 'Độ lệch ngang khi xuất phát', .01);
    for (let i = 1; i <= 60; i++) {
      const b = tick(run);
      assert.equal(b.tick, initialTick + i);
      assert.equal(b.result, null);
      near(b.x, x, 'x');
      near(b.y, y, 'y');
      near(b.yaw, yaw, 'Góc thân');
      near(Math.hypot(b.vx, b.vy), 0, 'Tốc độ bờ');
      near(b.omega, 0, 'Vận tốc góc');
    }
  }, level.id);
}

// Giữ ga cân bằng trên đoạn thẳng, tránh đổi ga vì bên lái đã làm lệch tốc độ.
function authority(speed, side, aim, row, motorAngle, full) {
  const run = createRun({ level: { ...training(), features: [] } });
  const u = speed - .7, target = Math.sqrt(45 * u ** 2 / (2500 * (1 - u / 12)));
  for (let i = 0; run.state.s < 62 && i < 9000; i++) {
    tick(run, {}, { left: i === 0, right: run.state.trio.P2.throttle < (run.state.speed < speed - .05 ? .9 : target) });
  }
  const start = run.state;
  assert.ok(Math.abs(start.speed - speed) < .15);
  for (let i = 0; i < 120; i++) {
    const b = tick(run, { left: row, angle: side * aim },
      { right: full || run.state.trio.P2.throttle < target, angle: side * motorAngle });
    near(b.trio.P2.angle, 0, 'Cần máy không điều hướng');
    near(b.helm, side * Math.min(40, aim, (i + 1) * 90 * DT), 'Góc lái P1');
  }
  return { degrees: side * (run.state.yaw - start.yaw) * 180 / Math.PI, drift: side * (run.state.n - start.n) };
}
for (const side of [-1, 1]) for (const speed of [2.5, 3.5, 4.05, 4.5]) {
  test(`Quyền đổi hướng · 2 giây ở ${speed} m/s · ${side > 0 ? 'trái' : 'phải'}`, () => {
    const aim = authority(speed, side, 40, false, 0, false);
    const sweep = authority(speed, side, 60, true, 0, false);
    const motor = authority(speed, side, 0, false, 40, true);
    assert.ok(aim.degrees > 0);
    // Khi P1 ngắm, đuôi xuồng dạt ngược do lực trên chân vịt. So hai
    // lượt cùng góc lái để đo phần tăng thêm do riêng mái chèo.
    assert.ok(sweep.degrees - aim.degrees >= 20 && sweep.drift - aim.drift >= .7,
      JSON.stringify({ aim, sweep }));
    assert.ok(sweep.degrees >= 1.25 * aim.degrees, JSON.stringify({ aim, sweep }));
    near(motor.degrees, 0, 'P2 hết ga không bẻ mũi');
    near(motor.drift, 0, 'P2 hết ga không dạt ngang');
    assert.deepEqual(authority(speed, side, 60, true, -40, false), sweep,
      'P2 rê ngược chiều không được chống lại cú quạt của P1');
  });
}

// Gia tốc được tính lại từ lực và mô men theo Tab 3, độc lập với vận tốc
// tương đối u, v của mô phỏng. Chỉ dùng công thức này trên nước lặng.
function expectMotion(before, after, { fx = 0, fy = 0, moment = 0 } = {}) {
  const [u, v] = local(before.vx, before.vy, before.yaw);
  const [du, dv] = local(after.vx - before.vx, after.vy - before.vy, before.yaw);
  const w = before.omega;
  const dragX = 45 * u * Math.abs(u);
  const dragY = 350 * v * Math.abs(v) + 150 * v;
  const dragW = 900 * w * Math.abs(w) + 300 * w + 400 * Math.abs(u) * w;
  near(du / DT, (fx - dragX) / 630, 'Gia tốc dọc');
  near(dv / DT, (fy - dragY) / 990, 'Gia tốc ngang');
  near((after.omega - w) / DT, (moment - dragW) / 2000, 'Gia tốc quay');
}

for (const direction of [-1, 1]) {
  scenario(`P2 dìm, tăng ga, P1 lái ${direction > 0 ? 'trái' : 'phải'} rồi P2 nhấc chân vịt`, run => {
    for (let k = 1; k <= 140; k++) {
      const previous = { ...run.state };
      const next = tick(run, { angle: direction * 40 }, { left: k === 1 || k === 121, right: true, angle: -direction * 40 });
      const p = next.trio.P2;
      const g = Math.min(1, k / 120);
      const depth = Math.max(0, Math.min(1, k / 15, (135 - k) / 15));
      const angle = direction * Math.min(40, 90 * k * DT);
      near(p.depth, depth, 'Độ dìm');
      near(p.throttle, g, 'Ga');
      near(p.angle, 0, 'Góc cần máy');
      near(next.helm, angle, 'Góc lái P1');
      const [u] = local(previous.vx, previous.vy, previous.yaw);
      const delta = angle * Math.PI / 360;
      const thrust = 2500 * g ** 2 * depth * Math.max(0, 1 - u / 12);
      const load = depth * Math.min(1100, 130 * Math.max(0, u) ** 2);
      expectMotion(previous, next, {
        fx: thrust - load * Math.sin(delta) ** 2,
        fy: -load * Math.sin(delta),
        moment: 2.4 * load * Math.sin(delta),
      });
      const heating = 14 * g ** 2 * (depth < .5 ? 2 : 1);
      const cooling = g < .2 ? 12 : depth < .5 ? 3 : 5;
      near(next.heat, Math.max(0, previous.heat + (heating - cooling) * DT), 'Nhiệt');
    }
  });
}

// Đo cả hai thành phần lực khi có trớn. Dưới 1 m/s lực quạt tỉ lệ
// với tốc độ dọc. Giữ góc sau cú bấm để tách nhịp quạt 0,4 s khỏi lái liên tục.
for (const [angle, fy] of [
  [0, 0], [10, 560 * 2 / 9], [20, 560 * 4 / 9],
  [45, 560], [-45, -560], [60, 560], [90, 560], [120, 560], [155, 0],
]) {
  for (const launch of [60, 120]) {
    scenario(`Quạt ${angle}° · 0,4 giây rồi nghỉ · đã tăng ga ${launch} bước`, run => {
      for (let i = 0; i < launch; i++) tick(run, {}, { left: i === 0, right: true });
      assert.equal(run.state.speed < 1, launch === 60);
      for (let k = 1; k <= 37; k++) {
        const before = run.state;
        const after = tick(run, { left: k === 1, angle });
        const helm = Math.abs(angle) > 120 ? 0 : Math.sign(angle) * Math.min(Math.abs(angle), 40, 90 * k * DT);
        near(after.helm, helm, 'Góc lái');
        const [u] = local(before.vx, before.vy, before.yaw);
        const g = launch / 120 - k / 300;
        const thrust = 2500 * g ** 2 * Math.max(0, 1 - u / 12);
        const load = Math.min(1100, 130 * Math.max(0, u) ** 2);
        const delta = helm * Math.PI / 360;
        const lateral = load * Math.sin(delta);
        const sweep = k <= 24 ? fy * Math.max(0, Math.min(1, u)) : 0;
        expectMotion(before, after, {
          fx: thrust - load * Math.sin(delta) ** 2,
          fy: sweep - lateral,
          moment: 1.75 * sweep + 2.4 * lateral,
        });
      }
    });
  }
}

scenario('Máy khô · nhả hết ga trong 5 giây, không tạo lực khi chưa dìm', run => {
  for (let k = 1; k <= 420; k++) {
    const before = { ...run.state };
    const after = tick(run, {}, { right: k <= 120 });
    const g = k <= 120 ? k / 120 : 1 - (k - 120) / 300;
    near(after.trio.P2.throttle, g, 'Ga');
    near(after.trio.P2.depth, 0, 'Độ dìm');
    expectMotion(before, after);
  }
});

scenario('P2 · nhấc khi nhả ga mới có lực hãm, không kéo xuồng chạy ngược', run => {
  for (let i = 0; i < 120; i++) tick(run, {}, { left: i === 0, right: true });
  let capped = false, linear = false;
  for (let k = 1; k <= 360; k++) {
    const before = run.state;
    const after = tick(run, {}, { left: k === 1 });
    const [u] = local(before.vx, before.vy, before.yaw);
    const depth = Math.max(0, 1 - k / 15);
    const throttle = Math.max(0, 1 - k / 300);
    const thrust = 2500 * throttle ** 2 * depth * Math.max(0, 1 - u / 12);
    const brake = (1 - depth) * Math.min(900, 500 * u);
    capped ||= brake === 900;
    linear ||= depth === 0 && brake < 900 && brake > 0;
    assert.equal(after.brake, true);
    assert.ok(after.s >= before.s);
    expectMotion(before, after, { fx: thrust - brake });
  }
  assert.ok(capped && linear, 'Cần thử cả giới hạn 900 N và vùng tuyến tính');
  assert.ok(run.state.speed < .05);
  assert.equal(tick(run, {}, { left: true }).brake, false, 'Dìm lại phải hết phanh');
});

for (const input of [{ angle: 90, right: true }, { angle: 121 }, { angle: -121 }]) {
  scenario(`P1 · đưa lái về giữa khi ${input.right ? 'chống' : 'ngắm ' + input.angle + '°'}`, run => {
    for (let i = 0; i < 60; i++) tick(run, { angle: 50 }, { left: i === 0, right: true });
    near(run.state.helm, 40, 'Kẹp 40°');
    for (let i = 1; i <= 60; i++) {
      const b = tick(run, input, { right: true, angle: 40 });
      near(b.helm, Math.max(0, 40 - i * 90 * DT), 'Về giữa ở 90° mỗi giây');
    }
  });
}

const events = run => run.events.map(e => e.type);

function overheat(run) {
  for (let k = 1; k <= 360; k++) {
    const b = tick(run, {}, { right: true });
    if (events(run).includes('sputter')) {
      near(b.heat, 100, 'C1 khi nhiệt đầy');
      assert.deepEqual(b.trio.P2.causes, ['C1']);
      return;
    }
    assert.equal(b.result, null);
  }
  assert.fail('Không xuất hiện C1 dù đã giữ ga khô 6 giây');
}

scenario('C1 · nhả ga kịp cứu máy, máy yếu và không tắt', run => {
  overheat(run);
  const p = tick(run).trio.P2;
  assert.ok(events(run).includes('rescued'));
  assert.ok(!events(run).includes('stall'));
  assert.equal(p.weak, true);
  assert.deepEqual(p.causes, []);
  assert.ok(['running', 'hot'].includes(p.state));
});

scenario('C1 · giữ ga đến lúc chết máy phải báo tắt, kể cả khi tay đã giữ cần giật', run => {
  overheat(run);
  for (let k = 0; k < 90; k++) {
    const p = tick(run, {}, { right: true }).trio.P2;
    assert.ok(!events(run).includes('rescued'), 'Giữ ga liên tục khi C1 mà phát sự kiện cứu máy');
    if (p.clip === 'P2.stall') {
      assert.ok(events(run).includes('stall'), 'Thiếu sự kiện tắt máy');
      near(p.throttle, 0, 'Ga khi máy tắt');
      return;
    }
  }
  assert.fail('Không tắt máy sau C1');
});

scenario('Giật dây · bốn cú riêng biệt mới nổ lại, giữ nguyên bộ đếm không tính thêm', run => {
  overheat(run);
  for (let k = 0; k < 90; k++) tick(run, {}, { right: true });
  assert.equal(tick(run).trio.P2.state, 'dead');
  let count = 0;
  for (let k = 1; k <= 120; k++) {
    const pulls = Math.floor(k / 30);
    const p = tick(run, {}, { right: true, pulls }).trio.P2;
    count += events(run).filter(e => e === 'pull').length;
    assert.equal(count, pulls);
    if (pulls < 4) {
      assert.ok(!events(run).includes('restart'));
      assert.equal(p.pulls, pulls);
    } else {
      assert.ok(events(run).includes('restart'));
      assert.equal(p.state, 'restart');
    }
  }
});

// Cua đầu được nới lên R90. Bẻ phải để cắt bờ cát trong cùng khoảng đo.
// Dùng sự kiện thay cho mốc bước cố định để cú cứu luôn đến sau lúc máy bị kẹt.
function jam(run) {
  for (let k = 1; k <= 600; k++) {
    const state = tick(run, { angle: -12 }, { left: k === 1, right: true });
    if (events(run).includes('sputter')) {
      assert.deepEqual(state.trio.P2.causes, ['C2']);
      assert.ok(state.trio.P2.depth > 0 && state.trio.P2.throttle > .3);
      return;
    }
    assert.equal(state.result, null);
  }
  assert.fail('Không xuất hiện C2 trên đường cắt bờ cát');
}

for (const rescue of ['nhả ga', 'nhấc chân vịt']) {
  scenario(`C2 · cứu máy bằng cách ${rescue}`, run => {
    jam(run);
    for (let k = 0; k < 10; k++) tick(run, {}, { right: true });
    const lift = rescue === 'nhấc chân vịt';
    const p = tick(run, {}, { left: lift, right: lift }).trio.P2;
    assert.ok(events(run).includes('rescued'));
    assert.deepEqual(p.causes, []);
    assert.ok(['running', 'hot'].includes(p.state));
  });
}

scenario('C2 · không cứu thì máy tắt đúng một lần', run => {
  jam(run);
  let stalls = 0;
  for (let k = 0; k < 90; k++) {
    tick(run, {}, { right: true });
    assert.ok(!events(run).includes('rescued'), 'Không thao tác cứu nhưng lại báo cứu thành công');
    stalls += events(run).filter(e => e === 'stall').length;
  }
  assert.equal(stalls, 1);
});

scenario('F5 · giữ ga lái vào bờ và nằm yên trên cát', run => {
  jam(run);
  for (let k = 0; k < 450; k++) {
    const b = tick(run, {}, { right: true });
    if (b.result) {
      assert.equal(b.result, 'F5');
      assert.ok(events(run).includes('fail'));
      assert.ok(Math.hypot(b.vx, b.vy) < 1);
      assert.equal(b.anger, 10, 'Bám ở tốc độ cao không tự cộng giận');
      return;
    }
  }
  assert.fail('Mắc cạn kéo dài nhưng lượt chưa kết thúc');
});

// Dựng dữ liệu lưu mới từ một checkpoint công khai, không ghi vào run.state.
function saved(level, section, values = {}) {
  const fresh = createRun({ level, seed: SEED, start: null });
  return { ...structuredClone(fresh.state.checkpoint), section, fails: 1, ...values };
}

const nextSeed = 4291057;
for (const original of levels) {
  for (const [index, rest] of original.sections.entries()) {
    if (rest.kind !== 'rest') continue;
    const start = saved(original.id, index, { anger: 86, clock: 271, ducksKilled: 2, fails: 2 });
    scenario(`Đổi seed · hồi sinh đúng trạm s=${rest.start + 15}`, (run, map) => {
      const b = run.state;
      assert.equal(map.seed, nextSeed);
      assert.deepEqual(map.sections, original.sections);
      assert.deepEqual(map.bends, original.bends);
      assert.notDeepEqual(map.features.filter(f => f.s >= rest.end), original.features.filter(f => f.s >= rest.end));
      near(b.s, rest.start + 15, 'Tâm trạm', .01);
      near(b.n, 0, 'Tâm ngang', .01);
      near(Math.hypot(b.vx, b.vy), 0, 'Vận tốc khi hồi sinh');
      near(b.omega, 0, 'Vận tốc quay khi hồi sinh');
      near(b.clock, 271, 'Đồng hồ thường không cộng 10 giây khi thua');
      near(b.anger, 70, 'Trần giận sau hồi sinh');
      assert.equal(b.ducksKilled, 2);
      assert.equal(b.checkpoint.section, index);
      assert.equal(b.result, null);
      if (map.id >= 3) near(b.deadline, map.deadline, 'Giờ hẹn của seed mới');
    }, original.id, nextSeed, start);
  }
}

// B-79 · tại trạm, đồng hồ và điểm phạt quá giờ cùng tiếp tục.
const late = saved(3, 2, { anger: 66, cracks: 1, clock: 900 });
scenario('Trạm · sửa nứt và hạ giận đúng một lần sau 120 bước, quá giờ vẫn tính', run => {
  let rests = 0;
  for (let i = 1; i <= 300; i++) {
    const b = tick(run);
    rests += events(run).filter(e => e === 'stationRest').length;
    assert.equal(rests, i >= 120 ? 1 : 0);
    assert.equal(b.cracks, i >= 120 ? 0 : 1);
    near(b.clock, 900 + i * DT, 'Đồng hồ khi đứng tại trạm');
    near(b.anger, 66 + 2 * i * DT - (i >= 120 ? 25 : 0), 'Giận tại trạm');
    assert.equal(b.result, null);
  }
  const restored = createRun({ level: 3, seed: SEED, start: structuredClone(run.state.checkpoint) });
  const previous = restored.state.anger;
  for (let i = 1; i <= 150; i++) {
    const b = tick(restored);
    near(b.anger, previous + 2 * i * DT, `Hồi sinh tại trạm đã nghỉ, bước ${i}`);
  }
}, 3, nextSeed, late);

scenario('Quá giờ · chỉ cộng tới 90, không tự gây F8', run => {
  for (let i = 1; i <= 720; i++) {
    const b = tick(run);
    near(b.anger, Math.min(90, 70 + 2 * i * DT), 'Giận do trễ hẹn');
    assert.equal(b.result, null);
  }
}, 3, nextSeed, saved(3, 2, { anger: 86, clock: 900, rested: [2] }));

scenario('Trạm · giận không thể hạ dưới 10', run => {
  for (let i = 1; i <= 180; i++) {
    const b = tick(run);
    assert.ok(b.anger >= 10, `Giận xuống dưới 10, còn ${b.anger}`);
    if (i >= 120) near(b.anger, 10, 'Sàn giận');
  }
}, 1, nextSeed, saved(1, 2, { anger: 22, clock: 200 }));

// Các ca dưới đây chỉ gửi đầu vào chuột. Hướng tiếp tuyến tính từ các cung
// tròn của Map v0.9. Cố ý lái qua vật cản thay vì dùng bot của trò chơi.
function tangent(map, s) {
  let a = 0;
  for (const bend of map.bends) {
    if (s <= bend.start) break;
    const arc = Math.min(s, bend.end) - bend.start;
    a += (bend.direction === 'left' ? arc : -arc) / bend.radius;
  }
  return a;
}

function steer(run, map, offset, throttle, { look = 13, center = .18, damping = .75, gain = 88, starter } = {}) {
  const { s, n, yaw, omega, trio, tick: t } = run.state;
  const desired = tangent(map, s + look) - Math.atan(center * (n - offset));
  const diff = desired - yaw - damping * omega;
  const angle = gain * Math.atan2(Math.sin(diff), Math.cos(diff));
  const restart = starter && ['dead', 'pulling'].includes(trio.P2.state);
  if (restart && (t + 1) % 19 === 0) starter.pulls++;
  return tick(run, { angle: Math.min(40, Math.max(-40, angle)) }, {
    left: t === 0,
    right: Boolean(restart) || trio.P2.throttle < throttle,
    pulls: starter?.pulls ?? 0,
  });
}

for (const cracks of [0, 2]) {
  const expected = cracks === 2 ? 'F2' : 'F1';
  scenario(`Ưu tiên khi trễ hẹn · va ở cửa gắt với ${cracks} vết nứt cũ → ${expected}`, (run, map) => {
    const starter = { pulls: 0 };
    for (let k = 1; k <= 2100; k++) {
      const before = run.state.anger;
      // Cùng đường vào hàng đá ở cả hai ca. Chỉ số vết nứt cũ khác nhau.
      const b = steer(run, map, 1, .76, { starter });
      if (!b.result) continue;
      const hit = run.events.find(e => e.type === 'hit');
      const fail = run.events.find(e => e.type === 'fail');
      assert.ok(b.clock > b.deadline && before >= 90 && before < 100);
      assert.equal(hit?.kind, 'gate');
      assert.ok(hit.effective >= 2.5 && hit.effective < 3.5);
      assert.equal(b.cracks, cracks + 1);
      assert.equal(b.anger, 100);
      assert.equal(b.trio.NPC.grip, 0);
      assert.equal(b.result, expected);
      assert.deepEqual(fail.also, cracks === 2 ? ['F1', 'F8'] : ['F8']);
      return;
    }
    assert.fail('Chưa chạm hàng đá cửa gắt');
  }, 3, 100008, saved(3, 4, { clock: 1100, anger: 70, rested: [4], cracks }));
}

scenario('Quá tốc độ · cảnh báo sau 3 giây, thêm 2 giây rồi cộng 4 Giận mỗi giây', (run, map) => {
  let fast = 0;
  let warned = 0;
  for (let k = 1; k <= 700; k++) {
    const b = steer(run, map, 0, .9);
    fast = Math.min(Math.hypot(b.vx, b.vy), Math.hypot(b.u, b.v)) > 4.5 ? fast + 1 : 0;
    warned += events(run).filter(e => e === 'overspeed').length;
    assert.equal(warned, fast > 180 ? 1 : 0);
    if (fast <= 300) near(b.anger, 10, 'Chưa hết thời gian hạ ga');
    if (fast === 360) {
      near(b.anger, 14, 'Quá tốc độ trong 6 giây', 4 * DT + 1e-7);
      return;
    }
  }
  assert.fail('Chưa đủ thời gian chạy nhanh ở đầu màn');
}, 4);

for (const clock of [160, 1250]) {
  const late = clock > levels[5].deadline;
  scenario(late ? 'F4 trước F8 · vịt thứ ba khiến Giận chạm 100' : 'F4 · vịt thứ ba cộng 15 Giận', (run, map) => {
    let scare, flock;
    for (let k = 1; k <= 2300; k++) {
      const previous = run.state.anger;
      // Gần cuối luồng xuôi, lái bù sang phải để dòng ngang không đẩy
      // xuồng lên cát trước khi chạm đàn vịt ở s = 1808 m.
      const offset = run.state.s < 1740 ? 0 : -5;
      const b = steer(run, map, offset, .72, { look: 30, center: .06, damping: 1, gain: 100 });
      const alarm = run.events.find(e => e.type === 'duckScare');
      if (alarm) {
        scare = k;
        flock = alarm.flock;
      }
      if (!b.result) continue;
      assert.equal(b.result, 'F4');
      const death = run.events.find(e => e.type === 'duckDead');
      const failure = run.events.find(e => e.type === 'fail');
      assert.equal(death?.flock, flock);
      assert.ok(k > scare);
      assert.equal(b.ducksKilled, 3);
      near(b.anger, Math.min(100, previous + 15), 'Giận vì vịt chết');
      assert.deepEqual(failure.also, late ? ['F8'] : []);
      return;
    }
    assert.fail('Chưa đâm phải vịt thứ ba');
  }, 6, 100006, saved(6, 4, { clock, anger: 70, ducksKilled: 2, rested: [4] }));
}

for (const [offset, gas, reason] of [[-.9, .8, 'F1'], [2, .84, 'F2']]) {
  scenario(`${reason} · va trâu, xét vỡ trước rơi khách`, (run, map) => {
    for (let k = 1; k <= 1250; k++) {
      const b = steer(run, map, offset, gas);
      if (!b.result) continue;
      const contact = run.events.find(e => e.type === 'hit');
      const failure = run.events.find(e => e.type === 'fail');
      assert.equal(contact?.kind, 'buffalo');
      assert.equal(contact.blocked, false);
      assert.equal(contact.effective >= 3.5, reason === 'F2');
      near(failure.shock, 1.2 * contact.effective, 'Độ sốc của cú va trực diện');
      assert.ok(failure.shock >= 3);
      assert.equal(b.trio.NPC.grip, 0);
      assert.equal(b.result, reason);
      assert.equal(failure.code, reason);
      if (reason === 'F2') assert.ok(failure.also.includes('F1'));
      assert.equal(b.cracks, 1);
      near(b.sources.crack, 10, 'Một vết nứt cộng 10 Giận');
      return;
    }
    assert.fail('Chưa gặp trâu ở đầu màn');
  }, 4);
}

scenario('Trâu · mỗi chu kỳ chỉ báo bọt và trồi lên một lần', (run, map) => {
  const seen = new Set();
  for (let k = 1; k <= 885; k++) {
    steer(run, map, 2, .68);
    for (const e of run.events.filter(e => e.type === 'buffaloRise')) {
      const key = `${e.id} ${e.stage}`;
      assert.ok(!seen.has(key), `Cảnh báo lặp ngay trong một chu kỳ, ${key}`);
      seen.add(key);
    }
  }
  assert.equal(seen.size, 2);
}, 4);

// Cùng đường va bên sườn đá ở màn 4 cho cả C3 và F8 khi quá giờ.
const rockOffset = .25;
scenario('C3 · va đá từ 2 m/s, nhả ga và nhấc chân vịt vẫn tắt sau 1 giây', (run, map) => {
  let hit;
  for (let k = 0; k < 1450; k++) {
    const b = steer(run, map, rockOffset, .68);
    hit = run.events.find(e => e.type === 'hit' && e.kind === 'rock');
    if (!hit) continue;
    assert.ok(hit.effective >= 2 && hit.effective < 2.5);
    assert.deepEqual(b.trio.P2.causes, ['C3']);
    assert.equal(b.trio.NPC.state, 'grip');
    assert.equal(b.result, null);
    break;
  }
  assert.ok(hit, 'Chưa va đá');
  for (let k = 1; k <= 60; k++) {
    const b = tick(run, {}, { left: k === 1 });
    assert.ok(!events(run).includes('rescued'));
    assert.equal(events(run).includes('stall'), k === 60);
    if (k === 60) assert.equal(b.trio.P2.state, 'dead');
  }
}, 4, SEED, saved(4, 4));

scenario('Ống xả · dính bẩn cộng 25 Giận một lần, đủ 5 giây êm mới hồi', (run, map) => {
  let dirtyAt = null;
  for (let k = 1; k <= 1700; k++) {
    const b = steer(run, map, -2, .69);
    if (events(run).includes('dirty')) {
      assert.equal(dirtyAt, null, 'Tính dính bẩn hai lần cùng một ống');
      dirtyAt = k;
      assert.equal(b.trio.NPC.state, 'sit');
    }
    if (dirtyAt === null) continue;
    const elapsed = k - dirtyAt;
    if (elapsed < 300) near(b.anger, 35, 'Giận do dính nước bẩn');
    if (elapsed === 360) near(b.anger, 34, 'Đi êm hồi 1 điểm mỗi giây', DT + 1e-7);
  }
  assert.ok(dirtyAt !== null && dirtyAt <= 1340, 'Chưa đủ hành trình qua ống xả');
}, 4, 100001);

for (const [level, section, offset, result, also] of [
  [4, 4, rockOffset, 'F8', []],
  [3, 2, .8, 'F2', ['F1', 'F8']],
]) {
  scenario(`Quá giờ rồi va đá · ${[result, ...also].join(' trước ')}`, (run, map) => {
    for (let k = 1; k <= 1450; k++) {
      const before = run.state.anger;
      const b = steer(run, map, offset, .68);
      if (!b.result) continue;
      const fail = run.events.find(e => e.type === 'fail');
      near(before, 90, 'Quá giờ chỉ đẩy Giận đến 90');
      assert.ok(events(run).includes('crack'));
      near(b.anger, 100, 'Vết nứt đẩy Giận đến 100');
      assert.equal(b.result, result);
      assert.deepEqual(fail.also, also);
      return;
    }
    assert.fail('Không va đá trong khoảng dự kiến');
  }, level, SEED, saved(level, section, { anger: 70, clock: 1100, rested: [section] }));
}

// Điểm đặt nhân tạo ở bến đến chỉ dùng để cô lập phép chấm sao.
// Không phải một checkpoint do trò chơi tự lưu.
for (const [level, anger, ducksKilled, fails, stars, won = 15] of [
  [1, 40, 0, 0, 3, 3],
  [1, 40, 0, 0, 3, 12],
  [1, 40, 0, 0, 2, 6],
  [1, 40, 0, 0, 2, 0],
  [1, 40.01, 0, 0, 2],
  [1, 10, 1, 0, 2],
  [1, 10, 0, 1, 2],
  [2, 10, 0, 0, 1],
  [3, 10, 0, 0, 1],
]) {
  const finish = levels[level - 1].sections.findIndex(s => s.kind === 'finish');
  const rhythm = level === 1 ? { passed: 15, won } : undefined;
  const rows = rhythm ? 'hàng phao ' + won.toString(2).padStart(4, '0') : 'chưa qua cửa';
  scenario(`Bến đến · Giận ${anger}, ${ducksKilled} vịt, ${fails} lần thua, ${rows} → ${stars} sao`, run => {
    for (let k = 1; k < 120; k++) assert.equal(tick(run).result, null);
    const b = tick(run);
    assert.equal(b.result, 'win');
    assert.ok(events(run).includes('win'));
    if (rhythm) assert.equal(run.events.find(e => e.type === 'win').synced, [3, 12, 15].includes(won));
    assert.equal(b.stars, stars);
    near(b.anger, anger, 'Đứng yên ở bến đến');
  }, level, SEED, saved(level, finish, { clock: 123, anger, ducksKilled, fails, rhythm }));
}

// 'clean', 'half' và 'touched' lấy từ lượt thật xuyên cửa trong test-spec-fixtures.mjs.
const cleared = level => Object.fromEntries(level.features.filter(f => f.type === 'gate').map(f => [f.id, 'clean']));
const arrival = levels[2].sections.findIndex(s => s.kind === 'finish');
// B-79 · "chỉ ngừng khi đang đứng yên để hoàn tất ở bến đến" áp dụng
// cho cả đồng hồ giờ hẹn và Giận. Hai phép đo độc lập để tránh che lỗi nhau.
for (const field of ['clock', 'anger']) {
  const start = saved(3, arrival, { clock: 900, anger: 65 });
  scenario(`B-79 · đến trễ và đã đỗ, ${field === 'clock' ? 'đồng hồ ngừng chạy' : 'Giận ngừng tăng'}`, run => {
    for (let k = 1; k <= 120; k++) {
      const b = tick(run);
      near(Math.hypot(b.vx, b.vy), 0, 'Tốc độ tại bến');
      near(b[field], start[field], field);
      assert.equal(b.result, k === 120 ? 'win' : null);
    }
  }, 3, SEED, start);
}

// B-79 dừng giờ hẹn ở bến. Chỉ cộng phạt 10 s/lượt vào đồng hồ chấm sao.
for (const [fails, lateTicks, stars] of [[0, 0, 3], [1, 0, 2], [1, 1, 1], [2, 1, 1]]) {
  const level = levels[2];
  const clock = level.deadline - 10 * fails + lateTicks * DT;
  scenario(`Giờ chấm sao · ${fails} lượt thua, trễ ${lateTicks} bước`, run => {
    for (let i = 1; i <= 120; i++) tick(run);
    assert.equal(run.state.result, 'win');
    near(run.state.clock + 10 * fails, level.deadline + lateTicks * DT, 'Đồng hồ chấm sao');
    const win = run.events.find(e => e.type === 'win');
    assert.equal(win.fails, fails);
    assert.equal(win.clean, true);
    assert.equal(win.punctual, lateTicks === 0);
    assert.equal(run.state.stars, stars);
  }, 3, SEED, saved(3, arrival, { clock, fails, gates: cleared(level) }));
}

for (const [lastGate, stars] of [['clean', 3], ['touched', 1], ['half', 1]]) {
  const level = levels[1];
  const finish = level.sections.findIndex(s => s.kind === 'finish');
  const gates = cleared(level);
  gates[Object.keys(gates).at(-1)] = lastGate;
  scenario(`Màn 2 không giới hạn giờ · trạng thái cửa cuối ${lastGate} → ${stars} sao`, run => {
    for (let i = 1; i <= 120; i++) tick(run);
    assert.equal(run.state.result, 'win');
    assert.equal(run.state.stars, stars);
  }, 2, SEED, saved(2, finish, { fails: 0, clock: 2000, gates }));
}

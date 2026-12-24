import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVoice, LINES } from '../../src/game/lines.mjs';

const DT = 1 / 60;
function fixture(seed = 20261223) {
  const voice = createVoice(seed);
  const state = {
    tick: 0, x: 0, y: 0, yaw: 0, vx: 0, vy: 0, omega: 0, u: 0, v: 0,
    s: 0, n: 0, cracks: 0, paddleBroken: false, heat: 0, anger: 10,
    ducksKilled: 0, sand: false, vortex: null, wind: 0, rain: false,
    station: null, clock: 0, deadline: 300, result: null, stars: 0,
    trio: {
      P1: { state: 'idle', clip: 'P1.idle', angle: 0 },
      P2: { state: 'running', clip: 'P2.idle', angle: 0, throttle: 0, depth: 0 },
      NPC: { state: 'sit', clip: 'NPC.sit', mood: 1, grip: 1, anchor: null }
    }
  };
  function step(dt, ...events) {
    state.tick += Math.round(dt * 60);
    state.clock += dt;
    return voice.step(dt, { state, events: events.map(e => typeof e === 'string' ? { type: e } : e) });
  }
  return { state, step, voice };
}

test('Tab 4 · mỗi mã C01–C49 có nội dung, tín hiệu, thứ tự và thời lượng', () => {
  const names = Array.from({ length: 49 }, (_, i) => 'C' + String(i + 1).padStart(2, '0'));
  assert.deepEqual(LINES.map(l => l.id).filter(id => /^C\d+$/.test(id)).sort(), names);
  assert.equal(new Set(LINES.map(l => l.id)).size, LINES.length);
  for (const entry of LINES) {
    assert.ok(typeof entry.on === 'string' && entry.on);
    assert.ok(Number.isFinite(entry.priority));
    assert.ok(Number.isFinite(entry.cooldown) && entry.cooldown >= 0);
    assert.ok(Number.isFinite(entry.seconds) && entry.seconds > 0 && entry.seconds <= 2.5);
    assert.ok(Array.isArray(entry.text) && entry.text.length);
    for (const text of entry.text) {
      assert.equal(typeof text, 'string');
      assert.ok(text.trim());
      assert.equal(text, text.normalize('NFC'));
    }
  }
});

const speed = ['C01', 'C02', 'C21', 'C22', 'C23'];
const hanging = ['C03', 'C04', 'C24', 'C25', 'C26'];
const spray = ['C05', 'C27', 'C28', 'C29', 'C30'];
const ducks = ['C07', 'C08', 'C31', 'C32', 'C33'];
const crack = ['C09', 'C34', 'C35', 'C36', 'C37'];
const late = ['C13', 'C42', 'C43', 'C44', 'C45'];
const sway = ['C18', 'C38', 'C39', 'C40', 'C41'];
const rest = ['C17', 'C46', 'C47', 'C48', 'C49'];

function check(line, ids) {
  assert.ok(line && ids.includes(line.id), JSON.stringify({ line, ids }));
  const entry = LINES.find(l => l.id === line.id);
  assert.deepEqual(line, { id: entry.id, text: entry.text[0], seconds: entry.seconds });
  return line.id;
}

test('Tab 4.5 · chạy đủ cả 49 mã từ đúng điều kiện, không lặp khi chưa hết nhóm', () => {
  const reached = new Set();
  for (const [type, ids] of [['overspeed', speed], ['gripStart', hanging], ['dirty', spray],
    ['duckDead', ducks], ['crack', crack], ['overdue', late], ['sway', sway], ['stationRest', rest]]) {
    const { state, step } = fixture();
    const draws = [];
    for (let i = 0; i < ids.length; i++) {
      state.section = { id: i };
      state.station = i;
      if (type === 'duckDead') state.ducksKilled++;
      if (type === 'gripStart') {
        state.trio.NPC.state = 'sit';
        state.u = state.vx = 2.01;
        step(DT);
        state.trio.NPC.state = 'grip';
      }
      const id = check(step(4, type), ids);
      draws.push(id);
      reached.add(id);
    }
    assert.deepEqual(new Set(draws), new Set(ids));
    if (type === 'duckDead') assert.equal(draws[0], 'C07');
    if (type === 'overdue') assert.equal(draws[0], 'C13');
  }
  for (const [id, type] of [['C06', 'dirty'], ['C10', 'paddleBreak'], ['C11', 'stationLeave'],
    ['C12', 'mood'], ['C14', 'fail'], ['C15', 'fail'], ['C16', 'climbDone'],
    ['C19', 'boostEnter'], ['C20', 'stationEnter']]) {
    const { state, step } = fixture();
    if (id === 'C06' || id === 'C11') state.trio.NPC.state = 'grip';
    if (id === 'C12') state.anger = 90;
    if (id === 'C14') state.result = 'F1';
    if (id === 'C15') state.result = 'F8';
    reached.add(check(step(DT, type), [id]));
  }
  assert.equal(reached.size, 49);
});

test('Cùng seed và đầu vào cho cùng bản phát lại, không nhắc lại sát đầu vòng xáo', () => {
  function sequence(seed) {
    const { step } = fixture(seed);
    return Array.from({ length: 25 }, () => check(step(4, 'overspeed'), speed));
  }
  const original = sequence(42);
  assert.deepEqual(sequence(42), original);
  assert.notDeepEqual(sequence(43), original);
  for (let i = 0; i < 25; i += 5) assert.deepEqual(new Set(original.slice(i, i + 5)), new Set(speed));
  for (let i = 1; i < 25; i++) assert.notEqual(original[i], original[i - 1]);
});

test('Chỉ câu đã phát mới tiêu thụ lượt xáo, vịt thứ hai không dùng C07', () => {
  const a = fixture(), b = fixture();
  a.state.sputterIn = 1.5;
  assert.equal(a.step(DT, 'overspeed'), null);
  a.state.sputterIn = null;
  assert.deepEqual(a.step(3, 'overspeed'), b.step(3, 'overspeed'));
  a.state.ducksKilled = 2;
  for (let i = 0; i < 15; i++) check(a.step(4, 'duckDead'), ducks.slice(1));
});

test('Giãn cách đúng 4 s, chờ đúng 2 s còn hiệu lực, trễ một tick thì bỏ', () => {
  for (const hz of [30, 60, 120]) {
    const { step } = fixture();
    check(step(0, 'paddleBreak'), ['C10']);
    for (let i = 1; i < 4 * hz; i++) {
      const events = i === 2 * hz ? ['dirty'] : [];
      assert.equal(step(1 / hz, ...events), null);
    }
    check(step(1 / hz), spray);
    assert.equal(step(2 - 1 / hz, 'dirty'), null);
    assert.equal(step(2 + 1 / hz), null);
    assert.equal(step(20), null);
  }
});

test('Chỉ giữ một yêu cầu có ưu tiên cao nhất, không phát đuôi các câu đã thua', () => {
  const { step } = fixture();
  check(step(DT, 'crack'), crack);
  assert.equal(step(2, 'overspeed'), null);
  assert.equal(step(0.1, 'duckDead'), null);
  assert.equal(step(0.1, 'paddleBreak'), null);
  assert.equal(step(0.5, 'dirty'), null);
  check(step(1.3, 'climbDone'), spray);
  assert.equal(step(4), null);
});

test('Thứ tự ưu tiên không phụ thuộc thứ tự nhận sự kiện', () => {
  for (const [winner, loser, ids] of [
    ['dirty', 'duckDead', spray], ['duckDead', 'crack', ['C07']], ['crack', 'stationLeave', crack],
    ['stationLeave', 'mood', ['C11']], ['mood', 'gripStart', ['C12']],
    ['gripStart', 'overspeed', hanging], ['overspeed', 'overdue', speed],
    ['overdue', 'sway', ['C13']], ['climbDone', 'buffaloRise', ['C16']]
  ]) {
    for (const events of [[winner, loser], [loser, winner]]) {
      const { state, step } = fixture();
      if (events.includes('stationLeave')) state.trio.NPC.state = 'grip';
      if (events.includes('mood')) state.anger = 90;
      if (events.includes('gripStart')) state.vx = state.u = 2.1;
      check(step(DT, ...events), ids);
    }
  }
});

test('F1, F8 cắt câu đang phát một lần và tôn trọng mã kết quả cuối', () => {
  for (const [code, id] of [['F1', 'C14'], ['F8', 'C15']]) {
    const { state, step, voice } = fixture();
    state.anger = 90;
    check(step(0, 'dirty'), spray);
    assert.equal(voice.shout, true);
    check(step(DT, 'crack', { type: 'fail', code }), [id]);
    assert.equal(voice.shout, false);
    state.result = code;
    assert.equal(step(5, 'dirty', 'fail'), null);
  }
  const { state, step } = fixture();
  state.trio.NPC.terminal = 'F1';
  state.result = 'F2';
  assert.equal(step(DT, 'fail'), null);
});

test('Im ±1,5 giây quanh lọc xọc, giảm âm đang phát 80% đến lúc hết lọc xọc', () => {
  const { state, step, voice } = fixture();
  state.sputterIn = 1.5;
  assert.equal(step(0, 'dirty'), null);
  state.sputterIn = 0;
  state.trio.P2.state = 'sputter';
  assert.equal(step(1.5, 'sputter'), null);
  state.sputterIn = null;
  assert.equal(step(1.5), null);
  state.trio.P2.state = 'running';
  assert.equal(step(DT), null); // Vượt 2 giây chờ.
  check(step(4, 'dirty'), spray);
  assert.equal(voice.volume, 1);
  state.trio.P2.state = 'sputter';
  assert.equal(step(DT, 'sputter'), null);
  assert.equal(voice.volume, 0.2);
  assert.equal(step(0.5), null);
  assert.equal(voice.volume, 0.2);
  state.trio.P2.state = 'running';
  assert.equal(step(0.1, 'rescued'), null);
  assert.equal(voice.volume, 1);
});

test('Lấy mốc bắt đầu lọc xọc, không kéo dài khoảng im theo số khung', () => {
  const { state, step } = fixture();
  state.trio.P2.state = 'sputter';
  assert.equal(step(0, 'sputter', 'paddleBreak'), null);
  for (let i = 1; i <= 90; i++) {
    if (i === 60) state.trio.P2.state = 'dead';
    assert.equal(step(DT), null);
  }
  check(step(DT), ['C10']);
});

test('C1 dự báo theo nhiệt tăng khi chưa có báo trước, tôn trọng dự báo máy chủ', () => {
  const { state, step } = fixture();
  state.heat = 84;
  step(0);
  state.heat = 85;
  assert.equal(step(0.1, 'paddleBreak'), null); // 15 điểm còn lại ở 10 điểm/s.
  state.heat = 84.8;
  check(step(0.1), ['C10']); // Đã hạ ga, nhiệt giảm.
  state.sputterIn = 1.51;
  state.heat = 99;
  check(step(4, 'dirty'), spray);
});

test('Bám chạy chỉ cảnh báo khi cả hai tốc độ vượt 2 m/s, một lần mỗi đợt', () => {
  const { state, step } = fixture();
  state.trio.NPC.state = 'grip';
  state.vx = 4;
  state.u = 2;
  assert.equal(step(0, 'gripStart'), null);
  state.vx = 2;
  state.u = 4;
  assert.equal(step(1), null);
  state.vy = 0.1;
  check(step(1), hanging);
  assert.equal(step(5), null);
  state.u = 1.9;
  assert.equal(step(1), null);
  state.u = 2.1;
  check(step(1), hanging);
});

test('Không tự than theo đồng hồ, Luồng xuôi miễn cảnh báo tốc độ', () => {
  const { state, step } = fixture();
  state.vx = state.u = 5.8;
  check(step(DT, 'boostEnter', 'overspeed'), ['C19']);
  for (let i = 0; i < 60; i++) assert.equal(step(10), null);
  check(step(1, 'overspeed'), speed);
  assert.equal(step(1, 'stationLeave'), null);
  assert.equal(step(3), null);
});

test('C12 chỉ khi sang mức 5 do lỗi người chơi, không do trễ hẹn', () => {
  const { state, step, voice } = fixture();
  state.anger = 89;
  assert.equal(step(DT, 'mood'), null);
  state.anger = 90;
  check(step(DT, 'mood'), ['C12']);
  assert.ok(voice.shout);
  state.anger = 92;
  assert.equal(step(4, 'mood'), null);
  state.anger = 69;
  assert.equal(step(DT), null);
  state.anger = 90;
  check(step(DT, 'mood', 'overdue'), ['C13']);
  const other = fixture();
  other.state.anger = 92;
  assert.equal(other.step(4, { type: 'mood', source: 'overdue' }), null);
});

test('M3–M6 · trễ hẹn chạm 90 sau 601 tick không phát C12, cả khi thiếu lịch sử nguồn', () => {
  for (const sources of [true, false]) {
    const { state, step } = fixture();
    Object.assign(state, { clock: 15000, deadline: 858, anger: 70, checkpoint: { section: 0 } });
    for (let tick = 1; tick <= 601; tick++) {
      state.anger = Math.min(90, state.anger + 2 * DT);
      if (sources) state.sources = { overdue: state.anger - 70 };
      if (tick === 1) check(step(DT, 'overdue', { type: 'mood', from: 1, to: 4 }), ['C13']);
      else if (tick === 601) assert.equal(step(DT, { type: 'mood', from: 4, to: 5 }), null);
      else assert.equal(step(DT), null);
    }
    assert.equal(state.anger, 90);
    assert.equal(step(4), null);
    // A later player error, even on a late trip, can still trigger C12.
    state.anger = 80;
    step(DT);
    state.anger = 95;
    check(step(DT, { type: 'mood', from: 4, to: 5 }), ['C12']);
  }
});

test('Giọng hét từ 70, các câu nhẹ bị lọc theo đúng mức giận', () => {
  for (const anger of [0, 24, 25, 49, 50, 69, 70, 89, 90, 99]) {
    const { state, step, voice } = fixture();
    state.anger = anger;
    check(step(0, 'overspeed'), speed);
    assert.equal(voice.shout, anger >= 70);
    for (const type of ['climbDone', 'stationRest', 'sway', 'boostEnter', 'stationEnter']) {
      const output = step(4, type);
      assert.equal(Boolean(output), anger < (type === 'stationEnter' ? 50 : 70));
      assert.equal(voice.shout, false);
    }
  }
});

test('Chao một lần mỗi đoạn, câu chào trạm một lần mỗi chuyến', () => {
  const { state, step } = fixture();
  state.section = { id: 'A' };
  check(step(0, 'sway'), sway);
  state.section = { id: 'A' };
  assert.equal(step(6, 'sway'), null);
  state.section = { id: 'B' };
  check(step(1, 'sway'), sway);
  state.section = { id: 'A' };
  assert.equal(step(6, 'sway'), null);
  check(step(4, 'stationEnter'), ['C20']);
  assert.equal(step(4, 'stationEnter'), null);
});

test('Câu vui theo đúng tình huống phối hợp, hạn chế lặp và nhường cảnh báo', () => {
  const { state, step } = fixture();
  const { P1, P2 } = state.trio;
  P1.clip = 'P1.reverse';
  assert.equal(step(0), null);
  P2.throttle = P2.depth = 1;
  check(step(DT), ['H01']);
  assert.equal(step(10), null);
  P1.clip = 'P1.idle';
  step(0);
  P1.clip = 'P1.reverse';
  assert.equal(step(1), null);
  state.paddleBroken = true;
  check(step(4, 'stall'), ['H02']);
  state.paddleBroken = false;
  P1.clip = 'P1.miss';
  check(step(4), ['H03']);
  P1.angle = -20;
  P2.angle = 30;
  check(step(4, 'gateTouched'), ['H04']);
  check(step(4, 'duckScare'), ['H05']);
  assert.equal(step(4, { type: 'buffaloRise', stage: 'bubbles' }), null);
  check(step(1.5, { type: 'buffaloRise', stage: 'up' }), ['H06']);
  assert.equal(step(4, 'buffaloRise'), null);
  state.anger = 50;
  assert.equal(step(25, 'buffaloRise'), null);
});

test('B-169 · mỗi nhóm có ít nhất 3 thứ tự trên 20 hạt, lặp lại cùng hạt cho cùng thứ tự', () => {
  for (const [type, ids] of [['overspeed', speed], ['gripStart', hanging], ['dirty', spray],
    ['duckDead', ducks], ['crack', crack], ['overdue', late], ['sway', sway], ['stationRest', rest]]) {
    function run(seed) {
      const { step, state } = fixture(seed);
      state.u = state.vx = 3;
      const order = [];
      for (let i = 1; i <= ids.length; i++) {
        state.section = i;
        if (type === 'duckDead') state.ducksKilled++;
        step(DT);
        order.push(check(step(4, type), ids));
      }
      return order.join(' ');
    }
    const orders = new Set();
    for (let seed = 1; seed <= 20; seed++) {
      const first = run(seed);
      assert.equal(run(seed), first);
      orders.add(first);
    }
    assert.ok(orders.size >= 3, type);
  }
});

test('Hồi sinh trong chuyến giữ thứ tự xáo và không chào trạm lần hai', () => {
  const a = fixture(), b = fixture();
  for (const f of [a, b]) {
    check(f.step(DT, 'stationEnter'), ['C20']);
    check(f.step(4, 'overspeed'), speed);
  }
  a.state.result = 'F1';
  check(a.step(DT, 'fail'), ['C14']);
  a.state.tick = 0;
  a.state.result = null;
  assert.equal(a.step(DT), null);
  assert.equal(a.step(4, 'stationEnter'), null);
  assert.deepEqual(a.step(4, 'overspeed'), b.step(4, 'overspeed'));
  check(a.step(4, { type: 'stationLeave', hanging: true }), ['C11']);
  a.state.result = 'F8';
  check(a.step(DT, 'fail'), ['C15']);
});

test('Một câu hài chỉ kể một lần trong đoạn và không lặp ngay ở đoạn sau', () => {
  const { step, state } = fixture();
  state.section = 1;
  check(step(0, 'buffaloRise'), ['H06']);
  check(step(4, 'dirty'), spray);
  assert.equal(step(30, 'buffaloRise'), null);
  state.section = 2;
  check(step(1, 'buffaloRise'), ['H06']);
  state.section = 3;
  assert.equal(step(30, 'buffaloRise'), null);
  check(step(1, 'duckScare'), ['H05']);
  check(step(5, 'buffaloRise'), ['H06']);
});

test('Ưu tiên dữ liệu lúc dính nước, vịt chết và rời trạm ngay khi pose vừa đổi', () => {
  const { state, step } = fixture();
  check(step(DT, { type: 'dirty', hanging: true }), ['C06']);
  state.trio.NPC.state = 'grip';
  check(step(4, { type: 'dirty', hanging: false }), spray);
  assert.equal(step(4, { type: 'stationLeave', hanging: false }), null);
  check(step(4, { type: 'duckDead', count: 2 }), ducks.slice(1));
});

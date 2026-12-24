// node --test scripts/game/test-spec-bots.mjs
// BOT_MODE=single chạy lại 12 ca một mạch cũ. BOT_GATE=main thử cửa chính.
// BOT_MODE=entry thử từ bến qua tất cả các cửa nằm trước ghềnh đầu.
// BOT_BUDGET=1 kiểm cả thời gian thực trên máy đích, kể cả bước đầu.
// Lọc một ca với node --test --test-name-pattern="màn 1 · seed 100001" scripts/game/test-spec-bots.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createRun } from '../../src/game/run.mjs';
import { createBot } from '../../src/game/bot.mjs';
import { findLevel } from '../../src/game/river.mjs';

const mode = process.env.BOT_MODE || 'checkpoint';
const gate = process.env.BOT_GATE || (mode === 'entry' ? 'main' : 'bypass');
assert.ok(['checkpoint', 'single', 'entry'].includes(mode), 'BOT_MODE cần là checkpoint, single hoặc entry');
if (mode === 'entry') assert.equal(gate, 'main', 'Kiểm cửa đầu cần BOT_GATE=main');
assert.ok(['bypass', 'main'].includes(gate), 'BOT_GATE cần là bypass hoặc main');

const seeds = mode === 'entry' ? [100001, 777123, 20261223, 4291057] :
  mode === 'single' ? [20261223, 4291057] : [100001, 777123];
const attempts = mode === 'single' ? 1 : 16;
const tickLimit = 25 * 60 * 60; // 25 phút mô phỏng mỗi lượt, không coi kẹt là một mã thua.
const failCodes = new Set(['F1', 'F2', 'F3', 'F4', 'F5', 'F7', 'F8']);

// Luồng mulberry32 riêng cho từng ca, không phụ thuộc thứ tự chạy hay thời gian CPU.
// Chỉ dùng khi đã thua. Mỗi lần rút phải thay bản đồ theo Map v0.9.
function nextSeedFor(initial, level) {
  const used = new Set([initial]);
  let x = initial ^ Math.imul(level, 0x9e3779b1);
  return () => {
    let seed;
    do {
      x = (x + 0x6d2b79f5) >>> 0;
      let z = Math.imul(x ^ (x >>> 15), x | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      const fraction = ((z ^ (z >>> 14)) >>> 0) / 4294967296;
      seed = 100000 + Math.floor(fraction * 99899999);
    } while (used.has(seed));
    used.add(seed);
    return seed;
  };
}

function checkStart(run, seed, start) {
  const r = run.state;
  const section = run.level.sections[start?.section ?? 0];
  assert.ok(section?.kind === 'start' || section?.kind === 'rest', 'Điểm xuất phát phải là bến đi hoặc trạm nghỉ');
  assert.equal(run.seed, seed);
  assert.equal(r.tick, 0);
  assert.equal(r.fails, start?.fails ?? 0);
  assert.equal(r.clock, start?.clock ?? 0);
  assert.equal(r.s, section.start + 15);
  assert.equal(r.n, 0);
  assert.equal(r.speed, 0);
}

function gateReport(run, events) {
  // state.gates giữ cả các cửa vượt trước checkpoint. Chỉ đếm một lần theo id.
  const passed = run.river.gates.map(({ id }) => run.state.gates?.[id] ?? events.get(id));
  const count = value => passed.filter(x => x === value).length;
  const clean = count('clean');
  return {
    clean, total: passed.length,
    text: 'gates=' + passed.length + ' gateClean=' + clean +
      ' gateTouched=' + count('touched') + ' gateBypass=' + count('bypass'),
  };
}

function timings(samples) {
  if (!samples.length) return 'act.n=0';
  const sorted = Float64Array.from(samples).sort();
  const n = sorted.length;
  const mean = sorted.reduce((sum, t) => sum + t, 0) / n;
  const over12 = sorted.reduce((count, t) => count + (t > 12), 0);
  const overFrame = sorted.reduce((count, t) => count + (t > 1000 / 60), 0);
  const pct = p => sorted[Math.ceil(n * p) - 1].toFixed(4);
  return 'act.n=' + n + ' mean_ms=' + mean.toFixed(4) + ' p95_ms=' + pct(0.95) +
    ' p99_ms=' + pct(0.99) + ' max_ms=' + pct(1) +
    ' over_12ms=' + over12 + ' over_16.67ms=' + overFrame;
}

function checkBudget(samples, id) {
  let sum = 0, peak = 0;
  for (const ms of samples) {
    sum += ms;
    peak = Math.max(peak, ms);
  }
  assert.ok(sum / samples.length <= 1.2, id + ' · quá 1,2 ms trung bình');
  assert.ok(peak <= 12, id + ' · quá 12 ms tại lần gọi ' + (samples.indexOf(peak) + 1));
}

function drive(run, samples, until = Infinity) {
  const bot = createBot(run, { gate });
  const route = bot.route();
  assert.ok(route.ok);
  assert.equal(bot.want(run.state.s), route.n(run.state.s));
  assert.ok(Number.isFinite(bot.want(run.state.s)));
  const crossings = new Map();
  let lastHit = '';
  for (let i = 1; i <= tickLimit && !run.state.result; i++) {
    const before = performance.now();
    const command = bot.act();
    samples.push(performance.now() - before);
    assert.ok(command.P1 && command.P2, 'Thiếu đầu vào một vai ở bước ' + i);
    run.step(command);
    assert.equal(run.state.tick, i);
    for (const e of run.events) {
      if (e.type === 'hit') lastHit = ` · va gần nhất ở bước ${i} với ${e.id} ở ${e.speed.toFixed(3)} m/s`;
      // Ghi cả lần cạ trong lượt thua. Hồi sinh đổi seed có thể xóa dấu
      // vết của cửa này trước khi kiểm trạng thái cuối của chuyến thắng.
      if (gate === 'main' && (e.type === 'gateTouched' || e.type === 'hit' && e.kind === 'gate')) {
        assert.fail(`M${run.level.id} seed=${run.seed} · cạ ${e.id} ở bước ${i}, s=${run.state.s.toFixed(2)} m`);
      }
      if (e.type === 'gateClean') crossings.set(e.id, 'clean');
      if (e.type === 'gateTouched') crossings.set(e.id, 'touched');
      if (e.type === 'gateBypass') crossings.set(e.id, 'bypass');
    }
    if (until !== Infinity && run.state.s >= until) break;
  }
  return { lastHit, gates: gateReport(run, crossings) };
}

function play(t, level, initial) {
  const nextSeed = nextSeedFor(initial, level);
  let seed = initial, start = null;
  const samples = [];
  const id = `M${level} seed0=${initial} gate=${gate}`;
  t.after(() => {
    t.diagnostic(id + ' · ' + timings(samples));
    if (process.env.BOT_BUDGET === '1' && samples.length) checkBudget(samples, id);
  });
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const run = createRun({ level, seed, start });
    checkStart(run, seed, start);
    const { lastHit, gates } = drive(run, samples);
    const { tick, s, n, result, stars, checkpoint } = run.state;
    const row = `${id} · lượt=${attempt} seed=${seed} checkpoint=${start?.section ?? 0}` +
      ` tick=${tick} s=${s.toFixed(2)} n=${n.toFixed(2)} result=${result ?? 'timeout'} stars=${stars}` +
      ' · ' + gates.text + lastHit;
    t.diagnostic(row);
    if (result === 'win') {
      assert.ok([1, 2, 3].includes(stars), row + ' · thiếu sao khi thắng');
      if (gate === 'main') {
        // Lấy trạng thái cuối của cửa. Đuôi có thể cạ sau khi nhận gateClean.
        assert.ok(gates.total > 0, row + ' · thiếu cửa gắt');
        assert.equal(gates.clean, gates.total, row + ' · phải qua sạch cả hai hàng của từng cửa');
        if (attempt === 1) assert.equal(stars, 3, row + ' · chuyến đầu phải đủ ba sao');
      }
      return;
    }
    assert.ok(failCodes.has(result), row + ' · hết thời gian hoặc mã thua ngoài hợp đồng');
    assert.ok(attempt < attempts, row + ' · đã hết lượt kiểm tra');
    // Cùng cách tính với phòng chơi không mất gói. Giữ toàn bộ trạng thái đã
    // lưu khi qua trạm, chỉ tăng số lần thua. Không sửa tư thế hay tốc độ.
    assert.equal(checkpoint.fails, attempt - 1, row);
    assert.ok(checkpoint.section >= (start?.section ?? 0), row + ' · checkpoint bị lùi');
    start = { ...checkpoint, fails: checkpoint.fails + 1 };
    seed = nextSeed();
  }
}

for (const seed of seeds) {
  for (let level = 1; level <= 6; level++) {
    if (mode === 'entry') {
      // Đi từ bến bằng lệnh hai ghế. Tách kiểm cửa khỏi ghềnh v0.10
      // mà không thay đổi bản đồ, vị trí ban đầu hay tiêu chí cả chuyến.
      const { features } = findLevel(level, seed);
      const rapid = Math.min(...features.filter(f => f.type === 'rapid').map(f => f.s));
      const gates = features.filter(f => f.type === 'gate' && f.s + f.params.rowSpacing + 5 <= rapid);
      if (!gates.length) continue;
      const after = Math.max(...gates.map(f => f.s + f.params.rowSpacing + 5));
      test(`Trước ghềnh · màn ${level} · seed ${seed} · ${gates.length} cửa`, t => {
        const run = createRun({ level, seed });
        checkStart(run, seed, null);
        const samples = [];
        const id = `M${level} seed=${seed}`;
        t.after(() => {
          t.diagnostic(id + ' · ' + timings(samples));
          if (process.env.BOT_BUDGET === '1' && samples.length) checkBudget(samples, id);
        });
        const { lastHit } = drive(run, samples, after);
        assert.ok(run.state.s >= after && !run.state.result, 'Chưa qua hết hàng thứ hai' + lastHit);
        for (const g of gates) assert.equal(run.state.gates[g.id], 'clean', g.id);
      });
      continue;
    }
    test(`Bot hai vai · màn ${level} · seed ${seed} · ${mode} · ${gate}`, t => play(t, level, seed));
  }
}

if (gate === 'main' && mode === 'checkpoint') {
  test('M1-GATE-941 · cùng lệnh hai ghế dù đồng hồ nhảy giữa lúc tìm đường', t => {
    const run = createRun({ level: 1, seed: 100001 });
    const target = run.river.gates.find(g => g.id === 'M1-GATE-941');
    assert.ok(target);
    const after = target.s + target.params.rowSpacing + 5;
    const steady = createBot(run, { gate }), busy = createBot(run, { gate });
    // Cùng đầu vào vật lý ở từng bước. Chỉ thay tốc độ đồng hồ trong act().
    // Đo ngân sách thật ở các chuyến phía trên, không tính thời gian giả.
    let time = 0, jump = 0;
    t.mock.method(globalThis.performance, 'now', () => time += jump);
    for (let i = 1; i <= tickLimit && run.state.s < after && !run.state.result; i++) {
      jump = .001;
      const expected = steady.act();
      jump = 15;
      const actual = busy.act();
      jump = 0;
      assert.deepEqual(actual, expected, 'Khác lệnh ở bước ' + i);
      run.step(actual);
    }
    assert.ok(run.state.s >= after, 'Chưa qua hết hai hàng trụ');
    assert.equal(run.state.gates[target.id], 'clean');
    t.diagnostic('Cùng lệnh P1 và P2 trong ' + run.state.tick + ' bước qua ' + target.id);
  });
}

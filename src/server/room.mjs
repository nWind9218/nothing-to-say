/**
 * Một phòng hai ghế: sảnh, chạy, dừng, chờ mạng, thua, kết quả.
 *
 * Không biết gì về mạng: bên ngoài gọi join/leave/receive/advance, phòng gửi
 * tin qua `send(role, msg)`. Máy chủ nối nó với WebSocket; chế độ luyện tập
 * một mình chạy đúng tệp này ngay trong trình duyệt, ghế kia là Bạn Máy.
 */
import { createRun, DT } from '../game/run.mjs';
import { findLevel } from '../game/river.mjs';
import { levelFor } from '../game/training.mjs';
import { createVoice } from '../game/lines.mjs';
import { createBot } from '../game/bot.mjs';
import { NEUTRAL, ROLES, openInput, packState } from '../net/protocol.mjs';

export const TIMES = { freeze: .6, replay: 3, card: 2.4, count: 3, pause: 30, extra: 10, net: 30, silent: 1, idle: 600 };
const other = role => role === 'P1' ? 'P2' : 'P1';
const LEVELS = 6, PAUSES = 3;

export function createRoom({ send, random = Math.random, bot = null, onEnd = () => {} } = {}) {
  const seat = role => ({ role, here: role === bot, bot: role === bot, ready: role === bot, away: false, silent: 0, pauses: PAUSES, free: PAUSES, blurs: PAUSES,
    queue: [], last: { ...NEUTRAL }, seq: -1, seen: null, press: 0, down: false, empty: 0, worst: 0, deep: 0, call: -Infinity });
  const seats = { P1: seat('P1'), P2: seat('P2') }, used = new Set();
  let runId = 0; // Bến tập luôn dùng seed 0. Chỉ đổi lượt khi tạo mô phỏng mới.
  let phase = 'lobby', epoch = 0, level = 0, run = null, origin = null, voice = null, pilot = null, spare = 0, left = 0, clock = 0, idle = 0;
  let pause = null, fail = null, result = null, swap = null, votes = {}, calls = [], events = [], seedNow = 0, seedNext = 0, tally = null;

  const humans = () => ROLES.filter(role => !seats[role].bot);
  const tell = msg => { for (const role of humans()) if (seats[role].here) send(role, msg); };
  const full = () => ROLES.every(role => seats[role].here);
  function newSeed() {
    const first = 100_000, last = 99_999_998;
    let seed = first + Math.floor(random() * (last - first + 1));
    // Nếu nguồn ngẫu nhiên lặp giá trị, vẫn tìm được hạt chưa dùng mà không chặn phòng.
    while (used.has(seed)) seed = seed === last ? first : seed + 1;
    used.add(seed);
    return seed;
  }

  /** Màn, seed và chỗ xuất phát của lượt kế, để máy người chơi dựng sẵn cảnh. */
  function ahead() {
    if (!['lobby', 'fail', 'result'].includes(phase)) return null;
    if (level !== 0) seedNext ||= newSeed();
    return { level, seed: level === 0 ? 0 : seedNext, start: fail?.start ?? null };
  }
  function info() {
    return { t: 'room', phase, epoch, level, left: Math.max(0, left), swap, votes, solo: !!bot,
      seats: Object.fromEntries(ROLES.map(role => { const q = seats[role]; return [role, { here: q.here, ready: q.ready, bot: q.bot, away: q.away, pauses: q.pauses }]; })),
      run: run ? { id: runId, level: run.level.id, seed: seedNow, start: origin, gates: { ...run.state.gates } } : null, next: ahead(),
      pause: pause && { by: [...pause.by], back: [...pause.back], reason: pause.reason, left: Math.max(0, pause.limit - pause.time) }, fail: fail?.record ?? null, result };
  }
  const news = () => tell(info());
  const extra = () => ({ aim: ROLES.map(role => Math.round(
    seats[role].bot ? (role === 'P1' ? run.state.helm : 0) : seats[role].last.angle)), calls });

  // ---- Vào một lượt ----
  function begin(start) {
    seedNow = level === 0 ? 0 : seedNext || newSeed(); seedNext = 0;
    origin = start;
    run = createRun({ level: levelFor(level, seedNow, findLevel), seed: seedNow, start });
    runId++;
    voice ??= createVoice(seedNow);
    pilot = bot ? createBot(run, { gate: 'bypass' }) : null;
    calls = []; events = []; fail = null; result = null;
    countdown();
  }
  function trip() {
    for (const role of ROLES) Object.assign(seats[role], { pauses: PAUSES, free: PAUSES, blurs: PAUSES, away: false });
    tally = { fails: 0, near: 0, pulls: 0, ducks: 0, calls: 0, pushes: 0, cracks: 0, falls: 0 };
    voice = null; swap = null;
    begin(null);
  }
  /** Epoch tăng lúc bắt đầu đếm, nên cú giữ ga từ trước lúc dừng không lọt vào. */
  function countdown() {
    epoch = (epoch + 1) & 255; votes = {}; phase = 'count'; left = TIMES.count; pause = null;
    for (const role of ROLES) { neutral(seats[role]); seats[role].seq = -1; }   // lượt mới, số thứ tự mới: gói cũ đã khác epoch
    news();
    tell(packState(epoch, run.state, run.river, extra()));
  }
  function neutral(q) {
    const { pulls, weakPulls, calls: called } = q.last;
    Object.assign(q, { queue: [], press: 0, down: false, empty: 0, worst: 0, deep: 0, silent: 0, seen: null, last: { ...NEUTRAL, pulls, weakPulls, calls: called } });
  }

  // ---- Đệm thao tác ----
  function take(q) {
    if (q.bot) return null;
    if (q.away) q.last = { ...q.last, left: false, right: false, angle: 0 };
    else {
      if (q.queue.length > 6) q.queue.splice(0, q.queue.length - 6);
      // Đệm sâu mãi là trễ thêm: đầy hơn 3 gói suốt nửa giây thì nuốt bớt một.
      q.deep = q.queue.length > 3 ? q.deep + 1 : 0;
      if (q.deep > 30) { q.queue.shift(); q.deep = 0; }
      const got = q.queue.shift();
      q.empty = got ? 0 : q.empty + 1;
      q.worst = Math.max(q.empty, q.worst * .985);
      if (got) {
        // Số đếm cộng dồn đổi thì có cú bấm mới, kể cả khi gói giữa đường bị mất.
        if (q.seen !== null && got.presses > q.seen) q.press = Math.min(2, q.press + got.presses - q.seen);
        q.seen = got.presses;
        if (got.calls > q.last.calls && clock - q.call >= 1) callOut(q, got);
        q.last = q.role === 'P2' ? { ...got, angle: 0 } : got;
      }
    }
    // Giữ nút thì mức cao; một cú bấm mới khi đang cao cần một nhịp thấp trước.
    let down = q.last.left;
    if (q.press) { if (q.down) down = false; else { down = true; q.press--; } }
    q.down = down;
    return { left: down, right: q.last.right, angle: q.last.angle, pulls: q.last.pulls, weakPulls: q.last.weakPulls,
      pullPower: q.last.pullPower, pullPeak: q.last.pullPeak };
  }
  function callOut(q, got) {
    q.call = clock; tally.calls++;
    const s = run.state;
    calls = [...calls, { role: q.role, kind: got.callKind, x: s.x + got.callX, y: s.y + got.callY, tick: s.tick }].slice(-3);
  }

  const COUNT = { near: 'near', pull: 'pulls', push: 'pushes', duckDead: 'ducks', crack: 'cracks', gripStart: 'falls' };
  function step() {
    const a = take(seats.P1), b = take(seats.P2), act = pilot?.act({ P1: a, P2: b });
    run.step({ P1: a ?? act.P1, P2: b ?? act.P2 });
    clock += DT;
    const s = run.state;
    for (const e of run.events) { events.push({ ...e, tick: s.tick }); if (COUNT[e.type]) tally[COUNT[e.type]]++; }
    const line = voice.step(DT, run);
    if (line) events.push({ type: 'line', tick: s.tick, ...line, shout: voice.shout });
    if (calls.length && s.tick - calls[0].tick > 120) calls = calls.slice(1);
    if (s.tick % 2 === 0 || s.result) tell(packState(epoch, s, run.river, extra()));
    if (events.length) { tell({ t: 'events', epoch, list: events }); events = []; }
    if (s.result === 'win') return finish(s);
    if (s.result) return lose(s);
    for (const role of humans()) {
      const q = seats[role];
      if (!q.away && (q.silent += DT) > TIMES.silent) return waitNet(role);
    }
  }

  function lose(s) {
    // Mạng khựng ngay trước khi thua thì không tính: về trạm, không cộng lần thua.
    const lag = humans().some(role => !seats[role].away && seats[role].worst > 15);
    const fails = s.checkpoint.fails + (lag ? 0 : 1);
    fail = { record: { ...s.record, fails, lag }, start: { ...s.checkpoint, fails } };
    if (!lag) tally.fails++;
    phase = 'fail'; votes = {}; left = TIMES.freeze + TIMES.replay + TIMES.card;
    news();
  }
  function finish(s) {
    const e = run.events.find(q => q.type === 'win');
    result = { level: run.level.id, stars: s.stars, clean: e.clean, synced: e.synced, rhythm: s.rhythm, punctual: e.punctual, anger: Math.round(s.anger), clock: s.clock, trip: s.clock + 10 * s.fails,
      deadline: s.deadline, fails: s.fails, ducksKilled: s.ducksKilled, tally };
    phase = 'result'; votes = {};
    for (const role of humans()) seats[role].ready = false;
    news();
  }

  // ---- Dừng ----
  function halt(role, reason, limit) {
    const q = seats[role];
    if (phase === 'pause') {
      if (pause.reasons[role] === reason) return;
      pause.by.add(role); pause.back.delete(role); pause.reasons[role] = reason;
      if (reason === 'net') { pause.reason = 'net'; pause.limit = Math.max(pause.limit, pause.time + limit); }
      news(); return;
    }
    if (q.away && reason !== 'net') return;
    if (phase === 'count' && reason !== 'net') { q.away = true; news(); return; }
    if (phase !== 'run' && phase !== 'count') return;
    phase = 'pause';
    pause = { by: new Set([role]), back: new Set(), reason, reasons: { [role]: reason }, time: 0, limit };
    news();
  }
  const waitNet = role => halt(role, 'net', TIMES.net);
  /** Trừ lượt khi hết dừng: dừng ngắn và mất tiêu điểm được miễn vài lần. */
  function charge() {
    for (const role of pause.by) {
      const q = seats[role], why = pause.reasons[role];
      if (why === 'focus' && pause.time <= 10 && q.blurs > 0) q.blurs--;
      else if (why !== 'net' && pause.time <= 3 && q.free > 0) q.free--;
      else q.pauses = Math.max(0, q.pauses - 1);
    }
  }
  function resume(role) {
    const q = seats[role];
    withdraw(role);
    if (phase === 'pause' && pause.by.has(role)) {
      q.away = false; pause.back.add(role);
      if ([...pause.by].every(x => pause.back.has(x))) { charge(); countdown(); } else news();
    } else if (q.away) { q.away = false; neutral(q); news(); }
  }

  // ---- Người chơi ----
  function join(role) {
    const q = seats[role];
    idle = 0; neutral(q); q.here = true; q.away = false; q.seq = -1;
    if (phase === 'held' && full()) { begin(fail?.start ?? { ...run.state.checkpoint }); return; }
    news();
    if (run) send(role, packState(epoch, run.state, run.river, extra()));
  }
  function leave(role) {
    const q = seats[role];
    q.here = q.ready = false; swap = null; withdraw(role, true);
    waitNet(role);
    pause?.back.delete(role);                 // đã rời thì lời xác nhận cũ không còn tính
    news();
  }
  /** Bỏ hẳn ghế để người khác vào. */
  function free(role) { seats[role] = seat(role); lobby(); }

  /** Mỗi ghế chỉ có một ý định: chọn cái mới là rút cái cũ. Bỏ qua cảnh thua tính riêng. */
  function withdraw(role, all = false) {
    votes = Object.fromEntries(Object.entries(votes).map(([k, list]) => [k, k === 'skip' && !all ? list : list.filter(x => x !== role)]));
  }
  function agree(kind, role, on) {
    if (on && kind !== 'skip') { withdraw(role); seats[role].ready = false; pause?.back.delete(role); }
    const set = new Set(votes[kind] ?? []);
    if (on) set.add(role); else set.delete(role);
    votes = { ...votes, [kind]: [...set] };
    // Về bến thì chỉ cần người đang có mặt. Chơi lại phải đủ hai người.
    const done = kind === 'lobby' ? humans().every(x => set.has(x) || !seats[x].here) : full() && humans().every(x => set.has(x));
    if (!done) news();
    return done;
  }
  function lobby() {
    phase = 'lobby'; run = pause = fail = result = swap = null; votes = {};
    for (const x of humans()) Object.assign(seats[x], { ready: false, away: false });
    news();
  }
  function trade() {
    const { P1: a, P2: b } = seats;
    seats.P1 = Object.assign(b, { role: 'P1' }); seats.P2 = Object.assign(a, { role: 'P2' });
    if (bot) bot = other(bot);
    swap = null; votes = {};
    for (const x of humans()) seats[x].ready = false;
    api.swapped?.();
    news();
  }

  function receive(role, msg) {
    const q = seats[role];
    idle = 0;
    if (Array.isArray(msg)) {
      if (phase !== 'run' && phase !== 'count') return;   // gói tới sớm lúc nối lại không được giữ chỗ số thứ tự
      const got = openInput(msg);
      if (!got || got.epoch !== epoch || got.seq <= q.seq) return;
      if (q.away) return;                                  // vắng thì thả tay, không tích lệnh chờ sẵn
      q.silent = 0; q.seq = got.seq;
      if (phase === 'run') q.queue.push(got);
      else if (phase === 'count') { q.last = q.role === 'P2' ? { ...got, angle: 0 } : got; q.seen = got.presses; q.down = got.left; }
      return;
    }
    if (msg?.on !== undefined && typeof msg.on !== 'boolean') return;
    const still = phase === 'lobby' || phase === 'result', on = msg?.on !== false;
    switch (msg?.t) {
      case 'ready':
        if (!still) return;
        // Màn hoặc vai vừa đổi mà người này chưa thấy thì không tính.
        if ((msg.level !== undefined && msg.level !== level) || (msg.role !== undefined && msg.role !== role)) return news();
        if (on) withdraw(role);
        q.ready = on;
        if (!full() || ROLES.some(x => !seats[x].ready)) return news();
        for (const x of humans()) seats[x].ready = false;
        return trip();
      case 'level':
        if (!still || !Number.isInteger(msg.id) || msg.id < 0 || msg.id > LEVELS || msg.id === level) return;
        level = msg.id;
        for (const x of humans()) seats[x].ready = false;   // đổi màn thì hai người xác nhận lại
        return news();
      case 'swap':
        if (!still) return;
        if (!on) { swap = null; return news(); }
        if (seats[other(role)].here && !bot && swap !== other(role)) { swap = role; return news(); }
        return trade();
      case 'pause': {
        if (msg.reason !== undefined && typeof msg.reason !== 'string') return;
        const why = ['esc', 'lock', 'focus', 'hidden', 'gpu'].includes(msg.reason) ? msg.reason : 'esc';
        return halt(role, why, q.pauses > 0 ? TIMES.pause : TIMES.extra);
      }
      case 'resume': return resume(role);
      case 'vote':
        if (msg.kind === 'skip' && phase === 'fail') { if (agree('skip', role, true)) left = Math.max(0, left - TIMES.replay - TIMES.card); }
        else if (msg.kind === 'station' && phase === 'pause') { if (agree('station', role, on)) { const c = run.state.checkpoint; tally.fails++; charge(); begin({ ...c, fails: c.fails + 1 }); } }
        else if (msg.kind === 'level' && ['pause', 'fail'].includes(phase)) { if (agree('level', role, on)) trip(); }
        else if (msg.kind === 'lobby' && ['pause', 'fail', 'result', 'held'].includes(phase)) { if (agree('lobby', role, on)) lobby(); }
    }
  }

  function advance(dt) {
    idle = humans().some(role => seats[role].here) ? 0 : idle + dt;
    if (idle > TIMES.idle) return onEnd();
    if (phase === 'run') {
      spare = Math.min(spare + dt, .1);
      while (spare >= DT - 1e-9 && phase === 'run') { spare -= DT; step(); }
    } else if (phase === 'count') {
      if ((left -= dt) > 0) return;
      phase = 'run'; spare = 0;
      for (const role of ROLES) seats[role].silent = 0;
      news();
    } else if (phase === 'pause') {
      pause.time += dt;
      if (pause.time < pause.limit) return;
      if (!full()) { phase = 'held'; pause = null; return news(); }
      charge();                               // hết giờ chờ: chạy tiếp, ai chưa về thì thả tay
      for (const role of pause.by) if (!pause.back.has(role)) seats[role].away = true;
      countdown();
    } else if (phase === 'fail') {
      if ((left -= dt) > 0) return;
      if (full()) return begin(fail.start);
      phase = 'held'; news();
    }
  }

  const api = { join, leave, free, receive, advance, info, seats, swapped: null,
    get phase() { return phase; }, get epoch() { return epoch; }, get run() { return run; }, get level() { return level; }, get bot() { return bot; } };
  return api;
}

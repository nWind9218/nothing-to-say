// Tab 4.5. Each C number remains individually addressable for subtitles and
// recording. The first code in a group identifies its shuffled deck.
const groups = new Map();
const catalog = [];
function group(on, priority, rows) {
  const deck = rows.map(([id, seconds, ...text]) => Object.freeze({
    id, on, priority, cooldown: id.startsWith('H') ? 20 : priority === 100 ? 0 : 4,
    text: Object.freeze(text), seconds,
  }));
  groups.set(deck[0].id, deck);
  catalog.push(...deck);
}

group('overspeed', 30, [
  ['C01', 2.3, 'Từ từ thôi mấy bạn, tui đâu có vội!'],
  ['C02', 2.5, 'Chạy chi lẹ dữ vậy trời! Tui đi du lịch chớ đâu phải đua ghe!'],
  ['C21', 2.2, 'Ê, chạy vậy là tui rớt mất hồn đó!'],
  ['C22', 1.8, 'Bộ sắp trễ xe đò hay gì?'],
  ['C23', 2.1, 'Chậm chậm cho tui còn chụp hình!'],
]);
group('gripStart', 40, [
  ['C03', 2.2, 'Chậm lại! Tui đang treo lủng lẳng nè!'],
  ['C04', 2.0, 'Tui bám bằng móng tay đó nghen!'],
  ['C24', 1.6, 'Tay tui mỏi rồi nghen!'],
  ['C25', 2.2, 'Tính kéo tui như kéo mồi câu hả?'],
  ['C26', 2.2, 'Dừng dùm cái, quần tui sắp tuột!'],
]);
group('dirty', 90, [
  ['C05', 2.5, 'Ê ê ê! Nước gì mà thúi quắc! Cái áo mới của tui!'],
  ['C27', 1.9, 'Trời đất, mùi này giặt sao ra!'],
  ['C28', 2.0, 'Cái này không có trong tour nha!'],
  ['C29', 2.0, 'Tui mới xịt dầu thơm hồi sáng!'],
  ['C30', 2.0, 'Né giùm tui mấy cái ống đó đi!'],
]);
group('dirty', 90, [['C06', 2.5, 'Hết sảy luôn, vừa treo vừa tắm nước cống!']]);
group('duckDead', 80, [
  ['C07', 1.9, 'Trời ơi, tội nghiệp con vịt!'],
  ['C08', 2.5, 'Mấy bạn có thấy cái gì lông lông trắng trắng hồi nãy không?'],
  ['C31', 2.2, 'Mấy con vịt có làm gì mấy bạn đâu!'],
  ['C32', 2.4, 'Chủ vịt mà thấy là tui không quen mấy bạn.'],
  ['C33', 1.8, 'Tui ăn chay từ giờ luôn đó.'],
]);
group('crack', 70, [
  ['C09', 2.5, 'Nghe cái rắc rồi đó! Thuyền này có bảo hiểm chưa vậy?'],
  ['C34', 2.1, 'Nước vô tới mắt cá chân rồi kìa!'],
  ['C35', 1.7, 'Ghe này mướn hay mua vậy?'],
  ['C36', 2.5, 'Đá nó có đứng yên, sao mấy bạn cứ lại gần?'],
  ['C37', 2.0, 'Tui không có biết vá ghe đâu à!'],
]);
group('paddleBreak', 70, [['C10', 2.5, 'Cây chèo đâu rồi? Sao còn mỗi cái cán vậy trời!']]);
group('stationLeave', 60, [['C11', 2.3, 'Khoan! Tui chưa leo lên mà! Quay lại coi!']]);
group('mood', 50, [['C12', 2.2, 'Tui nói lần cuối nghen, tui xuống đây!']]);
group('overdue', 20, [
  ['C13', 2.4, 'Trễ giờ rồi! Tui hẹn người ta ở bến đó!'],
  ['C42', 1.9, 'Người ta gọi tui nãy giờ nè!'],
  ['C43', 1.9, 'Đi bộ chắc tới lâu rồi.'],
  ['C44', 2.0, 'Xế chiều luôn rồi đó mấy bạn!'],
  ['C45', 1.9, 'Tui trừ tiền tour nghen!'],
]);
group('fail', 100, [['C14', 1.6, 'Á á á... ùm!']]);
group('fail', 100, [['C15', 2.0, 'Thôi, tui đi bộ cho rồi!']]);
group('climbDone', 10, [['C16', 2.4, 'Phù, sống rồi. Từ giờ chạy từ từ nghen.']]);
group('stationRest', 10, [
  ['C17', 2.5, 'Ừ, vậy mới đúng chớ. Ngắm cảnh một cái coi.'],
  ['C46', 2.2, 'Đứng yên chút coi, tim tui đang chạy.'],
  ['C47', 2.1, 'Ờ, nghỉ vậy mới giống đi chơi.'],
  ['C48', 1.6, 'Có ai bán dừa hông?'],
  ['C49', 1.9, 'Cho tui vắt cái áo cái đã.'],
]);
group('sway', 10, [
  ['C18', 1.6, 'Ui, nhẹ tay chút!'],
  ['C38', 1.8, 'Từ từ, tui chưa bám đó!'],
  ['C39', 1.3, 'Ớ, cái nón!'],
  ['C40', 2.0, 'Lắc kiểu này tui say sóng mất.'],
  ['C41', 1.5, 'Đang uống nước mà!'],
]);
group('boostEnter', 10, [['C19', 2.4, 'Ồ, mát ghê! Chạy kiểu này cũng được nè!']]);
group('stationEnter', 10, [['C20', 2.2, 'Đẹp quá ta! Cho tui chụp một tấm.']]);

// The exit direction is fixed by the river, never by a shuffled deck.
group('vortexApproach', 35, [['V01', 1.8, 'Qua xoáy là cua trái nghen!']]);
group('vortexApproach', 35, [['V02', 1.8, 'Qua xoáy là cua phải nghen!']]);

// Extra bits for the two calmest moods. The joke is on the situation.
group('reverse', 5, [['H01', 2.4, 'Máy đòi tới, chèo đòi lui. Tui đứng giữa!']]);
group('stall', 5, [['H02', 2.3, 'Chèo gãy, máy nghỉ. Tui quạt nón nha?']]);
group('miss', 5, [['H03', 1.9, 'Ủa, mình đẩy… không khí hả?']]);
group('gateTouched', 5, [['H04', 2.1, 'Mình tính chào cả hai bên cổng hả?']]);
group('duckScare', 5, [['H05', 2.0, 'Nhường chút, vịt đâu có thắng!']]);
group('buffaloRise', 5, [['H06', 2.0, 'Cái cù lao biết nhai cỏ kìa!']]);

export const LINES = Object.freeze(catalog.sort((a, b) => a.id < b.id ? -1 : 1));

// Dedicated stream. A line choice must never advance the map generator.
function lineRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let n = Math.imul(value ^ (value >>> 15), value | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

const EPS = 1e-8;
const QUIET = 1.5;
const MAX_WAIT = 2;
const GAP = 4;
const HALF_LENGTH = 2.75, HALF_BEAM = .55;
const HULL_RADIUS = Math.hypot(HALF_LENGTH, HALF_BEAM);

// Shuffle on demand. A discarded, muted or superseded request cannot consume
// an unheard recording. C07 and C13 have a specific first occurrence.
function makeDecks(seed) {
  const random = lineRandom(seed);
  const decks = new Map();
  return function draw(key, firstDuck) {
    const lines = groups.get(key);
    if (lines.length === 1) return lines[0];
    if (key === 'C07' && firstDuck) return lines[0];
    let deck = decks.get(key);
    if (!deck?.left.length) {
      const firstLate = key === 'C13' && !deck;
      const left = lines.slice(key === 'C07' || firstLate ? 1 : 0);
      for (let i = left.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [left[i], left[j]] = [left[j], left[i]];
      }
      if (firstLate) left.push(lines[0]);
      if (left.at(-1) === deck?.last) [left[0], left[left.length - 1]] = [left.at(-1), left[0]];
      deck = { left };
      decks.set(key, deck);
    }
    deck.last = deck.left.pop();
    return deck.last;
  };
}

function allowed(key, anger) {
  if (key === 'C12') return anger >= 90 && anger < 100;
  if (key === 'C20' || key.startsWith('H')) return anger < 50;
  if (groups.get(key)[0].priority === 10) return anger < 70;
  return true;
}

function sectionKey(section) {
  return section?.id ?? section?.index ?? section?.s0 ?? section?.start ?? section;
}

// Only the two requested bends. Read the *following* bend, not the spin
// of the whirl or the side of a rock/current that can vary with the seed.
function exitTurn(river) {
  const level = river?.level;
  const apex = level?.id === 5 ? 1298 : level?.id === 6 ? 1450 : null;
  if (apex === null || !river.whirls?.some(w => w.s === apex)) return null;
  const pool = level.bends?.find(b => b.start <= apex && apex < b.end);
  const next = pool && level.bends.find(b => b.start === pool.end);
  const key = next?.direction === 'left' ? 'V01' : next?.direction === 'right' ? 'V02' : null;
  return key && { apex, key, offered: false };
}

// C2 needs half a second of continuous contact. The simulation can only
// start its timer on contact, so look ahead from the propeller at the stern.
// A shallow bow alone must not silence the passenger.
function approachingSand(state, motor, river) {
  if (!river.project || !river.depth || !(motor.depth >= .5 && motor.throttle > .3)) return false;
  const { x, y, vx, vy, yaw, omega, s } = state;
  function shallow(t) {
    const angle = yaw + omega * t;
    // B-238 uses the tip, 0.2 m aft of the engine's force application point.
    const px = x + vx * t - 2.6 * Math.cos(angle);
    const py = y + vy * t - 2.6 * Math.sin(angle);
    const p = river.project(px, py, s);
    return river.depth(p.s, p.n) < .15 || river.solids?.some(o =>
      o.kind === 'rock' && (px - o.x) ** 2 + (py - o.y) ** 2 <= o.radius ** 2);
  }
  return shallow(QUIET - .5) && shallow(QUIET - .25) && shallow(QUIET);
}

// C3 has no countdown. Estimate how quickly the gap to a fixed obstacle is
// closing, only when a line is ready. Re-evaluate each tick if players turn.
// Neither this forecast nor the C2 hint feeds the physics engine.
function approachingImpact(state, river) {
  if (!(river.level?.id >= 3) || !river.solids) return false;
  const { x, y, vx, vy, yaw, omega } = state;
  const speed = Math.hypot(vx, vy);
  if (speed + Math.abs(omega) * HULL_RADIUS < 2) return false;
  const interval = .1;
  for (const o of river.solids) {
    if (o.kind !== 'rock' && o.kind !== 'gate') continue;
    const size = o.kind === 'rock' ? o.radius : Math.hypot(o.hl, o.hw);
    if (Math.hypot(o.x - x, o.y - y) > speed * QUIET + HULL_RADIUS + size) continue;
    let previous;
    for (let i = 0; i <= QUIET / interval; i++) {
      const t = i * interval, angle = yaw + omega * t;
      const dx = o.x - x - vx * t, dy = o.y - y - vy * t;
      let gap;
      if (o.kind === 'rock') {
        const c = Math.cos(angle), s = Math.sin(angle);
        gap = Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - HALF_LENGTH),
          Math.max(0, Math.abs(dy * c - dx * s) - HALF_BEAM)) - o.radius;
      } else {
        const c = Math.cos(o.a), s = Math.sin(o.a);
        const u = Math.abs(Math.cos(angle - o.a)), v = Math.abs(Math.sin(angle - o.a));
        gap = Math.max(Math.abs(dx * c + dy * s) - o.hl - HALF_LENGTH * u - HALF_BEAM * v,
          Math.abs(dy * c - dx * s) - o.hw - HALF_LENGTH * v - HALF_BEAM * u);
      }
      if (gap <= EPS) {
        if (previous > 0 && (previous - gap) / interval >= 2 - EPS) return true;
        break;
      }
      previous = gap;
    }
  }
  return false;
}

// One instance per trip, stepped once after every simulation tick. No mutation
// of run. Optional state.sputterIn is the server's lead time in seconds.
export function createVoice(seed) {
  const draw = makeDecks(seed);
  const swayed = new Set();
  const lastPlayed = new Map();
  const jokeSections = new Map();
  let now = 0, last = -Infinity, end = -Infinity, quietUntil = -Infinity;
  let lastHeat, lastKey;
  let route, turn;
  let pending = null, finished = false, loud = false, sputtering = false;
  let fastGrip = false, countering = false, missed = false, visited = false;
  let ducks = 0, previousAnger = 0, previousLate = 0, sectionNumber = 0;

  function step(dt, { state, events = [], river }) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('dt phải hữu hạn và không âm');
    now += dt;
    const { P1 = {}, P2 = {}, NPC = {} } = state.trio ?? {};
    const anger = state.anger ?? NPC.anger ?? 0;
    const event = type => events.find(e => e.type === type);
    // A checkpoint restart replaces the river even when no failure occurred.
    if (river !== route) {
      if (turn && pending?.key === turn.key) pending = null;
      route = river;
      turn = exitTurn(river);
    }
    // A retry starts a fresh simulation at tick 0 or 1, inside the same trip.
    // Retain the shuffled decks, station greeting and section history.
    if (finished && state.tick <= 1 && !state.result && !NPC.terminal &&
        !event('fail') && !event('win')) {
      finished = loud = sputtering = fastGrip = countering = missed = false;
      pending = null;
      end = quietUntil = -Infinity;
      lastHeat = undefined;
      previousAnger = anger;
      previousLate = state.sources?.overdue ?? 0;
      ducks = 0;
    }
    const signal = Boolean(event('sputter')) || P2.state === 'sputter';
    if (signal && !sputtering) quietUntil = now + QUIET;
    sputtering = signal;
    // If there is no server forecast, C1 can be estimated while heat rises.
    const heat = state.heat ?? P2.heat;
    let lead = state.sputterIn;
    if (lead == null && dt > 0 && heat > lastHeat &&
        (P2.state === 'running' || P2.state === 'hot')) {
      lead = (100 - heat) * dt / (heat - lastHeat);
    }
    lastHeat = heat;
    const quiet = now <= quietUntil + EPS ||
      (Number.isFinite(lead) && lead >= 0 && lead <= QUIET + EPS);

    if (pending && (now - pending.at > MAX_WAIT + EPS || !allowed(pending.key, anger))) pending = null;
    function offer(key, firstDuck = false) {
      const line = groups.get(key)[0];
      if (!allowed(key, anger)) return;
      const section = sectionKey(state.section ?? state.checkpoint?.section) ?? sectionNumber;
      if (key.startsWith('H') && (key === lastKey || jokeSections.get(key) === section ||
          now - (lastPlayed.get(key) ?? -Infinity) < line.cooldown - EPS)) return;
      if (!pending || pending.priority < line.priority) {
        pending = { key, firstDuck, section, at: now, priority: line.priority };
      }
    }

    const failure = event('fail');
    const result = state.result ?? failure?.code ?? failure?.result ?? NPC.terminal;
    if (!finished && (result || failure || event('win'))) {
      finished = true;
      pending = null;
      if (result === 'F1') offer('C14');
      if (result === 'F8') offer('C15');
    }
    if (!finished) {
      const gripping = NPC.state === 'grip' || Boolean(event('gripStart'));
      const speed = state.gripSpeed ?? Math.min(Math.hypot(state.vx, state.vy), Math.hypot(state.u, state.v));
      const moving = gripping && speed > 2;
      const dirt = event('dirty');
      if (dirt) offer((dirt.hanging ?? dirt.gripping ?? gripping) ? 'C06' : 'C05');
      const death = event('duckDead');
      if (death) {
        ducks = Math.max(ducks + 1, death.count ?? state.ducksKilled ?? 0);
        offer('C07', ducks === 1);
      }
      if (event('crack')) offer('C09');
      if (event('paddleBreak')) offer('C10');
      const leaving = event('stationLeave');
      if (leaving) {
        sectionNumber++;
        if (leaving.hanging ?? gripping) offer('C11');
      }
      // 'overdue' fires only once. Its +2/s can cross 90 several seconds
      // later, even when the trip had other, earlier sources of anger.
      const mood = event('mood');
      const latePoints = state.sources?.overdue ?? 0;
      if (mood && previousAnger < 90 && anger >= 90 && anger < 100) {
        const late = state.late || (Number.isFinite(state.deadline) && state.clock > state.deadline);
        const fromClock = Math.max(latePoints - previousLate, late ? 2 * dt : 0);
        const lateOnly = fromClock > 0 && anger - previousAnger <= fromClock + EPS;
        if (!event('overdue') && mood.source !== 'overdue' && !mood.overdueOnly &&
            !state.overdueOnly && !lateOnly) offer('C12');
      }
      previousAnger = anger;
      previousLate = latePoints;
      if (moving && !fastGrip) offer('C03');
      fastGrip = moving;

      // Along-river distance also covers crews skirting the whirl. Offer once,
      // and discard an unspoken hint if they pass the apex or back out.
      if (turn && state.s >= turn.apex - 10 && state.s <= turn.apex) {
        if (!turn.offered && !quiet && now - last >= GAP - EPS) {
          offer(turn.key);
          turn.offered = true;
        }
      } else if (turn && (turn.offered || state.s > turn.apex)) {
        if (pending?.key === turn.key) pending = null;
        turn = null;
      }

      // Run owns the three-second overspeed detector, boost exemption,
      // overdue ticks and the one-time reward at each rest stop.
      if (event('overspeed') && !event('boostEnter')) offer('C01');
      if (event('overdue')) offer('C13');
      if (event('climbDone')) offer('C16');
      if (event('stationRest')) offer('C17');
      if (event('sway')) {
        const section = sectionKey(state.section ?? state.checkpoint?.section) ?? sectionNumber;
        if (!swayed.has(section)) offer('C18');
        swayed.add(section);
      }
      if (event('boostEnter')) offer('C19');
      if (event('stationEnter') && !visited) {
        visited = true;
        offer('C20');
      }

      const driving = P2.throttle >= 0.65 && P2.depth >= 0.5 &&
        (P2.state === 'running' || P2.state === 'hot');
      const reverse = driving && P1.clip === 'P1.reverse';
      if (reverse && !countering) offer('H01');
      countering = reverse;
      if (event('stall') && state.paddleBroken) offer('H02');
      const miss = driving && P1.clip === 'P1.miss';
      if (miss && !missed) offer('H03');
      missed = miss;
      // Máy đang đẩy thẳng hết sức mà người chèo còn kéo sang một bên.
      if (event('gateTouched') && driving && Math.abs(P1.angle) >= 15) offer('H04');
      if (event('duckScare')) offer('H05');
      const buffalo = event('buffaloRise');
      if (buffalo && (buffalo.stage == null || buffalo.stage === 'up')) offer('H06');
    }

    if (!pending || quiet) return null;
    // Fall and abandonment can cut a line, but never the engine warning.
    if (pending.priority < 100) {
      if (now < end - EPS || now - last < GAP - EPS) return null;
      if (river && (P2.state === 'running' || P2.state === 'hot') &&
          (approachingSand(state, P2, river) || approachingImpact(state, river))) return null;
    }
    const { key, firstDuck, section } = pending;
    pending = null;
    const { id, text, seconds, priority } = draw(key, firstDuck);
    lastPlayed.set(key, now);
    if (key.startsWith('H')) jokeSections.set(key, section);
    lastKey = key;
    last = now;
    end = now + seconds;
    loud = anger >= 70 && priority > 10 && priority < 100;
    return { id, text: text[0], seconds };
  }

  return {
    step,
    get shout() { return loud && now < end - EPS; },
    get volume() { return sputtering && now < end - EPS ? 0.2 : 1; },
  };
}

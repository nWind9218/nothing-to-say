/** Luật của từng chặng. Mỗi hàng là [cấp, xoay, hút, giây kẹt, giây cứu trong lõi].
 * null = không có điều kiện thua đó. Chỉ số chặng do vị trí trên sông quyết định.
 * Hai xoáy trong cùng một chặng dùng cùng luật, kể cả sau khi đổi seed. */
export const STAGES = [
  [],
  [[1, 1.35, 0, null, null], [2, 2.2, .42, 11, null]],
  [[2, 2.45, .50, 10, null], [2, 2.70, .58, 9, null]],
  [[2, 2.95, .66, 8, null], [3, 3.10, .72, 8, 1], [3, 3.30, .78, 7.5, .95]],
  [[3, 3.50, .84, 7.25, .9], [3, 3.65, .90, 7, .85], [3, 3.80, .96, 6.75, .8]],
  [[3, 3.95, 1.02, 6.5, .7], [3, 4.10, 1.08, 6, .6], [4, 4.15, 1.10, 5.75, 0]],
  [[4, 4.20, 1.12, 5.5, 0], [4, 4.35, 1.18, 5, 0], [4, 4.5, 1.24, 4.5, 0]],
];
export const VORTEX = { warn: 45, pull: 10, trap: 5, core: 1.5, peak: 3, reset: 1, boostTime: .9, boostForce: 630 };
export const TIERS = ['', 'Chill', 'Vừa', 'Lớn', 'Tử thần'];

export function whirlProfile(level, s) {
  const segment = level.sections.filter(z => z.kind === 'rest' && z.end <= s).length;
  const [tier, speed, inflow, limit, grace] = STAGES[level.id]?.[segment] ?? STAGES[1][0];
  return { segment, tier, speed, inflow, limit, grace };
}

export const PHASES = ['clear', 'warning', 'surf', 'boost', 'pull', 'trap', 'core', 'escape'];
const blank = { phase: 'clear', id: null, index: -1, trap: 0, core: 0, boost: 0, inside: false, tier: 0 };
const V = VORTEX;
const EPS = 1e-9;

/** Một máy trạng thái trên mỗi lượt. Tính sau bước vật lý, xung đẩy có hiệu lực
 * từ bước kế tiếp. Vào lõi và kẹt có thể cùng thua, ưu tiên do run quyết định. */
export function createWhirl(whirls) {
  let state = blank, outside = 0;
  const ridden = new Set();
  function update(b, dt, emit) {
    let r = Infinity, index = -1;
    for (const [i, w] of whirls.entries()) {
      const ds = w.s - b.s;
      if (ds > V.warn || ds < -20) continue;
      const d = Math.hypot(b.x - w.x, b.y - w.y);
      if (d < r && (ds > 0 || d < V.pull || state.id === w.id)) { r = d; index = i; }
    }
    const w = whirls[index], inside = r < V.pull;
    const same = w && state.id === w.id;
    if (state.inside && (!same || !inside)) emit('vortexLeave', { id: state.id, tier: state.tier });
    if (!w || (!inside && b.s >= w.s && (!same || !state.trap))) {
      state = blank;
      return { r };
    }
    const { id, tier, limit, grace } = w;
    let { trap, core, boost } = same ? state : blank;
    if (!same) outside = 0;
    if (inside && !(same && state.inside)) emit('vortexEnter', { id, tier });
    if (limit && r < V.trap) { trap += dt; outside = 0; }
    else if (trap && (outside += dt) >= V.reset - EPS) trap = 0;
    core = grace !== null && r < V.core ? core + dt : 0;
    boost = inside ? Math.max(0, boost - dt) : 0;
    if (tier === 1 && r < 8 && !ridden.has(id) && b.thrust > 0 && b.speed >= 1 &&
        Math.cos(b.yaw - b.river) >= .75 && b.vx * Math.cos(b.river) + b.vy * Math.sin(b.river) > 0) {
      boost = V.boostTime;
      ridden.add(id);
    }
    const phase = core ? 'core' : trap ? (r < V.trap ? 'trap' : 'escape') :
      !inside ? (b.s < w.s ? 'warning' : 'clear') : tier > 1 ? 'pull' : boost > EPS ? 'boost' : 'surf';
    if (phase !== state.phase || !same) emit('vortexPhase', { id, tier, phase });
    state = phase === 'clear' ? blank : { phase, id, index, tier, inside, trap, core, boost, limit, grace, spin: w.spin, s: w.s };
    return { r, swallowed: core > 0 && core + EPS >= grace, stuck: limit !== null && trap + EPS >= limit };
  }
  return { update, get state() { return state; } };
}

// Hai hàng liên tiếp có dải tốc độ rời nhau, buộc người giữ ga phải đổi nhịp.
const TARGETS = [[1.5, 2.8, 1.25], [3, 4.5, 1.25], [1.8, 2.6, 1.1], [3.3, 4.3, 1.1]];
export function openingRows(level) {
  return level.features.filter(f => f.type === 'softGate' && f.params?.role === 'warmup')
    .sort((a, b) => a.s - b.s).map(({ id, s, y }, index) => ({
      id, s, y, index, warmup: true, low: index ? 3 : 1.5, high: index ? 4.5 : 2.8, margin: 1.25,
    }));
}
export function rhythmRows(level) {
  if (level.id !== 1) return [];
  return level.features.filter(f => f.type === 'softGate' && f.params?.role === 'introMarkers')
    .sort((a, b) => a.s - b.s).map(({ id, s, y }, index) => {
      const [low, high, margin] = TARGETS[index];
      return { id, s, y, index, low, high, margin };
    });
}
export function rhythmState(passed, won) {
  const hits = (won & 1) + (won >> 1 & 1) + (won >> 2 & 1) + (won >> 3 & 1);
  const pair = (won & 3) === 3 || (won & 12) === 12;
  return { passed, won, hits, pair };
}
export function judgeRow(row, b) {
  return { onLine: Math.abs(b.n - row.y) <= row.margin, onPace: b.speed >= row.low && b.speed <= row.high };
}
export function crossRhythm(rows, state, from, b, emit) {
  for (const row of rows) {
    const bit = 1 << row.index;
    if (state.passed & bit || !(from < row.s && row.s <= b.s)) continue;
    const { onLine, onPace } = judgeRow(row, b);
    state = rhythmState(state.passed | bit, state.won | (onLine && onPace ? bit : 0));
    emit('rhythmRow', { index: row.index, onLine, onPace, hits: state.hits, pair: state.pair });
  }
  return state;
}

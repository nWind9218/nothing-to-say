/**
 * Giao thức giữa máy khách và phòng, dùng chung hai phía.
 *
 * Gói chạy liên tục là mảng JSON ngắn: thao tác ['i', …] và trạng thái
 * ['s', …]. Mọi gói khác là đối tượng { t: 'tên', … }. Cả hai gói thời gian
 * thực mang epoch, lệch epoch thì bên nhận bỏ.
 */
import { PHASES, rhythmState } from '../game/encounters.mjs';
export const VERSION = 3;
export const TICK = 1 / 60;
export const ROLES = ['P1', 'P2'];
export const LIMIT = { bytes: 512, perSecond: 120, burst: 360, kick: 600, window: 5 };

export const CLIPS = [
  'P1.idle', 'P1.row', 'P1.reverse', 'P1.raise', 'P1.brace', 'P1.lower', 'P1.push', 'P1.miss', 'P1.break', 'P1.broken',
  'P1.paddle', 'P1.replace', 'P1.impact', 'P1.stranded', 'P1.startle',
  'P2.idle', 'P2.dip', 'P2.lift', 'P2.drive', 'P2.throttle', 'P2.ease', 'P2.steerL', 'P2.steerR', 'P2.hot', 'P2.sputter', 'P2.stall',
  'P2.dead', 'P2.ready', 'P2.pull', 'P2.weakPull', 'P2.restart', 'P2.tuck', 'P2.panic',
  'NPC.sit', 'NPC.sway', 'NPC.splash', 'NPC.grip1', 'NPC.grip2', 'NPC.grip3', 'NPC.grip4', 'NPC.grip5', 'NPC.climb', 'NPC.fall',
  'NPC.mood1', 'NPC.mood2', 'NPC.mood3', 'NPC.mood4', 'NPC.mood5', 'NPC.quit',
];
const CLIP = new Map(CLIPS.map((c, i) => [c, i]));
const OAR = ['idle', 'row', 'brace', 'push', 'broken'];
const ENGINE = ['running', 'hot', 'sputter', 'dead', 'pulling', 'restart'];
const GUEST = ['sit', 'sway', 'grip', 'climb', 'fall', 'quit'];
const ZONE = [null, 'start', 'rest', 'finish'];
const DUCK = ['swim', 'alert', 'flee', 'dead'];
const CAUSE = ['C1', 'C2', 'C3'];
const code = (list, v) => { const i = list.indexOf(v); if (i < 0) throw new RangeError('Giá trị chưa có trong giao thức: ' + v); return i; };
const clip = v => { const i = CLIP.get(v); if (i === undefined) throw new RangeError('Clip chưa có trong giao thức: ' + v); return i; };
const r = (v, d = 1000) => Math.round(v * d) / d;
const flag = (...list) => list.reduce((sum, on, i) => sum + (on ? 1 << i : 0), 0);

/** Trạng thái một tick → mảng gọn. `extra` là phần của phòng: dấu gọi, góc nhắm. */
export function packState(epoch, s, river, extra = {}) {
  const { P1: p, P2: e, NPC: g } = s.trio;
  const near = [];
  s.flocks.forEach((f, i) => {
    if (f.end < s.s - 45 || f.s > s.s + 90) return;
    f.ducks.forEach((d, j) => near.push(i, j, r(d.x, 100), r(d.y, 100), code(DUCK, d.state), d.dir));
  });
  return ['s', epoch, s.tick,
    [r(s.x), r(s.y), r(s.yaw, 1e4), r(s.vx), r(s.vy), r(s.omega, 1e4), r(s.s, 100), r(s.n, 100), r(s.speed, 100), r(s.water, 100), s.cracks, r(s.lateral, 100), r(s.shock, 100), r(s.thrust, 1), r(s.spin, 10)],
    [code(OAR, p.state), clip(p.clip), r(p.time), r(p.blend), r(p.angle, 10), r(p.rowCooldown, 100), r(p.pushCooldown, 100), p.side],
    [code(ENGINE, e.state), clip(e.clip), r(e.time), r(e.blend), r(e.angle, 10), r(e.throttle), r(e.depth), r(s.heat, 10), e.pulls,
      flag(...CAUSE.map(c => e.causes.includes(c))), flag(e.weak, e.capped, e.tuck), e.overlays.map(o => [clip(o.clip), r(o.time), o.mask === 'legs' ? 1 : 0]), r(e.pullPower)],
    [code(GUEST, g.state), clip(g.clip), r(g.time), r(g.blend), r(g.grip), r(g.climb, 100), g.mood, r(g.bend), g.anchor ? [g.anchor.pose, g.anchor.x, g.anchor.y] : 0,
      flag(g.stain, g.caughtRim, s.late), r(s.anger, 10)],
    [s.sand.points, r(s.sand.hard, 100), s.sand.warn ? 1 : 0, r(s.vortex.trap, 100), r(s.wind, 1), r(s.rain, 100), code(ZONE, s.zone), r(s.moored, 100), s.ducksKilled, r(s.clock, 100), s.section],
    near, [...river.held].flatMap(([id, turn]) => [river.buffaloes.findIndex(b => b.id === id), turn]),
    extra.aim ?? [0, 0], (extra.calls ?? []).flatMap(c => [c.role === 'P1' ? 0 : 1, c.kind, r(c.x, 10), r(c.y, 10), c.tick]),
    [r(s.helm, 10), +s.brake, s.rhythm.passed, s.rhythm.won, s.vortex.index, code(PHASES, s.vortex.phase),
      r(s.vortex.core), r(s.vortex.boost), +s.vortex.inside, +s.sand.tail]];
}

/** Mảng gọn → cùng dạng với run.state, thêm `epoch`, `aim`, `calls`, `ducks`. */
export function openState(m, river) {
  const [, epoch, tick, b, p, e, g, w, near, held, aim, calls, coop] = m;
  const [helm, brake, passed, won, index, phase, core, boost, inside, tail] = coop;
  const whirl = river?.whirls[index];
  const ducks = [];
  for (let i = 0; i < near.length; i += 6) ducks.push({ key: near[i] + '-' + near[i + 1], x: near[i + 2], y: near[i + 3], state: DUCK[near[i + 4]], dir: near[i + 5] });
  const marks = [];
  for (let i = 0; i < calls.length; i += 5) marks.push({ role: ROLES[calls[i]], kind: calls[i + 1], x: calls[i + 2], y: calls[i + 3], tick: calls[i + 4] });
  return {
    epoch, tick, x: b[0], y: b[1], yaw: b[2], vx: b[3], vy: b[4], omega: b[5], s: b[6], n: b[7], speed: b[8], water: b[9], cracks: b[10], lateral: b[11], shock: b[12], thrust: b[13], spin: b[14],
    trio: {
      P1: { state: OAR[p[0]], clip: CLIPS[p[1]], time: p[2], blend: p[3], angle: p[4], rowCooldown: p[5], pushCooldown: p[6], side: p[7] },
      P2: { state: ENGINE[e[0]], clip: CLIPS[e[1]], time: e[2], blend: e[3], angle: e[4], throttle: e[5], depth: e[6], heat: e[7], pulls: e[8],
        causes: CAUSE.filter((_, i) => e[9] >> i & 1), weak: !!(e[10] & 1), capped: !!(e[10] & 2), tuck: !!(e[10] & 4),
        overlays: e[11].map(o => ({ clip: CLIPS[o[0]], time: o[1], mask: o[2] ? 'legs' : 'arms' })), pullPower: e[12] },
      NPC: { state: GUEST[g[0]], clip: CLIPS[g[1]], time: g[2], blend: g[3], grip: g[4], climb: g[5], mood: g[6], bend: g[7],
        anchor: g[8] ? { pose: g[8][0], x: g[8][1], y: g[8][2] } : null, stain: !!(g[9] & 1), caughtRim: !!(g[9] & 2), anger: g[10] },
    },
    heat: e[7], anger: g[10], late: !!(g[9] & 4), paddleBroken: OAR[p[0]] === 'broken',
    sand: { points: w[0], hard: w[1], warn: !!w[2], tail: !!tail }, wind: w[4], rain: w[5], zone: ZONE[w[6]], moored: w[7], ducksKilled: w[8], clock: w[9], section: w[10],
    helm, brake: !!brake, rhythm: rhythmState(passed, won),
    vortex: { id: whirl?.id ?? null, index, tier: whirl?.tier ?? 0, phase: PHASES[phase], inside: !!inside,
      trap: w[3], core, boost, limit: whirl?.limit, grace: whirl?.grace, spin: whirl?.spin, s: whirl?.s },
    ducks, held: new Map(Array.from({ length: held.length / 2 }, (_, i) => [river?.buffaloes[held[2 * i]]?.id, held[2 * i + 1]])),
    aim: { P1: aim[0], P2: aim[1] }, calls: marks,
  };
}

export const NEUTRAL = { left: false, right: false, angle: 0, presses: 0, pulls: 0, weakPulls: 0, calls: 0, callKind: 1, callX: 0, callY: 0, view: 0 };

export function packInput(epoch, seq, q) {
  return ['i', epoch, seq, q.view, (q.left ? 1 : 0) | (q.right ? 2 : 0), q.presses, r(q.angle, 10), q.pulls, q.weakPulls, q.calls, q.callKind, r(q.callX, 10), r(q.callY, 10), r(q.pullPower ?? 0), Math.floor((q.pullPeak ?? 0) * 1000) / 1000];
}
/** Đọc gói thao tác từ mạng. Không tin gì cả: sai dạng thì trả null, số thì kẹp lại. */
export function openInput(m) {
  if (!Array.isArray(m) || (m.length !== 15 && m.length !== 13) || m[0] !== 'i') return null;
  for (let i = 1; i < m.length; i++) if (typeof m[i] !== 'number' || !Number.isFinite(m[i])) return null;
  const box = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), count = v => Math.floor(box(v, 0, 1e9));
  return { epoch: m[1], seq: count(m[2]), view: count(m[3]), left: !!(m[4] & 1), right: !!(m[4] & 2), presses: count(m[5]), angle: box(m[6], -180, 180),
    pulls: count(m[7]), weakPulls: count(m[8]), pullPower: box(m[13] ?? 0, 0, 1), pullPeak: box(m[14] ?? 0, 0, 1),
    calls: count(m[9]), callKind: m[10] === 2 ? 2 : 1, callX: box(m[11], -80, 80), callY: box(m[12], -80, 80) };
}

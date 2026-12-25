/**
 * Dòng sông của một màn: hình học, độ sâu, dòng chảy và vật cản.
 * Đọc `level` của src/map/levels.js, chạy giống nhau trong Node và trình duyệt.
 *
 * Mặt phẳng game: x theo hướng sông lúc s = 0, y sang trái, góc dương quay
 * sang trái, mét. Trên sông dùng (s, n) với n > 0 là bờ trái, đúng như trường
 * `y` trong dữ liệu màn.
 */
import '../map/levels.js';
import { VORTEX, whirlProfile, rhythmRows, openingRows } from './encounters.mjs';

const { abs, min, max, sin, cos, hypot, sign, sqrt, floor, PI } = Math;
export const clamp = (x, lo, hi) => min(hi, max(lo, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const plateau = (s, a, b, ramp) => clamp(min((s - a) / ramp + 1, (b - s) / ramp + 1), 0, 1);

export { VORTEX };
export const PIPE = { radius: 6, edge: 1, dirty: 4, flow: 2.1 };
export const LOG = { length: 5.5, width: 1.4, period: 12 };
export const BUFFALO = { radius: 1.4, up: 4, period: 7, bubbles: 5.5 };
export const GATE = { thick: 1.35, spacing: 12 };
const SAND_DEPTH = .15, SHELF_SLOPE = .28;

// Nhánh vòng C1 R12 của cửa gắt, cùng công thức với src/map/scene.js.
const R = 12, TH = 54 * PI / 180, S1 = R * sin(TH), Y1 = R * (1 - cos(TH));
const TAN = Math.tan(TH), S2 = S1 + 4.5, Y2 = Y1 + 4.5 * TAN, S3 = S2 + S1, TOP = Y2 + Y1;

export function bypass(gate, s) {
  const { branchStart: a, branchEnd: e } = gate.params, side = gate.mirror === 'left-right' ? 1 : -1;
  const raw = clamp(s - a, 0, e - a), back = raw > (e - a) / 2, t = back ? e - a - raw : raw;
  let y, dy;
  if (t <= S1) { const q = sqrt(R * R - t * t); y = R - q; dy = t / q; }
  else if (t <= S2) { y = Y1 + (t - S1) * TAN; dy = TAN; }
  else if (t <= S3) { const u = S3 - t, q = sqrt(R * R - u * u); y = TOP - (R - q); dy = u / q; }
  else { y = TOP; dy = 0; }
  return { n: side * y, slope: side * (back ? -dy : dy) };
}

export const findLevel = (id, seed) => globalThis.MAP_DATA.buildCampaign(seed).levels.find(l => l.id === id);

export function createRiver(level) {
  const bends = [...level.bends].sort((a, b) => a.start - b.start);
  const of = type => level.features.filter(f => f.type === type);
  const narrows = of('narrow'), gates = of('gate'), shoals = of('shoal'), vortexes = of('vortex');
  const zones = level.sections.filter(z => z.kind !== 'segment');

  // Mỗi đoạn là một cung hoặc một đoạn thẳng, nối tiếp nhau.
  const arcs = [];
  let x = 0, y = 0, a = 0, at0 = 0;
  const push = (end, k) => {
    if (end - at0 < 1e-9) return;
    arcs.push({ start: at0, end, k, x, y, a });
    const L = end - at0;
    if (k) { x += (sin(a + k * L) - sin(a)) / k; y += (cos(a) - cos(a + k * L)) / k; a += k * L; }
    else { x += cos(a) * L; y += sin(a) * L; }
    at0 = end;
  };
  for (const b of bends) { push(b.start, 0); push(b.end, (b.direction === 'left' ? 1 : -1) / b.radius); }
  push(max(level.length, at0) + 200, 0);
  const index = new Uint16Array(floor(at0) + 2);
  for (let i = 0, k = 0; i < index.length; i++) { while (k < arcs.length - 1 && i >= arcs[k].end) k++; index[i] = k; }
  const arcAt = s => { let i = index[clamp(floor(s), 0, index.length - 1)]; while (i < arcs.length - 1 && s >= arcs[i].end) i++; return arcs[i]; };

  const curvature = s => s < 0 ? 0 : arcAt(s).k;
  function at(s) {
    const q = arcAt(s), L = s - q.start;
    if (s < 0 || !q.k) return { x: q.x + cos(q.a) * L, y: q.y + sin(q.a) * L, a: q.a };
    const e = q.a + q.k * L;
    return { x: q.x + (sin(e) - sin(q.a)) / q.k, y: q.y + (cos(q.a) - cos(e)) / q.k, a: e };
  }
  function place(s, n) { const p = at(s); return { x: p.x - n * sin(p.a), y: p.y + n * cos(p.a), a: p.a }; }
  /** Điểm gần nhất trên đường giữa sông, tìm từ vị trí đã biết `hint`. */
  function project(px, py, hint) {
    let s = hint, p, n;
    for (let i = 0; i < 6; i++) {
      p = at(s);
      const dx = px - p.x, dy = py - p.y, along = dx * cos(p.a) + dy * sin(p.a);
      n = dy * cos(p.a) - dx * sin(p.a);
      if (abs(along) < 1e-5) break;
      s = clamp(s + along / max(.35, 1 - curvature(s) * n), -60, at0);
    }
    return { s, n, a: p.a };
  }

  const widthCache = new Map();
  function rawWidth(s) {
    const base = level.width;
    let lo = base, hi = base;
    for (const f of narrows) {
      const target = f.width ?? f.params.width, taper = f.params.taper ?? 10;
      if (s < f.s - taper || s > f.end + taper) continue;
      const u = s < f.s ? smooth(f.s - taper, f.s, s) : s > f.end ? 1 - smooth(f.end, f.end + taper, s) : 1;
      const v = base + (target - base) * u;
      if (target < base) lo = min(lo, v); else hi = max(hi, v);
    }
    return lo + hi - base;
  }
  /** Nửa bề rộng mặt nước. Lưu sẵn mỗi 0,25 m rồi nội suy. */
  function half(s) {
    const q = clamp(s, 0, level.length) * 4, i = floor(q), f = q - i;
    const get = k => { let v = widthCache.get(k); if (v === undefined) widthCache.set(k, v = rawWidth(k / 4) / 2); return v; };
    return f ? get(i) * (1 - f) + get(i + 1) * f : get(i);
  }

  const gateAt = s => gates.find(g => s > g.params.branchStart && s < g.params.branchEnd);
  /** Độ sâu nước (m). Dưới 0,15 là cát, âm là bờ khô. */
  function depth(s, n) {
    const h = half(s), edge = level.shallowEdge ?? 1.5;
    let room = h - edge - abs(n);           // khoảng cách tới mép cát, dương ở nước sâu
    for (const f of shoals) if (s > f.s && s < f.end) {
      const side = f.side === 'left' ? 1 : -1;
      const reach = edge + (f.params.intrusion - edge) * min(1, min(s - f.s, f.end - s) / 4);
      room = min(room, h - reach - side * n);
    }
    const g = gateAt(s);
    if (g) {
      const b = bypass(g, s), slant = sqrt(1 + b.slope * b.slope);
      room = max(room, 3 - abs(n - b.n) / slant);
    }
    return room >= 0 ? SAND_DEPTH + room * SHELF_SLOPE : SAND_DEPTH + room * .1;
  }

  // ---- Dòng chảy ----
  const calm = s => zones.reduce((v, z) => min(v, (s >= z.start || z.kind === 'start') && (s <= z.end || z.kind === 'finish') ? 0 : 1 - smooth(20, 0, s < z.start ? z.start - s : s - z.end)), 1);
  const base = s => clamp((level.baseFlow ?? .7) * level.width / (2 * half(s)), .45, 1.4) * calm(s);
  // Lõi ghềnh thay thế tổng dòng dọc, kể cả dốc vào của dòng ngược kế tiếp.
  const rapids = of('rapid');
  const flows = level.features.filter(f => ['boost', 'current', 'gate'].includes(f.type)).concat(rapids);
  const pipes = of('pipe').map(f => {
    const side = f.side === 'left' ? 1 : -1, n = side * (half(f.s) - (f.params.shoreSetback ?? .4));
    return { f, side, s: f.s, n, ...place(f.s, n), id: f.id };
  });
  // Lối ngoài của xoáy luôn trôi xuôi, để người lái có đường thoát.
  const whirls = vortexes.map(f => ({ f, id: f.id, s: f.s, n: f.y, spin: f.y > 0 ? 1 : -1,
    ...whirlProfile(level, f.s),
    ...place(f.s, f.y) }));

  /** Dòng nước trên trục sông: dọc và ngang. */
  function stream(s, n) {
    const h = half(s);
    let along = base(s) * (1 - .5 * min(1, abs(n) / h) ** 2), across = 0;
    for (const f of flows) {
      if (s < f.s - 40 || s > (f.end ?? f.s) + 40) continue;
      const q = f.params;
      if (f.type === 'rapid') {
        // Tốc độ lõi là tổng, nối dần từ dòng nền (QĐ-65.3).
        const u = min(clamp((s - f.s) / q.entry, 0, 1), clamp((f.end - s) / q.exit, 0, 1));
        along += (q.coreCurrent - along) * u;
      } else if (f.type === 'boost') {
        along += q.addedCurrent * smooth(f.s, f.s + q.entryRamp, s) * (1 - smooth(f.end - q.exitRamp, f.end, s));
      } else if (f.type === 'gate') {
        if (abs(n) < h) across += (f.mirror === 'left-right' ? 1 : -1) * q.current * plateau(s, f.s, f.s + q.rowSpacing, q.ramp);
      } else {
        const u = plateau(s, f.s, f.end, q.ramp) * calm(s);
        along += q.longitudinal * u; across += q.lateral * u;
      }
    }
    return [along, across];
  }
  function current(px, py, hint) {
    const { s, n, a } = project(px, py, hint), [along, across] = stream(s, n);
    let cx = along * cos(a) - across * sin(a), cy = along * sin(a) + across * cos(a);
    for (const p of pipes) {
      if (abs(p.s - s) > 12) continue;
      const v = PIPE.flow * (1 - smooth(PIPE.radius - PIPE.edge, PIPE.radius, hypot(px - p.x, py - p.y)));
      cx += v * p.side * sin(p.a); cy -= v * p.side * cos(p.a);
    }
    for (const w of whirls) {
      if (abs(w.s - s) > 24) continue;
      const dx = px - w.x, dy = py - w.y, r = hypot(dx, dy);
      if (r >= VORTEX.pull || r < 1e-6) continue;
      const fade = 1 - smooth(VORTEX.pull - 2, VORTEX.pull, r);
      const turn = w.spin * w.speed * (r <= VORTEX.peak ? r / VORTEX.peak : VORTEX.peak / r) * fade / r;
      const pull = -w.inflow * fade / r;
      cx += pull * dx - turn * dy; cy += pull * dy + turn * dx;
    }
    return [cx, cy];
  }

  // ---- Vật rắn ----
  // Hình tròn {x,y,radius} hoặc hộp xoay {x,y,a,hl,hw}, hl dọc theo hướng a.
  const solids = [];
  for (const f of of('rock')) solids.push({ id: f.id, kind: 'rock', s: f.s, n: f.y, radius: f.radius, ...place(f.s, f.y), vx: 0, vy: 0 });
  for (const g of gates) for (const row of [0, 1]) {
    const s = g.s + row * GATE.spacing, h = half(s), mid = (g.mirror === 'left-right' ? 3 : -3) * (row ? -1 : 1), w = g.params.width / 2;
    for (const [lo, hi] of [[-h, mid - w], [mid + w, h]]) if (hi - lo > .05)
      solids.push({ id: g.id, kind: 'gate', row, s, n: (lo + hi) / 2, span: hi - lo, hl: GATE.thick / 2, hw: (hi - lo) / 2, ...place(s, (lo + hi) / 2), vx: 0, vy: 0 });
  }
  const logs = of('log').map(f => ({ id: f.id, kind: 'log', s: f.s, base: f.y, amp: f.params.sweepHalf ?? 1, period: f.params.period ?? LOG.period, hl: LOG.width / 2, hw: LOG.length / 2 }));
  const buffaloes = of('buffalo').map(f => ({ id: f.id, kind: 'buffalo', s: f.s, n: f.y, phase: f.phase ?? 0, radius: BUFFALO.radius, ...place(f.s, f.y), vx: 0, vy: 0 }));
  const logAt = (g, t) => {
    const w = 2 * PI / g.period, n = g.base + g.amp * sin(w * t), v = g.amp * w * cos(w * t), p = place(g.s, n);
    return { ...g, n, ...p, vx: -v * sin(p.a), vy: v * cos(p.a) };
  };
  const buffaloPhase = (b, t) => (t + b.phase) % BUFFALO.period;
  const held = new Map();                    // trâu đang bị xuồng đè, bỏ lượt trồi này
  const buffaloUp = (b, t) => buffaloPhase(b, t) < BUFFALO.up && held.get(b.id) !== floor((t + b.phase) / BUFFALO.period);
  /** Vật rắn gần s tại thời điểm t (giây). Trâu chỉ rắn khi đang nổi. */
  function near(s, t, reach = 9) {
    const out = solids.filter(o => abs(o.s - s) < reach);
    for (const g of logs) if (abs(g.s - s) < reach) out.push(logAt(g, t));
    for (const b of buffaloes) if (abs(b.s - s) < reach && buffaloUp(b, t)) out.push(b);
    return out;
  }

  // Đội hình của dữ liệu màn, mỗi con lệch ngang một chỗ.
  const flocks = of('ducks').map(f => {
    const q = f.params, step = max(.55, (q.flockWidth - .6) / max(1, q.count - 1));
    return { id: f.id, s: f.s, end: f.end, ducks: Array.from({ length: q.count }, (_, i) =>
      ({ s: f.s + (i + .5) / q.count * (f.end - f.s), n: f.y + (i - (q.count - 1) / 2) * step, phase: i * 1.7 })) };
  });

  const markers = rhythmRows(level), opening = openingRows(level);
  return { level, at, place, project, half, curvature, depth, stream, current, near, gates, pipes, whirls, flocks, logs, buffaloes, markers, opening, targets: [...opening, ...markers],
    solids, logAt, buffaloPhase, buffaloUp, held, winds: of('wind'), rains: of('rain'), rapids, boosts: of('boost'), shoals, zones,
    zoneAt: s => zones.find(z => s >= z.start && s <= z.end) ?? null };
}

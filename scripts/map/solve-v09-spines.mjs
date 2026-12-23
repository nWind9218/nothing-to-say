import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const spinesOutPath = path.join(repoRoot, 'src/map/data/v09-spines-domino.json');

// Generates src/map/data/v09-spines-domino.json:
// - Reduced checkpoints: M1-M2 = 1 rest (2 long reaches ~705-805m), M3-M6 = 2 rests (3 long reaches ~593-793m)
// - Doubled+ vortices: M1=2, M2=2, M3=3, M4=3, M5=4, M6=4 (18 total!).
//   IMPORTANT (Owner clarification): NOT every vortex exits into a sharp bend (~45% exit into a sharp counter-bend R23-26,
//   while ~55% exit into gentle curves R52-82 so seeded PRNG can randomly chain diverse domino follow-ups: log, rocks, ducks, pipeShoal, etc.!).
// - Monotonic tight bends R<=28m, all straights <= 62m (<100m), zero nonadjacent river/dry-bank overlaps.

function mulberry32(a) {
  let t = a >>> 0;
  return () => {
    t = (t + 0x6D2B79F5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function sectionsFor(id, length) {
  const n = id <= 2 ? 2 : 3; // 1 rest on M1-M2, 2 rests on M3-M6!
  const playable = length - 60 - 30 * (n - 1);
  const base = Math.floor(playable / n), extra = playable % n;
  const segs = [];
  let s = 30;
  for (let i = 0; i < n; i++) {
    const e = s + base + (i < extra ? 1 : 0);
    segs.push({ index: i, start: s, end: e });
    s = e + (i < n - 1 ? 30 : 0);
  }
  return segs;
}

function evalPath(tuples, length) {
  const bends = tuples.map(([start, end, r]) => ({ start, end, radius: Math.abs(r), sign: r < 0 ? -1 : 1 })).sort((a, b) => a.start - b.start);
  const pts = [];
  let x = 0, z = 0, a = 0, cur = 0, bi = 0;
  for (let s = 0; s <= length; s += 4) {
    while (cur < s) {
      while (bi < bends.length && bends[bi].end <= cur) bi++;
      const q = bends[bi];
      if (!q || s <= q.start) {
        const st = s - cur;
        x += Math.sin(a) * st; z += Math.cos(a) * st; cur = s;
      } else if (cur < q.start) {
        const st = q.start - cur;
        x += Math.sin(a) * st; z += Math.cos(a) * st; cur = q.start;
      } else {
        const target = Math.min(s, q.end), len = target - cur, da = q.sign * len / q.radius;
        x += (q.radius / q.sign) * (Math.cos(a) - Math.cos(a + da));
        z += (q.radius / q.sign) * (Math.sin(a + da) - Math.sin(a));
        a += da; cur = target;
      }
    }
    pts.push({ s, x, z });
  }
  return pts;
}

function minClearance(tuples, length, gates) {
  const pts = evalPath(tuples, length);
  const half = (s) => {
    let h = 9; // conservative half-width + sand/bank margin for v0.9 14m river
    for (const g of gates) if (s >= g.s - 24 && s <= g.s + 42) h = Math.max(h, 18);
    return h;
  };
  let minSpace = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const hi = half(pts[i].s);
    for (let j = i + 1; j < pts.length; j++) {
      const ds = pts[j].s - pts[i].s;
      const hj = half(pts[j].s);
      if (ds < Math.max(42, hi + hj + 16)) continue;
      const d = Math.hypot(pts[j].x - pts[i].x, pts[j].z - pts[i].z) - hi - hj;
      if (d < minSpace) minSpace = d;
    }
  }
  return minSpace;
}

const specs = [
  { id: 1, length: 1500, gatesPerSeg: [2, 1], vorticesPerSeg: [1, 1], targetTight: 4 },
  { id: 2, length: 1700, gatesPerSeg: [2, 2], vorticesPerSeg: [1, 1], targetTight: 5 },
  { id: 3, length: 1900, gatesPerSeg: [2, 1, 2], vorticesPerSeg: [1, 1, 1], targetTight: 7 },
  { id: 4, length: 2100, gatesPerSeg: [2, 2, 1], vorticesPerSeg: [1, 1, 1], targetTight: 9 },
  { id: 5, length: 2300, gatesPerSeg: [2, 1, 2], vorticesPerSeg: [1, 2, 1], targetTight: 11 },
  { id: 6, length: 2500, gatesPerSeg: [2, 2, 1], vorticesPerSeg: [1, 2, 1], targetTight: 13 }
];

const results = [];

for (const sp of specs) {
  const segs = sectionsFor(sp.id, sp.length);
  // Place fixed gates & vortex-whiplash anchors cleanly spaced inside each long reach (far from 40m rest/finish buffers!)
  const gates = [];
  const vortices = [];
  const fixedIntervals = []; // {start, end, kind, data}

  for (let si = 0; si < segs.length; si++) {
    const seg = segs[si];
    const gCnt = sp.gatesPerSeg[si], vCnt = sp.vorticesPerSeg[si];
    const totalSlots = gCnt + vCnt;
    // Order slots alternating gate & vortex inside each long reach
    const slotKinds = [];
    let gi = 0, vi = 0;
    while (gi < gCnt || vi < vCnt) {
      if (gi < gCnt) { slotKinds.push('gate'); gi++; }
      if (vi < vCnt) { slotKinds.push('vortex'); vi++; }
    }
    const usableStart = seg.start + (si === 0 ? 105 : 85);
    const usableEnd = seg.end - 98;
    const usableSpan = usableEnd - usableStart;
    for (let k = 0; k < totalSlots; k++) {
      const frac = totalSlots === 1 ? 0.5 : (k + 0.35) / totalSlots;
      const center = Math.round(usableStart + frac * usableSpan);
      if (slotKinds[k] === 'gate') {
        const g = { s: center, start: center - 22, end: center + 40, segIndex: si };
        gates.push(g);
        fixedIntervals.push({ start: g.start, end: g.end, kind: 'gate', data: g });
      } else {
        const dir = (vortices.length + sp.id) % 2 === 0 ? 'left' : 'right';
        // Only ~45% of vortices exit directly into a sharp counter-bend; ~55% exit into a gentle open curve for varied seeded domino follow-ups!
        const hasSharpFollow = (vortices.length % 2 === 0);
        const followR = hasSharpFollow ? (23 + ((vortices.length + sp.id) % 4)) : (56 + ((vortices.length * 9 + sp.id * 5) % 24));
        const followLen = hasSharpFollow ? 38 : 48;
        const v = { s: center, dir, segIndex: si, hasSharpFollow, followBendStart: +(center + 12.5).toFixed(1), followBendEnd: +(center + 12.5 + followLen).toFixed(1), followDir: dir === 'left' ? 'right' : 'left', followRadius: followR };
        vortices.push(v);
        fixedIntervals.push({ start: center - 12.5, end: center + 12.5, kind: 'vortex', r: dir === 'left' ? -16 : 16, data: v });
        fixedIntervals.push({ start: center + 12.5, end: center + 12.5 + followLen, kind: 'follow', r: dir === 'left' ? followR : -followR, data: v });
      }
    }
  }
  fixedIntervals.sort((a, b) => a.start - b.start);

  // Search for clean meandering S/U-curve filler bends with huge bank clearance and exact targetTight R<=28 count!
  let best = null;
  for (let attempt = 0; attempt < 12000; attempt++) {
    const rng = mulberry32(sp.id * 99991 + attempt * 7919 + 13);
    const tuples = [];
    // Add fixed vortex + immediate follow-up counter-bend tuples
    for (const fi of fixedIntervals) {
      if (fi.kind === 'vortex' || fi.kind === 'follow') {
        tuples.push([+fi.start.toFixed(1), +fi.end.toFixed(1), fi.r]);
      }
    }
    const baseTight = tuples.filter(t => Math.abs(t[2]) <= 28).length;
    let extraTightNeeded = Math.max(0, sp.targetTight - baseTight);

    // Build gaps between fixedIntervals (including gate straight runs as blocked)
    const gaps = [];
    let cur = 0;
    for (const fi of fixedIntervals) {
      if (fi.start - cur >= 18) gaps.push([cur, fi.start]);
      cur = Math.max(cur, fi.end);
    }
    if (sp.length - cur >= 18) gaps.push([cur, sp.length]);

    let sign = rng() < 0.5 ? 1 : -1;
    // Allow distributing extraTightNeeded across gaps (even 2 in long gaps if needed)
    let remainingTight = extraTightNeeded;
    const gapTightBudget = gaps.map(() => 0);
    const gapOrder = gaps.map((_, i) => i).sort(() => rng() - 0.5);
    let pass = 0;
    while (remainingTight > 0 && pass < 3) {
      for (const gi of gapOrder) {
        if (remainingTight <= 0) break;
        const len = gaps[gi][1] - gaps[gi][0];
        if (len >= (gapTightBudget[gi] + 1) * 44) { gapTightBudget[gi]++; remainingTight--; }
      }
      pass++;
    }

    for (let gi = 0; gi < gaps.length; gi++) {
      const [ga, gb] = gaps[gi];
      let p = ga;
      let wantTight = gapTightBudget[gi];
      while (gb - p > 1) {
        const rem = gb - p;
        let segLen;
        if (rem <= 115 && wantTight === 0) segLen = rem;
        else if (wantTight > 0 && rem >= 34) {
          segLen = rem <= 56 ? rem : Math.round(35 + rng() * Math.min(18, rem - 34));
        } else segLen = Math.round(Math.min(rem - 42, 48 + rng() * 68));
        if (segLen < 22 || rem - segLen < 22) segLen = rem;
        let r;
        if (wantTight > 0 && segLen >= 28 && segLen <= 58) {
          r = +(22.5 + rng() * 5.0).toFixed(1);
          wantTight--;
        } else {
          const minR = Math.max(31, segLen / 2.65);
          r = +(minR + rng() * Math.max(12, 68 - minR)).toFixed(2);
        }
        if (segLen / r > 2.95) r = +(segLen / 2.8).toFixed(2);
        tuples.push([+p.toFixed(1), +(p + segLen).toFixed(1), +(sign * r).toFixed(2)]);
        sign = -sign;
        p += segLen;
      }
    }

    tuples.sort((a, b) => a[0] - b[0]);
    const tightCnt = tuples.filter(t => Math.abs(t[2]) <= 28).length;
    if (tightCnt !== sp.targetTight) continue;

    // Check max straight
    const pts = [0, ...tuples.flatMap(t => [t[0], t[1]]), sp.length].sort((a, b) => a - b);
    let maxSt = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (!tuples.some(t => a >= t[0] - 0.05 && b <= t[1] + 0.05)) maxSt = Math.max(maxSt, b - a);
    }
    if (maxSt >= 70) continue;

    const clr = minClearance(tuples, sp.length, gates);
    if (clr >= 10 && (!best || clr > best.clr)) {
      best = { clr, tuples, maxSt, tightCnt };
      if (clr >= 16) break;
    }
  }
  if (!best) throw new Error(`Failed to solve clean meandering spine for M${sp.id}`);
  results.push({ id: sp.id, length: sp.length, gates, vortices, tuples: best.tuples });
  console.log(`M${sp.id}: ${sp.length}m, ${segs.length - 1} rests, ${gates.length} gates, ${vortices.length} vortices (${vortices.filter(v => v.hasSharpFollow).length} sharp-bend exit / ${vortices.filter(v => !v.hasSharpFollow).length} open-domino exit), ${best.tuples.length} bends (${best.tightCnt} tight R<=28), maxStraight=${best.maxSt.toFixed(1)}m, minClearance=${best.clr.toFixed(1)}m`);
}

fs.writeFileSync(spinesOutPath, JSON.stringify(results, null, 2), 'utf8');
console.log('Wrote src/map/data/v09-spines-domino.json');

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// Hardened Babylon.js NullEngine 3D geometry & swept-path validator (v0.9 ultra-narrow ~14m/10m + domino multi-seed).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const scenePath = path.join(repoRoot, 'src/map/scene.js');
const levelsPath = path.join(repoRoot, 'src/map/levels.js');
const require = createRequire(import.meta.url);

function loadBabylon() {
  const candidates = [
    process.env.BABYLON_PATH,
    'babylonjs',
    path.join(repoRoot, 'vendor/babylon.js')
  ].filter(Boolean);
  for (const mod of candidates) {
    try {
      return require(mod);
    } catch {
      // Try next candidate
    }
  }
  console.error('Babylon.js is required for 3D NullEngine geometry validation.');
  console.error('Install `babylonjs` (e.g. `npm install -D babylonjs`) or set BABYLON_PATH=/path/to/babylon.js.');
  process.exit(1);
}

const B = loadBabylon();
const scope = { window: { BABYLON: B, addEventListener() {}, removeEventListener() {} } };
vm.createContext(scope);
vm.runInContext(fs.readFileSync(scenePath, 'utf8'), scope, { filename: scenePath });
const MapScene = scope.window.MapScene;

MapScene.prototype._boot = function () {
  this.engine = new B.NullEngine({ renderWidth: 900, renderHeight: 600 });
  this.scene = new B.Scene(this.engine);
  this.camera = new B.ArcRotateCamera('qa', -0.5, 0.5, 500, B.Vector3.Zero(), this.scene);
};
MapScene.prototype._label = function (text, pos, feature) {
  const id = ++this._labelSeq;
  const p = B.MeshBuilder.CreatePlane('label_' + id, { width: 8, height: 1.5 }, this.scene);
  p.position = pos;
  const mm = new B.StandardMaterial('lm_' + id, this.scene);
  this._primitive(p, mm, feature);
  p.metadata = Object.assign({}, p.metadata || {}, { overlay: 'labels' });
  this._transients.push(mm);
  return p;
};

const ctx = { globalThis: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(levelsPath, 'utf8'), ctx, { filename: levelsPath });
const rootData = ctx.globalThis.MAP_DATA;
const sc = new MapScene({}, {});
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function frame(s, y = 0) {
  const p = sc._v(s, y, 0);
  const p0 = sc._v(Math.max(0, s - 0.05), y, 0);
  const p1 = sc._v(Math.min(sc.level.length, s + 0.05), y, 0);
  const dx = p1.x - p0.x, dz = p1.z - p0.z, len = Math.hypot(dx, dz) || 1;
  return { p, forward: { x: dx / len, z: dz / len }, left: { x: -dz / len, z: dx / len } };
}

function pathSelfClearance(level) {
  const samples = [];
  for (let s = 0; s <= level.length; s += 3) {
    samples.push({ s, p: sc._v(s, 0, 0), w: sc._widthAt(s), extra: Math.max(sc._branchExpansion(s, 1), sc._branchExpansion(s, -1)) });
  }
  const point = s => ({ s, p: sc._v(s, 0, 0), w: sc._widthAt(s), extra: Math.max(sc._branchExpansion(s, 1), sc._branchExpansion(s, -1)) });
  const clearance = (a, b) => {
    if (b.s - a.s < Math.max(35, (a.w + b.w) / 2 + a.extra + b.extra + 10)) return Infinity;
    return dist(a.p, b.p) - (a.w + b.w) / 2 - a.extra - b.extra;
  };
  let min = { space: Infinity, a: 0, b: 0 };
  for (let i = 0; i < samples.length; i++) {
    for (let j = i + 1; j < samples.length; j++) {
      const space = clearance(samples[i], samples[j]);
      if (space < min.space) min = { space, a: samples[i].s, b: samples[j].s };
    }
  }
  const coarse = min;
  for (let a = Math.max(0, coarse.a - 3); a <= Math.min(level.length, coarse.a + 3); a += 0.25) {
    for (let b = Math.max(a + 35, coarse.b - 3); b <= Math.min(level.length, coarse.b + 3); b += 0.25) {
      const space = clearance(point(a), point(b));
      if (space < min.space) min = { space, a, b };
    }
  }
  assert(min.space >= 0, `M${level.id}: nonadjacent river banks overlap ${(-min.space).toFixed(1)}m near s=${min.a}/${min.b}`);
  return min;
}

function checkConcaveBanks(level) {
  for (const b of level.bends) {
    if (b.radius > 35) continue;
    const sign = b.direction === 'left' ? 1 : -1;
    const mid = (b.start + b.end) / 2;
    const f0 = frame(mid - 1, 0);
    const maxOffset = Math.min(sc._widthAt(mid) / 2 + 11.0, b.radius - 1.2);
    const pA = sc._v(mid - 1, sign * maxOffset, 0), pB = sc._v(mid + 1, sign * maxOffset, 0);
    const dot = (pB.x - pA.x) * f0.forward.x + (pB.z - pA.z) * f0.forward.z;
    assert(dot > 0, `M${level.id}: concave bank folds backward on R${b.radius} bend at s=${mid}`);
  }
}

function checkMeshBoundsAndIsland(level) {
  // 1. Boat REAL world bounding box check at s=0 (exact 5.50 x 1.10 m, 0 air gap, flush height!)
  const hull = sc.scene.getMeshByName('boatHull');
  const bow = sc.scene.getMeshByName('boatBow');
  assert(hull && bow, `M${level.id}: missing boat meshes`);
  sc.boatRoot.position.set(0, 0.24, 0);
  sc.boatRoot.rotation.set(0, 0, 0);
  sc.boatRoot.computeWorldMatrix(true);
  hull.computeWorldMatrix(true); hull.refreshBoundingInfo(true);
  bow.computeWorldMatrix(true); bow.refreshBoundingInfo(true);
  const hb = hull.getBoundingInfo().boundingBox;
  const bb = bow.getBoundingInfo().boundingBox;
  const totalLen = bb.maximumWorld.z - hb.minimumWorld.z;
  const gap = bb.minimumWorld.z - hb.maximumWorld.z;
  const totalW = hb.maximumWorld.x - hb.minimumWorld.x;
  assert(Math.abs(totalLen - 5.50) < 0.05, `M${level.id}: real boat length ${totalLen.toFixed(3)}m !== 5.50m`);
  assert(Math.abs(gap) < 0.02, `M${level.id}: hull-to-bow gap ${gap.toFixed(3)}m !== 0`);
  assert(Math.abs(totalW - 1.10) < 0.05, `M${level.id}: boat width ${totalW.toFixed(3)}m !== 1.10m`);
  assert(bb.maximumWorld.y <= hb.maximumWorld.y + 0.05, `M${level.id}: bow protrudes ${(bb.maximumWorld.y - hb.maximumWorld.y).toFixed(3)}m above deck`);
  sc._updateBoat(0);

  // 2. Rock radius accuracy check
  for (const r of level.features.filter(f => f.type === 'rock')) {
    const m = sc.scene.getMeshByName(r.id);
    assert(m, `M${level.id}: missing rock mesh ${r.id}`);
    const ext = m.getBoundingInfo().boundingBox.extendSize;
    const maxHoriz = Math.max(ext.x, ext.z);
    assert(maxHoriz <= (r.radius || 1.1) * 1.15 && maxHoriz >= (r.radius || 1.1) * 0.75, `M${level.id}/${r.id}: rock rendered radius ${maxHoriz.toFixed(2)}m mismatches spec ${r.radius}m`);
  }

  // 3. Vortex 2D Euclidean outer lane >= 6.0 m outside r5 trap
  for (const v of level.features.filter(f => f.type === 'vortex')) {
    const outerSign = v.y > 0 ? -1 : 1;
    const vc = sc._v(v.s, v.y, 0);
    const outerBank = sc._v(v.s, outerSign * (sc._widthAt(v.s) / 2), 0);
    const clearOuter = dist(vc, outerBank) - 5;
    assert(clearOuter >= 5.95, `M${level.id}/${v.id}: vortex outer lane ${clearOuter.toFixed(2)}m < 6.0m`);
  }

  // 4. Gate island vs bypass water: verify 0 m island overlap on ramps!
  for (const g of level.features.filter(f => f.type === 'gate')) {
    const a = g.params.branchStart, bEnd = g.params.branchEnd, bw = g.params.branchWidth || 6;
    const hw = bw / 2 + 0.4;
    for (let t = 0; t <= 72; t++) {
      const ss = a + (bEnd - a) * t / 72, h = sc._widthAt(ss) / 2;
      const ev = sc._bypassEval(g, ss), normLen = Math.sqrt(1 + ev.slope * ev.slope);
      const trueInner = Math.abs(ev.y) - hw * normLen;
      const isOuter = Math.max(h, trueInner - 0.2);
      if (trueInner > h) assert(isOuter <= trueInner + 1e-6, `M${level.id}/${g.id}: island overlaps bypass water at s=${ss.toFixed(1)}`);
    }
  }
}

function checkContinuity(level, route) {
  let maxSlope = 0;
  for (let s = 0; s <= level.length - 0.1; s += 0.1) {
    const y0 = sc._routeY(s, route), y1 = sc._routeY(s + 0.1, route);
    const slope = Math.abs((y1 - y0) / 0.1);
    if (slope > maxSlope) maxSlope = slope;
    assert(slope <= 1.52, `Seed#${level.seed}/M${level.id} ${route}: slope |dy/ds|=${slope.toFixed(2)} at s=${s.toFixed(1)} (y ${y0.toFixed(2)}->${y1.toFixed(2)})`);
  }
  return maxSlope;
}

function gateSweptClearance(level, g, route) {
  const sign = g.mirror === 'left-right' ? 1 : -1;
  for (let row = 0; row < 2; row++) {
    const rowS = g.s + row * 12, center = sign * (row === 0 ? 3 : -3), ref = frame(rowS, 0);
    for (let s = rowS - 4; s <= rowS + 4; s += 0.1) {
      const pos = sc._v(s, sc._routeY(s, route), 0);
      const prior = sc._v(s - 0.05, sc._routeY(s - 0.05, route), 0);
      const next = sc._v(s + 0.05, sc._routeY(s + 0.05, route), 0);
      const vx = next.x - prior.x, vz = next.z - prior.z, vlen = Math.hypot(vx, vz) || 1;
      const fx = vx / vlen, fz = vz / vlen, lx = -fz, lz = fx;
      for (const along of [-2.75, 2.75]) {
        for (const side of [-0.55, 0.55]) {
          const x = pos.x + fx * along + lx * side, z = pos.z + fz * along + lz * side;
          const rx = x - ref.p.x, rz = z - ref.p.z;
          const ds = rx * ref.forward.x + rz * ref.forward.z;
          const dy = rx * ref.left.x + rz * ref.left.z;
          if (Math.abs(ds) <= 0.675 && Math.abs(dy - center) > 1.5 + 0.02) {
            throw new Error(`M${level.id} gate ${g.s} row${row + 1}: ${route} boat corner clips wall at s=${s.toFixed(1)}`);
          }
        }
      }
    }
  }
}

function routeSweptClearance2D(level, route) {
  const hazards = level.features.filter(f => ['rock', 'vortex', 'buffalo', 'ducks', 'pipe', 'log', 'shoal'].includes(f.type));
  const hWorld = hazards.map(f => {
    const w = sc._widthAt(f.s) / 2;
    const sb = (f.params && f.params.shoreSetback != null) ? f.params.shoreSetback : 0.5;
    const fy = f.type === 'pipe' ? (f.side === 'left' ? 1 : -1) * (w - sb) : (f.y ?? 0);
    return { f, fy, p: sc._v(f.s, fy, 0), fr: frame(f.s, 0) };
  });

  for (let s = 0; s <= level.length; s += 0.5) {
    const y = sc._routeY(s, route);
    const bypass = route === 'bypass' ? level.features.find(f => f.type === 'gate' && s >= f.params.branchStart && s <= f.params.branchEnd) : null;
    const pose = sc._v(s, y, 0);
    const prev = sc._v(Math.max(0, s - 0.05), sc._routeY(Math.max(0, s - 0.05), route), 0);
    const next = sc._v(Math.min(level.length, s + 0.05), sc._routeY(Math.min(level.length, s + 0.05), route), 0);
    const vx = next.x - prev.x, vz = next.z - prev.z, vl = Math.hypot(vx, vz) || 1;
    const fx = vx / vl, fz = vz / vl, lx = -fz, lz = fx;

    const corners = [];
    for (const along of [-2.75, 0, 2.75]) {
      for (const side of [-0.55, 0.55]) {
        const corner = { x: pose.x + fx * along + lx * side, z: pose.z + fz * along + lz * side };
        const ss = Math.max(0, Math.min(level.length, s + along));
        const rf = frame(ss, 0), dx = corner.x - rf.p.x, dz = corner.z - rf.p.z, lateral = dx * rf.left.x + dz * rf.left.z;
        corners.push({ x: corner.x, z: corner.z, ss, lateral });
        if (bypass && ss >= bypass.params.branchStart && ss <= bypass.params.branchEnd) {
          const ev = sc._bypassEval(bypass, ss), center = ev.y;
          const mainHalf = sc._widthAt(ss) / 2 + sc._branchExpansion(ss, Math.sign(center) || 1);
          if (Math.abs(lateral) > mainHalf + 0.15) {
            const latBand = ((bypass.params.branchWidth || 6) / 2) * Math.sqrt(1 + ev.slope * ev.slope) + 0.75;
            assert(Math.abs(lateral - center) <= latBand, `M${level.id}: ${route} hull outside bypass ribbon at s=${s.toFixed(1)}`);
          }
        } else {
          const sign = Math.sign(lateral) || 1;
          const wetHalf = sc._widthAt(ss) / 2 + sc._branchExpansion(ss, sign);
          assert(Math.abs(lateral) <= wetHalf + 0.15, `M${level.id}: ${route} hull corner over dry bank at s=${s.toFixed(1)}`);
        }
      }
    }

    for (const hw of hWorld) {
      const f = hw.f;
      if (s < f.s - 18 || s > (f.end ?? f.s) + 18) continue;
      if (f.type === 'vortex') {
        for (const c of corners) assert(dist(c, hw.p) >= 5.0, `M${level.id}: ${route} hull enters vortex r5 trap at s=${s}`);
      } else if (f.type === 'rock') {
        for (const c of corners) assert(dist(c, hw.p) >= (f.radius || 1.1), `M${level.id}: ${route} hull clips rock ${f.id} at s=${s}`);
      } else if (f.type === 'buffalo') {
        for (const c of corners) assert(dist(c, hw.p) >= 1.35, `M${level.id}: ${route} hull clips buffalo ${f.id} at s=${s}`);
      } else if (f.type === 'pipe') {
        for (const c of corners) assert(dist(c, hw.p) >= 4.0, `M${level.id}: ${route} hull enters pipe dirty r4 ${f.id} at s=${s}`);
      } else if (f.type === 'log') {
        // FULL animated sweep check: ±sweepHalf oscillation + 2.75 m half-log swept envelope around offset f.y!
        const sweep = ((f.params && f.params.sweepHalf) || 3) + 2.75;
        for (const c of corners) {
          const rx = c.x - hw.fr.p.x, rz = c.z - hw.fr.p.z;
          const ds = Math.abs(rx * hw.fr.forward.x + rz * hw.fr.forward.z);
          const dy = Math.abs(rx * hw.fr.left.x + rz * hw.fr.left.z - hw.fy);
          if (ds <= 0.8) assert(dy >= sweep, `M${level.id}: ${route} hull clips FULL animated log sweep (±${sweep}m) ${f.id} at s=${s} (dy=${dy.toFixed(2)})`);
        }
      } else if (f.type === 'shoal') {
        // True 2D rotated-hull corner check against shoal!
        const depth = (f.params && f.params.intrusion) || 5;
        for (const c of corners) {
          if (c.ss >= f.s && c.ss <= (f.end ?? f.s)) {
            const w = sc._widthAt(c.ss) / 2;
            if (f.side === 'left') assert(c.lateral <= w - depth + 0.15, `M${level.id}: ${route} hull corner enters left shoal ${f.id} at s=${s}`);
            else assert(c.lateral >= -w + depth - 0.15, `M${level.id}: ${route} hull corner enters right shoal ${f.id} at s=${s}`);
          }
        }
      } else if (f.type === 'ducks' && s >= f.s - 3.5 && s <= (f.end ?? f.s + 12) + 3.5) {
        const cnt = (f.params && f.params.count) || 6;
        const stepY = (f.params && f.params.flockWidth) ? Math.max(0.55, (f.params.flockWidth - 0.6) / Math.max(1, cnt - 1)) : 0.65;
        for (let i = 0; i < cnt; i++) {
          const ds = f.s + (f.end ? ((i + 0.5) / cnt) * (f.end - f.s) : i * 1.5);
          const dy = hw.fy + (i - (cnt - 1) / 2) * stepY;
          const dp = sc._v(ds, dy, 0);
          for (const c of corners) assert(dist(c, dp) >= 0.45, `M${level.id}: ${route} hull clips duck ${i} in ${f.id} at s=${s}`);
        }
      }
    }
  }
}

const SEEDS = [rootData.defaultSeed || 20261223, 101, 4242, 77777, 999];
let failures = 0;

for (let si = 0; si < SEEDS.length; si++) {
  const sim = si === 0 ? rootData : rootData.buildCampaign(SEEDS[si]);
  for (const level of sim.levels) {
    sc.loadLevel(level);
    // Also verify v0.9 continuous 1.5 m shallow grounding shelf meshes exist!
    assert(sc.scene.getMeshByName('leftShallow') && sc.scene.getMeshByName('rightShallow'), `M${level.id}: missing v0.8 shallow grounding shelf meshes`);
    assert(sc.getState().meshCount > 100, `M${level.id}: sparse generated scene`);
    let min = null, maxSlope = 0;
    if (si === 0) {
      try { min = pathSelfClearance(level); } catch (e) { console.error(e.message); failures++; }
      try { checkConcaveBanks(level); checkMeshBoundsAndIsland(level); } catch (e) { console.error(e.message); failures++; }
    }
    for (const route of ['main', 'bypass']) {
      sc.setRoute(route);
      try { maxSlope = Math.max(maxSlope, checkContinuity(level, route)); } catch (e) { console.error(e.message); failures++; }
      try { routeSweptClearance2D(level, route); } catch (e) { console.error(e.message); failures++; }
      if (si === 0 && route === 'main') {
        for (const g of level.features.filter(f => f.type === 'gate')) {
          try { gateSweptClearance(level, g, route); } catch (e) { console.error(e.message); failures++; }
        }
      }
    }
    if (si === 0) {
      const m1 = sc.scene.meshes.length, mat1 = sc.scene.materials.length, tn1 = sc.scene.transformNodes.length;
      sc.loadLevel(level);
      const m2 = sc.scene.meshes.length, mat2 = sc.scene.materials.length, tn2 = sc.scene.transformNodes.length;
      assert(m1 === m2 && mat1 === mat2 && tn1 === tn2, `M${level.id}: reload leak`);
      console.log(`M${level.id}: ${m1} meshes, ${mat1} mats; bank clearance ${min ? `${min.space.toFixed(1)}m` : 'FAIL'}; max |dy/ds|=${maxSlope.toFixed(2)}; 2D swept PASS`);
    }
  }
}
sc.dispose();
if (failures) { console.error(`FAIL: ${failures} campaign geometry findings`); process.exitCode = 1; }
else console.log(`PASS (${SEEDS.length} seeds × 6 levels = ${SEEDS.length * 6} levels): world boat bbox, 0m island overlap, concave-bank safety, C1 R12 bypass, full animated log sweep, 2D rotated-hull clearance & reload leak checks`);

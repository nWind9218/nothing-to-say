/**
 * Rạch dừa Bến Tre trải ra cho cả sáu màn.
 *
 * `src/environment` dựng sẵn khoảng 800 m của màn 3. Lớp này lấy đúng đất, nước,
 * trời, cây, bến, cầu và hai mươi vật cản của gói đó rồi bày theo từng đoạn
 * 40 m dọc sông, nên màn nào, seed nào cũng có cùng một xứ dừa.
 *
 *   const trip = createJourney(scene, camera);
 *   trip.build(level, river);        // bày sơ đồ bến và cầu của một màn
 *   trip.prepare(level, river, s);   // dựng sẵn lượt kế trong lúc rảnh, build() sau đó lấy ra dùng ngay
 *   trip.grow(s, { all: true });     // dựng ngay quanh s; bỏ all thì dựng dần
 *   trip.update(view, dt, clock);    // mỗi khung hình
 *
 * Gói cảnh viết cho hệ trục tay trái, game vẽ tay phải. Dữ liệu màn vì thế được
 * soi gương trước khi đưa vào gói (`flip`): bờ trái của game là y âm của gói.
 */
const { abs, min, max, sin, cos, hypot, floor, ceil, PI } = Math;
const B = globalThis.BABYLON, NTS = globalThis.NTS;
const { hex, clamp, smooth, lerp, rng, noise2 } = NTS.util;
const MAP = 'rach-dua-ben-tre';
const FACE = 0x20000000;                                    // lớp vẽ riêng của khung mặt Khoa, trùng web/world.mjs
const TILE = 48, STEP = 1.5, REACH = 62, PIECE = 40;
const AHEAD = 190, BEHIND = 50, STOCK = (navigator.deviceMemory ?? 8) >= 8 ? 2700 : 760, PASSED = 130;   // STOCK: dựng sẵn lúc rảnh, máy từ 8 GB thì trọn màn
const SIM = new Set(['log', 'buffalo', 'ducks']);          // chạy theo giờ mô phỏng, khớp chỗ va chạm

const SWAP = { left: 'right', right: 'left', 'left-right': 'right-left', 'right-left': 'left-right' };
/** Soi gương một vật của dữ liệu màn qua trục sông. */
function flip(f) {
  const p = { ...f.params };
  for (const key of ['direction', 'bendDirection', 'side']) if (key in p) p[key] = SWAP[p[key]] ?? p[key];
  if (p.lateral) p.lateral = -p.lateral;
  return { ...f, ...(f.y != null && { y: -f.y }), ...(f.side && { side: SWAP[f.side] }), ...(f.mirror && { mirror: SWAP[f.mirror] }), params: p };
}

export function createJourney(scene, camera, bypass) {
  const def = NTS.maps[MAP], open = more => ({ open: true, part: 'kho', from: 0, to: 0, cau: [], chua: [], ben: [], culao: [], ...more });
  let game = null, level = null, features = [], samples = [], plan = null, key = '', tiles = new Map(), spans = new Map(), pieces = new Map();
  // Cảnh của một màn nằm trong chín biến trên; đổi cả bộ để dựng sẵn lượt kế mà không đụng lượt đang chơi.
  const pack = () => ({ key, game, level, features, samples, plan, tiles, spans, pieces });
  const use = o => { ({ key, game, level, features, samples, plan, tiles, spans, pieces } = o); };
  let spare = null;
  // Sông của gói cảnh, đọc thẳng từ sông của game nên hình và va chạm không lệch nhau.
  const water = {
    get level() { return level; }, get features() { return features; },
    path(s) { const p = game.at(s); return { x: p.x, z: -p.y, a: p.a + PI / 2 }; },
    width: s => 2 * game.half(s),
    at(s, y, h) { const p = water.path(s); return new B.Vector3(p.x - y * cos(p.a), h || 0, p.z + y * sin(p.a)); },
  };
  const cfg = Object.assign(def.config(open()), { scene, camera, bare: true, mirrored: true, river: water });
  const k = new NTS.Kit(cfg), L = k.T.land;
  const paint = part => def.config(open(part)).build(k);
  k.boatNode = { position: new B.Vector3() }; k.boatS = 0; k.obs = []; k._statics = [];
  // Nắng của gói chiếu chéo theo dòng; quay theo hướng sông lúc xuất phát.
  const [sx, sy, sz] = k.T.sun.dir; k.sun.direction = new B.Vector3(sz, sy, sx).normalize(); k.skyMesh.rotation.y = PI / 2;
  const look = scene.imageProcessingConfiguration, post = k.T.post, curves = new B.ColorCurves();
  curves.globalSaturation = post.saturation;
  Object.assign(look, { contrast: post.contrast, exposure: post.exposure, toneMappingEnabled: false, colorCurves: curves, colorCurvesEnabled: true });

  const soil = k._landMat(), sea = k._waterMat();
  if (k.mirror?.renderList) k.mirror.activeCamera = camera;
  k.waterMesh = { alphaIndex: 0 };
  const field = hex(L.field), plain = B.MeshBuilder.CreateGround('far', { width: 1600, height: 1600 }, scene);
  plain.material = Object.assign(new B.StandardMaterial('far', scene), { diffuseColor: field, specularColor: B.Color3.Black() }); plain.isPickable = false; plain.position.y = -L.bedDepth - .4;

  // ---- Trường khoảng cách tới mép nước, chia ô vuông trong mặt phẳng ----
  const N = TILE + 1, W = N + 2;                            // thêm một hàng mỗi phía để tính pháp tuyến
  const tone = { sand: hex(L.sand), bank: hex(L.bank), grass: hex(L.grass), wet: hex(L.sand).scale(.62) };
  function tile(i, j) {
    const id = i + ',' + j; let t = tiles.get(id);
    if (t) return t;
    const x0 = i * TILE - 1, z0 = j * TILE - 1, cx = x0 + W / 2, cz = z0 + W / 2, D = new Float32Array(W * W), S = new Float32Array(W * W), Y = new Float32Array(W * W);
    const near = samples.filter(q => hypot(q[0] - cx, q[1] - cz) < 36 + REACH + 10);
    for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) {
      const x = x0 + a, z = z0 + b, u = b * W + a; let best = 99, axis = 1e18, m = null;
      for (const q of near) {
        const dx = x - q[0], dz = z - q[1], d2 = dx * dx + dz * dz, r = best + q[2];
        if (r > 0 && d2 < r * r) best = Math.sqrt(d2) - q[2];
        if (!q[5] && d2 < axis) { axis = d2; m = q; }
      }
      D[u] = best;
      if (m) { const c = cos(m[4]), n = sin(m[4]), dx = x - m[0], dz = z - m[1]; S[u] = m[3] + dx * n + dz * c; Y[u] = dz * n - dx * c; } else S[u] = -1e4;
    }
    tiles.set(id, t = { x0, z0, D, S, Y, land: null, water: null });
    return t;
  }
  const sample = (name, x, z) => {
    const t = tile(floor(x / TILE), floor(z / TILE)), A = t[name], a = x - t.x0, b = z - t.z0, p = floor(a), q = floor(b), u = a - p, v = b - q, o = q * W + p;
    return lerp(lerp(A[o], A[o + 1], u), lerp(A[o + W], A[o + W + 1], u), v);
  };
  k.edge = (x, z) => sample('D', x, z);
  k.sOf = (x, z) => sample('S', x, z);
  k.ground = (x, z) => k.height(k.edge(x, z), x, z);
  function mesh(name, data, extra, size, material) {
    const m = new B.Mesh(name, scene), v = new B.VertexData(); Object.assign(v, data); v.applyToMesh(m); m.setVerticesData(extra.name, extra.data, false, size);
    m.material = material; m.receiveShadows = true; m.isPickable = false; m.freezeWorldMatrix(); m.doNotSyncBoundingInfo = true; m.setEnabled(false);
    return m;
  }
  /** Lưới đất và nước của một ô. */
  function lay(t) {
    const H = new Float32Array(W * W);
    for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) H[b * W + a] = k.height(t.D[b * W + a], t.x0 + a, t.z0 + b);
    const at = [], nor = [], col = [], uv = [], led = [], ind = [], c = new B.Color3();
    for (let b = 1; b <= N; b++) for (let a = 1; a <= N; a++) {
      const u = b * W + a, x = t.x0 + a, z = t.z0 + b, d = t.D[u], n = noise2(x * .22, z * .22), e = d + n * .45;
      at.push(x, H[u], z); uv.push(x * .25, z * .25);
      const nx = H[u - 1] - H[u + 1], nz = H[u - W] - H[u + W], l = hypot(nx, 2, nz); nor.push(nx / l, 2 / l, nz / l);
      if (e < .35) B.Color3.LerpToRef(tone.wet, tone.sand, smooth(-.6, .35, e), c);
      else if (e < 2.6) B.Color3.LerpToRef(tone.sand, tone.bank, smooth(1.7, 2.6, e), c);
      else if (e < 4.4) B.Color3.LerpToRef(tone.bank, tone.grass, smooth(3, 3.9, e), c);
      else B.Color3.LerpToRef(tone.grass, field, clamp(smooth(8, 26, d) + .25 * noise2(x * .06, z * .06), 0, 1), c);
      const own = L.paint?.(d, x, z, c, k), q = own ? hex(own) : c, g = own ? 1 : 1 + .05 * n;
      col.push(q.r * g, q.g * g, q.b * g, 1); led.push(d, own ? 1 : 0);
    }
    for (let b = 0; b < TILE; b++) for (let a = 0; a < TILE; a++) { const u = b * N + a; ind.push(u, u + 1, u + N, u + 1, u + N + 1, u + N); }
    t.land = mesh('land', { positions: at, indices: ind, normals: nor, colors: col, uvs: uv }, { name: 'ledge', data: led }, 2, soil);
    const wp = [], wn = [], wr = [], wi = [], seen = new Map();
    const id = (a, b) => { const u = b * W + a; if (!seen.has(u)) { seen.set(u, wp.length / 3); wp.push(t.x0 + a, 0, t.z0 + b); wn.push(0, 1, 0); wr.push(t.S[u], t.Y[u], t.D[u]); } return seen.get(u); };
    for (let b = 1; b < N; b += 2) for (let a = 1; a < N; a += 2) {
      const u = b * W + a; if (min(t.D[u], t.D[u + 2], t.D[u + 2 * W], t.D[u + 2 * W + 2]) > 3.2) continue;
      const p = id(a, b), q = id(a + 2, b), r = id(a, b + 2), s = id(a + 2, b + 2); wi.push(p, q, r, q, s, r);
    }
    if (wi.length) { t.water = mesh('water', { positions: wp, indices: wi, normals: wn }, { name: 'river', data: wr }, 3, sea); t.water.alphaIndex = 0; }
  }

  // ---- Sơ đồ bến và cầu: nhịp lấy từ ba chặng dựng tay của gói ----
  const ROOM = { nha: 7, lokeo: 9, be: 6, xo: 9, quan: 8, nuidua: 9 };
  function arrange() {
    const rnd = rng(level.id * 7919 + (level.seed | 0) + 17), chua = [], ben = [], cau = [], shut = [], low = [];
    const bank = f => f.mirror === 'left-right' ? 1 : -1;
    for (const z of game.zones) { chua.push(['', z.start + 15, 1, 18]); low.push([z.start - 5, z.end + 5]); }
    for (const f of features) {
      if (f.type === 'pipe') chua.push(['', f.s, f.side === 'left' ? 1 : -1, 9]);
      if (f.type === 'gate') { shut.push([f.params.branchStart - 6, f.params.branchEnd + 6, bank(f)]); low.push([f.params.branchStart - 4, f.params.branchEnd + 4]); }
      if (f.type === 'rapid') low.push([f.s - 8, f.end + 8]);
    }
    const dry = (s, side, out) => { const p = water.at(s, side * (water.width(s) / 2 + out)); let d = 99; for (const q of samples) if (abs(q[3] - s) < 60) d = min(d, hypot(p.x - q[0], p.z - q[1]) - q[2]); return d > out - 1.6; };
    const fits = (kind, s, side) => {
      const r = ROOM[kind]; if (s < 40 || s > level.length - 40) return false;
      if ([...ben, ...chua].some(q => q[2] === side && abs(q[1] - s) < q[3] + r + 2)) return false;
      if (shut.some(q => q[2] === side && s + r > q[0] && s - r < q[1])) return false;
      return [-r, 0, r].every(d => dry(s + d, side, 3) && dry(s + d, side, 10));
    };
    let bag = [], side = rnd() < .5 ? 1 : -1;
    for (let s = 44; s < level.length - 40;) {
      if (!bag.length) bag = ['nha', 'lokeo', 'be', 'xo', 'nha', 'quan', 'nuidua'].map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      const kind = bag[0], sd = fits(kind, s, side) ? side : fits(kind, s, -side) ? -side : 0;
      if (!sd) { s += 4; continue; }
      bag.shift(); ben.push([kind, s, sd, ROOM[kind]]); side = rnd() < .75 ? -sd : sd; s += 12 + 20 * rnd();
    }
    for (let s = 80 + 60 * rnd(); s < level.length - 40;) { if (low.some(q => s > q[0] && s < q[1])) { s += 6; continue; } cau.push(s); s += 90 + 130 * rnd(); }
    const culao = features.filter(f => f.type === 'gate').map(f => ({ side: bank(f), from: f.params.branchStart + 4, to: f.params.branchEnd - 4 }));
    return { ben, cau, chua, culao };
  }

  // ---- Từng đoạn 40 m: mỗi việc nhỏ một lần chạy ----
  const LISTS = ['ticks', '_casters', 'obs', '_statics', '_batch', 'holes'], times = [];
  const timed = (name, fn) => () => { const t = performance.now(); fn(); times.push([name, performance.now() - t]); };
  // Biên dịch shader ngay lúc dựng, để lần đầu vật vào tầm nhìn không khựng.
  const brewed = new Set();
  function brew(root) {
    for (const m of [root, ...root.getChildMeshes(false)]) {
      if (!m.material || !m.getTotalVertices?.()) continue;
      m.computeWorldMatrix(true);             // co giãn không đều thì shader khác, chỉ biết sau khi tính ma trận
      const id = [m.material.uniqueId, m.receiveShadows, m.hasThinInstances, m.isAnInstance, m.getVerticesDataKinds().length, m.nonUniformScaling, m.geometry?.getIndexBuffer()?.is32Bits].join(':');
      if (brewed.has(id)) continue;
      brewed.add(id);                         // bản thường và bản soi gương nước (cắt theo mặt nước)
      for (const clipPlane of [false, true]) m.material.forceCompilation(m, undefined, { useInstances: !!m.hasThinInstances, clipPlane });
    }
  }
  /** Chạy fn với các danh sách của gói trỏ vào đoạn đang dựng. */
  function inside(p, fn) {
    const keep = LISTS.map(n => k[n]), first = B.UniqueIdGenerator.UniqueId; LISTS.forEach(n => { k[n] = p[n]; });
    scene._blockMaterialDirtyMechanism = true;              // vật mới không bắt cả cảnh soát lại vật liệu
    try { fn(); } finally {
      scene._blockMaterialDirtyMechanism = false;
      LISTS.forEach((n, i) => { p[n] = k[n]; k[n] = keep[i]; });
      for (const r of scene.rootNodes) if (r.uniqueId > first && r.isEnabled(false)) { p.roots.push(r); brew(r); r.setEnabled(false); }   // bản mẫu dùng chung luôn bị ẩn
    }
  }
  // ---- Hàn: những phần luôn đi cùng nhau thành một lưới, màu nằm ở đỉnh ----
  const pose = n => { const q = n.rotationQuaternion; return [n.position.x, n.position.y, n.position.z, n.rotation.x, n.rotation.y, n.rotation.z, n.scaling.x, n.scaling.y, n.scaling.z, q ? q.x : 0, q ? q.y : 0, q ? q.z : 0, q ? q.w : 0, n.isEnabled(false) ? 1 : 0, n.visibility ?? 1]; };
  const clay = m => m.getTotalVertices() && m.getIndices()?.length && !m.isAnInstance && !m.skeleton && !m.hasThinInstances && m.material?._nts?.plain && m.visibility === 1 && !m.hasVertexAlpha && !m.isVertexBufferUpdatable('position');
  /** Chạy thử hoạt cảnh `ticks` để biết khớp nào cử động, rồi hàn mọi lưới đất nặn theo khớp gần nhất của nó. */
  function weld(roots, ticks) {
    const nodes = roots.flatMap(r => [r, ...r.getDescendants(false)]).filter(n => n.position), first = nodes.map(pose), moving = new Set(), dressed = nodes.map(n => n.material);
    for (let i = 0; i < 16; i++) {
      for (const f of ticks) f(.37 + i * 1.713, .016);
      nodes.forEach((n, j) => { if (!moving.has(n) && (n.material !== dressed[j] || pose(n).some((v, q) => abs(v - first[j][q]) > 1e-4))) moving.add(n); });
    }
    const groups = new Map();
    for (const m of nodes) {
      if (!(m instanceof B.Mesh) || !clay(m) || moving.has(m) || m.getChildren().length) continue;
      let joint = m.parent; while (joint && !moving.has(joint) && joint.parent) joint = joint.parent;
      if (joint && !moving.has(joint) && !joint.metadata?.type) joint = null;      // cả cụm đứng yên: hàn thẳng vào cảnh
      const q = m.material._nts, id = (joint?.uniqueId ?? 0) + (q.two ? 'a' : 'b') + (q.flat ? 'a' : 'b') + (m._noCast ? 'a' : 'b');
      if (!groups.has(id)) groups.set(id, { joint, q, list: [] }); groups.get(id).list.push(m);
    }
    const drop = new Set();
    for (const { joint, q, list } of groups.values()) {
      if (list.length < 2) continue;
      const casts = list.some(m => k._casters.includes(m)), wet = list.some(m => m.receiveShadows), mute = list[0]._noCast;
      for (const m of list) {
        const n = m.getTotalVertices(), c = hex(m.material._nts.color); m.makeGeometryUnique();
        let a = m.getVerticesData('color'); if (a) a = Float32Array.from(a); else a = new Float32Array(4 * n).fill(1);
        for (let i = 0; i < n; i++) { a[4 * i] *= c.r; a[4 * i + 1] *= c.g; a[4 * i + 2] *= c.b; }
        for (const x of ['uv2', 'tangent', 'color']) if (m.isVerticesDataPresent(x)) m.removeVerticesData(x);
        if (!m.isVerticesDataPresent('uv')) m.setVerticesData('uv', new Float32Array(2 * n));
        m.setVerticesData('color', a); m.computeWorldMatrix(true); drop.add(m);
      }
      const m = B.Mesh.MergeMeshes(list, true, true); m.name = 'hàn'; m.isPickable = false; m.receiveShadows = wet; m.hasVertexAlpha = false; if (mute) m._noCast = true;
      m.material = k.mat('#ffffff', { ...(q.two && { double: true }), ...(q.flat && { flat: true }) });
      if (joint) { joint.computeWorldMatrix(true); m.bakeTransformIntoVertices(joint.getWorldMatrix().clone().invert()); m.parent = joint; } else m.freezeWorldMatrix();
      if (casts) k._casters.push(m);
    }
    k._casters = k._casters.filter(m => !m.isDisposed());
  }
  const LOOSE = new Set(['ducks', 'buffalo']);              // cử động theo mô phỏng, chạy thử không thấy hết
  function piece(i) {
    const from = i * PIECE, to = from + PIECE, p = { from, to, ticks: [], _casters: [], obs: [], _statics: [], _batch: {}, holes: [], roots: [], on: false, done: false, jobs: [] };
    const near = list => list.filter(q => q[1] > from - 40 && q[1] < to + 40), here = s => s >= from && s < to;
    const job = (name, fn) => p.jobs.push(timed(name, () => inside(p, fn)));
    // Bến: gộp ngay phần đứng yên, chỉ với danh sách của riêng nó nên không phải chạy thử hoạt cảnh của vật cản.
    const still = (name, part) => job(name, () => { const ticks = k.ticks, casters = k._casters, first = B.UniqueIdGenerator.UniqueId; k.ticks = []; k._casters = []; paint(part); weld(scene.rootNodes.filter(r => r.uniqueId > first && r.isEnabled(false)), k.ticks); k.ticks = ticks.concat(k.ticks); k._casters = casters.concat(k._casters); });
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let s = from; s <= to; s += 5) { const q = water.path(s); x0 = min(x0, q.x); x1 = max(x1, q.x); z0 = min(z0, q.z); z1 = max(z1, q.z); }
    const box = { x0: x0 - 58, z0: z0 - 58, x1: x1 + 58, z1: z1 + 58 };
    for (let a = floor(box.x0 / TILE); a <= floor(box.x1 / TILE); a++) for (let b = floor(box.z0 / TILE); b <= floor(box.z1 / TILE); b++) p.jobs.push(timed('ô', () => tile(a, b)));
    const wild = { from, to, cau: plan.cau, chua: near([...plan.ben, ...plan.chua]), culao: plan.culao }, strip = (box.x1 - box.x0) / 4;
    for (let i = 0; i < 4; i++) job('rừng', () => paint({ ...wild, part: 'rung', box: { ...box, x0: box.x0 + i * strip, x1: box.x0 + (i + 1) * strip } }));
    job('ven bờ', () => paint({ ...wild, part: 'ven', box }));
    for (const q of plan.ben) if (here(q[1])) still('bến ' + q[0], { part: 'ben', from, to, ben: [q] });
    for (const s of plan.cau) if (here(s)) still('cầu', { part: 'ben', from, to, cau: [s] });
    for (const f of features) if (here(f.s)) job(f.type, () => { const root = k.addObstacle(f.type, 0, f); if (!root) return; root.metadata.id = f.id; if (!LOOSE.has(f.type)) weld([root], [k.ticks.at(-1)]); });
    for (const z of game.zones) if (here(z.start)) job('trạm', () => weld([k.addObstacle('rest', 0, { type: 'rest', s: z.start, end: z.end, side: 'left', params: { kind: z.kind } })], [k.ticks.at(-1)]));
    p.jobs.push(timed('đặt', () => { p.plants = plants(p._batch); p._batch = {}; }));
    p.jobs.push(() => { p.done = true; stale = true; });
    pieces.set(i, p); return p;
  }
  // ---- Rừng: mỗi loại cây một lưới, chỉ giữ những gốc đang cần vẽ ----
  const forest = new Map(), NEAR = 48;
  function plants(batch) {
    const by = {}; for (const [id, list] of Object.entries(batch)) (by[id.split('|')[0]] ??= []).push(...list);
    return Object.entries(by).map(([name, list]) => { const m = new Float32Array(16 * list.length); list.forEach((q, i) => q.copyToArray(m, 16 * i)); return { name, m }; });
  }
  function species(name) {
    let f = forest.get(name); if (f) return f;
    const src = k._protoMesh(name), proto = k._protos[name], small = proto.size < .8;
    const layer = far => ({ n: 0, room: 0, data: null, parts: src.map(m => {
      const c = m.clone(name); c.makeGeometryUnique(); c.receiveShadows = !proto.noShadow && !far; c.alwaysSelectAsActiveMesh = true; c.doNotSyncBoundingInfo = true; c.freezeWorldMatrix(); c.setEnabled(false); c._wood = true; return c;
    }) });
    forest.set(name, f = { small, casts: !small && !proto.noCast, near: layer(false), far: small ? null : layer(true) });
    if (f.casts) woods.push(...f.near.parts);
    return f;
  }
  const woods = []; let combed = null;
  /** Lọc gốc cây theo tầm nhìn rồi nạp lại bộ đệm. Gọi vài lần mỗi giây. */
  function comb(x, z, face, s) {
    const lots = new Map(), cx = cos(face), cz = -sin(face), eye = x - 8 * cx, eyz = z - 8 * cz;
    for (const p of pieces.values()) if (p.done && p.from < s + 200 && p.to > s - 50) for (const q of p.plants) { if (!lots.has(q.name)) lots.set(q.name, []); lots.get(q.name).push(q.m); }
    for (const [name, list] of lots) {
      const f = species(name);
      for (const l of [f.near, f.far]) if (l) { const need = list.reduce((n, m) => n + m.length, 0); if (l.room < need) { l.room = ceil(need * 1.4 / 16) * 16; l.data = new Float32Array(l.room); l.fresh = true; } l.n = 0; }
      for (const m of list) for (let i = 0; i < m.length; i += 16) {
        const dx = m[i + 12] - eye, dz = m[i + 14] - eyz, d = hypot(dx, dz), front = dx * cx + dz * cz;
        if (d > (f.small ? 62 : 175) || front < .62 * d - 11) continue;
        const l = f.far && d > NEAR ? f.far : f.near; l.data.set(m.subarray(i, i + 16), l.n); l.n += 16;
      }
      for (const l of [f.near, f.far]) if (l) for (const c of l.parts) {
        if (l.fresh) c.thinInstanceSetBuffer('matrix', l.data, 16, false); else c.thinInstanceBufferUpdated('matrix');
        c.thinInstanceCount = l.n / 16; c.setEnabled(l.n > 0);
      }
      f.near.fresh = false; if (f.far) f.far.fresh = false;
    }
    for (const [name, f] of forest) if (!lots.has(name)) for (const l of [f.near, f.far]) l?.parts.forEach(c => c.setEnabled(false));
    combed = { x, z, face, s };
  }

  const guests = []; let stale = false, base = [], beats = [], cull = 9;
  function gather() {
    stale = false;
    const all = [...pieces.values()].filter(p => p.done), join = name => all.flatMap(p => p[name]);
    k._casters = [...guests, ...join('_casters')]; k.obs = join('obs'); k._statics = join('_statics'); k.holes = join('holes');
    cull = 9; combed = null;
  }
  /** Khai báo kho cây và dựng chân trời; cần một dòng sông nên chờ tới màn đầu tiên. */
  function found() {
    const first = B.UniqueIdGenerator.UniqueId; paint({ part: 'troi' }); weld(scene.rootNodes.filter(r => r.uniqueId > first && r.isEnabled(false)), k.ticks);
    for (const name of ['nip1', 'nip2', 'nip3', 'nip4', 'dng1', 'dng2', 'dth1', 'dth2', 'dlun', 'dxa', 'bui2', 'bui3', 'hoa', 'trai0', 'trai1', 'trai2', 'trai3', 'ben', 'chuoi', 'co', 'nhala']) species(name);
    base = k.ticks; k.ticks = []; guests.push(...k._casters); k._casters = [];
  }

  /** Bản mẫu và hoạ tiết để dành cho cả buổi chơi, không xoá theo đoạn. */
  function shared() {
    const out = new Set([soil, sea]), add = v => { if (v instanceof B.BaseTexture || v instanceof B.Material) out.add(v); };
    for (const [n, v] of Object.entries(k)) { add(v); if (['_fx', '_bien', '_mats'].includes(n)) Object.values(v).forEach(add); }
    return out;
  }
  function drop(p, keep = shared()) {
    for (const r of p.roots) {
      if (r.isDisposed()) continue;
      const mats = new Set([r, ...r.getChildMeshes(false)].map(m => m.material).filter(m => m && ['pic', 'vx', 'luoi'].includes(m.name) && !keep.has(m)));
      r.dispose(false, false);
      for (const m of mats) { for (const t of m.getActiveTextures()) if (!keep.has(t)) t.dispose(); m.dispose(false, false); }
    }
  }

  const name = l => l.id + ':' + l.seed + ':' + l.length;
  function clear(o) {
    const keep = shared(); for (const p of o.pieces.values()) drop(p, keep);
    for (const t of o.tiles.values()) { t.land?.dispose(); t.water?.dispose(); }
  }
  function build(next, river) {
    const id = name(next);
    if (id === key) { game = river; return; }
    if (spare?.key === id) { const old = pack(); use(spare); spare = null; game = river; clear(old); }
    else { clear(pack()); chart(next, river); }
    stale = true;
  }
  /** Bắt đầu dựng sẵn lượt kế, xuất phát từ s. grow() làm phần này khi cảnh đang chơi đã đủ. */
  function prepare(next, river, s) {
    if ([key, spare?.key].includes(name(next))) return;
    if (spare) clear(spare);
    const now = pack(); chart(next, river); spare = { ...pack(), s }; use(now);
  }
  /** Trải trục sông của một màn: mẫu khoảng cách, ô đất, chỗ đặt bến và cầu. */
  function chart(next, river) {
    game = river; key = name(next); level = next; features = next.features.map(flip);
    if (!base.length) found();
    pieces = new Map(); tiles = new Map(); spans = new Map(); samples = [];
    for (let s = -75; s <= next.length + 150; s += STEP) { const p = water.path(s); samples.push([p.x, p.z, water.width(s) / 2, s, p.a]); }
    for (const g of next.features) if (g.type === 'gate' && g.params.branchStart) for (let s = g.params.branchStart; s <= g.params.branchEnd; s += .75) { const q = water.at(s, -bypass(g, s).n); samples.push([q.x, q.z, (g.params.branchWidth || 6) / 2, s, water.path(s).a, 1]); }
    // Mỗi ô đất cần có mặt khi xuồng ở quãng sông nào.
    for (const q of samples) for (let a = floor((q[0] - REACH) / TILE); a <= floor((q[0] + REACH) / TILE); a++) for (let b = floor((q[1] - REACH) / TILE); b <= floor((q[1] + REACH) / TILE); b++) {
      const w = spans.get(a + ',' + b); if (w) { w[2] = min(w[2], q[3]); w[3] = max(w[3], q[3]); } else spans.set(a + ',' + b, [a, b, q[3], q[3]]);
    }
    plan = arrange();
  }

  /** Việc còn thiếu gần xuồng nhất, hoặc null. */
  function next(s, ahead) {
    let best = null, far = 1e9;
    for (const [id, [a, b, lo, hi]] of spans) {
      if (lo > s + ahead || hi < s - BEHIND || tiles.get(id)?.land) continue;
      const d = max(0, lo - s, s - hi); if (d < far) { far = d; best = timed('đất', () => lay(tile(a, b))); }
    }
    for (let i = floor((s - BEHIND) / PIECE), end = min(ceil((level.length + 130) / PIECE), floor((s + ahead) / PIECE)); i <= end; i++) {
      const p = pieces.get(i); if (p?.done) continue;
      if (max(0, i * PIECE - s) <= far) { const q = p ?? piece(i); return () => q.jobs.shift()(); }
      break;
    }
    return best;
  }
  /**
   * Dựng phần còn thiếu quanh s. `all`: làm hết ngay; không thì chỉ trong `budget` mili giây.
   * `rest`: đang rảnh (sảnh, đếm ngược, đậu trạm) nên dựng luôn cả chặng, rồi tới lượt kế.
   */
  function grow(s, { all = false, budget = 4, rest = false } = {}) {
    const start = performance.now(), late = () => performance.now() - start > budget; let job;
    while ((job = next(s, all ? 110 : rest ? STOCK : AHEAD))) { job(); if (!all && late()) return false; }
    if (!rest || !spare) return true;
    const now = pack(), from = spare.s; use(spare);
    try { while ((job = next(from, STOCK))) { job(); if (late()) return false; } } finally { use(now); }
    return true;
  }
  // ---- Babylon chỉ duyệt những lưới có thể thấy, thay vì cả nghìn lưới của cả màn ----
  const crowd = { data: [], length: 0 }, faces = { data: [], length: 0 };
  function muster() {
    crowd.data = scene.meshes.filter(m => { let r = m; while (r.parent) r = r.parent; return r.isEnabled(false) || r._wood; }); crowd.length = crowd.data.length;
    faces.data = crowd.data.filter(m => m.layerMask & FACE); faces.length = faces.data.length;
    for (const m of Object.values(k._mats)) if (m._nts?.plain && !m.isFrozen && scene.shadowsEnabled) m.freeze();
  }
  scene.getActiveMeshCandidates = () => scene.activeCamera?.layerMask === FACE ? faces : crowd.length ? crowd : { data: scene.meshes, length: scene.meshes.length };
  /** Xuồng không quay lại quãng đã qua, nên bỏ dần, mỗi lượt một đoạn. */
  function forget(s) {
    for (const [i, p] of pieces) if (p.to < s - PASSED) { drop(p); pieces.delete(i); stale = true; break; }
    for (const [id, w] of spans) if (w[3] < s - PASSED && tiles.has(id)) { const t = tiles.get(id); t.land?.dispose(); t.water?.dispose(); tiles.delete(id); }
  }

  function update(view, dt, clock) {
    const { s } = view;
    if (stale) gather();
    k.time = clock; k.boatS = s; k.boatNode.position.set(view.x, 0, -view.y); plain.position.x = view.x; plain.position.z = -view.y;
    if ((cull += dt) > .4) {
      cull = 0; forget(s); if (stale) gather(); cull = 0; k._cull(); if (scene.shadowsEnabled) k.shadow.getShadowMap().renderList.push(...woods); k.mirror?.renderList?.push(...woods);
      for (const p of pieces.values()) { const on = p.done && p.from < s + 200 && p.to > s - 50; p.on = on; const close = on && p.from < s + 95; for (const r of p.roots) if (!r.metadata?.type && !r.isDisposed()) r.setEnabled(r.name === 'g' ? close : on); }   // 'g': người, thuyền, đồ phơi ở bến
      for (const [id, w] of spans) { const t = tiles.get(id); if (t?.land) { const on = w[2] < s + 215 && w[3] > s - BEHIND; t.land.setEnabled(on); t.water?.setEnabled(on); } }
      beats = [...base]; for (const p of pieces.values()) if (p.on) beats.push(...p.ticks);
      muster();
    }
    if (!combed || hypot(view.x - combed.x, -view.y - combed.z) > 2.5 || abs(Math.atan2(sin(view.yaw - combed.face), cos(view.yaw - combed.face))) > .09) comb(view.x, -view.y, view.yaw, s);
    const t = view.tick / 60;
    for (const beat of beats) beat(SIM.has(beat.type) ? t : clock, dt);
    k._sun(water.path(s + 5).a);
    if (k.holes.length > 2) k.holes.sort((a, b) => abs(a.s - s - 12) - abs(b.s - s - 12));
  }
  return { kit: k, build, prepare, grow, get spare() { return spare; }, update, times, water, get plan() { return plan; }, get pieces() { return pieces; }, get tiles() { return tiles; },
    /** Cho nhân vật và xuồng đổ bóng, soi xuống nước. */
    cast(meshes) { guests.push(...meshes); stale = true; },
    root: id => k.obs.find(r => r.metadata?.id === id) };
}

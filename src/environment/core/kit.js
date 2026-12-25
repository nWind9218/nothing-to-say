/* Lõi dựng cảnh: sông theo dữ liệu Map v0.9, đất, nước, ánh sáng, vật liệu đất nặn, chướng ngại vật.
   Trục cục bộ: +z = xuôi dòng, +x = bờ PHẢI, +y = lên trời. Toạ độ game (s, y): y > 0 là bờ TRÁI. */
(function (G) {
  'use strict';
  var B = G.BABYLON, NTS = G.NTS = G.NTS || {};
  NTS.obstacles = NTS.obstacles || {};
  NTS.registerObstacle = function (type, def) { NTS.obstacles[type] = def; };
  NTS.maps = NTS.maps || {};
  NTS.registerMap = function (id, def) { NTS.maps[id] = def; };
  var Q = NTS.query = new URLSearchParams(location.search);
  var V3 = B.Vector3;
  var hex = function (h) { return B.Color3.FromHexString(h); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var smooth = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function noise2(x, z) { // value noise mượt, -1..1
    var h = function (i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
    var i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return 2 * lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v) - 1;
  }
  NTS.util = { hex: hex, clamp: clamp, smooth: smooth, lerp: lerp, rng: rng, noise2: noise2 };

  var DEF = {
    sky: { top: '#7fd0d8', horizon: '#e6f3dc', bottom: '#cfe9df' },
    sun: { dir: [-0.62, -0.85, 0.5], color: '#fff0cf', intensity: 1.12, disc: null },
    ambient: { sky: '#dff4f2', ground: '#8a9a6a', intensity: 0.76 },
    fog: { color: '#d4eadd', start: 60, end: 210 },
    water: { deep: '#2b9c9c', shallow: '#74cdb8', foam: '#eafff4', streaks: 0.75, flow: 1.0, mirror: 0.3, glint: 0.35, glintColor: '#ffffff', waves: 0.05, opacity: 1 },
    land: { sand: '#e6c988', bank: '#a97a4a', grass: '#7dbb5b', field: '#a8cf68', height: 0.85, rough: 0.25, reach: 60, bedDepth: 3 },
    post: { contrast: 1.08, exposure: 1.0, saturation: 4, vignette: 1.4, vignetteColor: '#0b3a38', bloom: 0 },
    shadow: 0.46
  };
  function merge(a, b) { var o = {}; for (var k in a) o[k] = a[k]; for (k in b || {}) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') ? merge(a[k], b[k]) : b[k]; return o; }

  /* ---------- Sông ---------- */
  function River(cfg) {
    var lv = null;
    if (cfg.level && G.MAP_DATA) lv = G.MAP_DATA.levels.find(function (l) { return l.id === cfg.level; });
    this.level = lv; this.from = cfg.from || 0; this.to = cfg.to || (this.from + 260);
    this.base = lv ? lv.width : (cfg.width || 14);
    this.features = lv ? lv.features.filter(function (f) { return f.s > cfg.from - 50 && f.s < cfg.to + 60; }) : (cfg.features || []);
    this.widthExtra = cfg.widthExtra || 0;
    var bends = (lv ? lv.bends : cfg.bends || []).slice().sort(function (a, b) { return a.start - b.start; });
    this.bends = bends;
    var raw = function (s) {
      var x = 0, z = 0, a = 0, prev = 0;
      for (var i = 0; i < bends.length; i++) {
        var q = bends[i]; if (s <= q.start) break;
        var st = q.start - prev; x += Math.sin(a) * st; z += Math.cos(a) * st;
        var len = Math.min(s, q.end) - q.start, sg = q.direction === 'left' ? -1 : 1, da = sg * len / q.radius;
        x += q.radius / sg * (Math.cos(a) - Math.cos(a + da)); z += q.radius / sg * (Math.sin(a + da) - Math.sin(a));
        a += da; prev = Math.min(s, q.end); if (s <= q.end) return { x: x, z: z, a: a };
      }
      return { x: x + Math.sin(a) * (s - prev), z: z + Math.cos(a) * (s - prev), a: a };
    };
    var o = raw(this.from), c = Math.cos(o.a), n = Math.sin(o.a);
    this.path = function (s) { var p = raw(s), dx = p.x - o.x, dz = p.z - o.z; return { x: dx * c - dz * n, z: dx * n + dz * c, a: p.a - o.a }; };
    this.S0 = this.from - 45; this.S1 = this.to + 130;
    if (lv) { this.S0 = Math.max(-45, this.S0); this.S1 = Math.min(lv.length + 60, this.S1); }
  }
  River.prototype.width = function (s) {
    var b = this.base, lo = b, hi = b;
    this.features.forEach(function (f) {
      if (f.type !== 'narrow') return; var w = f.width, tp = (f.params && f.params.taper) || 10, u = 0;
      if (s >= f.s && s <= f.end) u = 1; else if (s < f.s) u = smooth(f.s - tp, f.s, s); else u = 1 - smooth(f.end, f.end + tp, s);
      var v = b + (w - b) * u; if (w < b) lo = Math.min(lo, v); else hi = Math.max(hi, v);
    });
    return lo + hi - b + this.widthExtra;
  };
  River.prototype.at = function (s, y, h) { var p = this.path(s); return new V3(p.x + (-y) * Math.cos(p.a), h || 0, p.z - (-y) * Math.sin(p.a)); };
  // nhánh vòng của Cửa gắt (R12, theo scene.js)
  function bypass(f, s) {
    var R = 12, th = 54 * Math.PI / 180, S1 = R * Math.sin(th), Y1 = R * (1 - Math.cos(th)), T = Math.tan(th), S2 = S1 + 4.5, Y2 = Y1 + 4.5 * T, S3 = S2 + S1, H = Y2 + Y1;
    var a = f.params.branchStart, e = f.params.branchEnd, t = clamp(s - a, 0, e - a); if (t > (e - a) / 2) t = e - a - t;
    var y = t <= S1 ? R - Math.sqrt(R * R - t * t) : t <= S2 ? Y1 + (t - S1) * T : t <= S3 ? H - (R - Math.sqrt(R * R - (S3 - t) * (S3 - t))) : H;
    return (f.mirror === 'left-right' ? 1 : -1) * y;
  }

  /* ---------- Kit ---------- */
  function Kit(cfg) {
    this.cfg = cfg; this.T = merge(DEF, cfg.theme || {}); this.rand = rng(cfg.seed || 20261223);
    this.ticks = []; this._mats = {}; this._protos = {}; this._batch = {}; this.holes = []; this.time = 0;
    this.river = cfg.bare ? cfg.river : new River(cfg.river || {});
    this._engine(); this._light();
    if (cfg.bare) { this._sky(); return; } // đất, nước do nơi gọi dựng theo ô (web/journey.mjs)
    this._field(); this._sky(); this._land(); this._water();
  }
  var P = Kit.prototype; NTS.Kit = Kit; P.hex = hex; P.V3 = V3;

  P._engine = function () {
    if (this.cfg.scene) { // nhúng vào game: dùng scene và camera có sẵn
      var S = this.scene = this.cfg.scene, F = hex(this.T.fog.color); this.engine = S.getEngine(); this.canvas = this.engine.getRenderingCanvas(); this.camera = this.cfg.camera || S.activeCamera;
      S.clearColor = new B.Color4(F.r, F.g, F.b, 1); S.fogMode = B.Scene.FOGMODE_LINEAR; S.fogColor = F; S.fogStart = this.T.fog.start; S.fogEnd = this.T.fog.end; S.ambientColor = B.Color3.Black(); return;
    }
    var cv = document.getElementById('scene'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'scene'; document.body.prepend(cv); }
    this.canvas = cv; var T = this.T;
    var e = this.engine = new B.Engine(cv, true, { preserveDrawingBuffer: true, stencil: false, antialias: true });
    e.setHardwareScalingLevel(1 / Math.min(1.25, G.devicePixelRatio || 1));
    var sc = this.scene = new B.Scene(e); sc.skipPointerMovePicking = true;
    var f = hex(T.fog.color); sc.clearColor = new B.Color4(f.r, f.g, f.b, 1);
    sc.fogMode = B.Scene.FOGMODE_LINEAR; sc.fogColor = f; sc.fogStart = T.fog.start; sc.fogEnd = T.fog.end;
    sc.ambientColor = new B.Color3(0, 0, 0);
    var cam = this.camera = new B.ArcRotateCamera('cam', -Math.PI / 2, 1.2, 9, V3.Zero(), sc);
    cam.minZ = 0.15; cam.maxZ = 900; cam.fov = 0.82; cam.lowerRadiusLimit = 2.5; cam.upperRadiusLimit = 90; cam.wheelDeltaPercentage = 0.02; cam.upperBetaLimit = 1.54; cam.panningSensibility = 0;
    cam.attachControl(cv, true);
    G.addEventListener('resize', function () { e.resize(); });
  };
  P._light = function () {
    var T = this.T, sc = this.scene;
    var h = this.hemi = new B.HemisphericLight('hemi', new V3(0.15, 1, 0), sc); h.diffuse = hex(T.ambient.sky); h.groundColor = hex(T.ambient.ground); h.specular = B.Color3.Black(); h.intensity = T.ambient.intensity;
    var d = this.sun = new B.DirectionalLight('sun', V3.FromArray(T.sun.dir).normalize(), sc); d.diffuse = hex(T.sun.color); d.specular = hex(T.sun.color).scale(0.4); d.intensity = T.sun.intensity;
    d.autoUpdateExtends = false; d.shadowFrustumSize = 64; d.shadowMinZ = 1; d.shadowMaxZ = 190;
    var g = this.shadow = new B.ShadowGenerator(2048, d); g.usePercentageCloserFiltering = true; g.filteringQuality = B.ShadowGenerator.QUALITY_MEDIUM; g.bias = 0.0012; g.normalBias = 0.02; g.darkness = 1 - T.shadow * 1.4; if (g.darkness < 0) g.darkness = 0;
    this._casters = []; g.getShadowMap().renderList = []; g.getShadowMap().refreshRate = 2;
  };

  /* Vật liệu đất nặn */
  P._clayTex = function () {
    if (this._ct) return this._ct;
    var n = 256, dt = new B.DynamicTexture('clay', n, this.scene, true), c = dt.getContext(), im = c.createImageData(n, n), H = [], i, j;
    var nz = function (x, y, p) { var w = function (a) { return ((a % p) + p) % p; }, h = function (a, b) { var q = Math.sin(w(a) * 91.7 + w(b) * 47.3 + p) * 9753.13; return q - Math.floor(q); }, a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h(a, b), h(a + 1, b), u), lerp(h(a, b + 1), h(a + 1, b + 1), u), v); };
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) H.push(nz(i / 32, j / 32, 8) * 0.6 + nz(i / 10.667, j / 10.667, 24) * 0.3 + nz(i / 4, j / 4, 64) * 0.16);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var k = (j * n + i) * 4, dx = H[j * n + (i + 1) % n] - H[j * n + i], dy = H[((j + 1) % n) * n + i] - H[j * n + i]; im.data[k] = 128 - dx * 420; im.data[k + 1] = 128 - dy * 420; im.data[k + 2] = 235; im.data[k + 3] = 255; }
    c.putImageData(im, 0, 0); dt.update(false); dt.wrapU = dt.wrapV = 1; return this._ct = dt;
  };
  /** mat(hex, {rough:false, emissive:'#..', glow:0..1, alpha, spec, flat, double}) — vật liệu đất nặn, có cache */
  P.mat = function (color, o) {
    o = o || {}; var key = color + JSON.stringify(o); if (this._mats[key]) return this._mats[key];
    var m = new B.StandardMaterial('c' + color, this.scene); m.diffuseColor = hex(color);
    var s = o.spec == null ? 0.1 : o.spec; m.specularColor = new B.Color3(s, s, s); m.specularPower = o.power || 22;
    if (o.emissive) m.emissiveColor = hex(o.emissive); else if (o.glow) m.emissiveColor = hex(color).scale(o.glow);
    else { m.emissiveColor = hex(color).scale(0.1); m.emissiveFresnelParameters = new B.FresnelParameters({ bias: 0.02, power: 2.4, leftColor: B.Color3.White(), rightColor: B.Color3.Black() }); }
    if (o.alpha != null && o.alpha < 1) m.alpha = o.alpha;
    if (o.double) { m.backFaceCulling = false; m.twoSidedLighting = true; }
    if (!o.flat) { m.bumpTexture = this._clayTex(); m.bumpTexture.level = o.bump || 0.55; }
    m.maxSimultaneousLights = 6; m._nts = { color: color, plain: !o.emissive && !o.glow && !(o.alpha < 1) && o.spec == null && !o.power && !o.bump, two: !!o.double, flat: !!o.flat }; return this._mats[key] = m;
  };

  /** bakeMerge(meshes) → gộp mesh, nướng màu đất nặn vào màu đỉnh: cả vật chỉ còn 1–3 lệnh vẽ */
  P.bakeMerge = function (ms) {
    var by = {}, self = this; ms.forEach(function (m) {
      m.computeWorldMatrix(true); var n = m.getTotalVertices(), q = m.material._nts, plain = q && q.plain; if (!m.getVerticesData('uv')) m.setVerticesData('uv', new Float32Array(n * 2));
      ['uv2', 'tangent', 'color'].forEach(function (a) { if (m.isVerticesDataPresent(a)) m.removeVerticesData(a); });
      if (plain) { var c = hex(q.color), a = new Float32Array(n * 4); for (var i = 0; i < n; i++) { a[i * 4] = c.r; a[i * 4 + 1] = c.g; a[i * 4 + 2] = c.b; a[i * 4 + 3] = 1; } if (!m.isUnIndexed) m.makeGeometryUnique(); m.setVerticesData('color', a); }
      var k = plain ? 'v' + (q.two ? 1 : 0) + (q.flat ? 1 : 0) : 'm' + m.material.uniqueId; (by[k] = by[k] || []).push(m);
    });
    return Object.keys(by).map(function (k) { var L = by[k], mt = k[0] === 'v' ? self.mat('#ffffff', { double: k[1] === '1', flat: k[2] === '1' }) : L[0].material, m = B.Mesh.MergeMeshes(L, true, true); m.material = mt; m.isPickable = false; return m; });
  };
  /** mergeRig(root, joints) — gộp mesh của vật có khớp: mỗi khớp còn 1–3 mesh, hoạt cảnh theo khớp giữ nguyên. Gọi khi root còn ở gốc toạ độ */
  P.mergeRig = function (root, joints) {
    var self = this, by = {}, J = joints.concat(root); root._ntsLive = true; root.computeWorldMatrix(true); J.forEach(function (n) { n.computeWorldMatrix(true); });
    root.getChildMeshes(false).forEach(function (m) { if (!m.getTotalVertices() || !m.material._nts || !m.material._nts.plain) return; var n = m.parent; while (J.indexOf(n) < 0) n = n.parent; (by[J.indexOf(n)] = by[J.indexOf(n)] || []).push(m); });
    Object.keys(by).forEach(function (i) { var inv = J[i].getWorldMatrix().clone().invert(); self.bakeMerge(by[i]).forEach(function (m) { m.bakeTransformIntoVertices(inv); m.parent = J[i]; }); }); return root;
  };
  /* Gộp các mesh rời không chuyển động dưới mỗi node cảnh. Chạy thử hoạt cảnh ở nhiều thời điểm để nhận ra phần nào đứng yên */
  P._mergeStatic = function () {
    var self = this, obs = this.obs || [], top = function (m) { while (m.parent) m = m.parent; return m; }, C = this._casters.filter(function (m) { return !m._ntsStatic && !m.isDisposed() && m.parent && !m.skeleton && m.material && m.material._nts && m.material._nts.plain && !top(m)._ntsLive && obs.indexOf(top(m)) < 0; });
    var snap = function (m) { m.computeWorldMatrix(true); return Array.from(m.getWorldMatrix().asArray()).concat(m.isEnabled() ? 1 : 0, m.visibility); }, base = C.map(snap), move = C.map(function () { return false; });
    for (var i = 0; i < 28; i++) { var t = 0.37 + i * 1.713; this.ticks.forEach(function (f) { f(t, 0.016); }); C.forEach(function (m, j) { if (move[j]) return; var s = snap(m); for (var q = 0; q < 18; q++) if (Math.abs(s[q] - base[j][q]) > 1e-4) { move[j] = true; return; } }); }
    var by = {}; C.forEach(function (m, j) { if (!move[j]) (by[top(m).uniqueId] = by[top(m).uniqueId] || []).push(m); });
    Object.keys(by).forEach(function (id) { var L = by[id]; if (L.length < 3) return; self.bakeMerge(L).forEach(function (m) { m.receiveShadows = true; m.freezeWorldMatrix(); self._casters.push(m); }); }); this._casters = this._casters.filter(function (m) { return !m.isDisposed(); });
  };

  /* Hàm tạo khối. Mọi hàm nhận parent (TransformNode/null) và trả về mesh. */
  P._fin = function (m, parent, color, o) { o = o || {}; m.material = typeof color === 'string' ? this.mat(color, o.mat) : color; if (parent) m.parent = parent; if (o.pos) m.position = V3.FromArray(o.pos); if (o.rot) m.rotation = V3.FromArray(o.rot); if (o.scale) m.scaling = Array.isArray(o.scale) ? V3.FromArray(o.scale) : new V3(o.scale, o.scale, o.scale); m.isPickable = false; return m; };
  P.group = function (parent, pos, rot) { var n = new B.TransformNode('g', this.scene); if (parent) n.parent = parent; if (pos) n.position = V3.FromArray(pos); if (rot) n.rotation = V3.FromArray(rot); return n; };
  /** ball(parent, color, [x,y,z], [bán kính x,y,z] | r, opts) */
  P.ball = function (p, c, pos, r, o) { o = o || {}; var m = B.MeshBuilder.CreateSphere('ball', { diameter: 2, segments: o.seg || 10 }, this.scene); this._fin(m, p, c, o); m.position = V3.FromArray(pos); m.scaling = Array.isArray(r) ? V3.FromArray(r) : new V3(r, r, r); return m; };
  /** box bo góc (vát mềm): box(parent, color, pos, [w,h,d], opts{round}) */
  P.box = function (p, c, pos, s, o) {
    o = o || {}; var r = Math.min(o.round == null ? 0.18 * Math.min(s[0], s[1], s[2]) : o.round, Math.min(s[0], s[1], s[2]) / 2 - 1e-4), m;
    if (r <= 0.004) { m = B.MeshBuilder.CreateBox('box', { width: s[0], height: s[1], depth: s[2] }, this.scene); }
    else { // cầu lưới hộp → bo tròn
      m = B.MeshBuilder.CreateBox('rbox', { width: s[0], height: s[1], depth: s[2] }, this.scene);
      var g = 4, pos2 = [], nor = [], uv = [], ind = [], hx = s[0] / 2, hy = s[1] / 2, hz = s[2] / 2, ts = [-1, -0.5, 0.5, 1];
      var F = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]], hs = [hx, hy, hz];
      F.forEach(function (f) {
        var b0 = pos2.length / 3, i, j; for (j = 0; j < g; j++) for (i = 0; i < g; i++) {
          var q = [0, 0, 0], edge = function (ax, t) { return Math.abs(t) === 1 ? t * hs[ax] : Math.sign(t) * (hs[ax] - r); };
          q[f[0]] = edge(f[0], ts[i]); q[f[1]] = edge(f[1], ts[j]); q[f[2]] = f[3] * hs[f[2]];
          var inn = q.map(function (v, a) { return clamp(v, -(hs[a] - r), hs[a] - r); }), d = [q[0] - inn[0], q[1] - inn[1], q[2] - inn[2]], l = Math.hypot(d[0], d[1], d[2]) || 1;
          pos2.push(inn[0] + d[0] / l * r, inn[1] + d[1] / l * r, inn[2] + d[2] / l * r); nor.push(d[0] / l, d[1] / l, d[2] / l); uv.push(q[f[0]] * 0.7 + 0.5, q[f[1]] * 0.7 + 0.5);
        }
        for (j = 0; j < g - 1; j++) for (i = 0; i < g - 1; i++) { var a = b0 + j * g + i, b1 = a + 1, c1 = a + g, d1 = c1 + 1; if (f[3] > 0) ind.push(a, c1, b1, b1, c1, d1); else ind.push(a, b1, c1, b1, d1, c1); }
      });
      var vd = new B.VertexData(); vd.positions = pos2; vd.normals = nor; vd.uvs = uv; vd.indices = ind; vd.applyToMesh(m);
    }
    this._fin(m, p, c, o); m.position = V3.FromArray(pos); return m;
  };
  /** cyl(parent, color, pos, rDưới, rTrên, cao, opts{seg}) — trục đứng, gốc ở TÂM khối */
  P.cyl = function (p, c, pos, r0, r1, h, o) { o = o || {}; var m = B.MeshBuilder.CreateCylinder('cyl', { diameterBottom: 2 * r0, diameterTop: 2 * r1, height: h, tessellation: o.seg || 14 }, this.scene); this._fin(m, p, c, o); m.position = V3.FromArray(pos); return m; };
  P.cone = function (p, c, pos, r, h, o) { return this.cyl(p, c, pos, r, 0.001, h, o); };
  /** tube(parent, color, [[x,y,z]...], r | function(i,dist)->r, opts{seg,closed}) — ống/ngón đất theo đường cong */
  P.tube = function (p, c, pts, r, o) { o = o || {}; var path = pts.map(function (a) { return V3.FromArray(a); }); if (o.smooth !== false && path.length > 2) path = B.Curve3.CreateCatmullRomSpline(path, o.sub || 5, false).getPoints(); var n = path.length, fn = typeof r === 'function' ? r : null; var m = B.MeshBuilder.CreateTube('tube', { path: path, radius: fn ? undefined : r, radiusFunction: fn ? function (i) { return fn(i / (n - 1)); } : undefined, tessellation: o.seg || 9, cap: 3 }, this.scene); return this._fin(m, p, c, o); };
  /** lathe(parent, color, [[r,h]...], opts{seg}) — khối tiện tròn */
  P.lathe = function (p, c, prof, o) { o = o || {}; var m = B.MeshBuilder.CreateLathe('lathe', { shape: prof.map(function (a) { return new V3(Math.max(a[0], 0.001), a[1], 0); }), tessellation: o.seg || 18, sideOrientation: 2 }, this.scene); return this._fin(m, p, c, o); };
  P.torus = function (p, c, pos, R, r, o) { o = o || {}; var m = B.MeshBuilder.CreateTorus('torus', { diameter: 2 * R, thickness: 2 * r, tessellation: o.seg || 22 }, this.scene); this._fin(m, p, c, o); m.position = V3.FromArray(pos); return m; };
  /** ribbon(parent, color, [đường1, đường2...]) mỗi đường là [[x,y,z]...] — lá, vải, mái */
  P.ribbon = function (p, c, rows, o) { o = o || {}; var m = B.MeshBuilder.CreateRibbon('rib', { pathArray: rows.map(function (r) { return r.map(function (a) { return V3.FromArray(a); }); }), sideOrientation: 2 }, this.scene); return this._fin(m, p, c, o); };
  /** blob(parent, color, pos, [rx,ry,rz], {lump:0.15, freq:2, seed, flat:0..1}) — cục đất/đá/tán cây méo tự nhiên */
  P.blob = function (p, c, pos, r, o) {
    o = o || {}; var m = B.MeshBuilder.CreateIcoSphere('blob', { radius: 1, subdivisions: o.sub || 5, flat: false }, this.scene), a = m.getVerticesData('position'), L = o.lump == null ? 0.15 : o.lump, fr = o.freq || 1.7, sd = (o.seed == null ? this.rand() * 90 : o.seed), nn = [];
    for (var i = 0; i < a.length; i += 3) { var x = a[i], y = a[i + 1], z = a[i + 2], k = 1 + L * (noise2(x * fr + sd, z * fr + y * fr * 1.3 + sd) + 0.5 * noise2(x * fr * 2.3 - sd, y * fr * 2.3 + z * fr * 1.7)); a[i] = x * k; a[i + 1] = y * k; a[i + 2] = z * k; if (o.flat && a[i + 1] < -1 + o.flat) a[i + 1] = -1 + o.flat; }
    m.setVerticesData('position', a); B.VertexData.ComputeNormals(a, m.getIndices(), nn); var wd = {}, ky = function (i) { return Math.round(a[i] * 500) + ',' + Math.round(a[i + 1] * 500) + ',' + Math.round(a[i + 2] * 500); }; for (i = 0; i < a.length; i += 3) { var w0 = wd[ky(i)] = wd[ky(i)] || [0, 0, 0]; w0[0] += nn[i]; w0[1] += nn[i + 1]; w0[2] += nn[i + 2]; } for (i = 0; i < a.length; i += 3) { var w1 = wd[ky(i)], wl = Math.hypot(w1[0], w1[1], w1[2]) || 1; nn[i] = w1[0] / wl; nn[i + 1] = w1[1] / wl; nn[i + 2] = w1[2] / wl; } m.setVerticesData('normal', nn);
    this._fin(m, p, c, o); m.position = V3.FromArray(pos); m.scaling = Array.isArray(r) ? V3.FromArray(r) : new V3(r, r, r); return m;
  };
  /** canvasTex(w,h,draw(ctx,w,h)) → texture tự vẽ (bảng hiệu, vải hoa…). Dùng k.pic(...) để dán lên mặt phẳng */
  P.canvasTex = function (w, h, draw, alpha) { var t = new B.DynamicTexture('dt', { width: w, height: h }, this.scene, true), c = t.getContext(); c.clearRect(0, 0, w, h); draw(c, w, h); t.update(); t.hasAlpha = !!alpha; return t; };
  /** pic(parent, texture, pos, [w,h], {rot, alpha, glow}) — tấm phẳng 2 mặt mang texture (mặc định đứng, hướng -z) */
  P.pic = function (p, tex, pos, wh, o) { o = o || {}; var m = B.MeshBuilder.CreatePlane('pic', { width: wh[0], height: wh[1], sideOrientation: 2 }, this.scene), mt = new B.StandardMaterial('pic', this.scene); if (this.cfg.mirrored && !o.nam) { var uv = m.getVerticesData('uv'); for (var i = 0; i < uv.length; i += 2) uv[i] = 1 - uv[i]; m.setVerticesData('uv', uv); } mt.diffuseTexture = tex; mt.specularColor = B.Color3.Black(); mt.emissiveColor = new B.Color3(1, 1, 1).scale(o.glow || 0.12); if (tex.hasAlpha) mt.useAlphaFromDiffuseTexture = true; if (o.alpha != null) mt.alpha = o.alpha; mt.backFaceCulling = false; if (o.zOffset != null) mt.zOffset = o.zOffset; this._fin(m, p, mt, o); m.position = V3.FromArray(pos); return m; };
  /** decal(parent, texture, pos, [w,d], opts) — tấm nằm ngang trên mặt nước (bọt, vệt, vùng bẩn). h≈0.05 */
  P.decal = function (p, tex, pos, wd, o) { o = o || {}; o.nam = true; o.rot = [Math.PI / 2, (o.yaw || 0), 0]; var m = this.pic(p, tex, pos, wd, o); m.material.disableLighting = !o.lit; m.material.emissiveColor = new B.Color3(1, 1, 1).scale(o.glow == null ? (this.T.decalGlow || 0.95) : o.glow); m.material.emissiveTexture = tex; m.material.zOffset = o.zOffset == null ? -2 : o.zOffset; return m; };
  /** foamRing(parent, pos, bán kính) — vòng bọt trắng nét vẽ tay, tự thở nhẹ */
  P.foamTex = function () { return this._ft || (this._ft = this.canvasTex(256, 256, function (c) { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (var k = 0; k < 2; k++) { c.lineWidth = k ? 5 : 11; c.globalAlpha = k ? 0.6 : 0.95; var R = k ? 118 : 98; for (var i = 0; i < 9; i++) { var a = i * 0.698 + k * 0.3, w = 0.32 + 0.16 * Math.sin(i * 2.7 + k); c.beginPath(); c.arc(128, 128, R + 4 * Math.sin(i * 1.9), a, a + w); c.stroke(); } } }, true)); };
  P.foamRing = function (p, pos, r, o) { var m = this.decal(p, this.foamTex(), pos, [2 * r, 2 * r], o), sp = 0.1 + this.rand() * 0.1, ph = this.rand() * 6; this.tick(function (t) { var k = 1 + 0.05 * Math.sin(t * 1.8 + ph); m.scaling.x = m.scaling.y = k; m.rotation.y = ph + t * sp; }); return m; };

  /** tick(fn(t, dt)) — chạy mỗi khung */
  P.tick = function (f) { this.ticks.push(f); return f; };
  P.cast = function (node) { var self = this; (node.getChildMeshes ? [node].concat(node.getChildMeshes(false)) : [node]).forEach(function (m) { if (m.getTotalVertices && m.getTotalVertices() > 0 && !m._noCast) { self._casters.push(m); } }); return node; };

  /* Lặp vật thể: khai báo mẫu một lần, đặt nhiều lần (thin instance, chia ô để lược khung) */
  /** proto(name, function(root){ ...dựng bằng k.ball/k.tube... }) */
  P.proto = function (name, build) { this._protos[name] = { build: build }; };
  P._protoMesh = function (name) {
    var q = this._protos[name]; if (!q) throw new Error('Chưa khai báo proto ' + name); if (q.mesh) return q.mesh;
    var r = this.group(null); q.build(r, this); r.computeWorldMatrix(true); var ms = r.getChildMeshes(false).filter(function (m) { return m.getTotalVertices() > 0; });
    ms.forEach(function (m) { m.computeWorldMatrix(true); if (m._worldMatrixDeterminant < 0) m.flipFaces(false); });
    q.mesh = this.bakeMerge(ms); q.mesh.forEach(function (m) { m.setEnabled(false); }); q.size = Math.max.apply(null, q.mesh.map(function (m) { return m.getBoundingInfo().boundingSphere.radius; }));
    r.dispose(); return q.mesh;
  };
  /** put(name, x, h, z, yaw, scale | [sx,sy,sz], tiltX, tiltZ) — toạ độ THẾ GIỚI */
  P.put = function (name, x, h, z, yaw, sc, tx, tz) {
    var key = name + '|' + Math.floor(x / 48) + '|' + Math.floor(z / 48); var s = sc == null ? [1, 1, 1] : Array.isArray(sc) ? sc : [sc, sc, sc];
    (this._batch[key] = this._batch[key] || []).push(B.Matrix.Compose(V3.FromArray(s), B.Quaternion.RotationYawPitchRoll(yaw || 0, tx || 0, tz || 0), new V3(x, h, z)));
  };
  P._flush = function () {
    var self = this; Object.keys(this._batch).forEach(function (key) {
      var name = key.split('|')[0], L = self._batch[key], buf = new Float32Array(L.length * 16); L.forEach(function (m, i) { m.copyToArray(buf, i * 16); });
      self._protoMesh(name).forEach(function (src) { var c = src.clone(key); c.makeGeometryUnique(); c.setEnabled(true); c.thinInstanceSetBuffer('matrix', buf, 16, true); c.thinInstanceRefreshBoundingInfo(true); c.receiveShadows = !self._protos[name].noShadow; c.freezeWorldMatrix(); if (!self._protos[name].noCast) self._casters.push(c); c._ntsStatic = true; c._ntsSmall = self._protos[name].size < 0.8; (self._statics = self._statics || []).push(c); });
    }); this._batch = {};
  };
  /** Mẫu nhẹ như cỏ: k.light('co') để không đổ bóng */
  P.light = function (name) { this._protos[name].noCast = true; };

  /* ---------- Trường khoảng cách tới mép nước ---------- */
  P._field = function () {
    var R = this.river, S = [], s, self = this, i;
    for (s = R.S0; s <= R.S1; s += 1.5) { var p = R.path(s); S.push([p.x, p.z, R.width(s) / 2, s, p.a]); }
    if (!this.cfg.noBranch) R.features.forEach(function (f) { if (f.type !== 'gate' || !f.params || !f.params.branchStart) return; for (s = f.params.branchStart; s <= f.params.branchEnd; s += 0.75) { var q = R.at(s, bypass(f, s)); S.push([q.x, q.z, (f.params.branchWidth || 6) / 2, s, R.path(s).a, 1]); } });
    this.samples = S; var pad = this.T.land.reach, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    S.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); });
    x0 -= pad; x1 += pad; z0 -= pad; z1 += pad; var st = Math.max(0.9, Math.sqrt((x1 - x0) * (z1 - z0) / 130000)), nx = Math.ceil((x1 - x0) / st) + 1, nz = Math.ceil((z1 - z0) / st) + 1;
    var D = new Float32Array(nx * nz), SS = new Float32Array(nx * nz), YY = new Float32Array(nx * nz), n = S.length;
    for (var j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      var x = x0 + i * st, z = z0 + j * st, best = 1e9, bi = 0, bm = 1e18, mi = 0;
      for (var k = 0; k < n; k++) { var q = S[k], dx = x - q[0], dz = z - q[1], d2 = dx * dx + dz * dz; if (d2 < (best + q[2]) * (best + q[2]) || best === 1e9) { var d = Math.sqrt(d2) - q[2]; if (d < best) { best = d; bi = k; } } if (!q[5] && d2 < bm) { bm = d2; mi = k; } }
      var u = j * nx + i, m = S[mi]; D[u] = best; SS[u] = m[3] + (x - m[0]) * Math.sin(m[4]) + (z - m[1]) * Math.cos(m[4]); YY[u] = -((x - m[0]) * Math.cos(m[4]) - (z - m[1]) * Math.sin(m[4]));
    }
    this.grid = { x0: x0, z0: z0, st: st, nx: nx, nz: nz, D: D, S: SS, Y: YY };
    var samp = function (A, x, z) { var a = clamp((x - x0) / st, 0, nx - 1.001), b = clamp((z - z0) / st, 0, nz - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, o = j * nx + i; return lerp(lerp(A[o], A[o + 1], u), lerp(A[o + nx], A[o + nx + 1], u), v); };
    /** edge(x,z): khoảng cách tới mép nước, âm = dưới sông, dương = trên bờ (m) */
    this.edge = function (x, z) { return samp(D, x, z); };
    this.sOf = function (x, z) { return samp(SS, x, z); };
    /** ground(x,z): cao độ mặt đất */
    this.ground = function (x, z) { return self.height(self.edge(x, z), x, z); };
  };
  P.height = function (d, x, z) {
    var L = this.T.land, h;
    if (d < -1.5) h = -0.28 - (L.bedDepth - 0.28) * smooth(-1.5, -5, d); else if (d < 0) h = lerp(0, -0.28, -d / 1.5);
    else if (d < 2.2) h = 0.28 * d / 2.2; else h = 0.28 + (L.height - 0.28) * smooth(2.2, 4.6, d);
    if (d > 3) h += L.rough * noise2(x * 0.09, z * 0.09) * smooth(3, 9, d);
    if (L.shape) h = L.shape(d, x, z, h, this); // theme tự nắn địa hình
    return h;
  };
  P._land = function () {
    var led = [], g = this.grid, L = this.T.land, pos = [], col = [], ind = [], nor = [], uv = [], self = this;
    var cs = hex(L.sand), cb = hex(L.bank), cg = hex(L.grass), cf = hex(L.field), wet = cs.scale(0.62), c = new B.Color3();
    for (var j = 0; j < g.nz; j++) for (var i = 0; i < g.nx; i++) {
      var x = g.x0 + i * g.st, z = g.z0 + j * g.st, d = g.D[j * g.nx + i], n = noise2(x * 0.22, z * 0.22), e = d + n * 0.45;
      pos.push(x, this.height(d, x, z), z); uv.push(x * 0.25, z * 0.25);
      if (e < 0.35) B.Color3.LerpToRef(wet, cs, smooth(-0.6, 0.35, e), c); else if (e < 2.6) B.Color3.LerpToRef(cs, cb, smooth(1.7, 2.6, e), c); else if (e < 4.4) B.Color3.LerpToRef(cb, cg, smooth(3, 3.9, e), c); else B.Color3.LerpToRef(cg, cf, clamp(smooth(8, 26, d) + 0.25 * noise2(x * 0.06, z * 0.06), 0, 1), c);
      var k = 1 + 0.05 * n; var pw = 0; if (L.paint) { var pc = L.paint(d, x, z, c, this); if (pc) { c = typeof pc === 'string' ? hex(pc) : pc.clone(); pw = 1; k = 1; } } led.push(d, pw); // theme tự tô màu đất
      col.push(c.r * k, c.g * k, c.b * k, 1);
    }
    for (j = 0; j < g.nz - 1; j++) for (i = 0; i < g.nx - 1; i++) { var a = j * g.nx + i; ind.push(a, a + 1, a + g.nx, a + 1, a + g.nx + 1, a + g.nx); }
    B.VertexData.ComputeNormals(pos, ind, nor); if (nor[1] < 0) { ind.reverse(); B.VertexData.ComputeNormals(pos, ind, nor); }
    var m = new B.Mesh('land', this.scene), vd = new B.VertexData(); vd.positions = pos; vd.indices = ind; vd.normals = nor; vd.colors = col; vd.uvs = uv; vd.applyToMesh(m); m.setVerticesData('ledge', led, false, 2); m.useVertexColors = true;
    m.material = this._landMat(); m.receiveShadows = true; m.isPickable = false; m.freezeWorldMatrix(); this.landMesh = m;
    if (!L.noFar) { var f = B.MeshBuilder.CreateGround('far', { width: 1600, height: 1600 }, this.scene); f.position.set((g.x0 + g.x0 + g.nx * g.st) / 2, -L.bedDepth - 0.4, (g.z0 + g.z0 + g.nz * g.st) / 2); var fm = new B.StandardMaterial('far', this.scene); fm.diffuseColor = cf; fm.specularColor = B.Color3.Black(); f.material = fm; f.isPickable = false; }
  };
  P._landMat = function () { var mt = new B.StandardMaterial('land', this.scene); mt.specularColor = B.Color3.Black(); mt.bumpTexture = this._clayTex(); mt.maxSimultaneousLights = 6; new LandPlugin(mt, this); return mt; };
  P._sky = function () {
    var K = this.T.sky, self = this, sc = this.scene, m = B.MeshBuilder.CreateSphere('sky', { diameter: 760, segments: 24, sideOrientation: 1 }, sc);
    var t = this.canvasTex(1024, 512, function (c, w, h) {
      var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, K.top); g.addColorStop(0.27, K.mid || K.top); g.addColorStop(0.485, K.horizon); g.addColorStop(0.53, self.T.fog.color); g.addColorStop(1, K.bottom || self.T.fog.color); c.fillStyle = g; c.fillRect(0, 0, w, h);
      if (K.draw) K.draw(c, w, h); // vẽ mây, trăng, sao… x: 0..w vòng quanh trời; y: 0 đỉnh → h/2 chân trời. Hướng xuôi dòng (+z) ở x≈w*0.75
    });
    var mt = new B.StandardMaterial('sky', sc); t.wrapV = 1; t.vScale = -1; mt.emissiveTexture = t; mt.disableLighting = true; mt.fogEnabled = false; mt.backFaceCulling = false; m.material = mt; m.infiniteDistance = true; m.isPickable = false; m.applyFog = false; this.skyMesh = m;
  };

  /* Đất: dải cát → đất phù sa → cỏ → đồng, tô theo điểm ảnh từ khoảng cách mép nước */
  class LandPlugin extends B.MaterialPluginBase {
    constructor(mat, kit) { super(mat, 'NtsLand', 200, { NTSLAND: false }); this.kit = kit; this._enable(true); }
    getClassName() { return 'NtsLandPlugin'; }
    prepareDefines(d) { d.NTSLAND = true; }
    getAttributes(a) { a.push('ledge'); }
    getUniforms() { return { ubo: ['uSand', 'uBank', 'uGrass', 'uField'].map(function (n) { return { name: n, size: 3, type: 'vec3' }; }), fragment: 'uniform vec3 uSand,uBank,uGrass,uField;' }; }
    bindForSubMesh(u) { var L = this.kit.T.land; u.updateColor3('uSand', hex(L.sand)); u.updateColor3('uBank', hex(L.bank)); u.updateColor3('uGrass', hex(L.grass)); u.updateColor3('uField', hex(L.field)); }
    getCustomCode(t) {
      if (t === 'vertex') return { CUSTOM_VERTEX_DEFINITIONS: 'attribute vec2 ledge; varying vec2 vEdge; varying vec3 vPc;', CUSTOM_VERTEX_MAIN_END: 'vEdge = ledge; vPc = color.rgb;' };
      return { CUSTOM_FRAGMENT_DEFINITIONS: NOISE + 'varying vec2 vEdge; varying vec3 vPc;', CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `{
        vec2 p=vPositionW.xz; float n=nN(p*.55)*.65+nN(p*1.9)*.35-.5, d=vEdge.x, e=d+n*.9;
        vec3 c=mix(uSand*.66,uSand,smoothstep(-.5,.3,d+n*.25)); c=mix(c,uBank,smoothstep(2.0,2.35,e)); c=mix(c,mix(uBank,uGrass,.55),smoothstep(3.0,3.15,e)); c=mix(c,uGrass,smoothstep(3.35,3.5,e));
        float f=clamp(smoothstep(7.,24.,d)+(nN(p*.07)-.5)*.6,0.,1.); vec3 g=mix(uGrass,uField,f); g*=.93+.14*smoothstep(.45,.6,nN(p*.8)); c=mix(c,g,smoothstep(3.5,5.,e));
        c*=.97+.06*nN(p*3.); baseColor.rgb=mix(c,vPc*(.97+.06*nN(p*3.)),vEdge.y); }` };
    }
  }
  var NOISE = 'float nH(vec2 p){ p=floor(p+.5); vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float nN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(nH(i),nH(i+vec2(1,0)),f.x),mix(nH(i+vec2(0,1)),nH(i+vec2(1,1)),f.x),f.y); } ';
  /* ---------- Nước ---------- */
  class WaterPlugin extends B.MaterialPluginBase {
    constructor(mat, kit) { super(mat, 'NtsWater', 200, { NTSWATER: false, NTSRIVERFLOW: false }); this.kit = kit; this._enable(true); }
    getClassName() { return 'NtsWaterPlugin'; }
    prepareDefines(d) { d.NTSWATER = true; d.NTSRIVERFLOW = !!this.kit.cfg.riverFlow; }
    getAttributes(a) { a.push('river'); if (this.kit.cfg.riverFlow) a.push('riverFlow'); }
    getSamplers(s) { s.push('uMirror'); }
    getUniforms() {
      var v3 = ['uDeep', 'uShallow', 'uFoam', 'uGlintC'].map(function (n) { return { name: n, size: 3, type: 'vec3' }; });
      return { ubo: [{ name: 'uW', size: 4, type: 'vec4' }, { name: 'uW2', size: 4, type: 'vec4' }, { name: 'uScr', size: 4, type: 'vec4' }, { name: 'uH0', size: 4, type: 'vec4' }, { name: 'uH1', size: 4, type: 'vec4' }].concat(v3),
        fragment: 'uniform vec4 uW,uW2,uScr,uH0,uH1; uniform vec3 uDeep,uShallow,uFoam,uGlintC;', vertex: 'uniform vec4 uW,uW2;' };
    }
    bindForSubMesh(u) {
      var k = this.kit, W = k.T.water, e = k.engine, h = k.holes;
      u.updateFloat4('uW', k.time, W.streaks, W.flow, W.mirror); u.updateFloat4('uW2', W.waves, W.glint, W.opacity, 0);
      u.updateFloat4('uScr', e.getRenderWidth(), e.getRenderHeight(), 0, 0);
      [0, 1].forEach(function (i) { var q = h[i]; u.updateFloat4('uH' + i, q ? q.x : 0, q ? q.z : 0, q ? q.r : -1, 0); });
      u.updateColor3('uDeep', hex(W.deep)); u.updateColor3('uShallow', hex(W.shallow)); u.updateColor3('uFoam', hex(W.foam)); u.updateColor3('uGlintC', hex(W.glintColor));
      if (k.mirror) u.setTexture('uMirror', k.mirror);
    }
    // NTSRIVERFLOW: cát lộ màu ở ngưỡng mắc cạn 0,15 m. Hai lớp bọt đổi phiên để vệt
    // không bị kéo dài mãi khi tốc độ hoặc hướng dòng chảy thay đổi giữa hai đỉnh lưới.
    getCustomCode(t) {
      if (t === 'vertex') return {
        CUSTOM_VERTEX_DEFINITIONS: `attribute vec3 river; varying vec3 vRiver;
          #ifdef NTSRIVERFLOW
          attribute vec3 riverFlow; varying vec3 vRiverFlow;
          #endif
        `,
        CUSTOM_VERTEX_UPDATE_POSITION: 'positionUpdated.y += uW2.x*(sin(positionUpdated.x*0.9+uW.x*1.7)+sin(positionUpdated.z*0.7-uW.x*1.3))*smoothstep(0.0,2.5,-river.z);',
        CUSTOM_VERTEX_MAIN_END: `vRiver = river;
          #ifdef NTSRIVERFLOW
          vRiverFlow = riverFlow;
          #endif
        ` };
      return {
        CUSTOM_FRAGMENT_DEFINITIONS: `varying vec3 vRiver; uniform sampler2D uMirror;
          #ifdef NTSRIVERFLOW
          varying vec3 vRiverFlow;
          #endif
          float nH(vec2 p){ p=floor(p+.5); vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
          float nN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(nH(i),nH(i+vec2(1,0)),f.x),mix(nH(i+vec2(0,1)),nH(i+vec2(1,1)),f.x),f.y); }
          float dash(vec2 p, float sx, float sy, float th){ vec2 c=vec2(p.x/sx,p.y/sy); float row=floor(c.y); c.x+=nH(vec2(row,3.))*9.; vec2 id=vec2(floor(c.x),row), f=fract(c)-.5; float r=nH(id); float len=.18+.24*nH(id+vec2(41.,17.)); f.y+= .22*sin(f.x*4.+r*6.)+(r-.5)*.3; float w=.16*(1.-smoothstep(0.,len,abs(f.x))); return step(th,r)*smoothstep(w,w*.35,abs(f.y))*step(abs(f.x),len); }
          vec3 ntsExtra; float ntsMir;`,
        CUSTOM_FRAGMENT_MAIN_BEGIN: `if(uH0.z>0. && distance(vPositionW.xz,uH0.xy)<uH0.z) discard; if(uH1.z>0. && distance(vPositionW.xz,uH1.xy)<uH1.z) discard;`,
        CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `{
          float t=uW.x; vec2 r=vRiver.xy; float e=vRiver.z;
          #ifndef NTSRIVERFLOW
          r.x-=t*uW.z;
          #endif
          float n=nN(r*vec2(.10,.22)+7.)*.6+nN(r*vec2(.3,.6))*.4;
          float sh=smoothstep(-4.2,-.2,e+ (n-.5)*1.6);
          vec3 c=mix(uDeep,uShallow,sh*.85+ (n-.5)*.55*(1.-sh));
          #ifdef NTSRIVERFLOW
          c=mix(c,vec3(.90,.79,.43),.55*(1.-smoothstep(.12,.20,vRiverFlow.z)));
          vec2 velocity=vRiverFlow.xy;
          float phase=fract(t*.5), other=fract(phase+.5);
          float s1=dash(r-velocity*(2.*phase-1.),3.4,.62,.57);
          float s2=dash(r-velocity*(2.*other-1.)+vec2(0.,31.),2.7,.48,.64);
          float streak=mix(s1,s2,abs(2.*phase-1.))*smoothstep(.05,.5,length(velocity));
          #else
          float s1=dash(r,3.4,.62,.62), s2=dash(r*vec2(1.,1.)+vec2(t*uW.z*.35,31.),1.7,.4,.76);
          float streak=clamp(s1*.75+s2*.5,0.,1.);
          #endif
          float dist=length(vEyePosition.xyz-vPositionW); float fade=1.-smoothstep(28.,85.,dist);
          float fm=streak*uW.y*fade*(1.-smoothstep(-1.2,.2,e));
          float sb=e+.16*sin(vRiver.x*1.3+t*.9)+.12*sin(vRiver.x*3.1-t*1.4); float shore=(smoothstep(-.34,-.24,sb)-smoothstep(-.12,-.02,sb))*.8+ (smoothstep(-.95,-.88,sb)-smoothstep(-.82,-.75,sb))*.35;
          fm=max(fm,shore*step(e,.6)); c=mix(c,uFoam,clamp(fm,0.,1.)*.85);
          baseColor.rgb=c; ntsMir=uW.w*(1.-fm*.7);
          vec2 gp=vec2(r.x*1.5,r.y*4.2); float gl=smoothstep(.60,.74,nN(gp+vec2(t*.5,t*.3))*nN(gp*1.37+vec2(9.-t*.7,4.))*1.25); ntsExtra=uGlintC*clamp(gl,0.,1.)*uW2.y*(1.-smoothstep(18.,130.,dist)*.5);
        }`,
        CUSTOM_FRAGMENT_BEFORE_FOG: `{
          vec2 uv=gl_FragCoord.xy/uScr.xy; float t=uW.x; uv+= vec2(nN(vPositionW.xz*vec2(1.4,2.4)+t*.7)-.5, nN(vPositionW.zx*vec2(2.,1.3)-t*.6)-.5)*vec2(.022,.03);
          vec3 vd=normalize(vEyePosition.xyz-vPositionW); float fr=pow(1.-clamp(vd.y,0.,1.),2.2);
          color.rgb=mix(color.rgb, texture2D(uMirror,uv).rgb, clamp(ntsMir*(.35+1.3*fr),0.,.92)); color.rgb+=ntsExtra; color.a=uW2.z;
        }`
      };
    }
  }
  P._water = function () {
    var g = this.grid, L = this.T.land, pos = [], riv = [], ind = [], nor = [], st = 2, lim = L.flooded ? 1e9 : 3.2, map = {}, n = 0, self = this;
    var idx = function (i, j) { var k = j * g.nx + i; if (map[k] == null) { map[k] = n++; pos.push(g.x0 + i * g.st, 0, g.z0 + j * g.st); nor.push(0, 1, 0); riv.push(g.S[k], g.Y[k], L.flooded ? Math.min(g.D[k], L.floodEdge == null ? -2.4 : L.floodEdge) : g.D[k]); } return map[k]; };
    for (var j = 0; j + st < g.nz; j += st) for (var i = 0; i + st < g.nx; i += st) { if (g.D[j * g.nx + i] > lim) continue; var a = idx(i, j), b = idx(i + st, j), c = idx(i, j + st), d = idx(i + st, j + st); ind.push(a, b, c, b, d, c); }
    var m = this.waterMesh = new B.Mesh('water', this.scene), vd = new B.VertexData(); vd.positions = pos; vd.normals = nor; vd.indices = ind; vd.applyToMesh(m); m.setVerticesData('river', riv, false, 3);
    m.material = this._waterMat(); m.receiveShadows = true; m.isPickable = false; m.freezeWorldMatrix();
    if (L.flooded) { var fr = B.MeshBuilder.CreateGround('fw', { width: 1600, height: 1600 }, this.scene); fr.position.set(g.x0 + g.nx * g.st / 2, -0.06, g.z0 + g.nz * g.st / 2); var fm = new B.StandardMaterial('fw', this.scene); fm.diffuseColor = hex(this.T.water.deep); fm.specularColor = B.Color3.Black(); fr.material = fm; fr.isPickable = false; }
  };
  P._waterMat = function () {
    var mt = new B.StandardMaterial('water', this.scene); mt.diffuseColor = B.Color3.White(); mt.specularColor = B.Color3.Black(); mt.backFaceCulling = false; mt.maxSimultaneousLights = 6; if (this.T.water.opacity < 1) mt.alpha = 0.99;
    if (this.T.water.mirror > 0 && !Q.has('nomirror')) {
      var r = this.mirror = new B.MirrorTexture('mir', { ratio: 0.4 }, this.scene, false); r.mirrorPlane = new B.Plane(0, -1, 0, 0.0); r.renderList = []; r.refreshRate = 2; this.scene.customRenderTargets.push(r);
    } else { this.T.water.mirror = 0; this.mirror = this.canvasTex(4, 4, function () { }); }
    new WaterPlugin(mt, this); return mt;
  };

  /* ---------- Tiện ích đặt cảnh ven sông ---------- */
  /** bank(s, side, out) → {x, z, h, yaw}. side: +1 bờ trái, -1 bờ phải; out: mét tính từ mép nước. yaw: quay mặt (+z) ra sông */
  P.bank = function (s, side, out) { var w = this.river.width(s) / 2 + out, p = this.river.at(s, side * w), a = this.river.path(s).a; return { x: p.x, z: p.z, h: this.ground(p.x, p.z), yaw: a + side * Math.PI / 2, a: a, d: this.edge(p.x, p.z) }; };
  /** along({from,to,step,side,out:[a,b],jitter}, fn(p, i, s, side)) — rải dọc bờ, tự bỏ điểm rơi xuống nước do khúc cua/nhánh vòng */
  P.along = function (o, fn) {
    var a = o.from == null ? this.river.S0 + 4 : o.from, b = o.to == null ? this.river.S1 - 4 : o.to, j = o.jitter == null ? 0.7 : o.jitter, i = 0, self = this, r = this.rand, sides = o.side ? [o.side] : [1, -1];
    sides.forEach(function (sd) { for (var s = a; s < b; s += o.step) { var ss = s + (r() - 0.5) * o.step * j, out = lerp(o.out[0], o.out[1], r()), p = self.bank(ss, sd, out); if (p.d < Math.min(o.out[0], out) - 1.2) continue; if (o.chance != null && r() > o.chance) continue; fn(p, i++, ss, sd); } });
  };
  /** node(s, y, h, yawThêm) → TransformNode đặt theo toạ độ sông; +z cục bộ = xuôi dòng */
  P.node = function (s, y, h, yaw) { var p = this.river.at(s, y, h || 0), n = this.group(null); n.position = p; n.rotation.y = this.river.path(s).a + (yaw || 0); return n; };
  /** lamp(x,y,z,hex,{range,intensity}) — đèn điểm, tối đa 3 đèn/cảnh */
  P.lamp = function (x, y, z, c, o) { o = o || {}; var l = new B.PointLight('lamp', new V3(x, y, z), this.scene); l.diffuse = hex(c); l.specular = hex(c).scale(0.3); l.range = o.range || 14; l.intensity = o.intensity || 1; return l; };

  /* ---------- Chướng ngại vật ---------- */
  P.addObstacle = function (type, variant, f) {
    var def = NTS.obstacles[type]; if (!def || !def.variants[variant]) return null; var self = this, R = this.river, s = f.s, root = this.node(s, 0, 0), inv = R.path(s), n0 = this.ticks.length;
    var c = Math.cos(inv.a), sn = Math.sin(inv.a), o = {
      root: root, f: f, y: f.y || 0, len: (f.end || f.s) - f.s, side: f.side === 'left' ? 1 : f.side === 'right' ? -1 : (Math.sign(f.y || 0) || 1), params: f.params || {}, variant: variant,
      /** at(ds, y, h) → [x,h,z] cục bộ trong root; tự bám khúc cua */
      at: function (ds, y, h) { var p = R.at(s + ds, y), dx = p.x - inv.x, dz = p.z - inv.z; return [dx * c - dz * sn, h || 0, dx * sn + dz * c]; },
      yaw: function (ds) { return R.path(s + ds).a - inv.a; }, half: function (ds) { return R.width(s + (ds || 0)) / 2; },
      hole: function (ds, y, r) { var p = R.at(s + ds, y); self.holes.push({ x: p.x, z: p.z, r: r, s: s }); }
    };
    var res = def.variants[variant].build(this, o); if (typeof res === 'function') this.tick(res);
    var tk = this.ticks.splice(n0); var beat = function (t, dt) { if (root.isEnabled()) for (var i = 0; i < tk.length; i++) tk[i](t, dt); }; beat.type = type; this.ticks.push(beat); // type: game có thể chạy vật cử động theo giờ mô phỏng
    this.cast(root); root.metadata = { type: type, s: s, len: o.len }; (this.obs = this.obs || []).push(root); return root;
  };
})(window);

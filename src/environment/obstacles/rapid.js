/* Vật cản: rapid — Cống đập vỡ. Mẫu đã chốt 2026-12-24 (bản thử nghiệm rapid số 4). */
(function () {
  'use strict';
  var B = BABYLON, U = NTS.util, hex = U.hex, FOAM = '#fbfff6';
  var mix = function (a, b, t) { return B.Color3.Lerp(hex(a), hex(b), t).toHexString(); }, wrap = function (v, n) { return ((v % n) + n) % n; }, rnd = function (i) { var v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

  /* Lưới bất kỳ: rows[j][i] = [x,y,z,u,v,[r,g,b],alpha] */
  function sheet(k, parent, rows, mt, alpha) {
    var P = [], N = [], C = [], T = [], I = [], w = rows[0].length;
    rows.forEach(function (r) { r.forEach(function (q) { P.push(q[0], q[1], q[2]); T.push(q[3], q[4]); C.push(q[5][0], q[5][1], q[5][2], q[6]); }); });
    for (var j = 0; j < rows.length - 1; j++) for (var i = 0; i < w - 1; i++) { var a = j * w + i, b = a + w; I.push(a, a + 1, b, a + 1, b + 1, b); }
    B.VertexData.ComputeNormals(P, I, N); var up = 0; for (i = 1; i < N.length; i += 3) up += N[i]; if (up < 0) { I.reverse(); B.VertexData.ComputeNormals(P, I, N); }
    var m = new B.Mesh('sheet', k.scene), vd = new B.VertexData(); vd.positions = P; vd.normals = N; vd.colors = C; vd.uvs = T; vd.indices = I; vd.applyToMesh(m);
    m.material = mt; m.parent = parent; m.isPickable = false; m._noCast = true; m.hasVertexAlpha = !!alpha; if (alpha && k.waterMesh) k.waterMesh.alphaIndex = 0; return m;
  }
  function skin(k, tex, z) { // vật liệu cho sheet; tex (trắng trên nền đen) là độ đục
    var m = new B.StandardMaterial('vx', k.scene); m.diffuseColor = B.Color3.White(); m.specularColor = B.Color3.Black(); m.backFaceCulling = false; m.maxSimultaneousLights = 6;
    if (tex) { tex.wrapU = tex.wrapV = 1; tex.getAlphaFromRGB = true; m.opacityTexture = tex; } if (z) m.zOffset = z; return m;
  }
  /* Đàn vật thể: một hình gộp, nhiều bản, mỗi khung đặt lại. fn(i,t,set) — set(x,y,z,[sx,sy,sz]|s,yaw,pitch,roll) */
  function swarm(k, parent, name, build, n, fn, cast) {
    if (!k._protos[name]) k.proto(name, build);
    var buf = new Float32Array(n * 16), M = new B.Matrix(), S = new B.Vector3(), Q = new B.Quaternion(), V = new B.Vector3(), at = 0;
    var set = function (x, y, z, s, a, b, c) { if (Array.isArray(s)) S.set(s[0], s[1], s[2]); else S.set(s, s, s); S.x = Math.max(S.x, 1e-3); S.y = Math.max(S.y, 1e-3); S.z = Math.max(S.z, 1e-3); V.set(x, y, z); B.Quaternion.RotationYawPitchRollToRef(a || 0, b || 0, c || 0, Q); B.Matrix.ComposeToRef(S, Q, V, M); M.copyToArray(buf, at); };
    var fill = function (t) { for (var i = 0; i < n; i++) { at = i * 16; fn(i, t, set); } }; fill(0);
    var ms = k._protoMesh(name).map(function (src) { var m = src.clone(name); m.makeGeometryUnique(); m.parent = parent; m.setEnabled(true); m.thinInstanceSetBuffer('matrix', buf, 16, false); m.thinInstanceRefreshBoundingInfo(true); m.alwaysSelectAsActiveMesh = true; m.receiveShadows = true; if (!cast) m._noCast = true; return m; });
    return function (t) { fill(t); ms.forEach(function (m) { m.thinInstanceBufferUpdated('matrix'); }); };
  }
  var blobFoam = function (r, k) { k.ball(r, FOAM, [0, 0, 0], 1, { seg: 8, mat: { glow: 0.16, bump: 0.3 } }); };

  /* Dải mặt nước bám khúc cua: f(ds,u) → {h, c, a}; u −1..1 ngang sông; uv: u ngang, v = ds/dv */
  function strip(k, o, d0, d1, inset, f, mt, dv, uw, nu) {
    var rows = [], n = Math.ceil((d1 - d0) * 1.6); nu = nu || 12; for (var j = 0; j <= n; j++) { var ds = d0 + (d1 - d0) * j / n, w = Math.min(o.half(ds) - inset, uw || 99), row = []; for (var i = 0; i <= nu; i++) { var u = -1 + 2 * i / nu, q = f(ds, u, w), p = o.at(ds, -u * w, q.h); row.push([p[0], p[1], p[2], (u + 1) / 2, ds / (dv || 6), q.c, q.a == null ? 1 : q.a]); } rows.push(row); }
    return sheet(k, o.root, rows, mt, true);
  }

  function chute(k, o) {
    var p = o.params, L = o.len || 16, a = p.entry || 8, c = a + (p.core || 2), W = k.T.water, q = { L: L, a: a, c: c, W: W, ticks: [], half: Math.min(o.half(0), o.half(L / 2), o.half(L)) };
    /* độ mạnh 0..1 dọc ghềnh */
    q.I = function (ds) { return ds < a ? U.smooth(-0.5, a, ds) : ds < c ? 1 : 1 - U.smooth(c, L + 0.5, ds); };
    q.dark = mix(W.deep, '#0a3350', 0.62);
    /* nền sẫm che vệt nước xuôi, cộng thanh bọt ngang trôi về −z */
    q.base = function (opt) {
      opt = opt || {}; var hf = opt.h || function () { return 0; }, dk = hex(opt.dark || q.dark).asArray(), fo = hex(FOAM).asArray(), side = function (u, w) { return 1 - U.smooth(0.9, 1, Math.abs(u)); };
      strip(k, o, -1, L + 1, 0.35, function (ds, u, w) { return { h: 0.015 + 2 * W.waves + hf(ds, u), c: dk, a: 0.92 * U.smooth(-1, 2, ds) * (1 - U.smooth(L - 5, L + 1, ds)) * side(u, w) }; }, skin(k, null, -1), 6, 0, 16);
      var r = U.rng(opt.seed || 7), tx = k.canvasTex(512, 512, function (c, w, h) { // thanh ngang, cong bụng về phía xuồng
        c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; c.strokeStyle = '#fff'; var N = opt.bars || 5;
        for (var i = 0; i < N; i++) for (var s = 0; s < 3; s++) { var x = (s + 0.1 + r() * 0.25) * w / 3, l = w / 3 * (0.45 + r() * 0.35), y = (i + 0.3 + r() * 0.4) / N * h, th = (opt.thick || 15) * (0.6 + r() * 0.7); [-h, 0, h].forEach(function (dy) { for (var j = 0; j < 12; j++) { var u0 = j / 12, u1 = (j + 1) / 12, f = function (u) { var X = x + l * u; return [X, y + dy + 26 * Math.sin(Math.PI * X / w) + 5 * Math.sin(X * 0.06 + i)]; }, A = f(u0), D = f(u1); c.lineWidth = 2 + th * Math.sin(Math.PI * (0.08 + 0.84 * u0)); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(D[0], D[1]); c.stroke(); } }); }
      }, false);
      strip(k, o, -1, L + 1, 0.4, function (ds, u, w) { return { h: 0.045 + 2 * W.waves + hf(ds, u), c: fo, a: (0.35 + 0.65 * q.I(ds)) * U.smooth(-1, 1, ds) * (1 - U.smooth(L - 1, L + 1, ds)) * side(u, w) }; }, skin(k, tx, -2), 7, 0, 16);
      q.ticks.push(function (t) { tx.vOffset = t * (opt.speed || 3.4) / 7; });
    };
    /* bọt văng: src(i) → [ds, y, h, vds, vy, vh, size] */
    q.spray = function (n, src, T, name) { var S = []; for (var i = 0; i < n; i++) S.push(src(i)); T = T || 0.9; q.ticks.push(swarm(k, o.root, 'rp_foam', blobFoam, n, function (i, t, set) { var s = S[i], u = wrap(t / T + i * 0.618, 1), e = u * T, p = o.at(s[0] + s[3] * e, s[1] + s[4] * e, Math.max(0.02, s[2] + s[5] * e - 4.9 * e * e)), z = s[6] * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.8)); set(p[0], p[1], p[2], z); })); };
    /* đống bọt trôi ngược dọc hai mép */
    q.froth = function (n, inset, size) { q.ticks.push(swarm(k, o.root, 'rp_foam', blobFoam, n, function (i, t, set) { var ds = L - wrap(i / n * L * 3.7 + t * 2.6, L), sd = i % 2 ? 1 : -1, y = sd * (o.half(ds) - (inset || 0.8) - 0.28 * Math.sin(i * 3.1)), p = o.at(ds, y, 0.06), s = (size || 0.3) * (0.7 + 0.35 * Math.sin(i * 2.3)) * (0.35 + 0.65 * q.I(ds)) * U.smooth(0, 1, ds) * (1 - U.smooth(L - 1, L, ds)); set(p[0], p[1], p[2], [s, s * 0.7, s * 1.2]); }, true)); };
    /* đá sát mép: lõi đá nằm trong 1 m sát bờ */
    q.rock = function (ds, sd, s, col, seed, hh) { var p = o.at(ds, sd * (o.half(ds) - 0.25), 0), g = k.group(o.root, p, [0, o.yaw(ds) + seed, 0]); k.blob(g, col, [0, s * 0.18, 0], [s, s * (hh || 0.85), s * 0.9], { lump: 0.35, seed: seed * 7.3, sub: 4 }); k.blob(g, '#6f9a4a', [0.06, s * (0.18 + (hh || 0.85) * 0.72), 0.02], [s * 0.6, s * 0.2, s * 0.55], { lump: 0.3, seed: seed, sub: 3 }); return g; };
    q.run = function () { return function (t, dt) { for (var i = 0; i < q.ticks.length; i++) q.ticks[i](t, dt); }; };
    return q;
  }

  NTS.registerObstacle('rapid', {
    boatBack: 5, boatY: 0,
    variants: [{
        name: 'Cống đập vỡ', note: 'Hai trụ cống sọc đỏ trắng và xà ngang cao 4 m đánh dấu đúng lõi; nước xả ào qua cửa cống, đổ ngược về xuồng.',
        cam: [0.42, 1.12, 20, 5],
        build: function (k, o) {
          var q = chute(k, o), mid = (q.a + q.c) / 2, H = o.half(mid), p0 = o.at(mid, 0, 0), g = k.group(o.root, p0, [0, o.yaw(mid), 0]);
          var hf = function (ds, u) { return 0.3 * (0.5 + 0.7 * u * u) * U.smooth(q.a - 3.5, q.a + 0.6, ds) * (1 - U.smooth(mid, mid + 2.2, ds)) * (1 - U.smooth(0.92, 1, Math.abs(u))) * (1 + 0.25 * Math.sin(ds * 3 + u * 5)); }; q.base({ h: hf, bars: 6, thick: 17, speed: 4 });
          [1, -1].forEach(function (s) {
            var x = s * (H - 0.35); k.box(g, '#b9ab97', [x, 1.5, 0], [0.75, 4.6, 1.5], { round: 0.1 }); k.box(g, '#8f8272', [x, 0.1, 0], [0.95, 1.0, 1.75], { round: 0.14 }); for (var i = 0; i < 5; i++) k.box(g, i % 2 ? '#fbf3e2' : '#dc4631', [x, 1.15 + i * 0.52, -0.77], [0.79, 0.5, 0.08], { round: 0.03 });
            k.ball(g, '#6f9a4a', [x, 0.62, -0.75], [0.42, 0.16, 0.2]); for (i = 0; i < 3; i++) k.box(g, i % 2 ? '#9a6a40' : '#7d5230', [s * (H - 0.95 + i * 0.04), 0.95 + i * 0.36, 0.15], [0.7 - i * 0.16, 0.26, 0.14], { rot: [0, 0, s * (0.12 - i * 0.2)] });
          });
          k.box(g, '#8a5a38', [0, 4.05, 0], [2 * H + 0.6, 0.34, 0.5]); k.box(g, '#b57a45', [0, 4.42, 0.1], [2 * H - 0.4, 0.14, 0.9]);
          var wheel = k.group(g, [H - 1.7, 4.95, 0]); k.torus(wheel, '#dc4631', [0, 0, 0], 0.42, 0.06, { rot: [Math.PI / 2, 0, 0] }); [0, 1.05, 2.09].forEach(function (a) { k.cyl(wheel, '#dc4631', [0, 0, 0], 0.035, 0.035, 0.84, { seg: 7, rot: [0, 0, a] }); }); k.cyl(g, '#6d6660', [H - 1.7, 4.7, 0.08], 0.05, 0.05, 0.7, { seg: 8 });
          var tx = k.canvasTex(768, 224, function (c, w, h) { c.fillStyle = '#dc4631'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fbf3e2'; c.lineWidth = 12; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#fbf3e2'; c.font = '800 84px "Baloo 2","Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NƯỚC NGƯỢC', w / 2, h / 2 + 6); [64, w - 64].forEach(function (x) { c.beginPath(); c.moveTo(x - 30, 80); c.lineTo(x + 30, 80); c.lineTo(x, 148); c.fill(); }); });
          k.box(g, '#8f2f22', [-0.5, 4.1, -0.3], [4.3, 1.26, 0.1], { round: 0.04 }); k.pic(g, tx, [-0.5, 4.1, -0.37], [4.2, 1.18], { glow: 0.25 });
          // cuộn nước đổ ra từ cửa cống
          var roll = k.group(g, [0, 0, -0.9]), n = 34; q.ticks.push(swarm(k, roll, 'rp_foam', blobFoam, n * 2, function (i, t, set) { var u = (i % n) / (n - 1) * 2 - 1, f = wrap(t * 1.1 + rnd(i), 1), s = (0.34 + 0.1 * Math.sin(i * 2.1)) * Math.sin(Math.PI * (0.15 + 0.8 * f)); set(u * (H - 0.95), 0.12 + 0.28 * (1 - f) * (0.5 + 0.7 * u * u), 0.5 - f * 4.4, [s * 1.15, s * 0.75, s]); }, true));
          q.spray(40, function (i) { var sd = i % 2 ? 1 : -1; return [mid - 0.4, sd * (H - 0.9), 0.5 + k.rand() * 0.5, -2.2 - k.rand() * 1.8, -sd * k.rand() * 1.4, 1.2 + k.rand() * 1.8, 0.12 + k.rand() * 0.1]; }); q.froth(28);
          [[2.5, 1, 0.5], [4, -1, 0.6], [12.5, 1, 0.6], [14, -1, 0.5]].forEach(function (r, i) { q.rock(r[0], r[1], r[2], '#8f8478', i + 1); });
          q.ticks.push(function (t) { wheel.rotation.z = 0.12 * Math.sin(t * 1.3); }); return q.run();
        }
      }]
  });
})();

/* Vật cản: boost — Mũi tên nắng. Mẫu đã chốt 2026-12-24 (bản thử nghiệm boost số 1). */
(function () {
  'use strict';
  var B = BABYLON, U = NTS.util, hex = U.hex, FOAM = '#fbfff6', SUN = '#ffd24a';
  var mix = function (a, b, t) { return B.Color3.Lerp(hex(a), hex(b), t).toHexString(); }, wrap = function (v, n) { return ((v % n) + n) % n; };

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

  function lane(k, o) {
    var L = o.len || 30, rp = Math.min(10, L / 3), W = k.T.water, q = { L: L, W: W, ticks: [], half: Math.min(o.half(0), o.half(L / 2), o.half(L)) };
    q.I = function (ds) { return U.smooth(-1, rp, ds) * (1 - U.smooth(L - rp, L + 1, ds)); };
    /* mờ ở hai đầu nhưng vẫn nhìn ra cả 30 m */
    q.vis = function (ds) { return U.smooth(-0.5, 3.5, ds) * (1 - U.smooth(L - 4, L + 0.5, ds)); };
    /* thảm nước sáng + vệt chạy dọc */
    q.base = function (opt) {
      opt = opt || {}; var lt = hex(opt.light || mix(mix(W.shallow, W.deep, 0.15), '#c8f7a8', 0.42)).asArray(), st = hex(opt.streak || '#fff3b0').asArray(), wd = opt.width || q.half - 1.1;
      strip(k, o, -1, L + 1, 0.8, function (ds, u) { return { h: 0.015 + 2 * W.waves, c: lt, a: 0.92 * (0.45 + 0.55 * q.I(ds)) * U.smooth(-1, 3, ds) * (1 - U.smooth(L - 3, L + 1, ds)) * (1 - U.smooth(0.72, 1, Math.abs(u))) }; }, skin(k, null, -1), 8, wd, 14);
      var r = U.rng(opt.seed || 3), tx = k.canvasTex(512, 1024, function (c, w, h) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; c.strokeStyle = '#fff'; for (var i = 0; i < (opt.n || 15); i++) { var x = (i + 0.5) / (opt.n || 15) * w * 0.92 + w * 0.04, y = r() * h, l = h * (0.22 + r() * 0.4), th = (opt.thick || 13) * (0.5 + r()); [-h, 0, h].forEach(function (dy) { for (var j = 0; j < 16; j++) { var a = j / 16, b = (j + 1) / 16; c.lineWidth = 1 + th * Math.sin(Math.PI * (0.05 + 0.9 * a)); c.beginPath(); c.moveTo(x + 7 * Math.sin(a * 5 + i), y + dy + l * a); c.lineTo(x + 7 * Math.sin(b * 5 + i), y + dy + l * b); c.stroke(); } }); } }, false);
      strip(k, o, -1, L + 1, 0.8, function (ds, u) { return { h: 0.045 + 2 * W.waves, c: st, a: 0.95 * (0.3 + 0.7 * q.I(ds)) * U.smooth(-1, 2, ds) * (1 - U.smooth(L - 2, L + 1, ds)) * (1 - U.smooth(0.85, 1, Math.abs(u))) }; }, skin(k, tx, -2), 14, wd, 14);
      q.ticks.push(function (t) { tx.vOffset = -t * (opt.speed || 6.5) / 14; });
    };
    /* bọt nhỏ chạy dọc hai mép luồng */
    q.edgeFoam = function (n, y0, build, name, sz) { q.ticks.push(swarm(k, o.root, name || 'bs_foam', build || blobFoam, n, function (i, t, set) { var ds = wrap(i / n * L * 5.3 + t * 5, L), sd = i % 2 ? 1 : -1, p = o.at(ds, sd * (y0 + 0.16 * Math.sin(ds * 0.9 + i)), 0.06), s = (sz || 0.13) * (0.7 + 0.4 * Math.sin(i * 3.3)) * q.vis(ds); set(p[0], p[1], p[2], [s, s * 0.6, s * 2.4], o.yaw(ds)); })); };
    q.run = function () { return function (t, dt) { for (var i = 0; i < q.ticks.length; i++) q.ticks[i](t, dt); }; };
    return q;
  }

  NTS.registerObstacle('boost', {
    boatBack: 5, boatY: 0,
    variants: [{
        name: 'Mũi tên nắng', note: 'Mũi tên đất nặn vàng tươi trôi nhanh về phía trước trên thảm nước sáng; to nhất ở đoạn giữa, nơi dòng đẩy đủ +3 m/s.',
        build: function (k, o) {
          var q = lane(k, o), n = 8; q.base();
          q.ticks.push(swarm(k, o.root, 'bs_ten', function (r, k) { var V = function (w, y, z) { var a = []; for (var i = 0; i <= 16; i++) { var u = -1 + i / 8; a.push([u * w, y, z - 1.75 * (Math.sqrt(u * u + 0.02) - 0.14)]); } return a; }, fat = function (R) { return function (u) { return R * Math.pow(Math.sin(Math.PI * U.clamp(u, 0.03, 0.97)), 0.22); }; }; k.tube(r, '#ffffff', V(1.9, 0, 1.0), fat(0.5), { smooth: false, seg: 14, mat: { glow: 0.2 } }); k.tube(r, SUN, V(1.82, 0.26, 1.0), fat(0.38), { smooth: false, seg: 14, mat: { glow: 0.28 } }); }, n, function (i, t, set) { var ds = wrap(i * q.L / n + t * 4.6, q.L), p = o.at(ds, 0, 0.04 + 0.05 * Math.sin(t * 5 + i * 2)), e = q.vis(ds) * (0.62 + 0.42 * q.I(ds)); set(p[0], p[1], p[2], [e, e * 0.75, e], o.yaw(ds)); }, true));
          q.edgeFoam(56, q.half - 1.25, null, null, 0.17); return q.run();
        }
      }]
  });
})();

/* Vật cản: vortex — Nét cọ tranh dân gian. Mẫu đã chốt 2026-12-24 (bản thử nghiệm vortex số 2). */
(function () {
  'use strict';
  var B = BABYLON, U = NTS.util, hex = U.hex, PI2 = Math.PI * 2, FOAM = '#fbfff6';
  var mix = function (a, b, t) { return B.Color3.Lerp(hex(a), hex(b), t).toHexString(); };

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
  /* Vệt cọ ngang lặp kín hai chiều */
  function strokes(k, n, thick, seed, len) {
    var r = U.rng(seed); return k.canvasTex(1024, 512, function (c, W, H) {
      c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.lineCap = 'round';
      for (var i = 0; i < n; i++) { var x = r() * W, y = (i + 0.2 + r() * 0.6) / n * H, L = (len || 260) * (0.45 + r() * 0.9), w = thick * (0.5 + r() * 0.8), b = (r() - 0.5) * 14; [-W, 0, W].forEach(function (dx) { [-H, 0, H].forEach(function (dy) { for (var s = 0; s < 14; s++) { var t0 = s / 14, t1 = (s + 1) / 14; c.strokeStyle = '#fff'; c.lineWidth = w * Math.sin(Math.PI * (0.1 + 0.85 * t0)) + 1; c.beginPath(); c.moveTo(x + dx + L * t0, y + dy + b * Math.sin(3.1 * t0)); c.lineTo(x + dx + L * t1, y + dy + b * Math.sin(3.1 * t1)); c.stroke(); } }); }); }
    }, false);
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

  function pool(k, o, depth, pow) {
    var p = o.params, R = o.f.radius || 10, T = p.trapRadius || 5, C = p.coreRadius || 1.5, W = k.T.water, c = o.at(0, o.y, 0), g = k.group(o.root, c), rp = o.root.position, ya = o.root.rotation.y, cs = Math.cos(ya), sn = Math.sin(ya);
    var q = { R: R, T: T, C: C, g: g, W: W, ticks: [] };
    var turn = q.turn = o.y >= 0 ? 1 : -1; // chiều quay khớp vật lý: xuôi dòng ở phía luồng thoát
    var wx = function (x, z) { return [rp.x + (c[0] + x) * cs + (c[2] + z) * sn, rp.z - (c[0] + x) * sn + (c[2] + z) * cs]; };
    /* 0 ở mép cát → 1 giữa sông */
    q.free = function (x, z) { var w = wx(x, z); return U.clamp((-0.55 - k.edge(w[0], w[1])) / 1.1, 0, 1); };
    q.h = function (r) { return r >= T ? 0 : -depth * Math.pow(1 - r / T, pow || 1.3); };
    q.bed = function (x, z, h) { var w = wx(x, z); return h > -0.03 ? h : Math.max(h, Math.min(-0.03, k.ground(w[0], w[1]) + 0.07)); };
    /* vành khuyên: f(r,θ) → {h, c:[r,g,b], a}; uv xoắn m nhánh */
    q.ring = function (r0, r1, nr, f, mt, alpha, rep, arms, dv) {
      var rows = []; for (var j = 0; j <= nr; j++) { var r = r0 + (r1 - r0) * j / nr, row = []; for (var i = 0; i <= 96; i++) { var a = i / 96 * PI2, x = r * Math.cos(a), z = r * Math.sin(a), v = f(r, a, x, z); row.push([x, v.h, z, a / PI2 * (rep || 1), r / (dv || 4) + turn * (arms || 0) * a / PI2, v.c, v.a == null ? 1 : v.a]); } rows.push(row); }
      return sheet(k, g, rows, mt, alpha);
    };
    /* vùng hút: nền sẫm + vệt bọt xoắn vào tâm */
    q.pull = function (opt) {
      opt = opt || {}; var tint = hex(opt.tint || mix(W.deep, '#06343c', 0.55)).asArray(), fo = hex(opt.foam || W.foam).asArray(), r0 = opt.r0 || T;
      q.ring(r0, R, 14, function (r, a, x, z) { var u = (r - r0) / (R - r0); return { h: 0.015 + 2 * W.waves, c: tint, a: (opt.tintA || 0.97) * (1 - 0.45 * u) * (1 - U.smooth(R - 0.5, R, r)) * q.free(x, z) }; }, skin(k, null, -1), true);
      var tx = strokes(k, opt.n || 9, opt.thick || 17, opt.seed || 5, opt.len), mm = q.ring(r0, R, 18, function (r, a, x, z) { return { h: 0.045 + 2 * W.waves, c: fo, a: 0.95 * U.smooth(r0 - 0.4, r0 + 0.5, r) * (1 - U.smooth(R - 0.7, R, r)) * q.free(x, z) }; }, skin(k, tx, -2), true, 3, opt.arms || 2, 4);
      // ranh giới r10: vòng nét đứt
      var bd = k.canvasTex(1024, 32, function (c, w, h) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 15; c.lineCap = 'round'; for (var i = 0; i < 16; i++) { c.beginPath(); c.moveTo(i * 64 + 14, 16); c.lineTo(i * 64 + 44, 16); c.stroke(); } }, false), rows = [];
      [R - 0.32, R].forEach(function (r, j) { var row = []; for (var i = 0; i <= 120; i++) { var a = i / 120 * PI2, x = r * Math.cos(a), z = r * Math.sin(a); row.push([x, 0.05 + 2 * W.waves, z, a / PI2 * 2, j, fo, q.free(x, z)]); } rows.push(row); }); sheet(k, g, rows, skin(k, bd, -2), true); mm.name = 'pull';
      q.ticks.push(function (t) { tx.uOffset = -turn * t * 0.17; bd.uOffset = -turn * t * 0.05; });
    };
    /* phễu lõm khoét mặt nước, khớp mép tại r = T */
    q.funnel = function (top, low, opt) {
      opt = opt || {}; var a = hex(top), b = hex(low), rT = opt.r || T; o.hole(0, o.y, rT - 0.04);
      q.ring(0.02, rT + 0.1, 20, function (r, t, x, z) { var u = U.clamp(1 - r / rT, 0, 1), c = B.Color3.Lerp(a, b, U.smooth(0, 0.85, u)); if (r < C) c = c.scale(0.55); return { h: r >= rT ? 0.03 : q.bed(x, z, q.h(r)), c: c.asArray() }; }, skin(k), false);
    };
    /* gờ bọt đất nặn quanh vòng kẹt */
    q.collar = function (n, r, size, build, name) { q.ticks.push(swarm(k, g, name || 'vx_foam', build || blobFoam, n, function (i, t, set) { var a = i * PI2 / n + 0.12 * Math.sin(i * 5.1) + turn * t * 0.55, rr = r + 0.28 * Math.sin(i * 2.7), s = size * (0.62 + 0.38 * Math.sin(i * 1.9 + 1)) * (1 + 0.12 * Math.sin(t * 2.4 + i)); set(rr * Math.cos(a), 0.05 + s * 0.2, rr * Math.sin(a), [s * 1.25, s * 0.75, s], -a); }, true)); };
    /* cờ đỏ cảnh báo cắm trên cát phía bờ gần, trước xoáy */
    q.flag = function (ds) {
      var sd = Math.sign(o.y) || 1, y = sd * (o.half(ds) + 0.7), l = o.at(ds, y, 0), n = k.group(o.root, l), w = [rp.x + l[0] * cs + l[2] * sn, rp.z - l[0] * sn + l[2] * cs]; n.position.y = k.ground(w[0], w[1]);
      k.tube(n, '#c79a55', [[0, -0.4, 0], [0.05, 1.4, 0], [0, 3, 0]], 0.065); k.ball(n, '#f2c14e', [0, 3.05, 0], 0.11, { seg: 8 }); k.torus(n, '#8d5a34', [0.04, 1, 0], 0.07, 0.03, { seg: 10 });
      var f = k.group(n, [0, 2.92, 0]), tp = [], bt = []; for (var i = 0; i <= 8; i++) { var u = i / 8; tp.push([1.25 * u, -0.1 - 0.42 * u * 0.9 + 0.05 * Math.sin(u * 6), 0.11 * Math.sin(u * 7)]); bt.push([1.25 * u, -0.95 + 0.4 * u + 0.05 * Math.sin(u * 6), 0.11 * Math.sin(u * 7)]); } k.ribbon(f, '#e2452f', [tp, bt], { mat: { double: true, glow: 0.2 } });
      f.rotation.y = sd > 0 ? 0 : Math.PI; q.ticks.push(function (t) { f.rotation.y = (sd > 0 ? 0 : Math.PI) + 0.22 * Math.sin(t * 2.3); f.scaling.x = 1 + 0.05 * Math.sin(t * 5); });
    };
    /* sợi xoắn nổi trên mặt phễu */
    q.rope = function (parent, col, a0, turns, r0, r1, thick, lift, mat) { var pts = []; for (var i = 0; i <= 26; i++) { var u = i / 26, r = U.lerp(r0, r1, u), a = a0 + turns * PI2 * Math.pow(u, 1.25); pts.push([r * Math.cos(a), q.h(r) + (lift || 0.04), r * Math.sin(a)]); } return k.tube(parent, col, pts, function (u) { return thick * (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.85))); }, { seg: 7, sub: 2, mat: mat }); };
    q.run = function () { return function (t, dt) { for (var i = 0; i < q.ticks.length; i++) q.ticks[i](t, dt); }; };
    return q;
  }

  NTS.registerObstacle('vortex', {
    boatBack: 15, boatY: 4.5,
    variants: [{
        name: 'Nét cọ tranh dân gian', note: 'Bậc nước tròn lệch nhau, viền trắng dày như tranh in gỗ, móng sóng cuộn dựng quanh vòng kẹt; càng vào trong màu càng tối.',
        build: function (k, o) {
          var q = pool(k, o, 2.2), W = q.W, T = q.T; q.pull({ seed: 21, n: 5, thick: 34, len: 420, arms: 1 }); o.hole(0, o.y, T - 0.04);
          var rs = [T + 0.1, 4.05, 3.15, 2.3, q.C, 0.02], hs = [0.02, -0.12, -0.4, -0.9, -1.5, -2.1], G = [];
          var edge = function (i, a) { return i === 0 || i === 5 ? rs[i] : rs[i] + 0.1 * Math.sin(a * 5 + i * 2) - 0.34 * ((a / PI2 + i * 0.37) % 1 - 0.5) * Math.min(1, 9 * Math.min((a / PI2 + i * 0.37) % 1, 1 - (a / PI2 + i * 0.37) % 1)); };
          for (var i = 0; i < 5; i++) {
            var g = k.group(q.g), col = hex(mix(mix(W.shallow, '#ffffff', 0.12), '#062f3d', Math.pow(i / 4, 0.85))).asArray(), dk = hex(mix(mix(W.deep, '#ffffff', 0.05), '#04222c', i / 4)).asArray(), a = [], b = [], c = [], rim = []; G.push(g);
            for (var j = 0; j <= 80; j++) { var t = j / 80 * PI2, cs = Math.cos(t), sn = Math.sin(t), e = edge(i + 1, t), out = i ? rs[i] + 0.45 : rs[0]; a.push([out * cs, i ? hs[i + 1] : 0.02, out * sn, 0, 0, col, 1]); b.push([e * cs, hs[i + 1], e * sn, 0, 0, col, 1]); c.push([e * cs, i < 4 ? hs[i + 2] - 0.1 : hs[5] - 0.2, e * sn, 0, 0, dk, 1]); if (i < 4) rim.push([e * cs, hs[i + 1] + 0.02, e * sn]); }
            sheet(k, g, [a, b], skin(k)); if (i < 4) { sheet(k, g, [b.map(function (v) { return v.slice(0, 5).concat([dk, 1]); }), c], skin(k)); k.tube(g, i === 3 ? mix(W.shallow, '#ffffff', 0.5) : FOAM, rim, 0.15 - i * 0.022, { smooth: false, seg: 8, mat: { glow: 0.14 } }); }
            for (j = 0; j < 3 && i > 0 && i < 4; j++) { var arc = [], a0 = j * 2.1 + i, rr = (rs[i] + rs[i + 1]) / 2 + 0.05; for (var s = 0; s <= 8; s++) arc.push([(rr - s * 0.02) * Math.cos(a0 + s * 0.13), hs[i + 1] + 0.02, (rr - s * 0.02) * Math.sin(a0 + s * 0.13)]); k.tube(g, FOAM, arc, function (u) { return 0.075 * Math.sin(Math.PI * (0.08 + 0.85 * u)); }, { sub: 2, seg: 6 }); }
          }
          // móng sóng cuộn
          q.ticks.push(swarm(k, q.g, 'vx_claw', function (r, k) {
            // thân sóng dựng lên rồi cuộn móc: nửa đầu màu nước, ngọn trắng thuôn
            var c = [[0, -0.25, -1.0], [0, 0.0, -0.62], [0, 0.32, -0.36], [0, 0.72, -0.3]]; for (var i = 1; i <= 10; i++) { var a = Math.PI - i * 0.5, q = 0.42 * (1 - i * 0.062); c.push([0, 0.78 + q * Math.sin(a) * 1.05, 0.12 + q * Math.cos(a)]); }
            k.tube(r, mix(W.deep, W.shallow, 0.35), c.slice(0, 7), function (u) { return 0.36 - 0.13 * u; }, { sub: 5, seg: 12 }); k.tube(r, FOAM, c.slice(5), function (u) { return 0.255 * Math.pow(1 - u, 0.7) + 0.02; }, { sub: 5, seg: 12, mat: { glow: 0.14 } });
            for (i = 0; i < 5; i++) k.ball(r, FOAM, [0.3 * (i % 2 ? 1 : -1), 0.08, -0.95 + i * 0.24], [0.2, 0.15, 0.22], { seg: 7, mat: { glow: 0.14 } });
          }, 9, function (i, t, set) { var a = i * PI2 / 9 + q.turn * t * 0.42, s = 1.35 + 0.3 * Math.sin(i * 2.1) + 0.1 * Math.sin(t * 2 + i * 1.7); set(T * Math.cos(a), -0.02, T * Math.sin(a), s, q.turn > 0 ? -a : Math.PI - a, 0, 0.12 * q.turn); }, true));
          q.collar(30, T + 0.05, 0.26); q.ticks.push(function (t) { G.forEach(function (g, i) { g.scaling.x = q.turn; if (i) g.rotation.y = -q.turn * t * (0.35 + i * 0.32); }); }); return q.run();
        }
      }]
  });
})();

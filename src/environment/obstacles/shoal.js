/* Vật cản: shoal — Ghe chìm lấp cát. Mẫu đã chốt 2026-12-24 (bản thử nghiệm shoal số 5). */
(function () {
  'use strict';
  var B = window.BABYLON, U = window.NTS.util;
  /* gộp mọi khối tĩnh dựng trong fn thành một mesh cho mỗi vật liệu, gắn vào parent */
  function bake(k, parent, fn) {
    var g = k.group(null), by = {}, out = []; fn(g);
    g.computeWorldMatrix(true); g.getDescendants(false).forEach(function (n) { n.computeWorldMatrix(true); });
    g.getChildMeshes(false).forEach(function (m) { if (m.getTotalVertices() > 0) (by[m.material.uniqueId] = by[m.material.uniqueId] || []).push(m); });
    Object.keys(by).forEach(function (id) { var mt = by[id][0].material, m = B.Mesh.MergeMeshes(by[id], true, true); m.material = mt; m.parent = parent; m.isPickable = false; m.receiveShadows = true; out.push(m); });
    g.dispose(); return out;
  }
  var S = Math.sin, C = Math.cos;

  /* u = mét tính từ mép bờ ra sông (âm = trên bờ). */
  function field(k, o) {
    var I = o.params.intrusion || 4.5, L = o.len || 24, sd = o.side, z = {};
    z.I = I; z.L = L; z.sd = sd; z.fit = U.clamp(L / 28, 0.7, 1.1);
    z.lim = function (ds) { var e = U.clamp((Math.min(ds, L - ds) + 1.6) / 3.4, 0, 1); return (I + 0.12 + 0.1 * S(ds * 0.9) + 0.06 * S(ds * 2.3)) * Math.sqrt(1 - (1 - e) * (1 - e)); };
    z.at = function (ds, u, h) { return o.at(ds, sd * (o.half(ds) - u), h); };
    z.yaw = function (ds) { return o.yaw(ds) + sd * Math.PI / 2; }; // +z quay ra sông
    return z;
  }
  /* thân bãi; c:{sand,wet,dry, crown, bump(ds,q,u)->h, tint(ds,q,u)->hex|null, spec} */
  function body(k, o, z, c) {
    var P = [], K = [], X = [], N = [], uv = [], n = Math.ceil((z.L + 3.2) / 0.32), m = 30, i, j, crown = c.crown || 0.3, cs = U.hex(c.sand), cw = U.hex(c.wet), cd = U.hex(c.dry || c.sand), Q = B.Color3.Lerp, bank = U.hex(k.T.land.sand);
    z.h = function (ds, u) { var l = z.lim(ds), q = l - u, end = U.smooth(0, 0.55, l / z.I), h; if (q < 0) h = 0.07 + q * 0.75; else h = 0.07 + (crown - 0.07) * U.smooth(0, 1.5, q) * end + (c.bump ? c.bump(ds, q, u) * U.smooth(0.2, 1.3, q) * end : 0); if (u < 0.2) h = U.lerp(h, 0.02, U.smooth(-0.2, 2.3, -u + 0.7 * U.noise2(ds * 0.5, 3))); return h; };
    for (i = 0; i <= n; i++) { var ds = -1.6 + (z.L + 3.2) * i / n, l = z.lim(ds); for (j = 0; j <= m; j++) {
      var u = U.lerp(-2.6, l + 1.0, j / m), q = l - u, p = z.at(ds, u, z.h(ds, u)); P.push(p[0], p[1], p[2]); uv.push(ds * 0.4, u * 0.4);
      var no = U.noise2(ds * 0.8, u * 0.9), col = Q(cw, cs, U.smooth(0.15, 0.6, q + no * 0.18)); col = Q(col, cd, U.smooth(1.0, 2.2, q + no * 0.6) * 0.9); col = Q(col, bank, U.smooth(0.5, -1.0, u + no * 0.7)); var tn = c.tint && c.tint(ds, q, u, no); if (tn) col = Q(col, U.hex(tn[0]), tn[1]); K.push(col.r, col.g, col.b, 1);
      if (i < n && j < m) { var a = i * (m + 1) + j, b = a + m + 1; if (z.sd > 0) X.push(a, a + 1, b, a + 1, b + 1, b); else X.push(a, b, a + 1, a + 1, b, b + 1); } } }
    B.VertexData.ComputeNormals(P, X, N); if (N[(Math.floor(n / 2) * (m + 1) + 12) * 3 + 1] < 0) { X.reverse(); B.VertexData.ComputeNormals(P, X, N); }
    var g = new B.Mesh('bai', k.scene), vd = new B.VertexData(); vd.positions = P; vd.indices = X; vd.normals = N; vd.colors = K; vd.uvs = uv; vd.applyToMesh(g); g.useVertexColors = true; g.hasVertexAlpha = false; g.material = k.mat('#ffffff', { spec: c.spec || 0.04, power: 30, bump: 0.75, emissive: '#0c0b09' }); g.parent = o.root; g.receiveShadows = true; g.isPickable = false; g._noCast = true;
    // nước nông loang quanh mép + viền bọt nặn
    [[1.5, 0.4], [0.75, 0.5]].forEach(function (w, a) { var r1 = [], r2 = []; for (i = 0; i <= n; i++) { var ds = -1.6 + (z.L + 3.2) * i / n, l = z.lim(ds), f = Math.min(1, l / 1.5); r1.push(z.at(ds, l - 0.3, 0.1)); r2.push(z.at(ds, l + (w[0] + 0.14 * S(ds * 1.7 + a)) * f, 0.1)); } var mt = k.mat(c.shoalWater || '#8ccfb0', { alpha: w[1], glow: 0.02, flat: true, double: true, spec: 0 }); mt.zOffset = -2 - a; k.ribbon(o.root, mt, [r1, r2])._noCast = true; });
    var e1 = [], e2 = []; for (i = 0; i <= n; i++) { ds = -1.6 + (z.L + 3.2) * i / n; l = z.lim(ds); e1.push(z.at(ds, l + 0.06, 0.07)); e2.push(z.at(ds, l + 0.62 * Math.min(1, l) + 0.1 * S(ds * 2.1), 0.08)); }
    var F = { glow: 0.2, spec: 0, bump: 0.3 }, ph = function (t) { return t * (z.L + 3); }, f1 = k.tube(o.root, '#f6fff8', e1, function (t) { return 0.085 + 0.035 * S(ph(t) * 3.1) + 0.02 * S(ph(t) * 7.3); }, { smooth: false, seg: 7, mat: F }), f2 = k.tube(o.root, '#f6fff8', e2, function (t) { return Math.max(0.002, 0.045 * S(ph(t) * 1.9) + 0.012); }, { smooth: false, seg: 6, mat: F }); f1._noCast = f2._noCast = true;
    var p0 = z.at(z.L / 2, 0, 0), p1 = z.at(z.L / 2, 1, 0), dx = p1[0] - p0[0], dz = p1[2] - p0[2];
    z.wash = function (t) { var a = 0.13 * S(t * 1.1); f2.position.set(dx * a, 0, dz * a); f1.position.y = 0.02 * S(t * 1.6); };
    return z;
  }
  /* cọc tre buộc cờ đỏ ở mép bãi */
  function flags(k, o, z, list) {
    var cl = list.map(function (q, i) {
      var ds = q * z.L, l = z.lim(ds) - 0.35, h = z.h(ds, l), g = k.group(o.root, z.at(ds, l, h), [0.06 * S(i * 3), o.yaw(ds), 0.07 * C(i * 5)]);
      bake(k, g, function (r) { k.tube(r, '#d9b45f', [[0, -0.8, 0], [0, 2.3, 0]], 0.055, { smooth: false, seg: 7 }); [0.4, 0.95, 1.5].forEach(function (y) { k.torus(r, '#a87f38', [0, y, 0], 0.044, 0.013, { seg: 8 }); }); });
      var f = k.group(g, [0, 1.92, 0]); k.ribbon(f, '#e0362c', [[[0, 0.36, 0], [0.45, 0.28, 0.08], [0.95, 0.04, -0.04]], [[0, -0.36, 0], [0.45, -0.2, 0.08], [0.95, 0, -0.04]]], { mat: { double: true, flat: true, glow: 0.18 } }); return f;
    });
    return function (t) { cl.forEach(function (f, i) { f.rotation.y = -0.5 + 0.4 * S(t * 2.4 + i * 1.7); f.rotation.x = 0.1 * S(t * 3.3 + i); }); };
  }

  /* rải ngẫu nhiên trên bãi: fn(ds, u, h, i) */

  var ripple = function (ds, q, u) { return 0.035 * S(ds * 4.2 + 1.1 * S(u * 1.3)) + 0.07 * U.noise2(ds * 0.35, u * 0.5); };

  var CAM = [0.72, 1.08, 21, 10, 0.2];
  var V = [{ cam: CAM, name: 'Ghe chìm lấp cát', note: 'Xác ghe gỗ còn cặp mắt vẽ nằm nghiêng, cát lấp nửa thân; ai cũng hiểu lao vào đây sẽ nằm lại như nó.',
      build: function (k, o) {
        var z = body(k, o, field(k, o), { sand: '#d2a76b', wet: '#9a7448', dry: '#e2bf85', crown: 0.36, bump: function (ds, q, u) { var a = ds / o.len - 0.55; return ripple(ds, q, u) + 0.3 * Math.exp(-a * a * 60) * U.smooth(0.5, 2, q); } }), fl = flags(k, o, z, [0.02, 0.97]);
        var ds = z.L * 0.42, u = z.lim(ds) * 0.52, T = 0.82 * U.clamp(z.I / 4.5, 0.75, 1.08), g = k.group(o.root, z.at(ds, u, z.h(ds, u) + 0.1), [0.1, o.yaw(ds) + Math.PI + z.sd * 0.22, z.sd * 0.3]); g.scaling.setAll(T);
        bake(k, g, function (r) { // +z cục bộ = mũi, quay về phía xuồng tới
          var N = 20, hw = function (t) { return 1.15 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t > 0 ? 2.4 : 4)), 0.75) + 0.06; }, hh = function (t) { return 0.85 + (t > 0 ? 0.95 : 0.35) * Math.pow(Math.abs(t), 2.6); }, end = -0.8;
          var row = function (v, s, off) { var a = []; for (var i = 0; i <= N; i++) { var t = U.lerp(end, 1, i / N); a.push([s * (hw(t) * (0.45 + 0.55 * Math.sqrt(v)) + (off || 0)), -0.5 + (hh(t) + 0.5) * v, t * 3.8]); } return a; };
          [1, -1].forEach(function (s) { k.ribbon(r, '#7a4d33', [row(0, s), row(0.25, s), row(0.5, s), row(0.72, s)], { mat: { double: true } }); k.ribbon(r, '#3c8a80', [row(0.72, s, 0.01), row(0.86, s, 0.02)], { mat: { double: true } }); k.ribbon(r, '#c9472f', [row(0.86, s, 0.02), row(1, s, 0.02)], { mat: { double: true } }); k.tube(r, '#a8703f', row(1, s, 0.02), 0.07, { smooth: false, seg: 7 }); k.tube(r, '#5d3826', row(0.5, s, 0.03), 0.03, { smooth: false, seg: 5 });
            for (var i = 0; i < 5; i++) { var t = -0.62 + i * 0.24, w = hw(t); k.tube(r, '#94623c', [[s * w * 0.5, -0.4, t * 3.8], [s * w * 0.86, 0.1, t * 3.8], [s * w * 0.94, hh(t) + (i < 2 ? 0.35 : 0), t * 3.8]], 0.06, { seg: 6, sub: 3 }); }
            var e = 0.72, ex = s * (hw(e) * 0.93 + 0.07), ey = hh(e) * 0.72, eg = k.group(r, [ex, ey, e * 3.8], [0, s * 1.02, 0]); k.ball(eg, '#fff6e2', [0, 0, 0], [0.34, 0.2, 0.06], { seg: 12 }); k.ball(eg, '#23211f', [0.02, 0, 0.05], [0.12, 0.13, 0.04], { seg: 10 }); });
          k.ball(r, '#a8703f', [0, 1.75, 3.78], [0.1, 0.34, 0.12]); [0.42, 0.18].forEach(function (t) { k.box(r, '#a8703f', [0, hh(t) - 0.08, t * 3.8], [2 * hw(t), 0.09, 0.34]); });
          k.box(r, '#8d5b38', [0.25, 0.75, -1.2], [2.3, 0.09, 0.3], { rot: [0, 0.4, 0.25] });
          k.blob(r, '#bd9159', [-0.1, 0.18, -0.9], [0.95, 0.55, 2.1], { lump: 0.12, seed: 3 }); k.blob(r, '#bd9159', [0.1, 0.25, 1.2], [0.8, 0.4, 1.1], { lump: 0.15, seed: 13 });
          k.tube(r, '#94623c', [[0, 0.2, 0.7], [0.12, 1.6, 0.55], [0.2, 2.5, 0.4]], function (t) { return 0.09 - 0.03 * t; }); 
        });
        var fg = k.group(g, [0.2, 2.35, 0.42]); k.ribbon(fg, '#e0362c', [[[0, 0.22, 0], [0.4, 0.16, 0.08], [0.85, 0.1, -0.04]], [[0, -0.28, 0], [0.38, -0.22, 0.08], [0.6, -0.14, 0], [0.8, -0.32, -0.04]].slice(0, 2).concat([[0.8, -0.3, -0.04]])], { mat: { double: true, flat: true, glow: 0.18 } });
        bake(k, o.root, function (r) {
          [[0.41, 0.98, 0.7, 0.3], [0.55, 0.55, 1.1, 0.42], [0.3, 0.3, 0.9, 0.36]].forEach(function (q, i) { var d = q[0] * z.L, v = z.lim(d) * q[1] - (i ? 0 : 0.9); k.blob(r, '#bd9159', z.at(d, v, z.h(d, v) - 0.05), [q[2], q[3], q[2] * 1.5], { lump: 0.12, seed: i * 6 }); });
          [[0.72, 0.6, 0.5], [0.77, 0.35, 1.9], [0.12, 0.5, 2.6]].forEach(function (q, i) { var d = q[0] * z.L, v = z.lim(d) * q[1]; k.box(r, i ? '#94623c' : '#3c8a80', z.at(d, v, z.h(d, v) + 0.06), [0.26, 0.08, 1.5], { rot: [0.08, q[2], 0.1] }); });
          var d = z.L * 0.8, v = z.lim(d) * 0.6, j = k.group(r, z.at(d, v, z.h(d, v) + 0.12), [1.25, 0.5, 0]); k.lathe(j, '#9c4f32', [[0.001, -0.35], [0.2, -0.35], [0.36, 0], [0.3, 0.28], [0.2, 0.36], [0.24, 0.44], [0.17, 0.44], [0.13, 0.34], [0.001, 0.3]], { seg: 14 });
        });
        return function (t) { z.wash(t); fl(t); fg.rotation.y = 0.4 + 0.35 * S(t * 2); fg.rotation.x = 0.1 * S(t * 2.9); };
      } }];
  window.NTS.registerObstacle('shoal', { variants: V, boatBack: -3, boatY: -3.4 });
})();

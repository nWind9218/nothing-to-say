/* Vật cản: rest — Quán nước võng. Mẫu đã chốt 2026-12-24 (bản thử nghiệm rest số 1). */
(function () {
  'use strict';
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, DK = 0.6; // cao độ mặt bến
  var GREEN = '#17b36a', YEL = '#ffc72e', WOOD = '#b57b45', WOOD2 = '#a06a39', POST = '#7d5230', CREAM = '#fff3d2', RED = '#d9482f', BAMB = '#d2a657', TEAL = '#1f7f78';
  var KIND = { rest: ['TRẠM NGHỈ', TEAL], start: ['BẾN ĐI', '#d2622a'], finish: ['BẾN ĐẾN', '#c23b2c'] };

  function merge(k, node) {
    for (var top = node; top.parent; top = top.parent); top.computeWorldMatrix(true); top.getDescendants(false).forEach(function (n) { n.computeWorldMatrix && n.computeWorldMatrix(true); });
    var by = {}; node.getChildMeshes(false).forEach(function (m) { if (m.name === 'pic' || !m.getTotalVertices()) return; ['color', 'uv2', 'tangent'].forEach(function (a) { if (m.isVerticesDataPresent(a)) m.removeVerticesData(a); }); var q = m.material; // màu đất nặn thường → nướng vào màu đỉnh, cả công trình còn một lượt vẽ
      if (q.emissiveFresnelParameters && q.backFaceCulling && q.alpha === 1 && q.specularColor.r === 0.1 && q.bumpTexture) { var d = q.diffuseColor, n = m.getTotalVertices(), cl = new Float32Array(n * 4); for (var i = 0; i < n; i++) { cl[i * 4] = d.r * 2; cl[i * 4 + 1] = d.g * 2; cl[i * 4 + 2] = d.b * 2; cl[i * 4 + 3] = 1; } m.setVerticesData('color', cl); if (!k._vcMat) { k._vcMat = k.mat('#ffffff', { bump: 0.551 }); k._vcMat.diffuseColor = new BABYLON.Color3(0.5, 0.5, 0.5); k._vcMat.emissiveColor = new BABYLON.Color3(0.05, 0.05, 0.05); /* nửa sáng × màu đỉnh gấp đôi: shader kẹp sáng ở 1 trước khi nhân màu đỉnh */ } m.material = k._vcMat; }
      (by[m.material.uniqueId] = by[m.material.uniqueId] || []).push(m); });
    Object.keys(by).forEach(function (id) { var mt = by[id][0].material, m = BABYLON.Mesh.MergeMeshes(by[id], true, true); m.material = mt; m.isPickable = false; m.setParent(node); m.receiveShadows = true; });
  }
  function text(c, s, x, y, size, col, max) { c.font = '800 ' + size + 'px "Baloo 2","Be Vietnam Pro","Segoe UI",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y, max); }
  function run(L) { return function (t, dt) { for (var i = 0; i < L.length; i++) L[i](t, dt); }; }

  function ctx(k, o) {
    var C = { k: k, o: o, S: k.group(o.root), L: [], kind: KIND[o.params.kind] || KIND.rest, K: o.params.kind || 'rest' };
    /** cao độ đất tại (ds, cách mép nước out) */
    C.gh = function (ds, out) { var p = k.river.at(o.f.s + ds, o.half(ds) + out); return k.ground(p.x, p.z); };
    C.F = function (ds, out, h, p) { return k.group(p || C.S, o.at(ds, o.half(ds) + out, h || 0), [0, o.yaw(ds) + PI / 2, 0]); };
    /** nền công trình: tự kê cao hơn mặt đất trong khuôn w×d */
    C.place = function (ds, out, w, d, pad) { var h = DK; [-0.5, 0, 0.5].forEach(function (a) { [-0.5, 0, 0.5].forEach(function (b) { h = Math.max(h, C.gh(ds + a * w, out + b * d)); }); }); h += pad == null ? 0.08 : pad; var g = C.F(ds, out, h); g._h = h; return g; };
    flagsAndBuoys(C); return C;
  }
  function flagsAndBuoys(C) { // 2 cờ xanh ds = 3 + phao vàng ds 4, 11, 18, 25 ở cả hai mép
    var k = C.k, o = C.o, L = C.L;
    [1, -1].forEach(function (sd) {
      var g = k.group(o.root, o.at(3, sd * (o.half(3) - 1), 0), [0, o.yaw(3), 0]), s = k.group(g); k.cyl(s, '#fff6df', [0, 2.6, 0], 0.1, 0.07, 6.8, { seg: 10 });[0.9, 1.9, 2.9].forEach(function (y) { k.cyl(s, GREEN, [0, y, 0], 0.112, 0.105, 0.45, { seg: 10 }); }); k.ball(s, YEL, [0, 6.08, 0], 0.17, { seg: 8 }); k.torus(s, YEL, [0, 0.14, 0], 0.32, 0.15, { seg: 16 }); merge(k, s);
      var f = k.group(g, [0, 5.35, 0]), a = [], b = [], W = 1.8, i; for (i = 0; i <= 14; i++) { var u = i / 14, d = 0.16 * sin(u * 7) * (0.3 + u); a.push([-sd * u * W, 0.48 - 0.03 * sin(u * 7), d]); b.push([-sd * u * W, -0.45 - 0.05 * sin(u * 7), d]); } k.ribbon(f, GREEN, [a, b], { mat: { double: true, glow: 0.42, flat: true } });
      var t1 = k.canvasTex(128, 128, function (c) { c.fillStyle = '#fff8dc'; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill(); c.strokeStyle = '#0f8a50'; c.lineWidth = 15; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(36, 66); c.lineTo(57, 87); c.lineTo(94, 44); c.stroke(); }, true), q = k.pic(f, t1, [-sd * 0.88, 0.02, -0.17], [0.62, 0.62], { glow: 0.5 }); q._noCast = true;
      L.push(function (t) { f.rotation.y = sd * (0.18 + 0.2 * sin(t * 1.5 + sd)); f.scaling.x = 1 + 0.04 * sin(t * 5 + sd); });
      [4, 11, 18, 25].forEach(function (ds, n) {
        var b = k.group(o.root, o.at(ds, sd * (o.half(ds) - 1), 0)); k.lathe(b, YEL, [[0.001, -0.25], [0.3, -0.2], [0.42, 0.02], [0.4, 0.24], [0.22, 0.42], [0.1, 0.62], [0.001, 0.64]], { mat: { glow: 0.22, spec: 0.3 } }); k.torus(b, '#fff8e4', [0, 0.1, 0], 0.4, 0.06, { seg: 18 }); k.ball(b, RED, [0, 0.7, 0], 0.1, { seg: 7 }); merge(k, b);
        var ph = n * 1.3 + sd; L.push(function (t) { b.position.y = 0.05 + 0.05 * sin(t * 1.9 + ph); b.rotation.x = 0.12 * sin(t * 1.4 + ph); b.rotation.z = 0.12 * sin(t * 1.7 + ph * 2); });
      });
    });
  }
  /* Sàn bến cong theo sông: từng tấm ván đặt vuông góc bờ */
  function deck(C, q) {
    var k = C.k, o = C.o, c = q.colors, st = q.step || 0.55, w = q.w || 2.9, n = Math.round(22 / st), i; st = 22 / n;
    for (i = 0; i < n; i++) { var ds = 4 + (i + 0.5) * st, y = o.half(ds) - 0.2, A = o.at(ds - st / 2, y + w), B = o.at(ds + st / 2, y + w), E = o.at(ds - st / 2, y), G = o.at(ds + st / 2, y), l = Math.max(Math.hypot(A[0] - B[0], A[2] - B[2]), Math.hypot(E[0] - G[0], E[2] - G[2])) * (q.gap || 0.94), g = k.group(C.S, o.at(ds, y + w / 2, DK - 0.07), [0, o.yaw(ds), 0]), m = q.cross || 1; for (var j = 0; j < m; j++) k.box(g, c[(i + j) % c.length], [(j - (m - 1) / 2) * w / m, 0, 0], [w / m * (m > 1 ? 0.96 : 1), 0.14, l], { round: 0.035 }); }
    [0.06, w - 0.3].forEach(function (out, r) { for (i = 0; i <= 6; i++) { var ds = 4.2 + i * 3.6; if (q.post) k.cyl(C.S, q.post, o.at(ds, o.half(ds) + out, r ? 0.1 : 0.15), 0.13, 0.12, r ? 0.9 : 1.5, { seg: 8 }); } });
    var e = []; for (i = 0; i <= 22; i++) e.push(o.at(4 + i, o.half(4 + i) - 0.1, DK - 0.2)); k.tube(C.S, q.edge || POST, e, 0.1, { smooth: false, seg: 7 });
    if (q.skirt) { var a = [], b = []; for (i = 0; i <= 22; i++) { a.push(o.at(4 + i, o.half(4 + i) - 0.18, DK - 0.05)); b.push(o.at(4 + i, o.half(4 + i) - 0.18, -0.5)); } k.ribbon(C.S, q.skirt, [a, b]); }
  }
  // cọc buộc xuồng có dây thừng
  function bollards(C, col) { var k = C.k, o = C.o; [6, 12.5, 19, 24.5].forEach(function (ds) { var p = o.at(ds, o.half(ds) + 0.18, DK); k.cyl(C.S, col, [p[0], DK + 0.25, p[2]], 0.13, 0.15, 0.55, { seg: 10 }); k.ball(C.S, col, [p[0], DK + 0.53, p[2]], [0.18, 0.09, 0.18], { seg: 8 }); k.torus(C.S, '#efd9a0', [p[0], DK + 0.16, p[2]], 0.16, 0.05, { seg: 12 }); k.torus(C.S, '#efd9a0', [p[0], DK + 0.27, p[2]], 0.155, 0.05, { seg: 12 }); }); }
  /* Bảng tên trạm: hai cột ở đầu bến, mặt bảng nhìn về phía xuồng tới */
  function sign(C, q) { // q: {ds, out, h, w, hh, post, bg, fg, frame, shape(g,k), draw}
    var k = C.k, o = C.o, ds = q.ds || 4.7, out = q.out == null ? 1.6 : q.out, w = q.w || 3.3, hh = q.hh || 0.95, H = q.h || 3.4, g = k.group(C.S, o.at(ds, o.half(ds) + out, 0), [0, o.yaw(ds) + (q.yaw == null ? -0.3 : q.yaw), 0]), nm = C.kind[0];
    [-1, 1].forEach(function (s) { k.cyl(g, q.post || POST, [s * (w / 2 - 0.18), H / 2 - 0.1, 0.12], 0.13, 0.11, H + 0.9, { seg: 9 }); }); k.box(g, q.frame || POST, [0, H, 0], [w + 0.2, hh + 0.2, 0.14], { round: 0.06 });
    k.pic(g, k.canvasTex(768, Math.round(768 * hh / w), function (c, W, Hh) { c.fillStyle = q.bg || C.kind[1]; c.fillRect(0, 0, W, Hh); c.strokeStyle = q.fg || CREAM; c.lineWidth = 8; c.strokeRect(16, 16, W - 32, Hh - 32); text(c, nm, W / 2, Hh / 2 + 8, Hh * 0.62, q.fg || CREAM, W - 80); }), [0, H, -0.078], [w, hh], { glow: 0.42 }); if (q.extra) q.extra(g, w, hh, H); return g;
  }
  function board(k, p, pos, wh, s, bg, fg, rot, glow) { var g = k.group(p, pos, rot || [0, PI, 0]); k.box(g, POST, [0, 0, 0.05], [wh[0] + 0.12, wh[1] + 0.12, 0.08], { round: 0.03 }); var H = Math.round(512 * wh[1] / wh[0]), L = s.split('|'); k.pic(g, k.canvasTex(512, H, function (c) { c.fillStyle = bg; c.fillRect(0, 0, 512, H); L.forEach(function (x, i) { text(c, x, 256, H * (i + 0.5) / L.length + 4, H / L.length * 0.7, fg, 480); }); }), [0, 0, -0.005], wh, { glow: glow || 0.35 }); return g; }
  // mái hai dốc: dốc quay ra sông (+z) và ra sau
  function roof(k, p, q) { // {w,d,y,h,type:'la'|'ngoi'|'ton', c:[..]}
    var W = q.w / 2, i, j, c = q.c, D = q.d / 2; [1, -1].forEach(function (s) {
      if (q.type === 'la') for (j = 0; j < 4; j++) { var a = [], b = [], u0 = j / 4, u1 = (j + 1.45) / 4; for (i = 0; i <= 26; i++) { var x = -W + q.w * i / 26, z = (i % 2) * 0.1; a.push([x, q.y + q.h * (1 - u0) + 0.1 - j * 0.03, s * D * u0]); b.push([x * 1.02, q.y + q.h * (1 - u1) - z + 0.1, s * D * (u1 + z * 0.1)]); } k.ribbon(p, c[j % c.length], [a, b], { mat: { double: true, flat: true } }); }
      else { var ln = Math.hypot(D, q.h) * 1.12, an = Math.atan2(q.h, D), curl = q.type === 'ngoi'; k.box(p, c[0], [0, q.y + q.h * 0.46, s * D * 0.54], [q.w, 0.13, ln], { rot: [s * an, 0, 0], round: 0.04 }); var n = Math.round(q.w / (curl ? 0.36 : 0.44)); for (i = 0; i <= n; i++) k.cyl(p, c[1 + i % (c.length - 1)], [-W + q.w * i / n, q.y + q.h * 0.46 + 0.09, s * (D * 0.54 + 0.03)], curl ? 0.1 : 0.07, curl ? 0.1 : 0.07, ln * 1.01, { rot: [s * an + PI / 2, 0, 0], seg: 7 }); }
    });
    if (q.type === 'la') k.tube(p, '#a97333', [[-W - 0.05, q.y + q.h + 0.12, 0], [W + 0.05, q.y + q.h + 0.12, 0]], 0.13, { smooth: false }); else k.tube(p, q.ridge || c[0], q.curl ? [[-W - 0.3, q.y + q.h + 0.62, 0], [-W + 0.25, q.y + q.h + 0.2, 0], [0, q.y + q.h + 0.12, 0], [W - 0.25, q.y + q.h + 0.2, 0], [W + 0.3, q.y + q.h + 0.62, 0]] : [[-W - 0.05, q.y + q.h + 0.12, 0], [W + 0.05, q.y + q.h + 0.12, 0]], 0.14, { seg: 8 });
    if (q.gable) [1, -1].forEach(function (s) { k.ribbon(p, q.gable, [[[s * (W - 0.35), q.y, -D * 0.8], [s * (W - 0.35), q.y + q.h * 0.95, 0], [s * (W - 0.35), q.y, D * 0.8]], [[s * (W - 0.35), q.y - 0.1, -D * 0.8], [s * (W - 0.35), q.y - 0.1, 0], [s * (W - 0.35), q.y - 0.1, D * 0.8]]]); });
  }
  function stool(k, p, c, x, y, z) { k.cyl(p, c, [x, y + 0.19, z], 0.22, 0.17, 0.38, { seg: 10 }); k.cyl(p, c, [x, y + 0.4, z], 0.2, 0.2, 0.06, { seg: 12 }); }
  function cat(C, p, x, y, z, c) { var k = C.k, g = k.group(p, [x, y, z]); k.ball(g, c, [0, 0.14, 0], [0.27, 0.16, 0.18]); k.ball(g, c, [0.24, 0.22, 0.06], 0.13); [-1, 1].forEach(function (s) { k.cone(g, c, [0.24 + s * 0.07, 0.35, 0.05], 0.05, 0.1, { seg: 6 }); }); k.ball(g, '#fff3d2', [0.27, 0.18, 0.16], [0.06, 0.045, 0.04], { seg: 6 }); k.tube(g, c, [[-0.24, 0.12, 0], [-0.38, 0.1, 0.12], [-0.3, 0.08, 0.26]], 0.04, { seg: 6 }); merge(k, g); C.L.push(function (t) { g.scaling.y = 1 + 0.06 * sin(t * 1.6); }); return g; }
  function lantern(C, x, h, z, p, c) { var k = C.k, g = k.group(p, [x, h, z]); k.cyl(g, '#8a5a34', [0, -0.12, 0], 0.012, 0.012, 0.3, { seg: 4 }); k.ball(g, c, [0, -0.42, 0], [0.22, 0.25, 0.22], { seg: 9, mat: { glow: 0.6, flat: true } }); k.cyl(g, YEL, [0, -0.2, 0], 0.1, 0.08, 0.07, { seg: 8 }); k.cyl(g, YEL, [0, -0.65, 0], 0.07, 0.1, 0.07, { seg: 8 }); merge(k, g); var ph = x * 2 + z; C.L.push(function (t) { g.rotation.z = 0.1 * sin(t * 1.5 + ph); }); }

  function pot(k, p, x, y, z, c, fl, s) { k.lathe(p, c, [[0.001, 0], [0.18 * s, 0], [0.27 * s, 0.34 * s], [0.31 * s, 0.38 * s], [0.25 * s, 0.4 * s]]).position.set(x, y, z); k.blob(p, '#5fa24e', [x, y + 0.62 * s, z], 0.36 * s, { sub: 4, seed: 3, lump: 0.25 }); for (var i = 0; i < 7; i++) k.ball(p, fl, [x + 0.33 * s * cos(i * 2.4), y + (0.55 + 0.07 * i) * s, z + 0.33 * s * sin(i * 2.4)], 0.09 * s, { seg: 6 }); }
  // dây cờ đuôi nheo cho bến đến, dây đèn cho các bến khác — nối giữa hai điểm
  function bunting(C, a, b) { var k = C.k, cs = [RED, YEL, GREEN, CREAM, '#2f86c9'], P = [], i, n = Math.max(6, Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.62)); for (i = 0; i <= n; i++) { var u = i / n; P.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 0.55 * sin(PI * u), a[2] + (b[2] - a[2]) * u]); } k.tube(C.S, CREAM, P, 0.022, { smooth: false, seg: 5 }); for (i = 0; i < n; i++) { var p = P[i], q = P[i + 1], m = P[i].map(function (v, j) { return (v + q[j]) / 2; }); if (C.K === 'finish') k.ribbon(C.S, cs[i % 5], [[[p[0] * 0.9 + q[0] * 0.1, p[1], p[2] * 0.9 + q[2] * 0.1], [p[0] * 0.1 + q[0] * 0.9, q[1], p[2] * 0.1 + q[2] * 0.9]], [[m[0] - 0.01, m[1] - 0.42, m[2]], [m[0] + 0.01, m[1] - 0.42, m[2]]]], { mat: { double: true, glow: 0.25, flat: true } }); else k.ball(C.S, i % 2 ? '#ffe08a' : '#ffb14a', [m[0], m[1] - 0.08, m[2]], 0.085, { seg: 7, mat: { glow: 0.75, flat: true } }); } }
  function steps(C, ds, out, h) { var k = C.k, g = C.F(ds, out, 0), n = Math.max(1, Math.round((h - DK) / 0.2)); for (var i = 0; i < n; i++) k.box(g, i % 2 ? '#c9a87a' : '#b9946a', [0, DK + (h - DK) * (i + 0.5) / n - 0.1, -i * 0.3], [1.5, 0.3, 0.42], { round: 0.05 }); }

  var CAM = [-0.62, 1.12, 27, 15, -5.5];
  NTS.registerObstacle('rest', { boatBack: -11, boatY: 4.4, variants: [{
      name: 'Quán nước võng', note: 'Chòi lá mái rộng, hai cái võng đong đưa, tủ dừa trái và ghế nhựa màu. Hai cờ xanh và hàng phao vàng báo khúc nước lặng, tấp vô nghỉ.', cam: CAM,
      build: function (k, o) {
        var C = ctx(k, o), S = C.S, L = C.L, i; deck(C, { colors: [WOOD, '#c48c52', WOOD2], post: POST }); bollards(C, POST);
        sign(C, { post: BAMB, frame: '#a97333', extra: function (g, w, hh, H) { [-1, 1].forEach(function (s) { k.ribbon(g, s > 0 ? '#a87a3b' : '#bd9049', [[[-w / 2 - 0.35, H + 0.95, 0.05], [w / 2 + 0.35, H + 0.95, 0.05]], [[-w / 2 - 0.4, H + 0.55, s * 0.55], [w / 2 + 0.4, H + 0.55, s * 0.55]]], { mat: { double: true, flat: true } }); }); k.tube(g, '#a97333', [[-w / 2 - 0.4, H + 0.97, 0.05], [w / 2 + 0.4, H + 0.97, 0.05]], 0.1, { smooth: false }); } });
        var g = C.place(14, 5.3, 8.6, 4.4, 0.42), h = g._h; steps(C, 14, 2.95, h); k.box(g, '#c99457', [0, -0.18, 0], [8.8, 0.3, 4.6], { round: 0.06 }); for (i = 0; i < 6; i++) [-2, 2].forEach(function (z) { k.cyl(g, POST, [-4 + i * 1.6, -0.8, z], 0.13, 0.12, 1.5, { seg: 7 }); });
        [-4, 0, 4].forEach(function (x) { [-1.95, 1.95].forEach(function (z) { k.tube(g, '#94673a', [[x, -0.2, z], [x + 0.04, 1.3, z], [x, 3.1, z]], 0.13, { seg: 8 }); }); }); k.box(g, '#e2b26a', [0, 1.1, -2.05], [8, 2.2, 0.1], { round: 0.03 }); for (i = 0; i < 18; i++) k.box(g, '#cd9850', [-3.9 + i * 0.46, 1.1, -1.98], [0.07, 2.2, 0.05], { round: 0 });
        roof(k, g, { w: 9.8, d: 5.9, y: 2.75, h: 2.0, type: 'la', c: ['#a67e44', '#916a37', '#b38b4d', '#85602e'] });
        // võng
        [[-2, ['#e2574a', '#fff3d2']], [2, ['#2f9c94', '#ffd45c']]].forEach(function (q, n) { var v = k.group(g, [q[0], 2.05, 1.95]), N = 14; for (var s = 0; s < 6; s++) { var a = [], b = []; for (i = 0; i <= N; i++) { var u = i / N, x = -1.75 + 3.5 * u, w = 0.42 * Math.pow(sin(PI * u), 0.6), y = -1.25 * sin(PI * u), f = function (j) { var e = -1 + 2 * j / 6; return [x, y + 0.22 * e * e * sin(PI * u), w * e]; }; a.push(f(s)); b.push(f(s + 1)); } k.ribbon(v, q[1][s % 2], [a, b], { mat: { double: true, flat: true } }); } [-1, 1].forEach(function (e) { k.tube(v, '#efd9a0', [[e * 1.6, -0.14, 0], [e * 1.95, 0.3, 0]], 0.035, { smooth: false, seg: 6 }); }); merge(k, v); L.push(function (t) { v.rotation.x = 0.22 * sin(t * 1.25 + n * 1.7); }); });
        // quầy nước + dừa
        var q = k.group(g, [2.9, 0, -1.15]); k.box(q, TEAL, [0, 0.45, 0], [1.9, 0.9, 0.7], { round: 0.06 }); k.box(q, '#e9c98a', [0, 0.95, 0], [2.1, 0.12, 0.85], { round: 0.04 }); for (i = 0; i < 7; i++) { var x = -0.7 + (i % 4) * 0.34 + (i > 3 ? 0.17 : 0), y = 1.17 + (i > 3 ? 0.27 : 0); k.ball(q, i % 2 ? '#74b04a' : '#8cc257', [x, y, 0], [0.18, 0.19, 0.18], { seg: 8 }); } [['#e2574a', 0.62], ['#f2a93b', 0.8], ['#7fc4c0', 0.97]].forEach(function (b) { k.cyl(q, b[0], [b[1], 1.18, 0.12], 0.07, 0.07, 0.34, { seg: 8 }); k.cyl(q, CREAM, [b[1], 1.4, 0.12], 0.03, 0.03, 0.12, { seg: 6 }); });
        board(k, g, [0, 3.75, 2.2], [3.6, 0.74], 'NƯỚC DỪA · VÕNG', '#fff0c4', '#b8431f'); [[-3.4, '#e2574a'], [3.4, '#ffb52e']].forEach(function (z) { lantern(C, z[0], 2.75, 2.55, g, z[1]); });
        // bàn ghế nhựa và dù trên bến
        [[9.3, 1.5], [19.6, 1.4]].forEach(function (z, n) { var b = C.F(z[0], z[1], DK); k.cyl(b, CREAM, [0, 0.6, 0], 0.62, 0.62, 0.08, { seg: 18 }); k.cyl(b, '#8f8a80', [0, 0.3, 0], 0.08, 0.06, 0.6, { seg: 8 }); ['#e2574a', '#2f86c9', '#ffc72e'].forEach(function (c, i) { stool(k, b, c, 0.95 * cos(i * 2.1 + 0.4), 0, 0.85 * sin(i * 2.1 + 0.4)); }); k.ball(b, '#8cc257', [0.15, 0.8, 0], [0.16, 0.17, 0.16], { seg: 8 }); k.tube(b, '#e2574a', [[0.15, 0.9, 0], [0.24, 1.15, 0]], 0.02, { smooth: false, seg: 5 }); if (n) { k.cyl(b, CREAM, [0, 1.5, 0], 0.045, 0.045, 1.9, { seg: 7 }); for (i = 0; i < 8; i++) { var a0 = i * PI / 4, a1 = a0 + PI / 4; k.ribbon(b, i % 2 ? CREAM : '#ef7f3a', [[[0, 2.75, 0], [0, 2.75, 0.001]], [[0.8 * cos(a0), 2.52, 0.8 * sin(a0)], [0.8 * cos(a1), 2.52, 0.8 * sin(a1)]], [[1.35 * cos(a0), 2.15, 1.35 * sin(a0)], [1.35 * cos(a1), 2.15, 1.35 * sin(a1)]]], { mat: { double: true, flat: true } }); } } });
        cat(C, q, -0.2, 0.9 + 0.1, 0.45, '#ef9a4a').scaling.setAll(1); pot(k, S, o.at(24.8, o.half(24.8) + 2.2)[0], DK, o.at(24.8, o.half(24.8) + 2.2)[2], '#c8623a', '#ec5f8c', 1.3);
        bunting(C, o.at(5.4, o.half(5.4) + 2.7, 3.9), o.at(9.6, o.half(9.6) + 3.2, h + 2.9)); bunting(C, o.at(18.4, o.half(18.4) + 3.2, h + 2.9), o.at(25.6, o.half(25.6) + 2.4, 3.2)); k.cyl(S, BAMB, o.at(25.6, o.half(25.6) + 2.4, 1.6), 0.08, 0.06, 3.4, { seg: 7 }); merge(k, S); return run(L);
      }
    }] });
})();

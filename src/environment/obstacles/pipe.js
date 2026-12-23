/* Vật cản: pipe — Ống chắp vá xóm chợ. Mẫu đã chốt 2026-12-24 (bản thử nghiệm pipe số 5). */
(function () {
  'use strict';
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  // bảng màu nước bẩn: đất nặn vàng nâu, xanh rêu
  var MUD = '#75602b', MUD2 = '#8d7739', MOSS = '#62702c', MUD3 = '#a48d4b', FOAM = '#efe6c4', RED = '#e2452f', BAMB = '#d2a657', DARK = '#33291d';

  function merge(k, node) { // gộp khối tĩnh theo vật liệu để nhẹ khung hình
    for (var top = node; top.parent; top = top.parent); top.computeWorldMatrix(true); top.getDescendants(false).forEach(function (n) { n.computeWorldMatrix && n.computeWorldMatrix(true); });
    var by = {}; node.getChildMeshes(false).forEach(function (m) { if (m.name === 'pic' || !m.getTotalVertices()) return; ['color', 'uv2', 'tangent'].forEach(function (a) { if (m.isVerticesDataPresent(a)) m.removeVerticesData(a); }); var q = m.material; // màu đất nặn thường → nướng vào màu đỉnh, cả công trình còn một lượt vẽ
      if (q.emissiveFresnelParameters && q.backFaceCulling && q.alpha === 1 && q.specularColor.r === 0.1 && q.bumpTexture) { var d = q.diffuseColor, n = m.getTotalVertices(), cl = new Float32Array(n * 4); for (var i = 0; i < n; i++) { cl[i * 4] = d.r * 2; cl[i * 4 + 1] = d.g * 2; cl[i * 4 + 2] = d.b * 2; cl[i * 4 + 3] = 1; } m.setVerticesData('color', cl); if (!k._vcMat) { k._vcMat = k.mat('#ffffff', { bump: 0.551 }); k._vcMat.diffuseColor = new BABYLON.Color3(0.5, 0.5, 0.5); k._vcMat.emissiveColor = new BABYLON.Color3(0.05, 0.05, 0.05); /* nửa sáng × màu đỉnh gấp đôi: shader kẹp sáng ở 1 trước khi nhân màu đỉnh */ } m.material = k._vcMat; }
      (by[m.material.uniqueId] = by[m.material.uniqueId] || []).push(m); });
    Object.keys(by).forEach(function (id) { var mt = by[id][0].material, m = BABYLON.Mesh.MergeMeshes(by[id], true, true); m.material = mt; m.isPickable = false; m.setParent(node); m.receiveShadows = true; });
  }

  function frame(k, o) {
    var sb = o.params.shoreSetback == null ? 0.4 : o.params.shoreSetback, sd = o.side, y0 = sd * (o.half(0) - sb), G = k.group(o.root, o.at(0, y0, 0), [0, sd * PI / 2, 0]);
    return { G: G, U: sd, st: k.group(G), sb: sb, gh: function (x, z) { var p = k.river.at(o.f.s - sd * x, y0 - sd * z); return k.ground(p.x, p.z); } };
  }

  /* Hai vùng: vệt bẩn đặc r 4 m + vòng nét đứt r 6 m có mũi tên trôi sang bờ kia */
  function zones(k, o, F) {
    var rd = o.params.dirtyRadius || 4, rp = o.params.currentRadius || 6, N = 512, C = N / 2, back = function (c, r) { c.beginPath(); c.rect(0, 0, N, C + (F.sb + 0.02) / r * C); c.clip(); };
    var wob = function (c, r, a, n) { c.beginPath(); for (var i = 0; i <= 90; i++) { var t = i / 90 * 2 * PI, q = r * (1 - a + a * sin(t * n) * 0.6 + a * sin(t * (n * 2 + 1) + 1) * 0.4); c[i ? 'lineTo' : 'moveTo'](C + q * cos(t), C + q * sin(t)); } c.closePath(); };
    var dt = k.canvasTex(N, N, function (c) {
      back(c, rd); var R = C - 6; c.globalAlpha = 0.93; wob(c, R, 0.035, 9); c.fillStyle = '#6f6a2c'; c.fill(); wob(c, R * 0.92, 0.05, 7); c.fillStyle = '#80692d'; c.fill(); wob(c, R * 0.66, 0.08, 6); c.fillStyle = '#927a38'; c.fill(); wob(c, R * 0.38, 0.1, 5); c.fillStyle = '#a8904a'; c.fill();
      c.globalAlpha = 0.9; c.lineCap = 'round'; for (var i = 0; i < 16; i++) { var a = PI + PI * (i + 0.5) / 16, r = R * (0.45 + 0.42 * ((i * 7 % 10) / 10)); c.strokeStyle = i % 3 ? '#6f7f35' : '#56662a'; c.lineWidth = 9 + (i % 3) * 4; c.beginPath(); c.arc(C, C, r, a, a + 0.2 + 0.1 * (i % 3)); c.stroke(); }
      c.strokeStyle = FOAM; for (i = 0; i < 15; i++) { a = PI * 0.96 + PI * 1.08 * i / 15; c.lineWidth = i % 2 ? 9 : 13; c.globalAlpha = 0.95; c.beginPath(); c.arc(C, C, R - 7, a, a + 0.12 + 0.05 * (i % 3)); c.stroke(); }
      c.fillStyle = FOAM; for (i = 0; i < 34; i++) { a = PI + PI * ((i * 0.618) % 1); r = R * (0.3 + 0.6 * ((i * 0.37) % 1)); c.globalAlpha = 0.8; c.beginPath(); c.arc(C + r * cos(a), C + r * sin(a), 2.5 + i % 4 * 1.6, 0, 7); c.fill(); }
    }, true);
    var pt = k.canvasTex(N, N, function (c) {
      back(c, rp); c.beginPath(); c.arc(C, C, C - 8, 0, 7); c.fillStyle = '#f2e6a0'; c.globalAlpha = 0.24; c.fill(); c.lineCap = 'round'; c.globalAlpha = 1;
      [['#8a6a22', 15], ['#fff3b8', 9]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; for (var i = 0; i < 17; i++) { var a = PI * 0.97 + PI * 1.06 * i / 17; c.beginPath(); c.arc(C, C, C - 12, a, a + 0.11); c.stroke(); } });
    }, true);
    var ct = k.canvasTex(128, 96, function (c) { c.lineCap = c.lineJoin = 'round'; [['#7a5a1c', 26], ['#fffbe2', 16]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.moveTo(20, 74); c.lineTo(64, 24); c.lineTo(108, 74); c.stroke(); }); }, true);
    var P = k.decal(F.G, pt, [0, 0.085, 0], [2 * rp, 2 * rp], { zOffset: -2 }), D = k.decal(F.G, dt, [0, 0.105, 0], [2 * rd, 2 * rd], { zOffset: -3 }), A = []; P._noCast = D._noCast = true;
    for (var i = 0; i < 6; i++) { var m = k.decal(F.G, ct, [0, 0.125, 0], [1.15, 0.86], { zOffset: -4 }); m._noCast = true; A.push(m); }
    k.tick(function (t) { A.forEach(function (m, i) { var u = (t * 0.27 + i / 6 + (i % 3) * 0.02) % 1, x = (i % 3 - 1) * 1.75, z = 1.9 + u * (rp - 2.3 - Math.abs(x) * 0.28); m.position.x = x * (0.85 + 0.2 * u); m.position.z = z; m.material.alpha = Math.min(1, 5 * u, 5 * (1 - u)); }); var s = 1 + 0.006 * sin(t * 2.2); D.scaling.x = D.scaling.y = s; });
  }

  /* Dòng nước phun: thân ống đất nặn + cục nước chạy theo vòng cung + bọt nơi rơi */
  function jet(k, F, q) { // {h, reach, r, w (bề ngang tấm nước), gust}
    var g = k.group(F.G), h = q.h, L = q.reach, r = q.r, w = q.w || 0, arc = function (u, x, up) { return [x || 0, h * (1 - u * u) + (up || 0), L * u]; }, pts = [], i, s, P = [], E = [], S = [];
    for (i = 0; i <= 8; i++) pts.push(arc(i / 8 * 1.22));
    if (w) { var a = [], b = []; for (i = 0; i <= 10; i++) { var u = i / 10, x = w * (-0.5 + u), bl = 0.07 * cos(i * PI); a.push([0, 1, 2, 3, 4, 5, 6, 7].map(function (j) { return arc(j / 6.2, x * (1 + 0.1 * j / 7), r + bl * j / 7); })); } k.ribbon(g, MUD, a, { mat: { double: true, spec: 0.35 } }); [-0.36, -0.1, 0.17, 0.4].forEach(function (f, n) { k.tube(g, n % 2 ? MUD2 : MOSS, [0, 0.35, 0.7, 1.08].map(function (u) { return arc(u, w * f * (1 + 0.1 * u), r + 0.02); }), function (t) { return 0.045 + 0.04 * t; }, { mat: { spec: 0.35 } }); }); }
    else { k.tube(g, MUD, pts, function (t) { return r * (1 + 0.35 * t); }, { seg: 12, sub: 2, mat: { spec: 0.35 } }); [[-0.5, 0.65, MUD2], [0.55, 0.6, MOSS], [0.05, 0.9, MUD3]].forEach(function (f) { k.tube(g, f[2], [0, 0.3, 0.6, 0.9, 1.15].map(function (u) { return arc(u, f[0] * r * (1 + 0.4 * u), f[1] * r * (1 + 0.3 * u)); }), function (t) { return r * (0.2 + 0.14 * t); }, { seg: 7, sub: 3, mat: { spec: 0.35 } }); }); }
    for (i = 0; i < 9; i++) { var c = k.ball(g, [MUD2, MUD3, MOSS][i % 3], [0, 0, 0], 1, { seg: 6, mat: { spec: 0.4 } }); P.push(c); }
    for (i = 0; i < 9; i++) { s = (0.17 + 0.09 * (i * 7 % 4) / 3) * (1 + r); var an = i * 0.698, R = 0.42 + r * 0.9 + (i % 2) * 0.16; E.push([k.ball(F.G, i % 4 === 3 ? '#cdbb7c' : FOAM, [(R + w * 0.42) * cos(an), 0.06, L + R * 0.75 * sin(an)], [s, s * 0.7, s], { seg: 7 }), i, s]); }
    for (i = 0; i < 7; i++) S.push(k.ball(F.G, i % 2 ? MUD2 : FOAM, [0, 0, 0], 0.08, { seg: 5 }));
    k.foamRing(F.G, [0, 0.14, L], 1.05 + r + w * 0.3, { zOffset: -5 })._noCast = true;
    return function (t) {
      var gu = q.gust ? 1 + 0.16 * Math.max(0, sin(t * 2.6)) * q.gust : 1 + 0.03 * sin(t * 9); g.scaling.z = gu; g.scaling.x = 1 + (gu - 1) * 0.6;
      P.forEach(function (m, i) { var u = (t * 0.95 + i / 9) % 1, x = w ? w * (((i * 0.381) % 1) - 0.5) : r * 0.75 * sin(i * 2.4), p = arc(u, x, w ? r : r * (0.15 + 0.75 * Math.abs(cos(i * 1.7)))), s = (w ? 0.13 : r * 0.42) * (0.8 + 0.5 * u); m.position.set(p[0], p[1], p[2]); m.scaling.set(s, s, s * 1.5); });
      E.forEach(function (e) { var s = e[2] * (1 + 0.22 * sin(t * 4 + e[1] * 1.9)); e[0].scaling.set(s, s * 0.7, s); e[0].position.y = 0.06 + 0.04 * sin(t * 3 + e[1]); });
      S.forEach(function (m, i) { var u = (t * 1.25 + i * 0.29) % 1, a = i * 0.9 + 0.3, R = 0.3 + (0.9 + 0.12 * (i % 3)) * u; m.position.set((R + w * 0.35) * cos(a), 0.1 + 3.2 * u * (1 - u) * (0.7 + 0.12 * (i % 3)), L + R * sin(a) * 0.8); var s = 0.085 * (1 - 0.5 * u) * (1 + r); m.scaling.set(s, s, s); });
    };
  }

  /* Mùi bốc: ba vệt xanh lượn + ruồi bay vòng + bong bóng phồng rồi xẹp trong vùng bẩn */
  function stink(k, F, x, h, z, sc) {
    var W = [], B = [], L = [], i; sc = sc || 1;
    for (i = 0; i < 3; i++) { var g = k.group(F.G, [x + (i - 1) * 0.5 * sc, h, z + (i % 2) * 0.25]), p = []; for (var j = 0; j <= 6; j++) p.push([0.17 * sin(j * 1.55 + i), j * 0.2, 0]); var m = k.tube(g, i === 1 ? '#8fb53a' : '#aac24c', p, function (t) { return 0.03 + 0.1 * sin(PI * Math.min(1, t * 0.95 + 0.04)); }, { seg: 7, sub: 3, mat: { alpha: 0.8, glow: 0.3, flat: true } }); m._noCast = true; W.push(g); }
    for (i = 0; i < 6; i++) { m = k.ball(F.G, i % 2 ? '#a08a45' : '#838a3a', [(i - 2.5) * 0.95 + 0.3 * sin(i * 3), 0.08, 1.5 + (i * 1.37) % 1.9], 0.2, { seg: 8, mat: { spec: 0.6, power: 60 } }); m._noCast = true; B.push(m); }
    for (i = 0; i < 3; i++) L.push(k.ball(F.G, DARK, [0, 0, 0], [0.05, 0.04, 0.06], { seg: 5 }));
    return function (t) {
      W.forEach(function (g, i) { var u = (t * 0.32 + i * 0.37) % 1, s = sc * sin(PI * u); g.position.y = h + u * 0.9; g.scaling.set(s, sc * (0.6 + 0.5 * u), s); g.rotation.y = 0.5 * sin(t * 0.9 + i); });
      B.forEach(function (m, i) { var u = (t * 0.42 + i * 0.173) % 1, s = u < 0.9 ? 0.05 + 0.21 * Math.sqrt(u) : 0.26 * (1 - u) * 5; m.scaling.set(s * 1.1, s * 0.85, s * 1.1); });
      L.forEach(function (m, i) { var a = t * (2.6 + i * 0.7) + i * 2; m.position.set(x + 0.8 * cos(a), h + 0.7 + 0.3 * sin(t * 4 + i * 2), z + 0.5 * sin(a * 1.3)); });
    };
  }
  /* Cá nín thở: kẹp quần áo trên mũi, nhảy khỏi vùng bẩn */

  /* Cọc tre + cờ đỏ báo hiệu, dựng ở phía thượng lưu để thấy sớm */
  function flag(k, F, x, z, H) {
    var y = F.gh(x, z); k.tube(F.st, BAMB, [[x, y - 0.6, z], [x + 0.03, y + H * 0.5, z], [x, y + H, z]], 0.055, { seg: 7 }); [0.3, 0.55, 0.8].forEach(function (u) { k.torus(F.st, '#a97c38', [x + 0.02, y + H * u, z], 0.058, 0.018, { seg: 9 }); });
    var g = k.group(F.G, [x, y + H - 0.42, z]), a = [], b = []; for (var i = 0; i <= 8; i++) { var u = i / 8, d = 0.1 * sin(u * 6) * u; a.push([d, 0.4 - 0.12 * u, u * 1.25]); b.push([d, -0.4 + 0.16 * u, u * 1.25]); } k.ribbon(g, RED, [a, b], { mat: { double: true, glow: 0.28, flat: true } });
    return function (t) { g.rotation.y = 0.35 * sin(t * 1.7) + 0.12 * sin(t * 5.3); g.scaling.z = 1 + 0.05 * sin(t * 6); };
  }

  // bảng hướng về phía xuồng tới: mặt bảng nhìn chếch ra sông + ngược dòng

  function run(L) { return function (t, dt) { for (var i = 0; i < L.length; i++) L[i](t, dt); }; }
  // ống nằm ngang trục z, rỗng thấy được lòng tối

  NTS.registerObstacle('pipe', { boatBack: 9, boatY: -2.4, variants: [{
      name: 'Ống chắp vá xóm chợ', note: 'Chòi tôn xóm chợ xả nước rửa cá qua dãy tre, ống nhựa, thùng thiếc buộc giẻ màu, chỗ nào cũng rò. Miệng ống là cái ấm nhôm khổng lồ, ngó là biết nước dơ.', cam: [-0.62, 1.1, 16.5, 0.8, -5],
      build: function (k, o) {
        var F = frame(k, o), S = F.st, U = F.U, i; zones(k, o, F); var b = Math.max(1.15, F.gh(0, -5) + 0.35), z = -5.1, X = -U * 0.9;
        // chòi tôn trên cọc
        [-1.5, 1.5].forEach(function (x) { [-1.2, 1.2].forEach(function (d) { k.cyl(S, '#7d5230', [X + x, b - 0.7, z + d], 0.11, 0.1, 2, { seg: 7 }); }); }); k.box(S, '#b98149', [X, b, z + 0.2], [3.7, 0.16, 3.5], { round: 0.05 }); k.box(S, '#5fa7a0', [X, b + 1.15, z - 0.1], [3, 2.2, 2.4], { round: 0.05 });
        [['#e8a24a', -0.95, 1.5, 0.95, 1.3], ['#d9674a', 0.05, 0.75, 0.9, 1.1], ['#cfe0cf', 0.95, 1.55, 0.85, 1.1], ['#8fc3b2', -0.8, 0.45, 1.1, 0.7]].forEach(function (q, n) { k.box(S, q[0], [X + q[1], b + q[2], z + 1.13 + n * 0.012], [q[3], q[4], 0.05], { rot: [0, 0, 0.05 * (n - 1.5)], round: 0.02 }); for (i = 0; i < 4; i++) k.box(S, q[0], [X + q[1] - q[3] * 0.36 + i * q[3] * 0.24, b + q[2], z + 1.17 + n * 0.012], [0.07, q[4] * 0.94, 0.05], { rot: [0, 0, 0.05 * (n - 1.5)], round: 0.02 }); });
        k.box(S, '#c8553a', [X, b + 2.5, z + 0.15], [3.8, 0.12, 3.5], { rot: [0.2, 0, 0.03], round: 0.04 }); for (i = 0; i < 9; i++) k.box(S, i % 4 === 2 ? '#e9c98a' : '#dd7450', [X - 1.7 + i * 0.425, b + 2.59 + (i - 4) * 0.012, z + 0.15], [0.16, 0.09, 3.5], { rot: [0.2, 0, 0.03], round: 0.03 }); k.torus(S, '#3a3431', [X + 0.7, b + 2.78, z + 0.1], 0.4, 0.14, { rot: [0.2, 0, 0] });
        // dãy ống: tre → nhựa trắng → thùng thiếc → tre → ấm
        var J = [[X, b + 1.0, z + 1.2], [X - U * 0.7, b + 0.75, -3.0], [U * 0.75, 1.55, -2.15], [U * 0.35, 1.35, -1.2], [0, 1.2, -0.75]], C = ['#d2a657', '#eef0ea', '#d2a657', '#4f9fd0'];
        for (i = 0; i < 4; i++) k.tube(S, C[i], [J[i], J[i + 1]], 0.2 - i * 0.008, { smooth: false, seg: 12 }); [0.25, 0.5, 0.75].forEach(function (u) { [0, 2].forEach(function (n) { var p = J[n].map(function (v, a) { return v + (J[n + 1][a] - v) * u; }), m = k.ball(S, '#a97c38', p, [0.225, 0.225, 0.05], { seg: 10 }); m.rotation.y = Math.atan2(J[n + 1][0] - J[n][0], J[n + 1][2] - J[n][2]); }); });
        ['#e2452f', '#f3c43c', '#ec7fa0'].forEach(function (c, n) { var p = J[n + 1]; k.ball(S, c, p, [0.3, 0.28, 0.3], { seg: 10 }); k.torus(S, c, p, 0.27, 0.07, { rot: [0.4, 0, 0.3], seg: 14 }); [-1, 1].forEach(function (s) { k.tube(S, c, [p, [p[0] + s * 0.22, p[1] - 0.38, p[2] + 0.16], [p[0] + s * 0.3, p[1] - 0.6, p[2] + 0.1]], function (t) { return 0.08 - 0.035 * t; }, { seg: 6 }); }); });
        [[J[1], 0.35], [J[2], 0.3], [J[3], 0.26]].forEach(function (q) { [-1, 1].forEach(function (s) { k.tube(S, BAMB, [[q[0][0] + s * q[1] * 1.5, -0.35, q[0][2]], [q[0][0] - s * 0.16, q[0][1] + 0.35, q[0][2]]], 0.055, { smooth: false, seg: 6 }); }); });
        // ấm nhôm khổng lồ: vòi chính là miệng ống
        var K = k.group(F.G, [0, 1.12, -0.95]); k.lathe(K, '#c9d0d2', [[0.001, -0.52], [0.5, -0.52], [0.66, -0.36], [0.7, -0.1], [0.6, 0.2], [0.34, 0.4], [0.001, 0.42]], { mat: { spec: 0.5, power: 40 }, seg: 22 }); k.lathe(K, '#aab3b6', [[0.36, 0.38], [0.34, 0.46], [0.12, 0.54], [0.001, 0.55]]); k.ball(K, '#2f2a26', [0, 0.62, 0], 0.1, { seg: 8 }); k.torus(K, '#aab3b6', [0, -0.22, 0], 0.69, 0.035); k.tube(K, '#8a5a34', [[-0.42, 0.28, 0], [-0.4, 0.8, 0], [0, 1.02, 0], [0.4, 0.8, 0], [0.42, 0.28, 0]], 0.055, { seg: 8 }); k.tube(K, '#c9d0d2', [[0, -0.2, 0.45], [0, -0.14, 0.68], [0, 0, 0.84], [0, 0.03, 0.96]], function (t) { return 0.3 - 0.06 * t; }, { seg: 14, mat: { spec: 0.5, power: 40 } }); k.torus(K, '#aab3b6', [0, 0.03, 0.96], 0.24, 0.05, { rot: [PI / 2, 0, 0] }); [-1, 1].forEach(function (s) { k.tube(S, BAMB, [[s * 0.95, -0.4, -1.15], [s * 0.3, 0.7, -0.9]], 0.075, { smooth: false, seg: 7 }); }); k.box(S, '#a8703c', [0, 0.55, -0.95], [1.5, 0.12, 0.8], { round: 0.04 }); merge(k, K);
        // chỗ rò + xô hứng + dây phơi
        var R = []; [[J[1], 0], [J[2], 1], [J[3], 2]].forEach(function (q) { for (i = 0; i < 3; i++) R.push([k.ball(F.G, i % 2 ? MUD3 : MUD2, [0, 0, 0], 0.07, { seg: 5 }), q[0], i, q[1]]); });
        [[J[1][0] - U * 0.1, -3.0, '#e2452f'], [J[2][0] + U * 0.55, -2.15, '#3f8fc4']].forEach(function (q) { var y = F.gh(q[0], q[1]); k.lathe(S, q[2], [[0.001, 0.05], [0.25, 0.05], [0.34, 0.5], [0.3, 0.5], [0.24, 0.12]]).position.set(q[0], y - 0.03, q[1]); k.cyl(S, MUD2, [q[0], y + 0.4, q[1]], 0.29, 0.29, 0.03); });
        k.tube(S, '#f6efe0', [[X - 1.5, b + 2.05, z + 1.6], [X, b + 1.9, z + 1.7], [X + 1.5, b + 2.05, z + 1.6]], 0.025, { seg: 5 }); var cl = []; [['#f3c43c', -1], ['#ec7fa0', -0.35], ['#f6efe0', 0.35], ['#e2452f', 1]].forEach(function (q, n) { var g = k.group(F.G, [X + q[1], b + 1.92, z + 1.69]); k.box(g, q[0], [0, -0.26, 0], [0.42, 0.5, 0.05], { round: 0.02 }); if (n % 2 === 0) [-1, 1].forEach(function (s) { k.box(g, q[0], [s * 0.25, -0.13, 0], [0.18, 0.2, 0.05], { rot: [0, 0, s * 0.5], round: 0.02 }); }); merge(k, g); cl.push(g); });
        var L = [jet(k, F, { h: 1.0, reach: 1.75, r: 0.2 }), stink(k, F, 0, 0.8, 1.6, 1.1), flag(k, F, -U * 2.9, -0.8, 4.4)]; merge(k, S);
        L.push(function (t) { K.rotation.z = 0.035 * sin(t * 7); cl.forEach(function (g, i) { g.rotation.x = 0.18 * sin(t * 2 + i * 0.8); }); R.forEach(function (q) { var u = (t * 1.1 + q[2] / 3 + q[3] * 0.13) % 1, p = q[1], sd = q[3] === 1 ? U : -U; q[0].position.set(p[0] + sd * (0.2 + 0.5 * u) * (q[3] === 0 ? 0.25 : 1), p[1] + 0.25 * u - 1.45 * u * u, p[2] + 0.12); }); }); return run(L);
      }
    }] });
})();

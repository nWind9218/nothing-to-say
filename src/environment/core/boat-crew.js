/* Xuồng 5,5 × 1,1 m và bộ ba nhân vật — dựng lại bằng khối theo ảnh đất nặn (lineup, view-151, Chuyen-xuong-360). */
(function (G) {
  'use strict';
  var B = G.BABYLON, P = G.NTS.Kit.prototype, C = { skin: '#f0a06a', skinP1: '#f2a673', ear: '#e98a5c', hair: '#2b1d1b', nose: '#e8845c', rust: '#e0603c', cream: '#f3ead2', shorts: '#6b4232', yel: '#f2b23a', teal: '#1f8a7f', tealD: '#17706a', wood: '#d98f45', woodD: '#b86f35', navy: '#12384a', gun: '#f3bd3c', orange: '#e2572f', black: '#22242a', strap: '#5a2f26' };
  G.NTS.crewColors = C;

  P.boat = function () {
    var k = this, root = this.group(null), hull = this.group(root), N = 26, i;
    var hw = function (t) { var f = t > 0 ? 1 - Math.pow(t, 3.0) * 0.9 : 1 - Math.pow(-t, 3.4) * 0.5; return 0.56 * f; }, sheer = function (t) { return 0.36 + 0.24 * Math.pow(Math.abs(t), 2.6) + (t > 0 ? 0.08 * Math.pow(t, 6) : 0); };
    var row = function (u, side, grow) { var a = []; for (i = 0; i <= N; i++) { var t = -1 + 2 * i / N, h = sheer(t), y = -0.2 + (h + 0.2) * u, w = hw(t) * (0.6 + 0.4 * Math.pow(u, 0.55)) + (grow || 0); a.push([side * w, y, t * 2.75 + (t > 0 ? (u - 1) * 0.22 * t * t * t : 0)]); } return a; };
    [1, -1].forEach(function (sd) {
      var band = function (a, b, c, g) { k.ribbon(hull, c, [row(a, sd, g), row((a + b) / 2, sd, g), row(b, sd, g)]); };
      band(0, 0.42, C.navy); band(0.42, 0.7, C.teal); band(0.7, 0.75, C.cream, 0.004); band(0.75, 0.88, C.orange); band(0.88, 1, C.cream, 0.004);
      var inn = row(1, sd, -0.05), low = row(0.35, sd, -0.03); k.ribbon(hull, C.navy, [inn, low]);
      k.tube(hull, C.gun, row(1, sd, -0.015), 0.042, { smooth: false, seg: 8 });
      for (i = 0; i < 9; i++) { var t = -0.8 + i * 0.2; k.box(hull, C.woodD, [sd * (hw(t) - 0.075), sheer(t) * 0.76, t * 2.75], [0.03, sheer(t) * 0.42, 0.06], { round: 0 }); }
      // mắt xuồng
      k.ball(hull, '#fbf5e4', [sd * (hw(0.84) * 0.93), 0.36, 2.26], [0.02, 0.075, 0.12], { rot: [0, sd * 0.34, 0] }); k.ball(hull, C.black, [sd * (hw(0.84) * 0.93 + 0.014), 0.36, 2.28], [0.018, 0.045, 0.05], { rot: [0, sd * 0.34, 0] });
      k.box(hull, C.cream, [sd * (hw(-0.72) + 0.005), 0.31, -1.98], [0.05, 0.26, 0.1]); k.box(hull, C.cream, [sd * (hw(0.66) + 0.005), 0.31, 1.82], [0.05, 0.24, 0.1]);
    });
    k.ribbon(hull, C.wood, [row(0.36, 1, -0.05).slice(3, -5), row(0.36, -1, -0.05).slice(3, -5)]); k.tube(hull, C.navy, [[0, -0.2, 2.5], [0, 0.2, 2.66], [0, 0.66, 2.76]], 0.06); k.tube(hull, C.gun, [[-0.05, 0.67, 2.74], [0.05, 0.67, 2.74]], 0.05, { smooth: false });
    for (i = -2; i <= 2; i++) k.box(hull, i % 2 ? '#e3a055' : C.wood, [i * 0.15, 0.1, 0.0], [0.138, 0.03, 3.3], { round: 0.01 });
    var deck = function (z0, z1) { var a = [], b = []; for (var j = 0; j <= 6; j++) { var t = z0 + (z1 - z0) * j / 6; a.push([hw(t) - 0.03, sheer(t) - 0.03, t * 2.75]); b.push([-hw(t) + 0.03, sheer(t) - 0.03, t * 2.75]); } k.ribbon(hull, C.wood, [a, b]); };
    deck(0.72, 1); deck(-1, -0.74); k.box(hull, C.woodD, [0, 0.27, -2.74], [0.6, 0.68, 0.07], { round: 0.02 });
    [[1.5, 0.9], [0.18, 1.02], [-1.12, 1.0], [-1.75, 0.92]].forEach(function (q) { k.box(hull, '#e09a4c', [0, 0.32, q[0]], [q[1], 0.05, 0.3], { round: 0.02 }); });
    k.box(hull, C.navy, [0, 0.37, 0.18], [0.5, 0.06, 0.28]); k.box(hull, C.tealD, [0, 0.38, -1.12], [0.62, 0.09, 0.34]);
    k.cyl(hull, C.cream, [0, 0.72, 2.6], 0.035, 0.035, 0.1); k.ball(hull, C.orange, [0, 0.8, 2.6], 0.045);
    // máy đuôi tôm
    var eng = root.engine = this.group(root, [0, 0.42, -2.12]);
    k.box(eng, C.orange, [0, 0.17, 0], [0.46, 0.26, 0.46], { round: 0.06 }); k.box(eng, C.cream, [0, 0.32, 0], [0.5, 0.09, 0.5], { round: 0.04 }); k.box(eng, C.teal, [0, 0.43, 0], [0.48, 0.17, 0.48], { round: 0.07 });
    for (i = -2; i <= 2; i++) [1, -1].forEach(function (sd) { k.box(eng, C.black, [sd * 0.232, 0.17, i * 0.07], [0.015, 0.13, 0.03], { round: 0 }); });
    k.tube(eng, C.navy, [[0, 0.2, 0.2], [-0.08, 0.3, 0.55], [-0.2, 0.36, 0.95]], 0.028); k.tube(eng, C.black, [[-0.2, 0.36, 0.95], [-0.24, 0.38, 1.1]], 0.04, { smooth: false }); k.box(eng, '#e23b2e', [-0.23, 0.42, 1.0], [0.05, 0.03, 0.08]);
    k.cyl(eng, C.navy, [0, 0.12, -0.36], 0.1, 0.12, 0.34); k.tube(eng, C.navy, [[0, 0.05, -0.4], [0, -0.22, -0.72], [0, -0.52, -1.16]], 0.05, { smooth: false }); [0.3, 0.62].forEach(function (u) { k.torus(eng, C.gun, [0, 0.05 - 0.57 * u, -0.4 - 0.76 * u], 0.05, 0.02, { rot: [-0.9, 0, 0], seg: 12 }); });
    var pr = this.group(eng, [0, -0.53, -1.18], [0.65, 0, 0]); for (i = 0; i < 3; i++) { var bl = this.group(pr, [0, 0, 0], [0, 0, i * 2.094]); k.ball(bl, C.gun, [0, 0.07, 0], [0.035, 0.08, 0.015]); }
    root.prop = pr; return root;
  };

  function hand(k, p, pos, c) { k.ball(p, c, pos, [0.062, 0.055, 0.07]); }
  function arm(k, p, sh, el, ha, r, sleeve, skin, frac) { // tay áo ngắn + cẳng tay
    var m = [sh[0] + (el[0] - sh[0]) * frac, sh[1] + (el[1] - sh[1]) * frac, sh[2] + (el[2] - sh[2]) * frac];
    k.tube(p, skin, [sh, el, ha], function (t) { return r * (1 - 0.25 * t); }, { sub: 6 }); k.tube(p, sleeve, [sh, m], function (t) { return r * (1.35 + 0.12 * t); }, { smooth: false }); k.ball(p, sleeve, sh, r * 1.42); hand(k, p, ha, skin);
  }
  function legs(k, p, o) { [1, -1].forEach(function (s) { var hip = [s * o.w * 0.5, o.y, 0.02], kn = [s * (o.w * 0.62), o.y + 0.06, 0.36], ft = [s * o.w * 0.55, 0.12, 0.46]; k.tube(p, o.shorts, [hip, kn], function (t) { return o.r * (1.25 - 0.1 * t); }, { smooth: false }); k.tube(p, o.skin, [kn, ft], o.r * 0.72, { smooth: false }); k.ball(p, o.shoe, [ft[0], 0.13, 0.53], [0.065, 0.045, 0.12]); }); }
  function face(k, h, o) { // o.r=[rx,ry,rz] ; mặt nhìn về +z
    var r = o.r, z = r[2];
    [1, -1].forEach(function (s) {
      k.ball(h, o.skin, [s * r[0] * 1.02, -0.02, -0.02], [0.055, 0.085, 0.06]); k.ball(h, C.ear, [s * (r[0] * 1.02 + 0.03), -0.02, 0.012], [0.028, 0.05, 0.035]);
      k.ball(h, '#fffaf0', [s * r[0] * 0.36, 0.035, z * 0.9], [0.052, 0.042, 0.03]); k.ball(h, '#2a1712', [s * r[0] * 0.33, 0.033, z * 0.9 + 0.026], [0.02, 0.024, 0.01]);
      k.box(h, C.hair, [s * r[0] * 0.38, 0.105, z * 0.92], [0.1, 0.03, 0.03], { rot: [0, 0, s * (o.brow || -0.12)] }); k.ball(h, '#ee8059', [s * r[0] * 0.62, -0.05, z * 0.76], [0.05, 0.035, 0.02]);
    });
    k.ball(h, C.nose, [0, -0.03, z * 0.98 + 0.02], [0.055, 0.045, 0.05]); k.tube(h, '#5a2620', [[-0.06, -0.125 + (o.sad || 0), z * 0.92], [0, -0.135, z * 0.965], [0.06, -0.125 + (o.sad || 0), z * 0.92]], 0.009);
  }
  function hairLocks(k, h, n, R, y, len, w, from, to) { for (var i = 0; i < n; i++) { var a = from + (to - from) * i / (n - 1), x = Math.sin(a), z = Math.cos(a); k.ball(h, i % 3 ? C.hair : '#3a2824', [x * R[0], y, z * R[1]], [w, len, w * 0.8], { rot: [z * 0.28, a, 0], seg: 6 }); } }

  P.crew = function (boat) {
    var k = this, A = {}, i;
    /* P1 — Điều hướng: to con, áo cam gạch, khăn trắng, tóc úp nồi, mái chèo */
    var p1 = A.p1 = this.group(boat, [0, 0.02, 1.5]); legs(k, p1, { w: 0.3, y: 0.46, r: 0.105, shorts: C.shorts, skin: C.skinP1, shoe: '#3a2620' });
    var b1 = A.b1 = this.group(p1, [0, 0.42, 0]); k.ball(b1, C.shorts, [0, 0.05, 0], [0.31, 0.15, 0.27]); k.ball(b1, C.rust, [0, 0.31, 0], [0.33, 0.33, 0.27]); k.ball(b1, C.skinP1, [0, 0.18, 0.06], [0.27, 0.2, 0.235]);
    k.tube(b1, C.cream, [[-0.15, 0.36, 0.26], [-0.19, 0.55, 0.12], [-0.11, 0.62, -0.1], [0.11, 0.62, -0.1], [0.19, 0.55, 0.12], [0.15, 0.36, 0.26]], 0.048, { sub: 8 });
    var h1 = A.h1 = this.group(b1, [0, 0.84, 0.02]); k.ball(h1, C.skinP1, [0, -0.04, 0], [0.285, 0.225, 0.24], { seg: 14 }); face(k, h1, { r: [0.27, 0.23, 0.235], skin: C.skinP1, brow: 0.05 });
    k.tube(h1, C.hair, [[-0.12, -0.075, 0.235], [0, -0.09, 0.262], [0.12, -0.075, 0.235]], 0.014);
    k.ball(h1, C.hair, [0, 0.11, -0.03], [0.285, 0.2, 0.25], { seg: 14 }); k.ball(h1, C.hair, [0, 0.0, -0.09], [0.272, 0.13, 0.205]); hairLocks(k, h1, 15, [0.255, 0.225], 0.1, 0.105, 0.062, 1.1, 5.2); hairLocks(k, h1, 13, [0.25, 0.215], -0.02, 0.07, 0.055, 1.6, 4.7); hairLocks(k, h1, 7, [0.24, 0.225], 0.15, 0.06, 0.06, -1.1, 1.1);
    var row = A.row = this.group(b1, [0, 0, 0]);
    arm(k, row, [-0.29, 0.5, 0.02], [-0.42, 0.33, 0.16], [-0.34, 0.42, 0.36], 0.078, C.rust, C.skinP1, 0.62); arm(k, row, [0.29, 0.5, 0.02], [0.44, 0.28, 0.12], [0.46, 0.2, 0.34], 0.078, C.rust, C.skinP1, 0.62);
    var pd = A.paddle = this.group(row, [0.06, 0.31, 0.37], [0, 0.1, -0.02]); // mái chèo vắt chéo sang phải
    k.tube(pd, C.woodD, [[-0.52, 0.16, 0], [0.62, -0.2, 0]], 0.026, { smooth: false }); k.ball(pd, C.wood, [-0.54, 0.165, 0], [0.05, 0.04, 0.04]); k.ball(pd, C.wood, [0.92, -0.295, 0], [0.36, 0.028, 0.105], { rot: [0, 0, -0.306] });
    /* Anh Khoa — khách: nón vải kem, kính râm, áo vàng hoa trắng, túi chéo */
    var p3 = A.khoa = this.group(boat, [0, 0.03, 0.18]); legs(k, p3, { w: 0.24, y: 0.45, r: 0.08, shorts: '#8a5630', skin: C.skin, shoe: '#f3c06a' });
    var b3 = A.b3 = this.group(p3, [0, 0.42, 0]); k.ball(b3, C.yel, [0, 0.24, 0], [0.235, 0.27, 0.19], { seg: 14 }); k.ball(b3, '#8a5630', [0, 0.04, 0], [0.22, 0.11, 0.2]);
    var fl = [[0.7, 0.32], [2.3, 0.14], [2.9, 0.36], [3.7, 0.2], [4.4, 0.36], [5.4, 0.18], [0.1, 0.16], [6.0, 0.38], [3.3, 0.06]]; fl.forEach(function (q) { var a = q[0], y = q[1], v = (y - 0.24) / 0.27, rr = Math.sqrt(Math.max(0, 1 - v * v)), n = k.group(b3, [Math.sin(a) * 0.235 * rr, y, Math.cos(a) * 0.19 * rr], [0, a, 0]); for (var j = 0; j < 5; j++) k.ball(n, '#fff8e8', [Math.sin(j * 1.257) * 0.026, Math.cos(j * 1.257) * 0.026, 0], [0.018, 0.018, 0.009], { seg: 5 }); k.ball(n, C.orange, [0, 0, 0.006], 0.01, { seg: 5 }); });
    k.tube(b3, C.strap, [[0.16, 0.47, 0.05], [0.02, 0.36, 0.195], [-0.17, 0.12, 0.165], [-0.22, 0.05, 0.02], [-0.1, 0.18, -0.19], [0.1, 0.4, -0.16], [0.16, 0.47, 0.05]], 0.018, { sub: 7 }); k.box(b3, '#c08a58', [-0.26, 0.06, 0.12], [0.12, 0.14, 0.2]);
    arm(k, b3, [-0.2, 0.41, 0], [-0.33, 0.24, 0.05], [-0.36, 0.06, 0.22], 0.058, C.yel, C.skin, 0.6); arm(k, b3, [0.2, 0.41, 0], [0.34, 0.24, 0.05], [0.42, 0.04, 0.16], 0.058, C.yel, C.skin, 0.6);
    var h3 = A.h3 = this.group(b3, [0, 0.68, 0.01]); k.ball(h3, C.skin, [0, 0, 0], [0.225, 0.205, 0.2], { seg: 14 }); face(k, h3, { r: [0.215, 0.2, 0.2], skin: C.skin, brow: -0.2, sad: -0.015 });
    k.ball(h3, C.hair, [0, 0.04, -0.04], [0.228, 0.15, 0.195]); hairLocks(k, h3, 12, [0.205, 0.18], 0.0, 0.075, 0.045, 1.4, 4.9);
    var hat = this.group(h3, [0, 0.12, -0.01], [-0.08, 0, 0.03]); k.lathe(hat, C.cream, [[0.001, 0.2], [0.1, 0.205], [0.17, 0.185], [0.2, 0.12], [0.215, 0.03], [0.27, 0.0], [0.33, -0.045], [0.335, -0.06], [0.3, -0.045], [0.21, -0.005]], { seg: 24 }); k.torus(hat, '#b9783f', [0, 0.035, 0], 0.212, 0.01); k.torus(hat, '#b9783f', [0, -0.052, 0], 0.333, 0.009);
    [1, -1].forEach(function (s) { k.box(hat, '#3a1f1c', [s * 0.075, 0.115, 0.2], [0.125, 0.085, 0.035], { rot: [-0.3, s * 0.25, 0], round: 0.016 }); k.ball(hat, '#1b1a26', [s * 0.077, 0.118, 0.215], [0.05, 0.03, 0.012], { rot: [-0.3, s * 0.25, 0], mat: { spec: 0.8, power: 60 } }); k.tube(h3, C.cream, [[s * 0.22, 0.1, 0.02], [s * 0.2, -0.08, 0.09], [0, -0.25, 0.12]], 0.007); });
    /* P2 — Điều tốc: gầy, nón kết ngược xanh két, áo khoác xanh */
    var p2 = A.p2 = this.group(boat, [0, 0.04, -1.12]); legs(k, p2, { w: 0.22, y: 0.45, r: 0.062, shorts: '#5f3d31', skin: C.skin, shoe: '#3a2620' });
    var b2 = A.b2 = this.group(p2, [0, 0.42, 0]); k.ball(b2, C.teal, [0, 0.27, 0], [0.195, 0.29, 0.145], { seg: 14 }); k.ball(b2, '#f4ecd8', [0, 0.28, 0.06], [0.09, 0.24, 0.1]); k.ball(b2, '#5f3d31', [0, 0.04, 0], [0.185, 0.1, 0.17]); k.torus(b2, C.tealD, [0, 0.3, 0], 0.17, 0.012, { scale: [1.14, 1, 0.86] });
    k.cyl(b2, C.skin, [0, 0.57, 0], 0.062, 0.062, 0.16); arm(k, b2, [0.17, 0.46, 0], [0.29, 0.27, 0.02], [0.18, 0.1, 0.2], 0.052, C.teal, C.skin, 0.66); arm(k, b2, [-0.17, 0.46, 0], [-0.33, 0.3, -0.02], [-0.25, 0.345, 0.12], 0.052, C.teal, C.skin, 0.66);
    var h2 = A.h2 = this.group(b2, [0, 0.8, 0.01]); k.ball(h2, C.skin, [0, 0.03, 0], [0.165, 0.19, 0.165], { seg: 14 }); k.ball(h2, C.skin, [0, -0.09, 0.02], [0.125, 0.13, 0.13]); face(k, h2, { r: [0.16, 0.2, 0.172], skin: C.skin, brow: -0.05 });
    k.ball(h2, C.hair, [0, 0.05, -0.045], [0.18, 0.15, 0.155]); hairLocks(k, h2, 12, [0.16, 0.14], 0.0, 0.085, 0.036, 1.4, 4.9);
    var cap = this.group(h2, [0, 0.12, -0.02], [-0.12, 0, -0.05]); k.lathe(cap, C.teal, [[0.001, 0.17], [0.07, 0.16], [0.14, 0.115], [0.185, 0.03], [0.192, -0.025], [0.18, -0.03]], { seg: 20 }); k.ball(cap, C.tealD, [0, 0.172, 0], [0.022, 0.014, 0.022]); k.torus(cap, '#c69a4a', [0, -0.014, 0], 0.19, 0.006);
    k.ball(cap, C.teal, [0, -0.03, -0.2], [0.165, 0.018, 0.17], { rot: [-0.12, 0, 0] });
    for (i = 0; i < 6; i++) k.tube(cap, C.tealD, [0.02, 0.35, 0.7, 1].map(function (t) { var a = i * 1.047; return [Math.sin(a) * 0.19 * Math.sin(t * 1.5), 0.17 * Math.cos(t * 1.4) + 0.003, Math.cos(a) * 0.19 * Math.sin(t * 1.5)]; }), 0.005);
    return A;
  };

  P.crewAnim = function (boat, A) {
    this.tick(function (t) {
      var q = t * 1.9, st = Math.sin(q); A.row.rotation.y = 0.32 * st; A.row.rotation.z = -0.16 + 0.12 * Math.cos(q); A.b1.rotation.x = 0.07 * Math.cos(q) + 0.03; A.h1.rotation.y = 0.14 * Math.sin(t * 0.7); A.h1.rotation.z = 0.04 * st;
      A.b3.rotation.z = 0.07 * Math.sin(t * 1.25 + 1); A.h3.rotation.y = 0.45 * Math.sin(t * 0.42); A.h3.rotation.z = 0.07 * Math.sin(t * 1.25); A.h2.rotation.y = 0.2 * Math.sin(t * 0.55 + 2); A.b2.rotation.z = 0.03 * Math.sin(t * 1.4); boat.prop.rotation.z = t * 22; boat.engine.position.y = 0.42 + 0.004 * Math.sin(t * 60);
    });
  };
})(window);

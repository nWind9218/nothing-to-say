/* Cây cối và vật cảnh miền Tây dùng chung. Gọi k.stock(['dua','duanuoc',...]) rồi k.put(tên, x, h, z, yaw, scale). */
(function (G) {
  'use strict';
  var P = G.NTS.Kit.prototype, U = G.NTS.util;
  // tàu lá cong có răng: dùng cho dừa, dừa nước, chuối
  P.frond = function (p, color, o) { // o:{len, w, rise, droop, teeth, yaw, fold}
    var n = o.teeth ? 11 : 8, L = [], M = [], R = []; for (var i = 0; i <= n * (o.teeth ? 2 : 1); i++) { var t = i / (n * (o.teeth ? 2 : 1)), prof = Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.07)), 0.65), w = o.w * prof * (o.teeth && i % 2 ? 0.42 : 1), z = o.len * (t - 0.12 * t * t), y = o.rise * t * 1.6 - (o.rise * 1.6 + o.droop) * t * t, f = (o.fold == null ? 0.35 : o.fold) * w; L.push([-w, y - f, z]); M.push([0, y, z]); R.push([w, y - f, z]); }
    return this.ribbon(p, color, [L, M, R], { rot: [0, o.yaw || 0, 0], mat: { double: true, flat: true } });
  };
  var S = {
    dua: function (r, k) { // dừa cao, thân cong
      var pts = [[0, -0.3, 0], [0.15, 1.6, 0], [0.55, 3.4, 0.05], [1.15, 5.1, 0.1]]; k.tube(r, '#a77d56', pts, function (t) { return 0.23 - 0.1 * t + 0.09 * Math.pow(1 - t, 8); }, { sub: 5 }); for (var i = 1; i < 9; i++) { var t = i / 9; k.torus(r, '#8d6545', [0.02 + 1.12 * t * t, -0.1 + 5.1 * t, 0.1 * t], 0.225 - 0.1 * t, 0.018, { seg: 10, rot: [0, 0, -0.35 * t] }); }
      var c = k.group(r, [1.15, 5.1, 0.1]), g = ['#4f9a4b', '#66ad4f', '#3f8646']; for (i = 0; i < 11; i++) k.frond(c, g[i % 3], { len: 2.7 - (i % 3) * 0.25, w: 0.42, rise: i % 2 ? 0.75 : 0.25, droop: 1.1 + (i % 3) * 0.35, teeth: true, yaw: i * 0.571 + (i % 2) * 0.2 }); for (i = 0; i < 5; i++) k.ball(c, i % 2 ? '#c98f3c' : '#8fae44', [Math.sin(i * 1.3) * 0.22, -0.16, Math.cos(i * 1.3) * 0.22], [0.15, 0.18, 0.15], { seg: 7 });
    },
    duanuoc: function (r, k) { var g = ['#3f8f58', '#5aa65a', '#2f7a50']; for (var i = 0; i < 9; i++) { var n = k.group(r, [Math.sin(i * 2.4) * 0.25, -0.2, Math.cos(i * 2.4) * 0.25], [0, i * 0.698, 0]); var f = k.frond(n, g[i % 3], { len: 1.35, w: 0.3, rise: 0.1, droop: 0.25, teeth: true }); f.rotation.x = -(0.95 + (i % 3) * 0.17); f.scaling.z = 1.7 + (i % 3) * 0.4; } k.ball(r, '#7a4f2c', [0, 0.05, 0], [0.35, 0.25, 0.35]); },
    chuoi: function (r, k) { k.tube(r, '#a9b86a', [[0, -0.2, 0], [0.04, 1, 0], [0, 2, 0]], function (t) { return 0.2 - 0.07 * t; }); var g = ['#6fbf4d', '#8bcf58', '#58a848']; for (var i = 0; i < 7; i++) { var f = k.frond(r, g[i % 3], { len: 1.9, w: 0.36, rise: 0.75, droop: 0.65, yaw: i * 0.9 }); f.position.y = 1.95; } var b = k.group(r, [0.28, 1.75, 0.1]); for (i = 0; i < 10; i++) k.ball(b, '#e6c94a', [Math.sin(i * 1.6) * 0.1, -0.05 * i, Math.cos(i * 1.6) * 0.1], [0.05, 0.09, 0.05], { seg: 5 }); k.ball(b, '#8c3350', [0, -0.68, 0], [0.09, 0.15, 0.09], { seg: 7 }); },
    bui: function (r, k) { k.blob(r, '#5fa24e', [0, 0.35, 0], [0.8, 0.6, 0.75], { lump: 0.3, seed: 3 }); k.blob(r, '#74b556', [0.55, 0.28, 0.2], [0.5, 0.42, 0.5], { lump: 0.3, seed: 9 }); k.blob(r, '#4c9049', [-0.5, 0.25, 0.25], [0.48, 0.4, 0.45], { lump: 0.3, seed: 5 }); },
    co: function (r, k) { for (var i = 0; i < 6; i++) { var f = k.frond(r, i % 2 ? '#86c25a' : '#6aae50', { len: 0.42, w: 0.04, rise: 0.1, droop: 0.12, yaw: i * 1.05 }); f.rotation.x = -0.9; f.position.y = -0.03; } },
    lau: function (r, k) { for (var i = 0; i < 8; i++) { var a = i * 2.4, x = Math.sin(a) * 0.22, z = Math.cos(a) * 0.22, h = 1.3 + (i % 3) * 0.35; k.tube(r, i % 2 ? '#8fb055' : '#a7bd62', [[x, -0.2, z], [x * 1.4, h * 0.6, z * 1.4], [x * 2.2, h, z * 2.2]], 0.018, { seg: 4, sub: 3 }); if (i % 2 === 0) k.ball(r, '#e9d7a8', [x * 2.4, h + 0.15, z * 2.4], [0.05, 0.22, 0.05], { seg: 5 }); } },
    tre: function (r, k) { for (var i = 0; i < 9; i++) { var a = i * 2.4, q = 0.14 * Math.sqrt(i), x = Math.sin(a) * q, z = Math.cos(a) * q, h = 4 + (i % 4) * 0.6; k.tube(r, i % 2 ? '#9dbb4e' : '#7fa544', [[x, -0.2, z], [x * 2, h * 0.6, z * 2], [x * 4.6, h, z * 4.6]], 0.05, { seg: 6, sub: 3 }); for (var j = 0; j < 4; j++) k.blob(r, j % 2 ? '#7fb550' : '#94c65a', [x * (2 + j * 0.8), h * (0.55 + j * 0.14), z * (2 + j * 0.8)], [0.5, 0.25, 0.5], { lump: 0.4, sub: 3, seed: i + j }); } },
    sung: function (r, k) { for (var i = 0; i < 6; i++) { var a = i * 1.9, q = 0.25 + 0.12 * i; k.cyl(r, i % 2 ? '#3f9a55' : '#58b060', [Math.sin(a) * q, 0.035 + i * 0.003, Math.cos(a) * q], 0.26, 0.27, 0.025, { seg: 12 }); } var f = k.group(r, [0.1, 0.12, 0.05]); for (i = 0; i < 8; i++) k.ball(f, i % 2 ? '#f08aa8' : '#f7aebf', [Math.sin(i * 0.785) * 0.1, 0.03, Math.cos(i * 0.785) * 0.1], [0.045, 0.1, 0.03], { rot: [Math.cos(i * 0.785) * 0.6, i * 0.785, -Math.sin(i * 0.785) * 0.4], seg: 5 }); k.ball(f, '#ffd45a', [0, 0.05, 0], 0.045, { seg: 6 }); },
    cocbo: function (r, k) { k.cyl(r, '#9a6a40', [0, 0.2, 0], 0.075, 0.065, 1.7, { seg: 8 }); k.torus(r, '#c79a60', [0, 0.9, 0], 0.07, 0.02, { seg: 9 }); },
    nhala: function (r, k) { // nhà lá trên cọc; mặt tiền +z ra sông
      var i, j; [-1.6, 0, 1.6].forEach(function (x) { [-1.2, 1.2, 2.3].forEach(function (z) { k.cyl(r, '#8a5a38', [x, 0.05, z], 0.09, 0.08, 2.1, { seg: 7 }); }); }); k.box(r, '#c08a52', [0, 1.05, 0.55], [3.9, 0.14, 4.0]);
      k.box(r, '#e2b26a', [0, 1.95, -0.2], [3.3, 1.75, 2.4], { round: 0.05 }); for (i = 0; i < 9; i++) k.box(r, '#cd9850', [-1.5 + i * 0.375, 1.95, 1.02], [0.05, 1.7, 0.04], { round: 0 }); k.box(r, '#5a3a2c', [0.55, 1.75, 1.04], [0.75, 1.3, 0.06]); k.box(r, '#3b6f73', [-0.8, 2.05, 1.05], [0.8, 0.65, 0.06]);
      [1, -1].forEach(function (s) { for (j = 0; j < 3; j++) { var a = [], b = []; for (i = 0; i <= 16; i++) { var x = -2.15 + 4.3 * i / 16, q = (i % 2) * 0.1; a.push([x, 3.95 - j * 0.42, -0.2 + s * (0.05 + j * 0.62)]); b.push([x, 3.36 - j * 0.42 - q, -0.2 + s * (0.95 + j * 0.62)]); } k.ribbon(r, ['#c79a55', '#b5863f', '#d3a862'][j], [a, b], { mat: { double: true } }); } }); k.tube(r, '#9a6d34', [[-2.2, 3.98, -0.2], [2.2, 3.98, -0.2]], 0.1, { smooth: false });
      [-1.6, 1.6].forEach(function (x) { k.cyl(r, '#8a5a38', [x, 1.9, 2.3], 0.06, 0.06, 1.8, { seg: 7 }); }); k.box(r, '#a8703f', [0, 1.55, 2.45], [3.7, 0.07, 0.07]);
    },
    ghe: function (r, k, c) { // ghe nhỏ neo bờ; +z là mũi
      c = c || ['#8a5a38', '#b57a45', '#d95f3b']; var N = 12, row = function (u, s) { var a = []; for (var i = 0; i <= N; i++) { var t = -1 + 2 * i / N, w = 0.62 * (1 - Math.pow(Math.abs(t), 3) * 0.85) * (0.55 + 0.45 * u), h = 0.4 + 0.42 * Math.pow(Math.abs(t), 2.5); a.push([s * w, -0.15 + (h + 0.15) * u, t * 2.4]); } return a; };
      [1, -1].forEach(function (s) { k.ribbon(r, c[0], [row(0, s), row(0.7, s)]); k.ribbon(r, c[2], [row(0.7, s), row(1, s)]); k.tube(r, c[1], row(1, s), 0.04, { smooth: false, seg: 6 }); }); k.ribbon(r, c[1], [row(0.4, 1), row(0.4, -1)]);
    }
  };
  P.stock = function (names) { var k = this; names.forEach(function (n) { if (!k._protos[n]) k.proto(n, S[n]); }); if (names.indexOf('co') >= 0) k.light('co'); return this; };
  G.NTS.stock = S;
  /** monkeyBridge(s) — cầu khỉ bắc ngang sông, thông thuyền ≥ 3 m */
  P.monkeyBridge = function (s, o) {
    o = o || {}; var k = this, w = this.river.width(s) / 2 + 3, r = this.node(s, 0, 0), a = [], b = [], i, n = 10, H = o.height || 3.4; for (i = 0; i <= n; i++) { var x = -w + 2 * w * i / n, y = 0.9 + (H - 0.9) * Math.pow(Math.sin(Math.PI * i / n), 0.7); a.push([x, y, 0]); b.push([x, y + 0.95, 0.18]); }
    k.tube(r, o.color || '#b98a4e', a, 0.1, { sub: 3 }); k.tube(r, o.rail || '#d2a663', b, 0.045, { sub: 3 }); [1, 2.5, 7.5, 9].forEach(function (i) { var x = -w + 2 * w * i / n, y = 0.9 + (H - 0.9) * Math.pow(Math.sin(Math.PI * i / n), 0.7); k.tube(r, '#94673a', [[x - 0.35, -1.5, -0.3], [x + 0.15, y + 1.1, 0.25]], 0.06, { smooth: false }); k.tube(r, '#94673a', [[x + 0.35, -1.5, -0.3], [x - 0.15, y + 1.1, 0.25]], 0.06, { smooth: false }); }); this.cast(r); return r;
  };
})(window);

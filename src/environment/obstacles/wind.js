/* Vật cản: wind — Vệt gió cuộn. Mẫu đã chốt 2026-12-24 (bản thử nghiệm wind số 1). */
(function (G) {
  'use strict';
  var NTS = G.NTS, fx = NTS.fx, U = NTS.util, smooth = U.smooth, clamp = U.clamp, PI = Math.PI;
  function wind(k, o) { var F = clamp(o.params.forceN || 100, 60, 150), len = Math.max(o.len || 62, 16); return { g: o.params.direction === 'left' ? -1 : 1, f: F / 100, len: len, L: fx.lane(o, -12, len + 12) }; }
  var env = function (p) { return smooth(0, 0.18, p) * (1 - smooth(0.78, 1, p)); };

  // vệt gió cuộn đuôi, bay ngang sông
  function gusts(k, o, w, n, alpha, size) {
    var tx = fx.tex(k, 'gust', 512, 256, function (c) {
      var line = function (pts, w0) { // một đa giác thuôn, không lộ mối nối
        var n = pts.length, A = [], Z = [], i; for (i = 0; i < n; i++) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (1 + w0 * Math.min(1, i / n * 1.6)) / 2, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; A.push([pts[i][0] + nx, pts[i][1] + ny]); Z.unshift([pts[i][0] - nx, pts[i][1] - ny]); }
        var g = c.createLinearGradient(pts[0][0], 0, pts[30][0], 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, '#fff'); c.fillStyle = g; c.beginPath(); A.concat(Z).forEach(function (p) { c.lineTo(p[0], p[1]); }); c.fill(); c.beginPath(); c.arc(pts[n - 1][0], pts[n - 1][1], w0 * 0.62, 0, 7); c.fill();
      };
      var curl = function (x0, x1, y, R, w0, dir) { var p = [], i; for (i = 0; i <= 30; i++) { var u = i / 30; p.push([x0 + (x1 - x0) * u, y + 9 * Math.sin(u * 5)]); } var ex = p[30][0], ey = p[30][1]; for (i = 1; i <= 34; i++) { var a = i / 34 * 4.9, r = R * (1 - 0.62 * i / 34); p.push([ex + Math.sin(a) * r, ey - dir * R + dir * Math.cos(a) * r]); } line(p, w0); };
      curl(14, 400, 150, 50, 20, 1); curl(120, 330, 188, 24, 14, -1); curl(60, 250, 104, 20, 12, 1);
    });
    tx.wrapU = tx.wrapV = 0; var S = [], W = fx.swarm(k, o, fx.quad(k, 'gust', fx.flat(k, 'gust', '#ffffff', tx, 0.95, 0), 2.3, 4.6, true), n, { color: true }); for (var i = 0; i < n; i++) S.push([(i + k.rand()) / n * w.len, fx.fract(i * 0.618), k.rand(), k.rand()]);
    return function (t) {
      for (var i = 0; i < n; i++) { var s = S[i], c = s[1] + t * 0.24 * w.f * (0.8 + 0.4 * s[2]), p = fx.fract(c), hf = w.L(s[0], 0).half + 1.5, q = w.L(s[0] + 2 * p, -w.g * (p * 2 - 1) * hf), z = (size || 1) * (0.75 + 0.5 * s[3]); W.set(i, q.x, 1 + 1.7 * s[2] + 0.2 * Math.sin(p * 7), q.z, q.a + (w.g > 0 ? 0 : PI) - w.g * 0.18, 0.3 * w.g, 0, z * (0.7 + 0.5 * p), z, z); W.tint(i, null, alpha * env(p)); } W.done();
    };
  }
  // vệt nước rởn, sát mặt nước
  function ruffle(k, o, w, alpha) {
    var tx = fx.tex(k, 'ruffle', 256, 256, function (c) { [[40, 40, 60], [150, 74, 80], [70, 122, 90], [200, 150, 56], [30, 196, 70], [140, 222, 84]].forEach(function (a) { [0, -256].forEach(function (dx) { for (var j = 0; j < 3; j++) { c.globalAlpha = 0.85 - j * 0.22; c.lineWidth = 7 - j * 1.5; c.beginPath(); c.moveTo(a[0] + dx + j * 12, a[1] + j * 10); c.quadraticCurveTo(a[0] + dx + a[2] / 2, a[1] + j * 10 - 9, a[0] + dx + a[2] - j * 12, a[1] + j * 10); c.stroke(); } }); }); });
    fx.strip(k, o, fx.flat(k, 'ruffle', '#effff9', tx, 0.9), { from: -3, to: w.len + 3, step: 3, cols: 4, y0: function (h) { return h - 0.6; }, y1: function (h) { return -h + 0.6; }, uv: function (ds, y) { return [(-y * w.g - ds * 0.25) / 6, ds / 6]; }, alpha: function (ds, q) { return alpha * fx.ends(ds, w.len, 3) * (q === 0 || q === 1 ? 0.3 : 1); } });
    return function (t) { tx.uOffset = -fx.fract(t * 0.32); };
  }
  function leaves(k, o, w, n) {
    var src = fx.once(k, 'leaf', function () { var m = fx.mesh(k, null, fx.clay(k, 0.35), [-0.24, 0.05, 0, 0, 0, 0.1, 0.26, 0.07, 0, 0, 0, -0.1, 0, 0.05, 0], [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4], new Array(20).fill(1)); return m; }), C = ['#f2c14a', '#8ec64f', '#e2843f', '#b7d867'], S = [], W = fx.swarm(k, o, src, n, { color: true });
    for (var i = 0; i < n; i++) { S.push([k.rand() * w.len, k.rand(), k.rand(), k.rand() * 6]); W.tint(i, C[i % 4]); }
    return function (t) { var nr = fx.near(k, o, 2.5, 6); for (var i = 0; i < n; i++) { var s = S[i], p = fx.fract(s[1] + t * 0.3 * w.f * (0.7 + 0.6 * s[2])), hf = w.L(s[0], 0).half + 3, q = w.L(s[0] + 4 * p, -w.g * (p * 2 - 1) * hf); var h = 0.45 + 2.6 * s[2] * (1 - 0.35 * p) + 0.35 * Math.sin(t * 3 + s[3]); W.set(i, q.x, h, q.z, q.a + t * 2.2 + s[3], t * 5 + s[3], t * 3.1, 1.55 * nr(q.x, h, q.z) * smooth(0, 0.08, p) * (1 - smooth(0.92, 1, p)) + 0.001); } W.done(); };
  }
  // vải bay: lưới nhỏ cập nhật đỉnh, mọi bản sao dùng chung nhịp. shape(u 0..1 dọc gió, v 0..1) → [x, y]

  NTS.registerObstacle('wind', {
    boatBack: 4, boatY: 2,
    variants: [{ name: 'Vệt gió cuộn', note: 'Vệt gió trắng cuộn đuôi như nét bút lông, bay ngang sông kèm lá khô: đầu cuộn chỉ hướng gió xô xuồng.', cam: [0.32, 1.2, 18, 6.5], build: function (k, o) {
        var w = wind(k, o), a = gusts(k, o, w, Math.round(clamp(w.len * 0.2 * w.f, 7, 24)), 1, 1.3), b = ruffle(k, o, w, 0.7), c = leaves(k, o, w, Math.round(w.len * 0.5)); return function (t) { a(t); b(t); c(t); };
      } }]
  });
})(window);

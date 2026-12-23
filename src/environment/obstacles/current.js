/* Vật cản: current — Phao dây kéo. Mẫu đã chốt 2026-12-24 (bản thử nghiệm current số 3). */
(function (G) {
  'use strict';
  var B = G.BABYLON, NTS = G.NTS;

  // vật trong suốt lơ lửng (hạt mưa, vệt gió, màn mưa) mờ dần khi sát máy quay để không che mặt sông
  var fx = NTS.fx;

  /* ---------- Dòng chảy ---------- */
  // hướng dòng: dx sang phải, dz xuôi dòng (đơn vị). Dòng ngang cộng thêm chút trôi xuôi nên vệt nước xiên.
  function flow(o) {
    var la = o.params.lateral || 0, lo = o.params.longitudinal || 0, x = -la, z = lo < 0 ? lo : lo + 0.62; if (!la && !lo) z = 1; var l = Math.hypot(x, z);
    return { dx: x / l, dz: z / l, side: Math.abs(la) > 0.2 ? Math.sign(la) : 0, back: lo < 0, len: Math.max(o.len || 34, 12), speed: 1.1 + 0.55 * Math.hypot(la, lo), yaw: Math.atan2(x, z) };
  }
  function flowStrip(k, o, d, mat, su, sv, alpha) {
    return fx.strip(k, o, mat, { from: -4, to: d.len + 4, y0: function (h) { return h - 0.7; }, y1: function (h) { return -h + 0.7; }, cols: 8, uv: function (ds, y) { return [(-y * d.dz - ds * d.dx) / su, (-y * d.dx + ds * d.dz) / sv]; }, alpha: function (ds, q) { return (alpha || 1) * fx.ends(ds, d.len, 4) * (q === 0 || q === 1 ? 0 : 1); } });
  }
  function streakTex(k) { // vệt nước thuôn: đầu tù phía trước, đuôi nhọn
    return fx.tex(k, 'streak', 256, 512, function (c, w, h) { [[30, 60, 170, 7], [92, 300, 190, 9], [150, 120, 130, 6], [205, 380, 120, 8], [232, 20, 150, 6], [62, 470, 110, 5], [176, 250, 90, 5]].forEach(function (a) { [0, -h].forEach(function (dy) { c.globalAlpha = 0.9; c.beginPath(); c.moveTo(a[0] - a[3], a[1] + dy + a[3]); c.quadraticCurveTo(a[0], a[1] + dy - a[3], a[0] + a[3], a[1] + dy + a[3]); c.quadraticCurveTo(a[0] + a[3] * 0.4, a[1] + dy + a[2] * 0.6, a[0], a[1] + dy + a[2]); c.quadraticCurveTo(a[0] - a[3] * 0.4, a[1] + dy + a[2] * 0.6, a[0] - a[3], a[1] + dy + a[3]); c.fill(); }); }); });
  }
  function streaks(k, o, d, alpha) { var t = streakTex(k); flowStrip(k, o, d, fx.flat(k, 'streak', '#f2fff8', t, 0.9), 4.2, 7, alpha); return function (time) { t.vOffset = -fx.fract(time * 0.3); }; }
  // bọt dồn ở bờ bị đẩy tới: vòm bọt úp vào mép
  function bankFoam(k, o, d, width) {
    if (!d.side) return function () { };
    var t = fx.tex(k, 'pile', 512, 128, function (c, w, h) { for (var i = 0; i < 8; i++) [0, 512, -512].forEach(function (dx) { var R = [44, 28, 52, 33, 47, 25, 50, 36][i]; c.globalAlpha = 1; c.beginPath(); c.arc(i * 64 + 32 + dx, 16, R, 0, 7); c.fill(); }); // viền bọt đặc, thêm vòng bọt rời phía ngoài
        for (i = 0; i < 9; i++) { c.globalAlpha = 0.75; c.lineWidth = 7; c.beginPath(); c.arc(i * 57 + 24, 92 + 12 * Math.sin(i * 2.3), 9 + 6 * Math.sin(i * 1.7) * Math.sin(i), 0, 7); c.stroke(); } });
    fx.strip(k, o, fx.flat(k, 'pile', '#ffffff', t, 0.95), { from: 0, to: d.len, cols: 3, h: 0.13, y0: function (h) { return d.side * (h - 0.12); }, y1: function (h) { return d.side * (h - (width || 1.5)); }, uv: function (ds, y, q) { return [ds / 7, 1 - q]; }, alpha: function (ds) { return fx.ends(ds, d.len, 4); } });
    t.wrapV = 0; return function (time) { t.uOffset = -fx.fract(time * 0.1); t.vOffset = 0.05 * Math.sin(time * 1.6); };
  }
  // vị trí một vật trôi theo dòng, p = 0..1 từ bờ nguồn sang bờ bị đẩy (hoặc dọc dòng)

  NTS.registerObstacle('current', {
    boatBack: 5, boatY: 2.6,
    variants: [{ name: 'Phao dây kéo', note: 'Cọc tre sát mép thả dây phao đỏ trắng; dòng kéo dây phao duỗi thẳng về phía sẽ đẩy xuồng, phao càng giật càng mạnh.', cam: [0.36, 1.1, 20, 4.5], build: function (k, o) {
        var d = flow(o), L = fx.lane(o, -6, d.len + 6), P = [], i, j, N = 6, gap = 6.5; for (var s = 2; s < d.len; s += gap) (d.side ? [-d.side] : [1, -1]).forEach(function (sd) { P.push([s, sd, k.rand() * 6]); });
        var pole = fx.bake(k, 'cocphao', function (r) { k.cyl(r, '#c9a052', [0, 0.45, 0], 0.11, 0.09, 2.3, { seg: 8 }); [0.35, 0.95].forEach(function (h) { k.torus(r, '#9a7434', [0, h, 0], 0.1, 0.025, { seg: 8 }); }); k.ball(r, '#f26a4b', [0, 1.62, 0], 0.17, { seg: 5 }); k.torus(r, '#f7efdc', [0, 0.2, 0], 0.12, 0.05, { seg: 8 }); });
        var buoy = fx.bake(k, 'phao', function (r) { k.ball(r, '#ffffff', [0, 0, 0], [0.19, 0.17, 0.22], { seg: 5 }); k.cyl(r, '#d8c08a', [0, 0.02, -0.26], 0.03, 0.03, 0.34, { seg: 5, rot: [Math.PI / 2, 0, 0] }); }, 0.24);
        var A = fx.swarm(k, o, pole, P.length, { cast: true }), F = fx.swarm(k, o, buoy, P.length * N, { color: true, cast: true }), st = streaks(k, o, d, 0.75), f = bankFoam(k, o, d, 1.2);
        P.forEach(function (p, a) { var q = L(p[0], p[1] * (L(p[0], 0).half - (d.side ? 0.35 : 0.95))); p.push(q.x, q.z, q.a + d.yaw); A.set(a, q.x, 0, q.z, p[2], 0.1 * d.dz, -0.1 * d.dx); for (j = 0; j < N; j++) F.tint(a * N + j, j % 2 ? '#fff6e4' : '#f2583c'); }); A.done();
        return function (time) { st(time); f(time); P.forEach(function (p, a) { var x = p[3], z = p[4]; for (j = 0; j < N; j++) { var y = p[5] + 0.3 * Math.sin(time * 3.2 - j * 0.9 + p[2]) * (0.35 + j * 0.13); x += Math.sin(y) * 0.45; z += Math.cos(y) * 0.45; F.set(a * N + j, x, 0.11 + 0.035 * Math.sin(time * 4 - j), z, y, 0, 0, j === N - 1 ? 1.35 : 1); } }); F.done(); };
      } }]
  });
})(window);

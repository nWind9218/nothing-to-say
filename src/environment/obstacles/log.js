/* Vật cản: log — Bó tràm cột dây. Mẫu đã chốt 2026-12-24 (bản thử nghiệm log số 2). */
(function () {
  'use strict';
  var RED = '#d8321f', FOAM = '#f6fff8', HALF = 2.75, TAU = Math.PI * 2;
  // gộp mọi khối cùng vật liệu thành một mesh cho nhẹ
  function pack(k, parent, build) {
    var r = k.group(null), by = {}; build(r); r.computeWorldMatrix(true);
    r.getChildMeshes(false).forEach(function (m) { if (!m.getTotalVertices()) return; m.computeWorldMatrix(true); (by[m.material.uniqueId] = by[m.material.uniqueId] || []).push(m); });
    Object.keys(by).forEach(function (id) { var mt = by[id][0].material, m = BABYLON.Mesh.MergeMeshes(by[id], true, true); m.material = mt; m.isPickable = false; m.parent = parent; });
    r.dispose();
  }
  // cờ đỏ phần phật: cán tre + vải; w<0 thì vải bay về −x
  function flag(k, p, pos, w, o) {
    o = o || {}; var H = o.h || 1.9, hh = o.hh || 0.72, g = k.group(p, pos, o.rot), n = 10, rows = [0, 1, 2].map(function (j) { var a = []; for (var i = 0; i <= n; i++) { var u = i / n, y = H - 0.06 - hh * (j / 2); if (o.pen) y = H - 0.06 - hh / 2 + (hh / 2 - hh * j / 2) * (1 - 0.92 * u); a.push([w * u, y, 0]); } return a; });
    pack(k, g, function (r) { k.cyl(r, '#efd9a0', [0, H / 2 - 0.15, 0], 0.05, 0.04, H + 0.3, { seg: 8 }); k.ball(r, RED, [0, H + 0.05, 0], 0.085, { seg: 6 }); [0.25, 0.42, 0.59].forEach(function (y) { k.torus(r, RED, [0, y, 0], 0.055, 0.035, { seg: 8 }); }); });
    var c = k.ribbon(g, RED, rows, { mat: { double: true, glow: 0.3 } }), B0 = c.getVerticesData('position').slice(), A = B0.slice(); c.setVerticesData('position', A, true);
    k.tick(function (t) { for (var i = 0; i < A.length; i += 3) { var u = B0[i] / w, s = Math.sin(t * 5.2 - u * 5.5); A[i + 2] = 0.17 * u * s; A[i + 1] = B0[i + 1] + 0.05 * u * Math.sin(t * 4.1 - u * 4) - 0.07 * u * u; } c.updateVerticesData('position', A); });
  }
  // bọt dồn mặt thượng lưu (dưới ảnh) + vệt nước kéo xuôi dòng (trên ảnh)
  function wakeTex(k) {
    return k._logWake || (k._logWake = k.canvasTex(1024, 640, function (c, w, h) {
      var X = function (x) { return w / 2 + x * w / 7.6; }, Y = function (z) { return h / 2 - z * h / 4.75; }, i, x, r = NTS.util.rng(7); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round';
      for (i = 0; i <= 26; i++) { x = -2.95 + 5.9 * i / 26; c.globalAlpha = 0.96; c.beginPath(); c.arc(X(x), Y(-0.62 - 0.14 * Math.cos(x * 0.5)), 24 + 13 * r(), 0, TAU); c.fill(); }
      c.globalAlpha = 0.75; c.lineWidth = 9; for (i = 0; i < 9; i++) { x = -2.9 + i * 0.68; c.beginPath(); c.arc(X(x + 0.3), Y(-0.95) - 14, 40, 0.5, 2.5); c.stroke(); }
      for (i = 0; i < 15; i++) { x = -2.7 + 5.4 * i / 14; var z0 = 0.35 + 0.3 * r(), L = 0.6 + 1.5 * r(); for (var j = 0; j < 14; j++) { var u = j / 14; c.globalAlpha = 0.85 * (1 - u); c.lineWidth = 12 * (1 - u * 0.7); c.beginPath(); c.moveTo(X(x + 0.07 * Math.sin(u * 9 + i)), Y(z0 + L * u)); c.lineTo(X(x + 0.07 * Math.sin((u + 0.08) * 9 + i)), Y(z0 + L * (u + 0.075))); c.stroke(); } }
    }, true));
  }
  // vòng cung nước lùi ở đuôi khúc gỗ khi đang quét ngang (mở về bên phải ảnh)
  function endTex(k) { return k._logEnd || (k._logEnd = k.canvasTex(256, 256, function (c) { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (var i = 0; i < 4; i++) { c.globalAlpha = 0.95 - i * 0.2; c.lineWidth = 15 - i * 3; c.beginPath(); c.arc(-30 + i * 56, 128, 66 + i * 7, -0.95, 0.95); c.stroke(); } }, true)); }

  // khung chung: build(r, n, q): +x cục bộ LUÔN là đầu hướng ra luồng; q = hướng z (cục bộ) của mặt thượng lưu
  function rig(k, o, build, fl) {
    var inn = o.y > 0 ? 1 : -1, amp = o.params.sweepHalf == null ? 1 : o.params.sweepHalf, T = o.params.period || 12, base = -o.y, mv = k.group(o.root, [base, 0, 0]), body = k.group(mv, [0, 0, 0]), tilt = k.group(body, [0, 0, 0], [0, inn > 0 ? 0 : Math.PI, 0]);
    pack(k, tilt, function (r) { build(r, inn > 0 ? -1 : 1); }); flag(k, tilt, fl.pos, fl.w || -1.15, fl);
    k.decal(mv, wakeTex(k), [0, 0.07, 0.5 - (fl.fz || 0.5)], [7.6, 4.75]);
    var e1 = k.decal(mv, endTex(k), [HALF + 0.65, 0.075, 0], [1.4, 1.4]), e2 = k.decal(mv, endTex(k), [-HALF - 0.65, 0.075, 0], [1.4, 1.4], { yaw: Math.PI });
    var fz = (fl.fz || 0.5) + 0.05; var foams = [0, 1].map(function (j) { var g = k.group(mv); pack(k, g, function (r) { for (var i = j; i < 17; i += 2) { var x = -2.7 + 5.4 * i / 16, s = 0.13 + 0.08 * Math.abs(Math.sin(i * 2.3)); k.ball(r, FOAM, [x, 0.03, -fz - 0.09 * Math.sin(i * 1.7)], [s * 1.35, s * 0.8, s], { seg: 6, mat: { glow: 0.45, flat: true } }); } [-1, 1].forEach(function (s, i) { if (i === j) k.ball(r, FOAM, [s * (HALF + 0.06), 0.02, -0.2], [0.17, 0.13, 0.26], { seg: 6, mat: { glow: 0.45, flat: true } }); }); }); return g; });
    return function (t) {
      var a = TAU * t / T, v = Math.cos(a); mv.position.x = base + amp * Math.sin(a);
      body.position.y = 0.035 * Math.sin(t * 1.5); body.rotation.z = 0.018 * Math.sin(t * 1.1); body.rotation.x = 0.05 * Math.sin(t * 0.9 + 1) - 0.03 * v;
      e1.visibility = Math.max(0, -v); e2.visibility = Math.max(0, v); // vệt nằm phía sau hướng trôi
      foams.forEach(function (g, j) { g.position.y = 0.035 * Math.sin(t * 2.6 + j * Math.PI); g.scaling.y = 1 + 0.25 * Math.sin(t * 2.6 + j * Math.PI); });
    };
  }
  // mặt cắt gỗ có vân; s = ±1 theo x
  function cut(k, r, x, y, z, R, s) { var e = [0, 0, Math.PI / 2]; k.cyl(r, '#e0ad69', [x - s * 0.02, y, z], R, R, 0.04, { rot: e, seg: 14 }); [0.68, 0.36].forEach(function (q) { k.torus(r, '#a8703f', [x - s * 0.012, y, z], R * q, 0.018, { rot: e, seg: 14 }); }); }

  var BARK = '#6b4129', DARK = '#472a1c', MID = '#855434';
  NTS.registerObstacle('log', { boatBack: 5.5, boatY: 3.9, variants: [{ name: 'Bó tràm cột dây', note: 'Bó cừ tràm sổng bè, đầu cưa vàng tròn như ống nhắm, ba nài dây đỏ; đọc ra ngay một khối cứng nằm chắn ngang.', build: function (k, o) {
      return rig(k, o, function (r, q) {
        var P = [[-0.36, 0.02], [0, -0.02], [0.36, 0.03], [-0.19, 0.31], [0.19, 0.33], [0, 0.6], [-0.52, 0.1]];
        P.forEach(function (p, i) { var z = p[0] * -q, a = -HALF + [0, 0.18, 0.06, 0.12, 0, 0.35, 0.8][i], b = HALF - [0.14, 0, 0.1, 0, 0.2, 0.3, 0.5][i], R = 0.185 - (i === 6 ? 0.04 : 0);
          k.tube(r, [BARK, DARK, BARK, MID, BARK, MID, DARK][i], [[a + 0.03, p[1], z], [-0.8, p[1] + 0.02, z + 0.015], [0.9, p[1] - 0.015, z - 0.015], [b - 0.03, p[1], z]], function (t) { return R + 0.012 * Math.sin(t * 21 + i); }, { sub: 7, seg: 11 });
          cut(k, r, a, p[1], z, R * 0.95, -1); cut(k, r, b, p[1], z, R * 0.95, 1);
          for (var j = 0; j < 4; j++) { var x = -2 + j * 1.25 + (i * 0.37) % 0.8; k.ball(r, '#c9a678', [x, p[1] + R * 0.62, z + q * R * 0.7], [0.22, 0.045, 0.055], { rot: [-q * 0.85, 0, 0.05], seg: 6 }); } });
        [-1.75, 0.05, 1.75].forEach(function (x) { [0, 0.11, 0.22].forEach(function (d, i) { var a = []; for (var j = 0; j <= 14; j++) { var u = j / 14 * TAU, s = Math.sin(u), c = Math.cos(u); a.push([x + d + 0.02 * s, 0.22 + (c > 0 ? 0.6 : 0.43) * c, s * (0.61 - 0.17 * Math.max(0, c))]); } k.tube(r, i === 1 ? '#f0dcae' : RED, a, 0.045, { smooth: false, seg: 7 }); }); k.ball(r, RED, [x + 0.11, 0.86, 0], [0.13, 0.09, 0.1], { seg: 7 }); k.tube(r, RED, [[x + 0.11, 0.86, 0], [x + 0.25, 0.72, q * 0.3], [x + 0.22, 0.5, q * 0.5]], 0.035, { seg: 6 }); });
      }, { pos: [1.85, 0.75, 0], w: -1.2, h: 1.6, fz: 0.72 });
    }, cam: [0.55, 1.13, 11.5, -0.6, 0.2] }] });
})();

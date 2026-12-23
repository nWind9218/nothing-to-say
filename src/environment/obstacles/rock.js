/* Vật cản: rock — Đá cuội rêu, cò đậu. Mẫu đã chốt 2026-12-24 (bản thử nghiệm rock số 1). */
(function () {
  'use strict';
  var B = window.BABYLON;
  /* gộp mọi khối tĩnh dựng trong fn thành một mesh cho mỗi vật liệu, gắn vào parent */
  function bake(k, parent, fn) {
    var g = k.group(null), by = {}, out = []; fn(g);
    g.computeWorldMatrix(true); g.getDescendants(false).forEach(function (n) { n.computeWorldMatrix(true); });
    g.getChildMeshes(false).forEach(function (m) { if (m.getTotalVertices() > 0) (by[m.material.uniqueId] = by[m.material.uniqueId] || []).push(m); });
    Object.keys(by).forEach(function (id) { var mt = by[id][0].material, m = B.Mesh.MergeMeshes(by[id], true, true); m.material = mt; m.parent = parent; m.isPickable = false; m.receiveShadows = true; out.push(m); });
    g.dispose(); return out;
  }
  var FOAM = { glow: 0.12, spec: 0, bump: 0.3 }, S = Math.sin, C = Math.cos;

  function wakeTex(k) {
    return k._rockWake || (k._rockWake = k.canvasTex(256, 512, function (c, w, h) { // đáy ảnh = sát đá, đỉnh ảnh = xuôi dòng
      c.strokeStyle = '#fff'; c.lineCap = 'round';
      [-1, 1].forEach(function (s) { for (var i = 0; i < 9; i++) { var t = i / 9; c.globalAlpha = 0.95 * (1 - t); c.lineWidth = 15 - 10 * t; c.beginPath(); c.moveTo(w / 2 + s * (62 + 46 * t), h * (1 - t) - 12); c.quadraticCurveTo(w / 2 + s * (72 + 46 * t), h * (1 - t) - 26, w / 2 + s * (66 + 48 * t), h * (1 - t) - 44); c.stroke(); } });
      for (var i = 0; i < 12; i++) { var t = i / 12, x = w / 2 + 34 * S(i * 2.4); c.globalAlpha = 0.75 * (1 - t); c.lineWidth = 9 - 5 * t; c.beginPath(); c.moveTo(x, h * (1 - t * 0.8) - 14); c.quadraticCurveTo(x + 9 * S(i), h * (1 - t * 0.8) - 32, x, h * (1 - t * 0.8) - 48); c.stroke(); }
    }, true));
  }
  /* gốc chung: nhóm đơn vị + cổ bọt nặn + vòng bọt loang + vệt nước sau đá */
  function base(k, o) {
    var R = o.f.radius || o.params.radius || 0.95, g = k.group(o.root, o.at(0, o.y, 0), [0, o.yaw(0), 0]); g.scaling.set(R, R, R);
    var pts = [], i, n = 44; for (i = 0; i <= n; i++) { var a = i / n * Math.PI * 2, up = Math.max(0, -C(a)), q = 1.1 + 0.05 * S(a * 5) + 0.05 * up; pts.push([S(a) * q, 0.05, C(a) * q]); }
    var col = k.tube(g, '#dff3ee', pts, function (t) { var a = t * Math.PI * 2; return 0.075 + 0.035 * S(a * 7 + 1) + 0.03 * S(a * 11) + 0.08 * Math.max(0, -C(a)); }, { smooth: false, seg: 8, mat: FOAM });
    var balls = bake(k, g, function (r) { for (i = 0; i < 9; i++) { var a = Math.PI + (i - 4) * 0.27, q = 1.27 + 0.07 * (i % 3); k.ball(r, '#e8f6f2', [S(a) * q, 0.05, C(a) * q], 0.06 + 0.035 * (i % 3), { seg: 6, mat: FOAM }); } });
    k.foamRing(g, [0, 0.09, 0], 2.05); k.foamRing(g, [0, 0.08, 0], 2.75, { alpha: 0.5 });
    var wk = k.decal(g, wakeTex(k), [0, 0.085, 2.5], [2.7, 4], { alpha: 0.9 }); [col, wk].concat(balls).forEach(function (m) { m._noCast = true; });
    g.metadata = function (t) { var q = 1 + 0.035 * S(t * 2.3); col.scaling.set(q, 1 + 0.35 * S(t * 2.9), q); balls.forEach(function (m) { m.position.y = 0.05 * S(t * 3.7); m.scaling.setAll(1 + 0.05 * S(t * 3.1 + 1)); }); wk.scaling.y = 1 + 0.06 * S(t * 2.1); };
    return g;
  }
  var run = function (g, f) { return function (t, dt) { g.metadata(t); if (f) f(t, dt); }; };

  var CAM = [0.42, 1.2, 9.6, -0.5, 1.2];
  var V = [{ cam: CAM, name: 'Đá cuội rêu, cò đậu', note: 'Hòn cuội xám đội mũ rêu, một con cò trắng đứng canh; chấm trắng trên đỉnh cộng vòng bọt báo đá từ xa.',
      build: function (k, o) {
        var g = base(k, o); bake(k, g, function (r) {
          k.blob(r, '#858983', [0, 0, 0], [0.97, 0.82, 0.95], { lump: 0.1, seed: 4 }); k.blob(r, '#94968d', [0.52, 0.02, -0.46], [0.42, 0.42, 0.4], { lump: 0.16, seed: 9 }); k.blob(r, '#777c79', [-0.62, 0, -0.42], [0.34, 0.3, 0.32], { lump: 0.18, seed: 21 });
          k.blob(r, '#5c823c', [-0.06, 0.34, 0.1], [0.76, 0.58, 0.74], { lump: 0.2, seed: 12 }); k.blob(r, '#7b9c48', [0.16, 0.5, 0.02], [0.46, 0.46, 0.44], { lump: 0.22, seed: 30 }); k.blob(r, '#7b9c48', [0.5, 0.31, -0.46], [0.27, 0.18, 0.25], { lump: 0.2, seed: 8 });
          for (var i = 0; i < 6; i++) k.ball(r, '#5b615f', [S(i * 1.1 + 2.2) * 0.93, 0.2 + 0.09 * (i % 2), C(i * 1.1 + 2.2) * 0.9], [0.07, 0.05, 0.07], { seg: 6 });
        });
        var c = k.group(g, [0.1, 0.92, 0.04], [0, -0.9, 0]), hd = k.group(c, [0, 0.52, 0.16]);
        bake(k, c, function (r) { k.tube(r, '#3c3f42', [[-0.06, 0, 0], [-0.06, 0.32, 0]], 0.018, { smooth: false, seg: 6 }); k.tube(r, '#3c3f42', [[0.06, 0, 0.02], [0.06, 0.32, 0]], 0.018, { smooth: false, seg: 6 }); k.ball(r, '#fdfbf2', [0, 0.46, -0.03], [0.15, 0.16, 0.27], { rot: [-0.35, 0, 0] }); k.ball(r, '#e9e6da', [0, 0.42, -0.24], [0.08, 0.06, 0.16], { rot: [0.35, 0, 0] }); });
        bake(k, hd, function (r) { k.tube(r, '#fdfbf2', [[0, -0.04, 0], [0, 0.12, 0.13], [0, 0.26, 0.04], [0, 0.42, 0.08]], 0.045, { seg: 8 }); k.ball(r, '#fdfbf2', [0, 0.45, 0.1], [0.075, 0.075, 0.1]); k.cone(r, '#f0a531', [0, 0.44, 0.29], 0.036, 0.26, { rot: [Math.PI / 2, 0, 0], seg: 8 }); [-1, 1].forEach(function (s) { k.ball(r, '#26272b', [s * 0.062, 0.47, 0.14], 0.018, { seg: 6 }); }); });
        return run(g, function (t) { var q = S(t * 0.8); hd.rotation.y = 0.7 * Math.max(-1, Math.min(1, q * 3)); hd.rotation.x = 0.12 * S(t * 1.7); });
      } }];
  window.NTS.registerObstacle('rock', { variants: V, boatBack: 1.5, boatY: -3.4 });
})();

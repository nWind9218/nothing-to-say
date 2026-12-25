/* Vật cản: raft — Bè thân chuối. Mẫu đã chốt 2026-12-24 (bản thử nghiệm raft số 1). */
(function () {
  'use strict';

  function pack(k, parent, build) {
    var r = k.group(null), by = {}; build(r); r.computeWorldMatrix(true);
    r.getChildMeshes(false).forEach(function (m) { if (!m.getTotalVertices()) return; m.computeWorldMatrix(true); (by[m.material.uniqueId] = by[m.material.uniqueId] || []).push(m); });
    Object.keys(by).forEach(function (id) { var mt = by[id][0].material, m = BABYLON.Mesh.MergeMeshes(by[id], true, true); m.material = mt; m.isPickable = false; m.parent = parent; });
    r.dispose();
  }

  function ripple(k) { // gợn mảnh quanh bè, không phải bọt cảnh báo
    return k._raftRip || (k._raftRip = k.canvasTex(256, 640, function (c, w, h) { c.strokeStyle = '#e4fff2'; c.lineCap = 'round'; [[50, 0.75, 6], [25, 0.4, 4]].forEach(function (q) { var m = q[0], R = 60; c.globalAlpha = q[1]; c.lineWidth = q[2]; c.setLineDash([80, 34, 30, 40]); c.beginPath(); c.moveTo(m + R, m); c.arcTo(w - m, m, w - m, h - m, R); c.arcTo(w - m, h - m, m, h - m, R); c.arcTo(m, h - m, m, m, R); c.arcTo(m, m, w - m, m, R); c.stroke(); }); }, true));
  }
  var STEM = ['#86b850', '#70a544', '#9ac862', '#6a9e42', '#8dbd56'];
  // sàn: 5 thân chuối ghép, mặt cắt trắng kem xốp, đòn tre xỏ ngang
  function deck(k, r, o) {
    o = o || {}; for (var i = 0; i < 5; i++) { var x = -0.64 + i * 0.32, a = -2.75 + [0.22, 0, 0.12, 0.03, 0.28][i], b = 2.75 - [0.1, 0.24, 0, 0.18, 0.06][i], R = 0.185;
      k.tube(r, STEM[i], [[x, 0.1, a], [x + 0.015, 0.11, -0.9], [x - 0.015, 0.1, 0.9], [x, 0.1, b]], function (t) { return R * (1.04 - 0.1 * t) + 0.006 * Math.sin(t * 17 + i * 2); }, { sub: 6, seg: 12 });
      [[a, -1], [b, 1]].forEach(function (e) { var z = e[0] + e[1] * 0.012, q = [Math.PI / 2, 0, 0]; k.cyl(r, '#f6f0cf', [x, 0.1, z], R * 0.9, R * 0.9, 0.03, { rot: q, seg: 12 }); k.torus(r, '#b3ca78', [x, 0.1, z + e[1] * 0.012], R * 0.58, 0.014, { rot: q, seg: 12 }); k.ball(r, '#d9cf92', [x, 0.1, z + e[1] * 0.01], [0.045, 0.045, 0.02], { seg: 6 }); });
      // bẹ chuối xước nâu nhạt
      k.tube(r, i % 2 ? '#c2ad64' : '#5f8f3c', [[x + 0.03, 0.283, a + 0.4 + i * 0.3], [x + 0.04, 0.288, a + 1.2 + i * 0.3], [x + 0.02, 0.284, a + 2 + i * 0.3]], 0.016, { seg: 5 }); }
    (o.bars || [-1.95, 0, 1.95]).forEach(function (z) { k.tube(r, '#e0b862', [[-0.84, 0.31, z], [0, 0.325, z], [0.84, 0.31, z]], 0.05, { seg: 8 }); [-0.5, 0, 0.5].forEach(function (x) { k.torus(r, '#c79245', [x, 0.32, z], 0.055, 0.018, { rot: [0, 0, Math.PI / 2], seg: 8 }); }); [-0.32, 0.32].forEach(function (x) { k.tube(r, '#f0dcae', [[x - 0.07, 0.27, z - 0.08], [x, 0.385, z], [x + 0.07, 0.27, z + 0.08]], 0.02, { seg: 5 }); }); });
  }
  function leaf(k, r, pos, yaw, len, c, o) { o = o || {}; var g = k.group(r, pos, [o.tilt || 0, yaw, 0]); k.frond(g, c || '#5fb04a', { len: len, w: o.w || 0.27, rise: o.rise == null ? 0.05 : o.rise, droop: o.droop == null ? 0.08 : o.droop, fold: o.fold }); return g; }
  function bananas(k, r, pos, s, c) { var g = k.group(r, pos); g.scaling.setAll(s); k.tube(g, '#7c9a45', [[0, 0, -0.45], [0, 0.06, 0], [0, 0, 0.45]], 0.05, { seg: 7 }); for (var j = 0; j < 4; j++) for (var i = 0; i < 7; i++) { var a = -1.35 + i * 0.45, z = -0.33 + j * 0.2, S = Math.sin(a), C = Math.cos(a); k.tube(g, c || (i % 3 ? '#f4c93a' : '#e9b52b'), [[S * 0.06, 0.05 + C * 0.05, z], [S * 0.2, 0.05 + C * 0.17, z + 0.03], [S * 0.27, 0.05 + C * 0.24, z + 0.15]], function (t) { return 0.02 + 0.042 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)); }, { seg: 6, sub: 3 }); } }
  // dựng bè nằm ở o.y, lắc nhẹ và lững lờ ±0,45 m dọc dòng
  function rig(k, o, build, live) {
    var g = k.group(o.root, [-o.y, 0, 0]), ph = (o.f.s || 0) * 0.7; pack(k, g, function (r) { build(r); }); var rp = k.decal(g, ripple(k), [0, 0.06, 0], [2.7, 6.6], { glow: 0.85 }), tk = live && live(g), out = o.y > 0 ? 1 : -1; // out: phía ra luồng
    return function (t, dt) {
      var z = 0.45 * Math.sin(t * 0.22 + ph);
      g.position.z = z; g.position.y = 0.025 * Math.sin(t * 1.3 + ph); g.rotation.z = 0.022 * Math.sin(t * 1.05 + ph); g.rotation.x = 0.012 * Math.sin(t * 0.8); g.rotation.y = out * 0.015 * Math.sin(t * 0.3); rp.visibility = 0.6 + 0.2 * Math.sin(t * 1.3); if (tk) tk(t, dt);
      if (k.floatAside) k.floatAside(o.root, g, [[-o.y, z - 2.1, 1], [-o.y, z, 1], [-o.y, z + 2.1, 1]], -o.y, z);
    };
  }

  NTS.registerObstacle('raft', { boatBack: 5, boatY: 3.8, variants: [{ name: 'Bè thân chuối', note: 'Năm thân chuối ghép đòn tre, chồi non còn mọc, chở buồng chuối và tàu lá; xanh nõn, mặt cắt trắng kem, nhìn là biết mềm.', build: function (k, o) {
      return rig(k, o, function (r) {
        deck(k, r); leaf(k, r, [-0.2, 0.42, -0.5], 0.16, 1.95, '#63b54c'); leaf(k, r, [0.24, 0.46, -0.4], -0.2, 1.85, '#83cb57'); leaf(k, r, [0.02, 0.52, -0.6], 0.02, 1.9, '#55a546');
        bananas(k, r, [0.12, 0.4, -1.15], 1.15); bananas(k, r, [-0.4, 0.38, -0.75], 0.85, '#a8cf4f');
        [[-0.32, 2.3, 0.75], [0.32, 2.45, 0.5]].forEach(function (p, j) { k.tube(r, '#cfe08a', [[p[0], 0.2, p[1]], [p[0], 0.2 + p[2] * 0.6, p[1] + 0.02]], function (t) { return 0.07 - 0.03 * t; }, { seg: 7, smooth: false }); for (var i = 0; i < 4; i++) leaf(k, r, [p[0], 0.15 + p[2] * 0.6, p[1]], i * 1.6 + j, p[2], i % 2 ? '#8ed65e' : '#6cc04f', { w: 0.13, rise: 0.4, droop: 0.12 }); });
      });
    }, cam: [0.62, 1.12, 10.5, -0.4, 0.3] }] });
})();

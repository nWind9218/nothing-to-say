/* Vật cản: narrow — Rễ đước ôm eo. Mẫu đã chốt 2026-12-24 (bản thử nghiệm narrow số 5). */
(function () {
  'use strict';
  var B = window.BABYLON, S = Math.sin, C = Math.cos;
  /* gộp mọi khối tĩnh dựng trong fn thành một mesh cho mỗi vật liệu, gắn vào parent */
  function bake(k, parent, fn) {
    var g = k.group(null), by = {}, out = []; fn(g);
    g.computeWorldMatrix(true); g.getDescendants(false).forEach(function (n) { n.computeWorldMatrix(true); });
    g.getChildMeshes(false).forEach(function (m) { if (m.getTotalVertices() > 0) (by[m.material.uniqueId] = by[m.material.uniqueId] || []).push(m); });
    Object.keys(by).forEach(function (id) { var mt = by[id][0].material, m = B.Mesh.MergeMeshes(by[id], true, true); m.material = mt; m.parent = parent; m.isPickable = false; m.receiveShadows = true; out.push(m); });
    g.dispose(); return out;
  }
  var LEAD = 5; // viền kéo ra trước/sau eo để người lái thấy sông đang khép
  function ctx(k, o) {
    var e = { L: o.len || 16 };
    /** p(ds, sd, out, h): out = mét ra ngoài mép nước (âm = xuống nước, tối thiểu −0,35) */
    e.p = function (ds, sd, out, h) { return o.at(ds, sd * (o.half(ds) + Math.max(-0.35, out)), h); };
    e.yaw = function (ds, sd) { return o.yaw(ds) + sd * Math.PI / 2; }; // +z quay ra sông
    e.both = function (step, fn, a, b) { [1, -1].forEach(function (sd) { a = a == null ? -LEAD : a; b = b == null ? e.L + LEAD : b; var n = Math.max(1, Math.round((b - a) / step)); for (var i = 0; i <= n; i++) fn(a + (b - a) * i / n, sd, i, n); }); };
    e.line = function (sd, out, h, step) { var r = [], a = -LEAD, b = e.L + LEAD, n = Math.ceil((b - a) / (step || 1)); for (var i = 0; i <= n; i++) { var ds = a + (b - a) * i / n; r.push(e.p(ds, sd, out, typeof h === 'function' ? h(ds) : h)); } return r; };
    return e;
  }
  /* cờ đuôi nheo đỏ ở miệng eo */

  function build(fn) { return function (k, o) { var role = o.params.role; if (role && role !== 'pinchChute') return; return fn(k, o, ctx(k, o)); }; }

  var CAM = [0.32, 1.12, 25, 9, 0];
  var V = [{ cam: CAM, name: 'Rễ đước ôm eo', note: 'Hai hàng đước chụm vào, chùm rễ chân nơm cắm sát mép nước như hàng rào; tán xanh khép lại báo luồng đang thắt.',
      build: build(function (k, o, e) {
        bake(k, o.root, function (r) {
          var lv = ['#4f8f46', '#6aa84e', '#86bd58', '#3f7d45'];
          e.both(2.9, function (ds, sd, i) {
            var big = i % 2 === (sd > 0 ? 0 : 1), H = big ? 3.5 : 2.5, g = k.group(r, e.p(ds, sd, 0.95, 0), [0, e.yaw(ds, sd), 0]), j, a, lean = 0.12 * S(i * 2.1); // +z ra sông
            k.tube(g, '#8c5743', [[0, 0.95, 0], [lean, H * 0.55, 0.05], [lean * 0.4, H, -0.1]], function (t) { return 0.17 - 0.07 * t; }, { seg: 8, sub: 4 });
            for (j = 0; j < 9; j++) { a = (j - 4) * 0.42; var f = 1.2 / Math.max(0.55, C(a)), q = Math.min(f, 1.75), y = 0.95 + 0.55 * ((j * 0.618) % 1); k.tube(g, j % 2 ? '#a3694e' : '#8c5743', [[0, y, 0], [S(a) * q * 0.45, y * 0.98, C(a) * q * 0.45], [S(a) * q * 0.85, y * 0.5, C(a) * q * 0.85], [S(a) * q, -0.5, C(a) * q]], function (t) { return 0.085 - 0.025 * t; }, { seg: 5, sub: 3 }); }
            for (j = 0; j < 3; j++) { a = Math.PI + (j - 1) * 0.8; k.tube(g, '#7a4a3a', [[0, 1.1, 0], [S(a) * 0.5, 0.8, C(a) * 0.5], [S(a) * 0.85, 0, C(a) * 0.85]], 0.06, { seg: 5, sub: 2 }); }
            (big ? [[0, 0, -0.2, 1.2, 0.62], [-1.0, -0.4, 0.1, 0.85, 0.48], [1.05, -0.35, 0, 0.9, 0.5], [0.05, 0.45, -0.3, 0.75, 0.5]] : [[0, 0, -0.1, 1.05, 0.55], [0.75, -0.25, 0.1, 0.72, 0.4], [-0.8, -0.2, -0.1, 0.7, 0.38]]).forEach(function (b, n) { k.blob(g, lv[(i + n) % 4], [b[0] + lean, H + b[1], b[2]], [b[3], b[4], b[3] * 0.9], { lump: 0.26, sub: 3, seed: i * 7 + n + sd }); });
            for (j = 0; j < 4; j++) k.tube(g, '#b9c45a', [[-0.6 + j * 0.4, H - 0.5, 0.45], [-0.6 + j * 0.4, H - 0.9, 0.47]], function (t) { return 0.035 - 0.02 * t; }, { smooth: false, seg: 5 });
          });
          e.both(0.62, function (ds, sd, i) { var h = 0.22 + 0.22 * Math.abs(S(i * 2.3)); k.cyl(r, '#b07a5c', e.p(ds, sd, -0.28 + 0.3 * Math.abs(S(i * 1.9)), h / 2 - 0.05), 0.05, 0.015, h + 0.2, { seg: 5 }); });
          [1, -1].forEach(function (sd) { [-1, e.L + 1].forEach(function (ds) { var p = e.p(ds, sd, -0.1, 0); k.cyl(r, '#fff8ea', [p[0], 0.55, p[2]], 0.12, 0.11, 2.3, { seg: 9 }); [0.55, 1.15, 1.62].forEach(function (y, i) { k.cyl(r, '#e0362c', [p[0], y, p[2]], 0.128, 0.122, i === 2 ? 0.2 : 0.28, { seg: 9 }); }); }); });
        });
      }) }];
  window.NTS.registerObstacle('narrow', { variants: V, boatBack: 2, boatY: 0 });
})();

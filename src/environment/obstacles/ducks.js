/* Vật cản: ducks — Mẹ trắng dắt năm con. Mẫu đã chốt 2026-12-24 (bản thử nghiệm ducks số 3). */
(function () {
  'use strict';
  var B = window.BABYLON, INK = '#2a1712', BILL = '#f39a2d';

  /* Gộp mọi khối trong fn thành một mesh, màu nằm ở đỉnh: mỗi bộ phận cử động chỉ tốn một mesh. */
  function part(k, parent, pos, fn, rot) {
    var g = k.group(null); fn(g); g.computeWorldMatrix(true);
    var ms = g.getChildMeshes(false).filter(function (m) { return m.getTotalVertices() > 0; });
    ms.forEach(function (m) {
      m.computeWorldMatrix(true); var n = m.getTotalVertices(), c = m.material.diffuseColor, a = new Float32Array(n * 4);
      for (var i = 0; i < n; i++) { a[i * 4] = c.r; a[i * 4 + 1] = c.g; a[i * 4 + 2] = c.b; a[i * 4 + 3] = 1; }
      ['uv2', 'tangent'].forEach(function (q) { if (m.isVerticesDataPresent(q)) m.removeVerticesData(q); });
      if (!m.getVerticesData('uv')) m.setVerticesData('uv', new Float32Array(n * 2)); m.setVerticesData('color', a);
    });
    var r = B.Mesh.MergeMeshes(ms, true, true); g.dispose(); r.material = k.mat('#ffffff'); r.hasVertexAlpha = false; r.isPickable = false; r.receiveShadows = true;
    r.parent = parent; r.position = B.Vector3.FromArray(pos || [0, 0, 0]); if (rot) r.rotation = B.Vector3.FromArray(rot); return r;
  }

  function wakeTex(k) {
    return k._duckWake || (k._duckWake = k.canvasTex(128, 256, function (c, w, h) {
      c.strokeStyle = '#fff'; c.lineCap = 'round';
      [-1, 1].forEach(function (s) { for (var i = 0; i < 9; i++) { var t = i / 9; c.globalAlpha = 0.95 * (1 - t); c.lineWidth = 10 - 6 * t; c.beginPath(); c.moveTo(w / 2 + s * (24 + 32 * t), 10 + (h - 20) * t); c.lineTo(w / 2 + s * (26 + 33 * t), 22 + (h - 20) * t); c.stroke(); } });
      for (var j = 0; j < 4; j++) { c.globalAlpha = 0.65 - j * 0.14; c.lineWidth = 6; c.beginPath(); c.arc(w / 2, 60 + j * 44, 13 + j * 4, 0.5, 2.6); c.stroke(); }
    }, true));
  }

  /* Vịt đất nặn, đầu quay +z, gốc ở mặt nước. */
  function duck(k, root, o) {
    var S = o.size || 1, d = { n: k.group(root), o: o }; d.n.scaling.setAll(S); d.b = k.group(d.n);
    var fat = o.fat || 1, hy = o.neck || 0.62, hz = o.hz || 0.34;
    d.body = part(k, d.b, [0, 0, 0], function (g) {
      k.ball(g, o.body, [0, 0.15, -0.06], [0.33 * fat, 0.27, 0.48], { seg: 12 }); k.ball(g, o.breast || o.body, [0, 0.17, 0.2], [0.27 * fat, 0.25, 0.25], { seg: 12 });
      k.tube(g, o.tail || o.body, [[0, 0.2, -0.42], [0, 0.32, -0.6], [0, 0.46, -0.66]], function (t) { return 0.15 * (1 - t) + 0.03; });
      k.tube(g, o.neckC || o.head, [[0, 0.24, 0.22], [0, (hy + 0.2) / 2, hz - 0.03], [0, hy - 0.06, hz - 0.02]], function (t) { return 0.16 - 0.045 * t; });
      if (o.collar) k.torus(g, o.collar, [0, hy - 0.2, hz - 0.03], 0.125, 0.03);
      if (o.spots) for (var i = 0; i < 9; i++) { var a = 2.1 + i * 0.27 + (i % 2) * 0.1, u = i % 3 * 0.25; k.ball(g, o.spots, [Math.sin(a) * 0.15 * fat, 0.37 - u * 0.05, -0.06 + Math.cos(a) * 0.26 + u * 0.12], [0.036, 0.02, 0.05], { seg: 5, rot: [0, a, 0] }); }
      if (o.onBody) o.onBody(g);
    });
    d.w = [1, -1].map(function (s) {
      return part(k, d.b, [s * 0.27 * fat, 0.27, 0.1], function (g) {
        k.ball(g, o.wing, [s * 0.035, -0.04, -0.2], [0.085, 0.16, 0.31], { rot: [-0.12, s * -0.1, 0] });
        for (var i = 0; i < 3; i++) k.ball(g, i === 1 && o.bar ? o.bar : (o.wing2 || o.wing), [s * 0.05, 0.0 - i * 0.055, -0.37 - i * 0.02], [0.05, 0.036, 0.19], { rot: [-0.2, 0, 0], seg: 7 });
      });
    });
    d.h = part(k, d.b, [0, hy, hz], function (g) {
      var br = -(o.brow || 0);
      k.ball(g, o.head, [0, 0.03, 0], [0.205, 0.205, 0.2], { seg: 14 }); k.ball(g, o.cheekC || o.head, [0, -0.045, 0.045], [0.185, 0.14, 0.17], { seg: 12 });
      [1, -1].forEach(function (s) {
        k.ball(g, '#fffaf0', [s * 0.088, 0.085, 0.158], [0.066, 0.072, 0.045]); k.ball(g, '#6b3a1e', [s * 0.08, 0.08, 0.193], [0.036, 0.042, 0.016]); k.ball(g, INK, [s * 0.078, 0.08, 0.203], [0.022, 0.028, 0.012]); k.ball(g, '#ffffff', [s * 0.078 + 0.012, 0.097, 0.213], 0.009, { seg: 5 });
        if (o.lid) k.ball(g, o.lid, [s * 0.09, 0.122, 0.163], [0.074, 0.042, 0.054], { rot: [0, 0, s * br] });
        k.box(g, o.browC || INK, [s * 0.095, 0.182, 0.158], [0.105, 0.032, 0.035], { rot: [-0.25, s * 0.3, s * br] });
        if (!o.noBlush) k.ball(g, o.blush || '#f07f5c', [s * 0.15, -0.015, 0.142], [0.042, 0.032, 0.02]);
      });
      k.ball(g, o.bill || BILL, [0, -0.018, 0.225], [0.078, 0.045, 0.085]); k.ball(g, o.bill || BILL, [0, -0.045, 0.305], [0.105, 0.028, 0.105], { rot: [0.12, 0, 0] });
      k.ball(g, o.billD || '#cf6a24', [0, -0.09, 0.27], [0.082, 0.024, 0.1], { rot: [o.open ? 0.42 : 0.14, 0, 0] });
      [1, -1].forEach(function (s) { k.ball(g, '#7d3a1b', [s * 0.03, 0.008, 0.292], [0.011, 0.008, 0.015], { seg: 5 }); });
      if (!o.noTuft) for (var i = 0; i < 3; i++) k.tube(g, o.tuft || o.head, [[(i - 1) * 0.03, 0.2, -0.02], [(i - 1) * 0.06, 0.29, -0.05], [(i - 1) * 0.1, 0.32, -0.12]], function (t) { return 0.026 * (1 - t) + 0.008; }, { sub: 3, seg: 6 });
      if (o.onHead) o.onHead(g);
    });
    var wk = d.wake = k.decal(d.n, wakeTex(k), [0, 0.08, -0.62], [1.35, 1.7]); wk.rotation.set(Math.PI / 2, 0, 0); wk._noCast = true;
    d.ring = k.foamRing(k.group(d.n, [0, 0, -0.06]), [0, 0.085, 0], 0.62); d.ring.parent.scaling.set(0.8, 1, 1.12); d.ring._noCast = true;
    d.ph = k.rand() * 6.28; return d;
  }
  /* Nhịp chung: nhấp nhô, lắc đầu; vỗ cánh hoảng khi xuồng tới trong 4,5 m. */
  function idle(k, d, t, look) {
    var q = t * 2.1 + d.ph, near = 0; d.b.position.y = 0.025 * Math.sin(q); d.b.rotation.z = 0.05 * Math.sin(q * 0.8); d.b.rotation.x = 0.03 * Math.cos(q);
    if (k.boatNode) { var a = d.n.getAbsolutePosition(), b = k.boatNode.position, f = Math.hypot(a.x - b.x, a.z - b.z); near = Math.max(0, Math.min(1, (6.2 - f) / 1.8)); }
    d.h.rotation.y = (look || 0) + 0.22 * Math.sin(t * 0.7 + d.ph * 2); d.h.rotation.z = 0.07 * Math.sin(t * 1.1 + d.ph); d.h.position.z = (d.o.hz || 0.34) + 0.025 * Math.sin(q * 2);
    var fl = near * (0.75 + 0.55 * Math.sin(t * 17 + d.ph)) + 0.04; d.w[0].rotation.z = fl; d.w[1].rotation.z = -fl; return near;
  }
  function place(o, d, ds, y, yaw) { var p = o.at(ds, y, 0); d.n.position.set(p[0], 0, p[2]); d.n.rotation.y = o.yaw(ds) + yaw; }
  function L(o) { return Math.max(7, Math.min(12, o.len || 9)); }

  function khanRan(k, g, c1, c2, y, z) { // khăn rằn: vòng ô đen trắng + hai đuôi
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; k.ball(g, i % 2 ? c1 : c2, [Math.sin(a) * 0.14, y, z + Math.cos(a) * 0.14], [0.05, 0.05, 0.045], { rot: [0, a, 0], seg: 6 }); }
    [0.05, -0.06].forEach(function (x, j) { for (var q = 0; q < 3; q++) k.box(g, (q + j) % 2 ? c1 : c2, [x + j * -0.02 * q, y - 0.05 - q * 0.065, z + 0.165 + q * 0.022 - q * q * 0.004], [0.085, 0.068, 0.03], { rot: [-0.25, 0, j ? -0.15 : 0.15] }); });
  }

  NTS.registerObstacle('ducks', {
    boatBack: 7.5, variants: [{ name: 'Mẹ trắng dắt năm con', note: 'Vịt mẹ trắng dắt năm vịt con vàng lội vòng: một con cưỡi lưng mẹ, con chót ngơ ngác ngó quanh; đọc bằng chuỗi chấm vàng tươi trên nước két.', cam: [0.45, 1.08, 9.5, 3.6], build: function (k, o) {
        var len = L(o), mom = duck(k, o.root, { size: 1.42, fat: 1.08, body: '#fdf6e6', head: '#fffaf0', wing: '#efe3cb', wing2: '#fff8ea', brow: 0.2, tuft: '#fff8ea', onBody: function (g) { khanRan(k, g, '#d8453a', '#fff6e4', 0.4, 0.31); } });
        var baby = function (i, par) { return duck(k, par, { size: 0.82 - 0.05 * (i % 2), fat: 1.02, body: '#fbc93d', breast: '#ffdb62', head: '#ffd44e', wing: '#f0ae2b', brow: i === 4 ? 0.5 : 0.15, browC: '#8a4f1c', open: i % 2 === 0, tuft: '#f0ae2b', neck: 0.5, hz: 0.24, bill: '#f28a2b' }); };
        var kids = [0, 1, 2, 4].map(function (i) { return baby(i, o.root); }), rider = baby(3, mom.b); rider.n.scaling.setAll(0.5); rider.n.position.set(0, 0.32, -0.16); rider.wake.dispose(); rider.ring.setEnabled(false); rider.wake = null;
        // vòng bầu dục đi đều 0,3 m/s
        var N = 90, P = [], D = [0], i; for (i = 0; i <= N; i++) { var a = i / N * 2 * Math.PI; P.push([len / 2 - Math.cos(a) * (len / 2 - 0.9), 1.18 * Math.sin(a)]); if (i) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); } var T = D[N];
        var at = function (s) { s = ((s % T) + T) % T; var j = 1; while (D[j] < s) j++; var u = (s - D[j - 1]) / (D[j] - D[j - 1]); return [P[j - 1][0] + (P[j][0] - P[j - 1][0]) * u, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * u]; };
        var go = function (d, s, wob) { var p = at(s), q = at(s + 0.35); place(o, d, p[0], o.y + p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0]) + (wob || 0)); };
        /* game có thể điều khiển đàn: root.metadata.drive = 6 mục {ds, y, yaw, dead, h, spin, free}; thứ tự mẹ, bốn vịt con, con cưỡi lưng (free: tự bơi, rời lưng mẹ); h, spin: bị hất tung */
        var drive = function (L, t) { [mom].concat(kids, rider).forEach(function (d, i) { var q = L[i]; if (d === rider && q.free && d.n.parent !== o.root) { d.n.parent = o.root; d.n.scaling.setAll(1); } if (d !== rider || q.free) place(o, d, q.ds, q.y, q.yaw); if (q.h != null) { d.n.position.y = q.h; d.n.rotation.x = q.spin || 0; } idle(k, d, t, 0); if (d === rider) d.b.position.y = 0; if (q.dead) { d.b.rotation.z = 2.9; d.b.position.y = d === rider ? 0.1 : 0.16; d.w[0].rotation.z = d.w[1].rotation.z = 0; } }); };
        return function (t) { var M = o.root.metadata; if (M && M.drive) return drive(M.drive, t); var s0 = t * 0.3 - 0.6; go(mom, s0); idle(k, mom, t, -0.35); idle(k, rider, t); rider.b.position.y = 0; kids.forEach(function (d, j) { go(d, s0 - 1.5 - j * 1.0 - (j === 3 ? 0.55 + 0.2 * Math.sin(t) : 0), 0.18 * Math.sin(t * 2.3 + j)); idle(k, d, t, j === 3 ? 0.8 * Math.sin(t * 0.9) : 0); if (j === 3) { var f = 0.5 + 0.5 * Math.sin(t * 14); d.w[0].rotation.z = f; d.w[1].rotation.z = -f; } }); };
      } }]
  });
})();

/* Vật cản: buffalo — Bé chăn trâu thổi sáo. Mẫu đã chốt 2026-12-24 (bản thử nghiệm buffalo số 5). */
(function () {
  'use strict';
  var B = window.BABYLON, INK = '#2a1712', HAIR = '#33241f';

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
  var cl = function (v) { return Math.max(0, Math.min(1, v)); }, ss = function (a, b, v) { var t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  function shadeTex(k) { // bóng trâu dưới nước: thân, đầu, hai sừng; mép nhoè
    return k._bufShade || (k._bufShade = k.canvasTex(256, 384, function (c, w, h) {
      c.filter = 'blur(9px)'; c.fillStyle = '#0a3138'; c.strokeStyle = '#0a3138'; c.lineCap = 'round';
      c.beginPath(); c.ellipse(w / 2, 226, 66, 112, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(w / 2, 92, 40, 46, 0, 0, 7); c.fill(); c.lineWidth = 19;
      [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(w / 2 + s * 26, 104); c.quadraticCurveTo(w / 2 + s * 92, 112, w / 2 + s * 74, 44); c.stroke(); });
    }, true));
  }

  /* Trâu đất nặn, đầu quay +z, gốc ở mặt nước. */
  function buffalo(k, o, c) {
    var top = k.group(o.root, o.at(0, o.y, 0), [0, o.yaw(0) + Math.PI + (c.yaw || 0), 0]), rig = k.group(top), b = { top: top, rig: rig, c: c };
    var by = c.low || 0, W = c.fat || 1;
    b.body = part(k, rig, [0, by, 0], function (g) {
      k.ball(g, c.col, [0, 0.2, -0.45], [0.88 * W, 0.78, 1.2], { seg: 16 }); k.ball(g, c.col, [0, 0.36, 0.3], [0.72 * W, 0.72, 0.68], { seg: 14 }); k.ball(g, c.col, [0, 0.4, -1.15], [0.66 * W, 0.56, 0.56], { seg: 12 });
      k.tube(g, c.col, [[0, 0.45, 0.45], [0, 0.72, 0.95], [0, 0.86, 1.2]], function (t) { return 0.52 - 0.17 * t; }, { seg: 14 });
      k.ball(g, c.light, [0, 0.36, 0.95], [0.3, 0.3, 0.16], { rot: [-0.5, 0, 0] }); // yếm sáng
      for (var i = 0; i < 6; i++) k.ball(g, c.dark, [0, 1.05 - Math.pow((i - 1.6) / 4.4, 2) * 0.32, 0.42 - i * 0.29], [0.085, 0.05, 0.17], { seg: 7, rot: [(i - 1.6) * -0.07, 0, 0] });
      if (c.onBody) c.onBody(g);
    });
    b.tail = part(k, rig, [0, by + 0.62, -1.6], function (g) { k.tube(g, c.col, [[0, 0, 0], [0, 0.12, -0.2], [0, -0.15, -0.36], [0, -0.42, -0.36]], 0.05); k.ball(g, HAIR, [0, -0.5, -0.36], [0.09, 0.17, 0.09]); });
    var hp = c.head || [0, 1.0, 1.18]; b.head = part(k, rig, [hp[0], by + hp[1], hp[2]], function (g) {
      var br = -(c.brow || 0), S = c.skull || 1;
      k.ball(g, c.col, [0, 0.03, 0], [0.45 * S, 0.43, 0.44], { seg: 16 }); k.ball(g, c.muz || c.col, [0, -0.2, 0.36], [0.35, 0.265, 0.32], { seg: 14 }); k.ball(g, c.nose, [0, -0.1, 0.6], [0.23, 0.155, 0.125], { seg: 12 });
      [1, -1].forEach(function (s) {
        k.ball(g, INK, [s * 0.1, -0.085, 0.705], [0.045, 0.036, 0.022], { rot: [0, s * 0.3, s * 0.4] });
        k.ball(g, '#fffaf0', [s * 0.205, 0.135, 0.36], [0.128, 0.135, 0.085], { seg: 12 });
        var ex = s * 0.19 + (c.lookX || 0), ey = 0.125 + (c.lookY || 0); k.ball(g, '#7a4322', [ex, ey, 0.433], [0.068, 0.076, 0.024]); k.ball(g, INK, [ex, ey, 0.45], [0.042, 0.05, 0.018]); k.ball(g, '#ffffff', [ex + 0.024, ey + 0.03, 0.466], 0.015, { seg: 5 });
        if (c.lid) k.ball(g, c.lid, [s * 0.208, 0.288 - (c.lidH || 0.075), 0.352], [0.146, c.lidH || 0.075, 0.108], { rot: [0, 0, s * br] });
        k.box(g, c.browC || HAIR, [s * 0.22, 0.315, 0.35], [0.24, 0.07, 0.075], { rot: [-0.25, s * 0.32, s * br] });
        k.ball(g, c.blush || '#e0785f', [s * 0.32, -0.06, 0.34], [0.085, 0.06, 0.05]);
        k.ball(g, c.col, [s * 0.62, -0.02, -0.04], [0.27, 0.125, 0.07], { rot: [0, s * 0.35, s * (c.ear == null ? -0.3 : c.ear)] }); k.ball(g, c.earIn || '#d99a86', [s * 0.64, -0.025, 0.012], [0.19, 0.075, 0.045], { rot: [0, s * 0.35, s * (c.ear == null ? -0.3 : c.ear)] });
        var H = c.horn || [[0.3, 0.3, -0.02], [0.72, 0.36, -0.08], [1.02, 0.66, -0.16], [0.92, 1.08, -0.2]], R = c.hornR || 0.15, pts = H.map(function (p) { return [s * p[0], p[1], p[2]]; });
        k.tube(g, c.hornC, pts, function (t) { return R * (1 - 0.86 * t * t) * (1 + 0.05 * Math.cos(t * 44)); }, { sub: 9, seg: 12 }); k.ball(g, c.col, pts[0], [R * 1.25, R * 1.2, R * 1.2]);
      });
      for (var i = 0; i < 7; i++) k.ball(g, i % 2 ? HAIR : (c.hair2 || '#4a352c'), [(i - 3) * 0.06, 0.41 - Math.abs(i - 3) * 0.012, 0.2], [0.045, 0.13, 0.05], { rot: [-0.75, 0, (i - 3) * -0.13], seg: 7 });
      k.tube(g, '#5a2620', c.smile === false ? [[-0.15, -0.31, 0.62], [0, -0.285, 0.665], [0.15, -0.31, 0.62]] : [[-0.17, -0.265, 0.6], [0, -0.32, 0.655], [0.17, -0.265, 0.6]], 0.017);
      if (c.onHead) c.onHead(g);
    });
    b.jaw = part(k, b.head, [0, -0.33, 0.34], function (g) { k.ball(g, c.jawC || c.muz || c.col, [0, 0, 0], [0.265, 0.13, 0.25], { seg: 10 }); if (c.onJaw) c.onJaw(g); });

    // bóng tối mờ, bọt báo, vòng bọt quanh thân, vương miện nước khi trồi/lặn
    b.shade = k.decal(top, shadeTex(k), [0, 0.115, 0.15], [3.3, 4.7], { zOffset: -2 }); b.shade.rotation.set(Math.PI / 2, 0, 0); b.shade._noCast = true;
    b.rings = [[0, -0.4, 1.12, 1.4], [0, c.low ? 1.25 : 0.75, 0.8, 0.8]].map(function (q) { var g = k.group(top, [q[0], 0, q[1]]); g.scaling.set(q[2], 1, q[3]); k.foamRing(g, [0, 0.12, 0], 1)._noCast = true; return g; });
    b.warn = k.group(top); var wr = k.group(b.warn); wr.scaling.set(1.15, 1, 1.45); k.foamRing(wr, [0, 0.125, 0], 1)._noCast = true;
    b.bub = []; for (var i = 0; i < 11; i++) { var a = i * 2.4, r = 0.22 + 0.27 * Math.sqrt(i), m = k.ball(b.warn, '#f2fffa', [Math.sin(a) * r, 0.05, 0.35 + Math.cos(a) * r * 1.25], 0.16 + (i % 4) * 0.032, { seg: 8, mat: { alpha: 0.88, glow: 0.45, spec: 0.7, power: 50, flat: true } }); m._r = m.scaling.x; m._noCast = true; b.bub.push(m); }
    b.crown = part(k, top, [0, 0, 0.1], function (g) { for (var i = 0; i < 26; i++) { var a = i * 0.2417 * 2, q = 1 + (i % 3) * 0.13; k.ball(g, i % 4 ? '#f2fffa' : '#bfeee6', [Math.sin(a) * 1.05 * q, 0.1 + (i % 5) * 0.2, Math.cos(a) * 1.55 * q], [0.065, 0.11 + (i % 3) * 0.035, 0.065], { seg: 6 }); } }); b.crown._noCast = true;
    b.sr = k.group(top); k.foamRing(k.group(b.sr, [0, 0, 0]), [0, 0.07, 0], 1)._noCast = true;
    var ph0 = (o.f && o.f.phase) || 0, depth = c.depth || 2.6;
    /* step(t) → {p: pha 0–7, h: độ cao thân, up: 0 lặn … 1 nổi} */
    b.step = function (t) {
      var p = (((t + ph0) % 7) + 7) % 7; if (o.root.metadata && o.root.metadata.down) p = 5; /* xuồng đang đè: bỏ lượt trồi này */ var up = p < 4 ? 1 : p < 4.35 ? 1 - (p - 4) / 0.35 : p < 6.65 ? 0 : (p - 6.65) / 0.35, e = 1 - Math.pow(1 - up, 2), dive = p >= 4 && p < 4.35;
      var over = p < 0.6 ? 0.14 * Math.sin(p / 0.6 * Math.PI) : 0; // nảy nhẹ khi vừa trồi
      rig.position.y = -depth * (1 - e) + over + 0.035 * Math.sin(t * 1.7) * up; rig.rotation.x = (dive ? 0.42 : -0.3) * (1 - up) + 0.02 * Math.sin(t * 1.3); rig.rotation.z = 0.025 * Math.sin(t * 1.05); rig.setEnabled(up > 0.02);
      b.rings.forEach(function (r) { r.setEnabled(up > 0.5); });
      var w = p >= 5.5, u = cl((p - 5.5) / 1.15); b.shade.setEnabled(up < 0.9); b.shade.material.alpha = (0.5 + 0.35 * u) * (1 - up) + 0.02; var sw = (0.86 + 0.14 * u) * (1 + 0.025 * Math.sin(t * 2.3)); b.shade.scaling.set(sw, sw, 1); b.shade.position.x = 0.07 * Math.sin(t * 1.4) * (1 - u);
      b.warn.setEnabled(w); if (w) { wr.scaling.set(0.5 + 0.75 * u, 1, 0.6 + 0.95 * u); b.bub.forEach(function (m, i) { var q = (t * (1.25 + (i % 3) * 0.25) + i * 0.37) % 1, s = m._r * (0.7 + 0.5 * u) * (q < 0.82 ? 0.35 + 0.8 * q : Math.max(0.01, (1 - q) * 5.4)); m.scaling.setAll(s); m.position.y = 0.02 + s * 0.7; }); }
      var c0 = p >= 6.62 ? (p - 6.62) / 0.85 : p < 0.47 ? (p + 0.38) / 0.85 : p >= 4.05 && p < 4.9 ? (p - 4.05) / 0.85 : -1; b.crown.setEnabled(c0 >= 0); b.sr.setEnabled(c0 >= 0);
      if (c0 >= 0) { b.crown.scaling.set(0.75 + 0.5 * c0, 0.02 + 1.3 * Math.sin(c0 * Math.PI), 0.75 + 0.45 * c0); b.crown.position.y = -0.18 * c0; b.sr.scaling.set(0.9 + 0.75 * c0, 1, 1.2 + 0.9 * c0); }
      b.tail.rotation.z = 0.55 * Math.sin(t * 2.6); b.tail.rotation.x = 0.2 * Math.sin(t * 1.9); b.head.rotation.y = (c.hy || 0) + 0.13 * Math.sin(t * 0.8); b.head.rotation.z = (c.hz || 0) + 0.05 * Math.sin(t * 1.15); b.head.rotation.x = (c.hx || 0) + 0.04 * Math.sin(t * 1.6);
      return { p: p, up: up, h: rig.position.y };
    };
    return b;
  }
  function chew(b, t, sp) { b.jaw.position.y = -0.345 + 0.03 * Math.sin(t * sp); b.jaw.position.x = 0.05 * Math.sin(t * sp * 0.5); }

  function nonLa(k, g, pos, rot, s) { var n = k.group(g, pos, rot); n.scaling.setAll(s); k.lathe(n, '#ecd9a2', [[0.001, 0.2], [0.03, 0.19], [0.17, 0.075], [0.31, -0.05], [0.315, -0.065], [0.29, -0.055], [0.001, 0.1]], { seg: 22 }); [[0.11, 0.128], [0.2, 0.052], [0.3, -0.042]].forEach(function (q) { k.torus(n, '#c79a55', [0, q[1], 0], q[0], 0.009, { seg: 20 }); }); return n; }

  NTS.registerObstacle('buffalo', {
    boatBack: 7.5, variants: [{ name: 'Bé chăn trâu thổi sáo', note: 'Thằng bé quàng khăn rằn ngồi lưng trâu thổi sáo; trâu lặn thì nón lá trôi trên mặt nước, ống sáo ló lên phun bong bóng cho người chơi thấy chỗ.', cam: [0.55, 1.17, 8.6, -0.2], build: function (k, o) {
        var b = buffalo(k, o, { col: '#7a655c', dark: '#594841', light: '#a08a7c', muz: '#96807a', nose: '#cc8571', hornC: '#e9d6a4', brow: 0.12, lid: '#6a564e', lidH: 0.058, yaw: 0.3, depth: 3.5, hy: -0.1, head: [0, 0.86, 1.32], horn: [[0.3, 0.28, -0.02], [0.72, 0.3, -0.1], [0.98, 0.56, -0.26], [0.84, 0.92, -0.42]],
          onBody: function (g) { k.ball(g, '#d9402f', [0, 1.0, -0.42], [0.5, 0.06, 0.44], { seg: 12 }); k.ball(g, '#f2b23a', [0, 1.02, -0.42], [0.38, 0.062, 0.32], { seg: 12 }); } });
        var skin = '#ee9c66', shirt = '#8a4f7d', kid = k.group(b.rig, [0, 1.02, -0.42]);
        var kb = part(k, kid, [0, 0, 0], function (g) {
          [1, -1].forEach(function (s) { k.tube(g, '#4a5568', [[s * 0.1, 0.1, 0], [s * 0.36, 0.11, 0.2], [s * 0.5, -0.05, 0.27]], 0.105, { sub: 4 }); k.tube(g, skin, [[s * 0.5, -0.06, 0.27], [s * 0.62, -0.32, 0.27]], 0.062, { smooth: false }); k.ball(g, skin, [s * 0.65, -0.37, 0.33], [0.06, 0.045, 0.1]); });
          k.ball(g, shirt, [0, 0.32, 0], [0.205, 0.28, 0.17], { seg: 12 }); k.ball(g, '#4a5568', [0, 0.1, 0], [0.2, 0.12, 0.18]);
          for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; k.ball(g, i % 2 ? '#fff6e4' : '#2c2a33', [Math.sin(a) * 0.13, 0.55, Math.cos(a) * 0.115], [0.052, 0.048, 0.045], { rot: [0, a, 0], seg: 6 }); } [0, 1, 2].forEach(function (i) { k.box(g, i % 2 ? '#fff6e4' : '#2c2a33', [-0.09 - i * 0.012, 0.48 - i * 0.075, 0.155 + i * 0.01], [0.09, 0.075, 0.03]); });
          // hai tay nâng sáo ngang miệng
          [[0.19, 0.46, 0.02, 0.36, 0.38, 0.15, 0.27, 0.6, 0.31], [-0.19, 0.46, 0.02, -0.33, 0.36, 0.16, -0.02, 0.59, 0.33]].forEach(function (q) { var s = [q[0], q[1], q[2]], e = [q[3], q[4], q[5]], h = [q[6], q[7], q[8]]; k.tube(g, skin, [s, e, h], 0.048, { sub: 5 }); k.tube(g, shirt, [s, [(s[0] + e[0] * 2) / 3, (s[1] + e[1] * 2) / 3, (s[2] + e[2] * 2) / 3]], function (t) { return 0.075 + 0.012 * t; }, { smooth: false }); k.ball(g, shirt, s, 0.08); k.ball(g, skin, h, [0.055, 0.055, 0.055]); });
        });
        var kh = part(k, kid, [0, 0.8, 0.02], function (g) {
          k.ball(g, skin, [0, 0, 0], [0.225, 0.21, 0.205], { seg: 14 }); k.ball(g, HAIR, [0, 0.075, -0.045], [0.232, 0.16, 0.195]); [-2, -1, 0, 1, 2].forEach(function (i) { k.ball(g, HAIR, [i * 0.055, 0.14 - Math.abs(i) * 0.012, 0.15], [0.036, 0.062, 0.03], { rot: [-0.25, 0, i * -0.16], seg: 6 }); });
          [1, -1].forEach(function (s) { k.ball(g, skin, [s * 0.225, -0.02, -0.01], [0.055, 0.075, 0.05]); k.ball(g, '#e07d52', [s * 0.25, -0.02, 0.02], [0.028, 0.045, 0.03]); k.ball(g, '#fffaf0', [s * 0.083, 0.035, 0.175], [0.053, 0.056, 0.036]); k.ball(g, '#6b3a1e', [s * 0.078, 0.03, 0.203], [0.028, 0.032, 0.013]); k.ball(g, INK, [s * 0.078, 0.03, 0.211], [0.017, 0.021, 0.01], { seg: 6 }); k.box(g, HAIR, [s * 0.087, 0.103, 0.18], [0.09, 0.026, 0.03], { rot: [-0.1, s * 0.3, s * -0.2] }); k.ball(g, '#ee7a55', [s * 0.135, -0.055, 0.15], [0.052, 0.045, 0.028]); });
          k.ball(g, '#e8845c', [0, -0.018, 0.21], [0.046, 0.04, 0.042]); k.ball(g, '#a34434', [0.0, -0.103, 0.183], [0.03, 0.024, 0.02]);
          k.tube(g, '#e3b04a', [[-0.1, -0.112, 0.215], [0.58, -0.17, 0.275]], 0.026, { smooth: false, seg: 9 }); [0.03, 0.4].forEach(function (u) { k.torus(g, '#d9402f', [-0.1 + 0.68 * u, -0.112 - 0.058 * u, 0.215 + 0.06 * u], 0.026, 0.01, { rot: [0, 0, 1.49], seg: 10 }); }); k.ball(g, '#d9402f', [0.55, -0.24, 0.275], [0.022, 0.07, 0.022]);
        });
        var hat = part(k, b.top, [0, 2.5, 0], function (g) { nonLa(k, g, [0, 0, 0], [0, 0, 0], 1.18); k.torus(g, '#d9402f', [0, 0.02, 0], 0.27, 0.018); });
        var pipe = part(k, b.top, [0.42, 0, 0.2], function (g) { k.tube(g, '#e3b04a', [[0, -0.3, 0], [0.03, 0.42, 0]], 0.038, { smooth: false, seg: 10 }); k.torus(g, '#d9402f', [0.02, 0.3, 0], 0.04, 0.015, { seg: 12 }); k.ball(g, INK, [0.03, 0.422, 0], [0.024, 0.006, 0.024]); }), pr = k.foamRing(b.top, [0.42, 0.07, 0.2], 0.2); pr._noCast = true;
        var puff = [0, 1, 2].map(function () { var m = k.ball(b.top, '#f2fffa', [0, 0, 0], 0.07, { seg: 7, mat: { alpha: 0.85, glow: 0.4, spec: 0.7, flat: true } }); m._noCast = true; return m; });
        var note = [0, 1].map(function (i) { var m = part(k, b.top, [0, 0, 0], function (g) { k.ball(g, '#fff6e4', [0, 0, 0], [0.075, 0.055, 0.04], { rot: [0, 0, 0.4] }); k.tube(g, '#fff6e4', [[0.06, 0.02, 0], [0.07, 0.27, 0]], 0.016, { smooth: false, seg: 6 }); k.tube(g, '#fff6e4', [[0.07, 0.27, 0], [0.15, 0.2, 0], [0.13, 0.12, 0]], 0.02, { sub: 3, seg: 6 }); }); m._noCast = true; return m; });
        return function (t) {
          var q = b.step(t), p = q.p; chew(b, t, 2.2); kid.rotation.z = 0.08 * Math.sin(t * 1.9); kh.rotation.z = 0.1 * Math.sin(t * 1.9 + 0.6); kh.rotation.y = 0.12 * Math.sin(t * 0.9);
          var hy = q.h + 1.02 + 0.8 + 0.225, fl = 0.13 + 0.025 * Math.sin(t * 2.3), on = hy > fl; hat.position.set(on ? 0 : 0.12 * Math.sin(t * 0.8), Math.max(hy, fl), -0.42); hat.rotation.set(on ? -0.14 : 0.1 * Math.sin(t * 1.7), on ? 0 : t * 0.5, on ? kid.rotation.z + kh.rotation.z : 0.13 * Math.cos(t * 1.5));
          var pi = ss(4.35, 4.75, p) * (1 - ss(6.4, 6.65, p)); pipe.scaling.setAll(1.4); pipe.setEnabled(pi > 0.01); pr.setEnabled(pi > 0.4); pipe.position.y = -0.45 * (1 - pi) + 0.02 * Math.sin(t * 5); pipe.rotation.z = 0.1 * Math.sin(t * 2.1);
          puff.forEach(function (m, i) { var u = (t * 1.1 + i / 3) % 1; m.setEnabled(pi > 0.9); m.position.set(0.45 + 0.08 * Math.sin(t * 4 + i * 2), 0.45 + u * 0.75, 0.2); m.scaling.setAll(0.03 + 0.075 * u); });
          note.forEach(function (m, i) { var u = (t * 0.45 + i * 0.5) % 1; m.setEnabled(q.up >= 1 && p > 0.3); m.position.set(0.65 + 0.35 * u + 0.1 * Math.sin(t * 3 + i), 1.75 + u * 0.95, -0.15); m.scaling.setAll(1.25 * Math.sin(u * Math.PI) + 0.01); m.rotation.y = Math.PI; m.rotation.z = 0.25 * Math.sin(t * 3 + i * 2); });
        };
      } }]
  });
})();

/* Vật cản: hyacinth — Cụm nhỏ rải rác. Mẫu đã chốt 2026-12-24 (bản thử nghiệm hyacinth số 2). */
(function () {
  'use strict';
  var TAU = Math.PI * 2, G = ['#62c95a', '#86e066', '#4cb35c'], TIM = '#8459dc', TIM2 = '#a785ee';
  // gộp cả cụm thành MỘT mesh, màu ghi vào đỉnh (nhiều cụm trôi mà vẫn nhẹ); trả về nhóm để nhân bản
  function pack(k, parent, build) {
    var r = k.group(null), L = []; build(r); r.computeWorldMatrix(true);
    r.getChildMeshes(false).forEach(function (m) { var n = m.getTotalVertices(), c = m.material.diffuseColor, a = new Float32Array(n * 4), i; if (!n) return; for (i = 0; i < n; i++) { a[i * 4] = c.r; a[i * 4 + 1] = c.g; a[i * 4 + 2] = c.b; a[i * 4 + 3] = 1; } m.setVerticesData('color', a); m.computeWorldMatrix(true); L.push(m); });
    var o = BABYLON.Mesh.MergeMeshes(L, true, true); o.material = k.mat('#ffffff'); o.isPickable = false; o.parent = parent; r.dispose(); return parent;
  }
  function copy(k, src, parent) { var g = k.group(parent); src.getChildMeshes(true).forEach(function (m) { var c = m.clone(m.name, g); c.isPickable = false; }); return g; }
  // một bụi: lá tròn bóng trên cuống phồng, xoè hoa thị
  function bush(k, r, x, z, s, ph) {
    var n = 6, i; for (i = 0; i < n; i++) { var a = i * TAU / n + ph, inn = i % 2, R = (inn ? 0.13 : 0.25) * s, h = (inn ? 0.36 : 0.2) * s, S = Math.sin(a), C = Math.cos(a); k.ball(r, G[(i + Math.round(ph * 7)) % 3], [x + S * R * 1.15, h + 0.04, z + C * R * 1.15], [0.185 * s, 0.04 * s, 0.19 * s], { rot: [-0.32 + inn * 0.12, a, 0], seg: 3 }); if (!inn) k.ball(r, '#a5d96f', [x + S * R * 0.6, h * 0.45, z + C * R * 0.6], [0.05 * s, 0.1 * s, 0.05 * s], { seg: 2 }); }
  }
  function bloom(k, r, x, z, s) { // bông tím nhiều tầng, đốm vàng
    k.cyl(r, '#8fcf62', [x, 0.3 * s, z], 0.03 * s, 0.025 * s, 0.5 * s, { seg: 5 }); for (var j = 0; j < 3; j++) for (var i = 0; i < 4; i++) { var a = i * TAU / 4 + j * 0.8, R = (0.1 - j * 0.022) * s; k.ball(r, (i + j) % 3 ? TIM : TIM2, [x + R * Math.sin(a), (0.47 + j * 0.115) * s, z + R * Math.cos(a)], [0.085 * s, 0.07 * s, 0.085 * s], { seg: 2 }); }
    k.ball(r, TIM2, [x, 0.8 * s, z], 0.06 * s, { seg: 2 }); [0, 1, 2].forEach(function (i) { var a = i * 2.1 + 2.4; k.ball(r, '#ffd84f', [x + 0.165 * s * Math.sin(a), 0.6 * s, z + 0.165 * s * Math.cos(a)], 0.026 * s, { seg: 2 }); });
  }
  // giề hình giọt nước, nửa rộng w, dài l; +z (hạ lưu) bầu, −z thon
  function mat(k, r, w, l, o) {
    o = o || {}; var st = o.step || 0.44, i = 0, rnd = NTS.util.rng(o.seed || 5), W = function (z) { var u = (z + l / 2) / l; return w * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, 1.35))), 0.7) * (0.93 + 0.1 * Math.sin(u * 13)); };
    k.blob(r, '#2f7f4a', [0, -0.03, l * 0.06], [w * 0.82, 0.1, l * 0.4], { lump: 0.12, seed: o.seed || 5, sub: 4 });
    for (var z = -l / 2 + 0.2; z < l / 2; z += st * 0.88) { var b = W(z), n = Math.max(1, Math.round(2 * b / st)); for (var j = 0; j < n; j++) { var x = n === 1 ? 0 : -b + 2 * b * j / (n - 1); x += (rnd() - 0.5) * 0.14; var zz = z + (rnd() - 0.5) * 0.16, q = rnd(); if (o.skip && o.skip(x, zz)) continue; bush(k, r, x, zz, 0.85 + 0.45 * rnd(), i * 0.9); if (q < (o.bloom || 0)) bloom(k, r, x + 0.05, zz, 0.85 + 0.35 * rnd()); i++; } }
  }
  function tailTex(k) { return k._hyaTail || (k._hyaTail = k.canvasTex(128, 512, function (c) { c.strokeStyle = '#e4fff2'; c.lineCap = 'round'; [[26, 60, 300], [64, 20, 420], [102, 90, 260]].forEach(function (q, i) { for (var j = 0; j < 20; j++) { var u = j / 20; c.globalAlpha = 0.75 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12)); c.lineWidth = 7 * (1 - u * 0.6); c.beginPath(); c.moveTo(q[0] + 7 * Math.sin(u * 8 + i), q[1] + q[2] * u); c.lineTo(q[0] + 7 * Math.sin((u + 0.05) * 8 + i), q[1] + q[2] * (u + 0.05)); c.stroke(); } }); }, true)); }
  /* items: [{node, z0 (0..1 vị trí trên vòng), y, spin, s, wig, r}] — vòng dài o.len; hai đầu vòng lặn xuống + thu nhỏ nên không thấy nhảy */
  function drift(k, o, items, v) {
    var L = Math.max(8, o.len || 22), sm = NTS.util.smooth, fade = Math.min(3, L * 0.16); items.forEach(function (q, i) { q.ph = i * 1.7; if (q.tail) k.decal(q.node, tailTex(k), [0, 0.05, -(q.r || 1) - 1], [Math.min(1.5, (q.w || 0.8) * 1.2), 2.4], { glow: 0.85 }); });
    return function (t) { items.forEach(function (q) {
      var d = (q.z0 * L + t * (v || 0.55)) % L, e = sm(0, fade, d) * (1 - sm(L - fade, L, d)), y = q.y + (q.wig || 0.12) * Math.sin(q.wk ? d * q.wk : t * 0.25 + q.ph), p = o.at(d, y, 0);
      q.node.position.set(p[0], -0.55 * (1 - e) + 0.03 * Math.sin(t * 1.4 + q.ph), p[2]); q.node.rotation.y = o.yaw(d) + (q.yaw || 0) + (q.spin || 0.05) * Math.sin(t * 0.3 + q.ph) + (q.wk ? -Math.atan(q.wig * q.wk * Math.cos(d * q.wk)) : 0); q.node.rotation.z = 0.02 * Math.sin(t * 1.1 + q.ph);
      q.node.scaling.setAll((q.s || 1) * (0.25 + 0.75 * e)); q.node.setEnabled(e > 0.01);
      if (k.floatAside) k.floatAside(o.root, q.node, [[p[0], p[2], (q.tail ? 1.1 : 0.68) * q.node.scaling.x]], p[0], p[2]);
    }); };
  }

  NTS.registerObstacle('hyacinth', { boatBack: 5, boatY: 4.6, variants: [{ name: 'Cụm nhỏ rải rác', note: 'Mười cụm nhỏ thong thả trôi so le, mỗi cụm kéo vệt nước mảnh; đọc tốc độ và hướng dòng rõ mà mặt sông vẫn thoáng.', build: function (k, o) {
      var A = pack(k, k.group(o.root), function (r) { mat(k, r, 0.55, 1.5, { bloom: 0.25, seed: 3 }); }), B = pack(k, k.group(o.root), function (r) { [[0, 0], [0.3, -0.25], [-0.28, -0.2]].forEach(function (p, i) { bush(k, r, p[0], p[1], 1.15 - i * 0.15, i); }); bloom(k, r, 0.05, 0.02, 1.15); }), Y = [0.4, -1.9, 1.9, -0.5, 2.4, -2.3, 1, -1.2, 2.1, 0]; 
      return drift(k, o, Y.map(function (y, i) { var a = i % 2 === 0; return { node: i < 2 ? (a ? A : B) : copy(k, a ? A : B, o.root), z0: (i * 0.1 + 0.03 * Math.sin(i * 5)) % 1, y: y, s: 0.85 + 0.35 * Math.abs(Math.sin(i * 2.2)), spin: 0.35, yaw: a ? 0 : i, r: a ? 0.6 : 0.25, w: 0.7, tail: a ? 1 : 0 }; }), 0.6);
    } }] });
})();

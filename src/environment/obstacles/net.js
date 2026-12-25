/* Vật cản: net — Lưới phơi cọc trúc. Mẫu đã chốt 2026-12-24 (bản thử nghiệm net số 2). */
(function (G) {
  'use strict';
  var B = G.BABYLON, NTS = G.NTS, bake = NTS.gopKhoi, WHITE = '#fffaf0', RED = '#ef5f45', ROPE = '#e8cf96', BAM = '#cfa557';
  /* chia mỗi hàng thành đoạn để nhún lệch nhịp; fn(g, sd, a, b, i, n, P) với P(ds, thêmNgoài, h) → toạ độ */
  function lines(k, o, seg, amp, fn) {
    var L = o.len || 22, n = Math.max(2, Math.round(L / seg)), A = []; [1, -1].forEach(function (sd) {
      var P = function (ds, off, h) { return o.at(ds, sd * (3 + off), h); };
      for (var i = 0; i < n; i++) (function (i) { var nd = bake(k, o.root, function (g) { fn(g, sd, L * i / n, L * (i + 1) / n, i, n, P); }); A.push([nd, i * 1.1 + sd]); })(i);
    }); return function (t) { A.forEach(function (q) { q[0].position.y = amp * Math.sin(t * 1.6 + q[1]); }); };
  }
  function path(P, a, b, step, off, h) { var r = [], n = Math.max(2, Math.ceil((b - a) / step)); for (var i = 0; i <= n; i++) { var s = a + (b - a) * i / n; r.push(P(s, typeof off === 'function' ? off(s) : off, typeof h === 'function' ? h(s) : h)); } return r; }
  function meshMat(k, color, us, vs, glow) { // vật liệu mắt lưới trong suốt
    var tx = k.canvasTex(128, 128, function (c) { c.strokeStyle = color; c.lineWidth = 9; c.lineCap = 'square'; c.beginPath(); c.moveTo(0, 0); c.lineTo(128, 128); c.moveTo(128, 0); c.lineTo(0, 128); c.stroke(); }, true); tx.wrapU = tx.wrapV = 1; tx.uScale = us; tx.vScale = vs; tx.anisotropicFilteringLevel = 8;
    var m = new B.StandardMaterial('luoi', k.scene); m.diffuseTexture = tx; m.useAlphaFromDiffuseTexture = true; m.specularColor = B.Color3.Black(); m.emissiveColor = new B.Color3(1, 1, 1).scale(glow == null ? 0.3 : glow); m.backFaceCulling = false; m.zOffset = -4; m.zOffsetUnits = -4; return m;
  }
  /* dải lưới: hai mép là hai đường điểm; ô lưới đều theo mét */
  function sheet(k, o, sd, off0, h0, off1, h1, color, cell) {
    var L = o.len || 22, P = function (ds, off, h) { return o.at(ds, sd * (3 + off), h); }, a = path(P, 0, L, 0.7, off0, h0), b = path(P, 0, L, 0.7, off1, h1), w = Math.max(0.5, Math.hypot(a[1][0] - b[1][0], a[1][1] - b[1][1], a[1][2] - b[1][2]));
    var m = k.ribbon(o.root, meshMat(k, color, Math.round(L / cell), Math.max(1, Math.round(w / cell))), [a, b]); m._noCast = true; return m;
  }
  function both(k, o, a, b, c, d, col, cell) { return [1, -1].map(function (sd) { return sheet(k, o, sd, a, b, c, d, col, cell); }); }

  function all() { var a = arguments; return function (t) { for (var i = 0; i < a.length; i++) a[i](t); }; }

  NTS.registerObstacle('net', { boatBack: 0, boatY: 0, variants: [{ name: 'Lưới phơi cọc trúc', note: 'Cọc trúc mảnh ngả ra ngoài, lưới vắt võng giữa các cọc, phao trắng viền dưới. Nhìn thoáng, mềm, thấy được nước phía sau.',
      build: function (k, o) {
        var L = o.len || 22, n = Math.max(3, Math.round(L / 2.75)), st = L / n, top = function (s) { var u = s / st - Math.floor(s / st + 1e-6); return 1.42 - 1.7 * u * (1 - u); }; both(k, o, 0.62, top, 0.3, 0.06, 'rgba(255,246,220,.95)', 0.3);
        var P0 = function (sd, ds, off, h) { return o.at(ds, sd * (3 + off), h); };
        bake(k, o.root, function (g) { [1, -1].forEach(function (sd) { for (var i = 0; i <= n; i++) { var s = i * st; k.tube(g, i % 2 ? '#c2b154' : BAM, [P0(sd, s, 0.42, -0.6), P0(sd, s, 0.6, 1.0), P0(sd, s, 0.86, 1.95)], function (t) { return 0.06 - 0.025 * t; }, { seg: 7 }); k.torus(g, RED, P0(sd, s, 0.65, 1.42), 0.065, 0.03, { seg: 9 }); if (i % 2 === 0) k.ball(g, '#ffb347', P0(sd, s, 0.86, 1.97), 0.09, { seg: 7 }); } k.tube(g, ROPE, path(P0.bind(null, sd), 0, L, 0.34, 0.62, top), 0.028, { smooth: false, seg: 5 }); }); });
        var bob = lines(k, o, 3.7, 0.03, function (g, sd, a, b, i, m, P) { k.tube(g, ROPE, path(P, a, b, 0.6, 0.27, 0.07), 0.03, { smooth: false, seg: 5 }); var c = Math.round((b - a) / 0.62); for (var j = 0; j < c; j++) k.ball(g, WHITE, P(a + (j + 0.5) * (b - a) / c, 0.24, 0.09), j % 3 ? 0.17 : 0.225, { seg: 9 }); });
        return k.flexNet ? all(bob, k.flexNet(o)) : bob;
      } }] });
})(window);

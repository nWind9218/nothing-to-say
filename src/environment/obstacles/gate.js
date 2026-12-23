/* Vật cản: gate — Hàng đá hàn. Mẫu đã chốt 2026-12-24 (bản thử nghiệm gate số 1). */
(function (G) {
  'use strict';
  var NTS = G.NTS;
  /** gopKhoi(k, parent, fn(g)) — dựng nhiều khối trong g rồi gộp theo vật liệu, trả về node chứa (ít lệnh vẽ). Dùng chung với softGate.js, net.js */
  var bake = NTS.gopKhoi;
  /** co(k, parent, pos, màu, hướngX, [dài, cao]) — cờ đuôi nheo phất về phía hướngX; trả về hàm hoạt cảnh */
  var flag = NTS.coVai;
  var RED = '#e2493a', WHITE = '#fff6e6', YEL = '#f7c63c', BAM = '#d2a95c';

  function foamTex(k) { // bọt dồn trước hàng chắn (đáy canvas = phía thượng lưu)
    return k._cgFoam || (k._cgFoam = k.canvasTex(512, 128, function (c, w, h) {
      c.lineCap = 'round'; c.strokeStyle = c.fillStyle = '#fff'; var i, x;
      for (i = 0; i < 30; i++) { x = 14 + i * 16.7; c.globalAlpha = 0.95; c.beginPath(); c.ellipse(x, h - 27 + 7 * Math.sin(i * 2.1), 11 + 3 * Math.sin(i * 1.3), 7 + 2 * Math.sin(i), 0, 0, 7); c.fill(); }
      for (i = 0; i < 22; i++) { x = 16 + i * 22.5; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x, 50 - 16 * Math.sin(i * 1.7), 6 + 4 * Math.abs(Math.sin(i * 2.9)), 3.5, 0.3 * Math.sin(i), 0, 7); c.fill(); }
      for (i = 0; i < 9; i++) { x = 20 + i * 55; c.globalAlpha = 0.7; c.lineWidth = 5; c.beginPath(); c.arc(x + 20, h - 4, 22, 3.5, 5.6); c.stroke(); }
    }, true));
  }
  function tongueTex(k) { // lưỡi nước êm chảy qua khe: vệt nét hội tụ, chỉ đường vào
    return k._cgTongue || (k._cgTongue = k.canvasTex(256, 512, function (c, w, h) {
      c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; for (var i = 0; i < 3; i++) { var y = h * (0.80 - i * 0.24); c.globalAlpha = 0.92 - i * 0.2; c.lineWidth = 17; c.beginPath(); c.moveTo(w * 0.27, y + 38); c.lineTo(w * 0.5, y); c.lineTo(w * 0.73, y + 38); c.stroke(); }
      c.globalAlpha = 0.6; c.lineWidth = 8; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(w / 2 + s * 118, h - 12); c.quadraticCurveTo(w / 2 + s * 92, h * 0.6, w / 2 + s * 88, h * 0.3); c.stroke(); });
    }, true));
  }
  /* Dựng hai hàng. fn(seg) với seg: {row, r (node hàng), len, long, X(u) → x cục bộ cách mép khe u mét, e hướng x rời khe} */
  function into(s, fn) { fn(s.g); } // khối tĩnh của cả cổng được gộp chung một lần
  function rows(k, o, fn) { bake(k, o.root, function (all) { rows0(k, o, fn, all); }); }
  function rows0(k, o, fn, all) {
    var g = o.f.mirror === 'left-right' ? 1 : -1, W = o.params.width || 3, gap = o.params.rowSpacing || 12, off = (o.params.offset || 6) / 2;
    [0, 1].forEach(function (i) {
      var ds = i * gap, c = (i ? -1 : 1) * g * off, half = o.half(ds), r = k.group(o.root, o.at(ds, 0, 0), [0, o.yaw(ds), 0]);
      var tg = k.decal(r, tongueTex(k), [-c, 0.1, -0.6], [W - 0.2, 5.2], { zOffset: -5 }); tg._noCast = true; tg.material.zOffsetUnits = -6;
      [1, -1].forEach(function (d) {
        var inn = c + d * W / 2, len = d > 0 ? half - inn : half + inn; if (len < 0.8) return; var s = { row: i, r: r, g: k.group(all, o.at(ds, 0, 0), [0, o.yaw(ds), 0]), len: len, long: len > 6, e: -d, X: function (u) { return -(inn + d * u); } };
        var fm = k.decal(r, foamTex(k), [s.X(len / 2), 0.1, -0.55], [len, 2.5], { zOffset: -5 }); fm._noCast = true; fm.material.zOffsetUnits = -6; var ph = i * 2 + d; k.tick(function (t) { fm.position.z = -0.55 + 0.07 * Math.sin(t * 2.2 + ph); });
        fn(s);
      });
    });
  }
  /* Cột mốc mép khe, nằm hẳn ngoài khe sạch 3 m */
  function pole(k, s, H, col) { k.cyl(s.g, BAM, [s.X(0.3), H / 2 - 0.6, -0.55], 0.075, 0.055, H + 1.2, { seg: 8 }); k.cyl(s.g, col || YEL, [s.X(0.3), 0.22, -0.55], 0.27, 0.27, 0.5, { seg: 14 }); k.torus(s.g, RED, [s.X(0.3), 0.36, -0.55], 0.25, 0.05, { seg: 14 }); k.ball(s.g, RED, [s.X(0.3), H, -0.55], 0.11, { seg: 6 }); }

  function anim(list) { return function (t, dt) { for (var i = 0; i < list.length; i++) list[i](t, dt); }; }

  NTS.registerObstacle('gate', { boatBack: 6.5, boatY: 3, variants: [{ name: 'Hàng đá hàn', note: 'Đá tảng xếp kín từ bờ ra, bọt trắng dồn trước chân đá. Cờ đỏ trên phao vàng cắm đúng hai mép khe.',
      cam: [0.3, 0.98, 29, 3.5],
      build: function (k, o) {
        var A = [], cols = ['#8f8a82', '#a59b8c', '#7d7f80'];
        rows(k, o, function (s) {
          into(s, function (g) {
            pole(k, s, 2.7); var u = 0.98, i = 0; while (u < s.len + 0.35) {
              var big = 0.72 + 0.28 * k.rand(), h = 0.8 + 0.6 * k.rand(), z = (k.rand() - 0.5) * 0.4; if (i === 0) { big = 0.66; h = 1.05; z = 0.1; }
              k.blob(g, cols[i % 3], [s.X(u), 0.08, z], [big, h, 0.85 + 0.2 * k.rand()], { lump: 0.3, freq: 1.2, seed: i * 7.3 + s.row * 31 + (s.long ? 5 : 60), sub: 4 });
              k.blob(g, '#565d60', [s.X(u), -0.2, z], [big * 1.07, 0.42, 1.05], { lump: 0.2, seed: i * 3, sub: 3 });
              if (i % 2) k.blob(g, i % 4 === 1 ? '#7da24b' : '#93b558', [s.X(u), 0.08 + h * 0.72, z + 0.05], [big * 0.62, h * 0.36, 0.55], { lump: 0.35, seed: i * 5, sub: 3 });
              if (i % 3 === 1) k.blob(g, cols[(i + 1) % 3], [s.X(u + 0.4), 0.02, z - 1.0], [0.36, 0.34, 0.33], { lump: 0.3, seed: i + 2, sub: 3 });
              u += big * 1.28; i++;
            }
          });
          A.push(flag(k, s.r, [s.X(0.3) + s.e * 0.05, 2.35, -0.55], RED, s.e, [1.05, 0.62]));
          if (s.long) { // cò trắng đậu trên đá
            var x = s.X(s.row ? 4.2 : 6), b = k.group(s.r, [x, 1.05, 0]); var n = bake(k, b, function (g) { [-0.07, 0.07].forEach(function (q) { k.cyl(g, '#4a4038', [q, 0.24, 0], 0.018, 0.018, 0.55, { seg: 5 }); }); k.ball(g, WHITE, [0, 0.62, 0.05], [0.16, 0.18, 0.32], { rot: [-0.35, 0, 0] }); k.tube(g, WHITE, [[0, 0.72, -0.2], [0, 0.98, -0.34], [0, 1.1, -0.22], [0, 1.26, -0.3]], 0.05, { seg: 7 }); k.ball(g, WHITE, [0, 1.27, -0.34], [0.075, 0.075, 0.11], { seg: 7 }); k.cone(g, '#f0a53a', [0, 1.25, -0.54], 0.035, 0.32, { seg: 6, rot: [-Math.PI / 2, 0, 0] }); }); n.scaling.setAll(1.15); A.push(function (t) { b.rotation.y = 0.5 * Math.sin(t * 0.5 + x); });
          }
        }); return anim(A);
      } }] });
})(window);

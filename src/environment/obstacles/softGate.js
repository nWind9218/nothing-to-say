/* Vật cản: softGate — Vịt phao khăn rằn. Mẫu đã chốt 2026-12-24 (bản thử nghiệm softGate số 3). */
(function (G) {
  'use strict';
  var NTS = G.NTS, bake = NTS.gopKhoi, WHITE = '#fff6e6';
  /* fn(n, sg, e): n là node bên cổng đặt ở mép trong; e = hướng +x ra xa lòng cổng. */
  function sides(k, o, amp, fn) {
    var w = (o.f.width || 4) / 2, L = [];
    [1, -1].forEach(function (sg) {
      var pos = o.at(0, o.y + sg * w, 0), p = k.group(o.root, pos, [0, o.yaw(0), 0]), n = k.group(p);
      fn(n, sg, -sg, p);
      var x = pos[0];
      L.push({ node: n, sg: sg, root: p, x: x, discs: [[x - sg * 1.04, 0, 1], [x - sg * 2.35, 0.5, 0.42], [x - sg * 3.1, 0.95, 0.34]] });
    });
    return function (t) { L.forEach(function (q) {
      var a = t * 1.5 + q.sg * 0.9;
      q.node.position.y = amp * Math.sin(a); q.node.rotation.z = 0.05 * Math.sin(a * 0.8 + 1); q.node.rotation.x = 0.045 * Math.sin(a * 1.1);
      if (k.floatAside) k.floatAside(o.root, q.root, q.discs, q.x, 0, q.node);
    }); };
  }
  function ring(k, p, x, z, r) { var m = k.foamRing(p, [x, 0.08, z], r); m._noCast = true; m.material.zOffsetUnits = -6; }
  function canTex(k) { if (k._pmRan) return k._pmRan; return (k._pmRan = k.canvasTex(128, 128, function (c) { c.fillStyle = '#fff6e6'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#7a3b35'; c.globalAlpha = 0.72; for (var i = 0; i < 4; i++) { c.fillRect(i * 32, 0, 16, 128); c.fillRect(0, i * 32, 128, 16); } })), k._pmRan.wrapU = k._pmRan.wrapV = 1, k._pmRan; }

  NTS.registerObstacle('softGate', { boatBack: 5, boatY: 0, variants: [{ name: 'Vịt phao khăn rằn', note: 'Hai chú vịt bơm hơi to tướng quàng khăn rằn, quay mặt đón xuồng, kéo theo vịt con. Bóng, tròn, vui; to gấp nhiều lần vịt thật nên không lẫn.',
      cam: [0.16, 1.14, 13, 0],
      build: function (k, o) {
        var ran = k._pmRanM; if (!ran) { ran = k._pmRanM = k.mat('#fffdf8', { flat: true }).clone('khanran'); ran.diffuseTexture = canTex(k); ran.diffuseTexture.uScale = 4; ran.diffuseTexture.vScale = 1.5; ran.bumpTexture = null; }
        var gloss = { spec: 0.55, power: 60, flat: true };
        // Chỉ dải sáng ở giữa cặp vịt là làn tính nhịp. Một mũi tên chậm,
        // hai mũi tên nhanh, vẽ đúng biên dùng để chấm tâm xuồng.
        var marker = o.params.rhythm;
        if (marker) {
          var color = marker.index % 2 ? '#ffdc5a' : '#75ffec', mat = { glow: 0.74, flat: true };
          k.tube(o.root, color, [o.at(0, o.y - marker.margin, 0.13), o.at(0, o.y + marker.margin, 0.13)], 0.09, { mat: mat });
          for (var i = 0; i <= marker.index % 2; i++) {
            var s = -0.45 - i * 0.8;
            k.tube(o.root, color, [o.at(s - 0.5, o.y - 0.65, 0.12), o.at(s, o.y, 0.12), o.at(s - 0.5, o.y + 0.65, 0.12)], 0.085, { mat: mat, smooth: false });
          }
        }
        return sides(k, o, 0.07, function (n, sg, e, p) {
          var duck = function (g, x, z, s, yaw, scarf) {
            var d = k.group(g, [x, 0, z], [0, yaw, 0]); d.scaling.setAll(s); var Y = scarf ? '#ffc933' : '#ffdc6b';
            k.ball(d, Y, [0, 0.34, 0.1], [0.78, 0.56, 0.95], { mat: gloss, seg: 14 }); k.ball(d, Y, [0, 0.72, 0.95], [0.26, 0.2, 0.34], { mat: gloss, rot: [-0.7, 0, 0] }); [1, -1].forEach(function (q) { k.ball(d, '#f5b41f', [q * 0.68, 0.46, 0.22], [0.2, 0.3, 0.5], { mat: gloss, rot: [-0.25, 0, q * 0.25] }); k.ball(d, WHITE, [q * 0.2, 1.52, -0.79], [0.11, 0.15, 0.07], { seg: 9, rot: [0, q * 0.35, 0] }); k.ball(d, '#2b2422', [q * 0.2, 1.51, -0.85], [0.055, 0.085, 0.04], { seg: 7 }); k.ball(d, '#f59a7a', [q * 0.36, 1.3, -0.69], [0.09, 0.06, 0.05], { seg: 7, rot: [0, q * 0.6, 0] }); });
            k.ball(d, Y, [0, 1.38, -0.42], 0.5, { mat: gloss, seg: 14 }); k.ball(d, '#f07a35', [0, 1.33, -0.96], [0.25, 0.075, 0.23], { mat: gloss, rot: [0.12, 0, 0] }); k.ball(d, '#d9602a', [0, 1.24, -0.92], [0.19, 0.055, 0.17], { mat: gloss }); k.ball(d, Y, [0.03, 1.9, -0.36], [0.05, 0.13, 0.05], { mat: gloss, rot: [0.4, 0, -0.3], seg: 7 });
            if (scarf) { k.torus(d, ran, [0, 0.93, -0.32], 0.4, 0.13, { seg: 24, rot: [0.22, 0, 0] }); k.box(d, ran, [0.22, 0.66, -0.76], [0.24, 0.55, 0.07], { round: 0.02, rot: [0.3, 0, 0.18] }); }
          };
          bake(k, n, function (g) { duck(g, e * 1.04, 0, 1.05, -e * 0.3, true); duck(g, e * 2.35, 0.5, 0.42, -e * 0.5, false); duck(g, e * 3.1, 0.95, 0.34, -e * 0.2, false); }); ring(k, p, e * 1.04, 0.1, 1.35); ring(k, p, e * 2.35, 0.5, 0.6);
        });
      } }] });
})(window);

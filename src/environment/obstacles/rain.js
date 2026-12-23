/* Vật cản: rain — Màn mưa trắng. Mẫu đã chốt 2026-12-24 (bản thử nghiệm rain số 3). */
(function (G) {
  'use strict';
  var NTS = G.NTS, fx = NTS.fx, U = NTS.util, clamp = U.clamp, lerp = U.lerp, PI = Math.PI;
  var len = function (o) { return Math.max(o.len || 88, 14); };

  // khối hạt mưa: hạt lặp chu kỳ H dọc hướng rơi (nghiêng sl sang phải), chỉ dời cả mesh để rơi
  function drops(k, o, c) {
    var L = len(o), H = 6, top = c.top || 9, copies = Math.ceil((top + H) / H), n = Math.round(clamp(L * c.dens, 60, 1500)), pos = [], ind = [], col = [], nor = [], sl = c.slant || 0, w = c.w / 2, l = c.l;
    for (var i = 0; i < n; i++) {
      var ds = -2 + k.rand() * (L + 4), hf = o.half(ds) + 3.5, y = (k.rand() * 2 - 1) * hf, p = o.at(ds, y, 0), h0 = k.rand() * H, a = k.rand() * PI, ca = Math.cos(a) * w, sa = Math.sin(a) * w, al = c.alpha * (0.55 + 0.45 * k.rand()) * fx.ends(ds, L, 4), len1 = l * (0.7 + 0.6 * k.rand());
      for (var j = 0; j < copies; j++) { var h = h0 + j * H, x = p[0] - sl * h, z = p[2], e = pos.length / 3; if (c.fat) { [[-1, 0], [-0.72, -0.72], [0, -1], [0.72, -0.72], [1, 0], [0.62, 1], [0, 1 + len1 / w], [-0.62, 1]].forEach(function (q, i) { pos.push(x + ca * q[0], h + w * q[1], z + sa * q[0]); nor.push(0, 1, 0); col.push(1, 1, 1, i === 6 ? al * 0.4 : al); if (i > 1) ind.push(e, e + i - 1, e + i); }); } else { pos.push(x - ca, h, z - sa, x + ca, h, z + sa, x - sl * len1, h + len1, z); ind.push(e, e + 1, e + 2); col.push(1, 1, 1, al, 1, 1, 1, al, 1, 1, 1, 0); nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0); } }
    }
    var m = fx.mesh(k, o, fx.flat(k, 'drop' + c.color, c.color, null, 0.999, 0), pos, ind, col, null, nor); return function (t) { var u = fx.fract(t * c.speed / H) * H; m.position.y = -u; m.position.x = sl * u; };
  }
  // vòng gợn: 8 khung vẽ sẵn, lật khung chung cho mọi vùng mưa
  function rings(k, o, color, alpha, big) {
    var L = len(o), id = big ? 'R' : 'r', N = 8, F = fx.once(k, 'rings' + id, function () {
      var r = U.rng(77), S = [], a = [], cnt = big ? 14 : 30; for (var i = 0; i < cnt; i++) S.push([r() * 256, r() * 256, Math.floor(r() * N), 0.7 + 0.6 * r()]);
      for (var f = 0; f < N; f++) a.push(fx.tex(k, 'ring' + id + f, 256, 256, function (c) { S.forEach(function (s) { var u = ((f + s[2]) % N) / N, R = (big ? 30 : 17) * s[3] * (0.15 + u); [0, 256, -256].forEach(function (dx) { [0, 256, -256].forEach(function (dy) { c.globalAlpha = Math.pow(1 - u, 0.8); c.lineWidth = (big ? 6 : 4.5) * (1 - 0.6 * u); c.beginPath(); c.arc(s[0] + dx, s[1] + dy, R, 0, 7); c.stroke(); if (u < 0.2) { c.beginPath(); c.arc(s[0] + dx, s[1] + dy, 3.2, 0, 7); c.fill(); } }); }); }); })); return a;
    }), mt = fx.flat(k, 'ringm' + id + color, color, F[0], alpha);
    fx.strip(k, o, mt, { from: -2, to: L + 2, step: 3, cols: 2, y0: function (h) { return h - 0.1; }, y1: function (h) { return -h + 0.1; }, uv: function (ds, y) { return [y / 6, ds / 6]; }, alpha: function (ds) { return fx.ends(ds, L, 3); } });
    return function (t) { var f = F[Math.floor(t * 11) % N]; if (mt.opacityTexture !== f) mt.opacityTexture = f; };
  }
  // màn mưa: vách trong, mờ dần lên; chỉ đứng ngoài hai bờ
  function veil(k, o, color, alpha, sl, out, H) {
    var L = len(o), tx = fx.tex(k, 'veil', 256, 256, function (c) { var r = U.rng(5); for (var i = 0; i < 74; i++) { var x = r() * 256, y = r() * 256, l = 50 + r() * 120, w = 1.5 + r() * 4; [0, 256, -256].forEach(function (dy) { var g = c.createLinearGradient(0, y + dy, 0, y + dy + l); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.75)'); c.fillStyle = g; c.fillRect(x, y + dy, w, l); }); } c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(0, 0, 256, 256); }), mt = fx.flat(k, 'veil' + color, color, tx, alpha, 0);
    [1, -1].forEach(function (s) { fx.strip(k, o, mt, { from: -3, to: L + 3, step: 3, cols: 4, y0: function (h) { return s * (h + out); }, y1: function (h) { return s * (h + out) + sl * -H; }, h: function (ds, q) { return q * H; }, uv: function (ds, y, q) { return [ds / 7, q * H / 7]; }, alpha: function (ds, q) { return fx.ends(ds, L, 5) * [0.75, 1, 0.85, 0.5, 0][Math.round(q * 4)]; } }); });
    return function (t) { tx.vOffset = fx.fract(t * 1.3); };
  }
  // mây đất nặn sà thấp hai bên; tự ẩn khi máy quay lên cao hơn mây

  var all = function () { var f = [].slice.call(arguments); return function (t) { for (var i = 0; i < f.length; i++) f[i](t); }; };

  NTS.registerObstacle('rain', {
    boatBack: 1, boatY: 1.5,
    variants: [{ name: 'Màn mưa trắng', note: 'Màn mưa trắng đục giăng kín hai bờ như rèm vải, lòng sông chừa thoáng; nền xa mờ hẳn nhưng cờ và bọt vẫn nổi.', cam: [0.35, 1.22, 21, 14], build: function (k, o) {
        var L = len(o), a = veil(k, o, '#f3faf8', 0.62, 0.22, 1.6, 9), b = veil(k, o, '#f3faf8', 0.62, 0.22, 5.5, 11);
        // rèm vắt ngang sông, chỉ từ 3,4 m trở lên
        var tx = fx.tex(k, 'veil', 1, 1, function () { }), mt = fx.flat(k, 'rem', '#f3faf8', tx, 0.34, 0), pos = [], ind = [], col = [], uv = [], nor = []; for (var s = 8; s < L; s += 14) { for (var i = 0; i <= 8; i++) for (var j = 0; j <= 2; j++) { var hf = o.half(s) + 5, y = lerp(hf, -hf, i / 8), h = [3.4 + 0.5 * Math.sin(i * 1.4 + s), 5.5, 10][j], p = o.at(s + Math.sin(i * 0.8) * 0.8, y, h); pos.push(p[0] - 0.22 * h, h, p[2]); uv.push(y / 7, h / 7); nor.push(0, 1, 0); col.push(1, 1, 1, [0, 0.95, 0][j]); if (i < 8 && j < 2) { var e = pos.length / 3 - 1; ind.push(e, e + 1, e + 3, e + 1, e + 4, e + 3); } } } if (pos.length) fx.mesh(k, o, mt, pos, ind, col, uv, nor);
        return all(a, b, drops(k, o, { dens: 6, color: '#ffffff', w: 0.03, l: 1.7, alpha: 0.6, speed: 18, slant: 0.22 }), rings(k, o, '#ffffff', 0.85));
      } }]
  });
})(window);

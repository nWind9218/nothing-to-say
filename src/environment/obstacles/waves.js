/* Vật cản: waves — Sóng bạc đầu. Mẫu đã chốt 2026-12-24 (bản thử nghiệm waves số 2). */
(function (G) {
  'use strict';
  var NTS = G.NTS, fx = NTS.fx, U = NTS.util, smooth = U.smooth, clamp = U.clamp, lerp = U.lerp;
  function base(o) { var L = Math.max(o.len || 60, 12); return { len: L, H: clamp(o.params.height || 0.15, 0.05, 0.3), wl: clamp(o.params.wavelength || 6, 3, 12), L: fx.lane(o, -8, L + 8) }; }
  // luống sóng cao 1 đơn vị, rộng ±1 (x), tiến về +z; chân sóng trong suốt nên tan vào mặt nước
  function ridge(k, name, c) {
    return fx.once(k, 'ridge' + name, function () {
      var W = k.T.water, sh = U.hex(W.shallow), fo = U.hex(W.foam), mid = U.hex(W.deep), pos = [], ind = [], col = [], nor = [], n = c.n || 24, w = c.foam || 0, P = [[-1, 0, 0, w * 0.5], [-0.45, 0.42, 0.55, w * 0.7], [-0.1, 0.9, 0.85, Math.max(0.35, w)], [0.02, 1, 1, 1], [0.14, 0.86, 1, 1], [0.24, 0.45, 0.6, w * 0.4], [0.55, 0, 0, 0]], M = P.length;
      for (var i = 0; i <= n; i++) { var u = i / n * 2 - 1, e = Math.pow(1 - Math.pow(Math.abs(u), c.tip || 3), 0.8), nz = 0.75 + 0.25 * Math.sin(i * 1.9 + (c.ph || 0)), foam = c.broken ? smooth(-0.35, 0.15, Math.sin(i * 0.95 + (c.ph || 0)) + 0.35 * Math.sin(i * 2.3)) : 1; for (var j = 0; j < M; j++) { var q = P[j]; pos.push(u, q[1] * e, q[0] * c.d * (0.35 + 0.65 * e) * (j > 1 && j < 5 ? nz : 1) - c.bow * u * u); nor.push(0, 1, 0); var f = q[3] * foam, a = j < 2 ? mid : sh; col.push(lerp(a.r, fo.r, f), lerp(a.g, fo.g, f), lerp(a.b, fo.b, f), q[2] * Math.min(1, e * 1.4) * lerp(c.body == null ? 0.75 : c.body, 1, f)); if (i < n && j < M - 1) { var b = i * M + j; ind.push(b, b + 1, b + M, b + 1, b + M + 1, b + M); } } }
      return fx.mesh(k, null, fx.flat(k, 'ridge', '#ffffff', null, 0.98), pos, ind, col, null, nor);
    });
  }

  NTS.registerObstacle('waves', {
    boatBack: 3, boatY: 2,
    variants: [{ name: 'Sóng bạc đầu', note: 'Lưỡi sóng ngắn bạc đầu nhô lên rồi tan khắp mặt sông, như gió chướng vừa lùa qua.', cam: [0.32, 1.17, 17, 6], build: function (k, o) {
        var b = base(o), n = Math.round(clamp(b.len * 0.85, 12, 80)), S = [], i, W = fx.swarm(k, o, ridge(k, 'bac', { d: 0.85, bow: 0.42, tip: 1.7, n: 12, body: 1, foam: 1 }), n, { color: true }); for (i = 0; i < n; i++) S.push([k.rand(), k.rand(), k.rand()]);
        return function (t) { for (i = 0; i < n; i++) { var s = S[i], c = t * 0.38 + s[0] * 9, h = Math.floor(c), u = c - h, ds = fx.fract((i + s[1]) / n + h * 0.377) * b.len, q = b.L(ds + 1.7 * u, (fx.fract(s[2] + h * 0.618) * 2 - 1) * (b.L(ds, 0).half - 1.4)), v = smooth(0, 0.3, u) * (1 - smooth(0.6, 1, u)), z = 0.65 + 0.55 * s[1]; W.set(i, q.x, 0.05, q.z, q.a + 0.35 * (s[2] - 0.5), 0, 0, z * (0.7 + 0.3 * v), b.H * 1.05 * v + 0.001, z); W.tint(i, null, v); } W.done(); };
      } }]
  });
})(window);

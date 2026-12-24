/* Map Rạch dừa Bến Tre — khung cảnh màn 3, đã chốt 2026-12-24. */
(function () {
  'use strict';
  /* ---------- Trời: mây trưa, nắng, rặng dừa mờ ---------- */
  function cloud(c, x, y, s, a) {
    [['#cfe6dc', 0, 7], ['#fffdf0', 0, 0]].forEach(function (q) {
      c.globalAlpha = a; c.fillStyle = q[0]; c.beginPath();
      [[-34, 2, 13], [-17, -7, 18], [4, -13, 22], [25, -4, 17], [42, 4, 10]].forEach(function (b) { c.moveTo(x + b[0] * s + b[2] * s, y + (b[1] + q[2]) * s * 0.62); c.ellipse(x + b[0] * s, y + (b[1] + q[2]) * s * 0.62, b[2] * s, b[2] * s * 0.62, 0, 0, 7); }); c.fill();
    }); c.globalAlpha = 1;
  }
  function drawSky(c, w, h) {
    var g = c.createRadialGradient(w * 0.83, h * 0.2, 4, w * 0.83, h * 0.2, 130); g.addColorStop(0, 'rgba(255,250,214,.95)'); g.addColorStop(0.14, 'rgba(255,243,190,.6)'); g.addColorStop(1, 'rgba(255,243,190,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    [[0.70, 0.385, 0.85], [0.795, 0.41, 0.6], [0.62, 0.36, 0.75], [0.87, 0.35, 0.95], [0.95, 0.40, 0.7], [0.52, 0.40, 0.7], [0.42, 0.34, 1], [0.3, 0.40, 0.7], [0.2, 0.35, 0.95], [0.08, 0.39, 0.8], [0.74, 0.27, 0.6]].forEach(function (q) { cloud(c, q[0] * w, q[1] * h, q[2], 0.92); });
  }

  /* ---------- Bản đồ các bến: [s, bờ (+1 trái), nửa bề dài khoảng trống] ---------- */
  /* Ba chặng nối nhau của màn 3 (620 → 1.360 m): đi hết thì gặp đủ 20 loại vật cản đã chọn. */
  var DOAN = {
    1: { from: 620, to: 880, start: 656, cau: [716, 853], chua: [], ben: [
      ['nha', 664, 1, 7], ['lokeo', 682, -1, 9], ['be', 693, 1, 6], ['xo', 709, -1, 9], ['nha', 736, 1, 7], ['quan', 750, -1, 8], ['nuidua', 778, 1, 9], ['xo', 806, 1, 9], ['be', 832, 1, 5], ['lokeo', 858, 1, 8], ['nuidua', 876, -1, 8], ['nha', 900, 1, 7], ['nha', 926, -1, 7]] },
    2: { from: 858, to: 1110, start: 866, cau: [918], chua: [['', 1050, -1, 9]], ben: [
      ['lokeo', 858, 1, 8], ['nuidua', 876, -1, 8], ['nha', 900, 1, 7], ['be', 925, -1, 6], ['xo', 946, 1, 9], ['quan', 962, -1, 8], ['nuidua', 990, -1, 10], ['nha', 1076, -1, 7], ['xo', 1084, 1, 9], ['nuidua', 1116, 1, 9], ['nha', 1134, -1, 7]] },
    3: { from: 1096, to: 1362, start: 1104, cau: [1206], chua: [['', 1262, 1, 21]], ben: [
      ['nuidua', 1116, 1, 9], ['nha', 1130, -1, 7], ['lokeo', 1160, 1, 9], ['nha', 1180, -1, 7], ['be', 1190, 1, 6], ['xo', 1222, -1, 9], ['nuidua', 1262, -1, 10], ['quan', 1290, -1, 8], ['nha', 1304, 1, 7], ['lokeo', 1322, -1, 9], ['xo', 1350, 1, 9], ['nha', 1372, -1, 7]] }
  };
  /* điểm xem nhanh từng loại: [tên, chặng, s] */
  var LO = [['Trạm nghỉ', 1, 620], ['Lục bình', 1, 662], ['Sóng', 1, 682], ['Đá ngầm', 1, 692], ['Gió xiên', 1, 704], ['Dòng đẩy bờ', 1, 734], ['Lưới cá', 1, 752], ['Cửa gắt', 1, 794], ['Eo hẹp', 1, 846], ['Luồng xuôi', 2, 862], ['Mưa', 2, 902], ['Đàn vịt', 2, 936], ['Xoáy nước', 2, 998], ['Bãi cạn', 2, 1026], ['Ống xả', 2, 1036], ['Ghềnh ngược', 2, 1074], ['Gỗ trôi', 3, 1110], ['Bè chuối', 3, 1290], ['Trâu ngầm', 3, 1313], ['Phao mềm', 3, 1331]];
  var doan = 1, DD = DOAN[1], SITES = DD.ben;
  var GL = { flat: true, glow: 0.1 };

  /* lá kép có răng, uốn theo góc: up = góc dựng ban đầu, bend = tổng góc gập */
  function leaf(k, p, col, o) {
    var n = (o.n || 7) * 2, L = [], M = [], R = [], z = 0, y = 0, ds = o.len / n;
    for (var i = 0; i <= n; i++) {
      var t = i / n, th = o.up - o.bend * t * (0.5 + 0.5 * t), pr = Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.09)), 0.6), w = o.w * pr * (i % 2 ? 1 : 0.42), f = (o.fold == null ? 0.42 : o.fold) * w, fw = i % 2 ? 0.16 : 0;
      L.push([-w, y - f * Math.cos(th) + fw * Math.sin(th), z + f * Math.sin(th) + fw]); M.push([0, y, z]); R.push([w, y - f * Math.cos(th) + fw * Math.sin(th), z + f * Math.sin(th) + fw]); z += Math.cos(th) * ds; y += Math.sin(th) * ds;
    }
    return k.ribbon(p, col, [L, M, R], { pos: o.pos, rot: [0, o.yaw || 0, 0], mat: GL });
  }
  function nipa(cols, tall, dead) {
    return function (r, k) {
      var N = 9; for (var i = 0; i < N; i++) { var a = i * 2.4, inr = i / N, H = tall * (0.78 + 0.3 * ((i * 7) % 5) / 5); leaf(k, r, dead && i === 4 ? '#c79a55' : cols[i % cols.length], { len: H, w: 0.34 + tall * 0.035, up: 1.5 - inr * 0.42, bend: 0.75 + inr * 0.8, yaw: a, pos: [Math.sin(a) * 0.22, -0.15, Math.cos(a) * 0.22], n: 7 }); }
      k.blob(r, '#8a5a34', [0, 0.05, 0], [0.42, 0.32, 0.42], { sub: 3, lump: 0.25, seed: 4 });
      if (dead) { k.tube(r, '#9a6a3a', [[0.2, 0, 0.3], [0.32, 0.55, 0.62]], 0.05, { smooth: false, seg: 5 }); k.blob(r, '#7a3f24', [0.34, 0.75, 0.66], 0.27, { sub: 3, lump: 0.35, freq: 4, seed: 2 }); }
    };
  }
  /* cây dừa: điểm thân, bảng màu lá, màu trái */
  function palm(pts, cols, nut, o) {
    o = o || {}; return function (r, k) {
      var r0 = o.r || 0.27, top = pts[pts.length - 1], lite = o.lite;
      k.tube(r, o.bark || '#b08a62', pts, function (t) { var q = t * 13 % 1; return r0 * (1 - 0.48 * t) + 0.16 * Math.pow(1 - t, 9) + (lite ? 0 : 0.028 * (1 - q)); }, { sub: lite ? 2 : 11, seg: lite ? 6 : 9 });
      var c = k.group(r, top), n = o.n || 13, len = o.len || 3.1;
      for (var i = 0; i < n; i++) { var hi = i % 3; leaf(k, c, cols[(i * 2 + hi) % cols.length], { len: len * (0.86 + 0.07 * ((i * 5) % 4)), w: o.w || 0.5, up: [0.95, 0.45, 0.05][hi], bend: [1.75, 1.55, 1.25][hi], yaw: i * 6.283 / n + hi * 0.12, n: lite ? 4 : 8, fold: 0.55 }); }
      if (lite) return; [0.6, 3.4].forEach(function (a) { leaf(k, c, '#c08d4a', { len: len * 0.7, w: 0.3, up: -0.7, bend: 0.75, yaw: a, n: 5, pos: [0, -0.1, 0] }); });
      k.ball(c, '#9a8a4a', [0, 0, 0], [0.3, 0.26, 0.3], { seg: 6 }); for (i = 0; i < 9; i++) { var a2 = i * 2.4, q2 = 0.34 + 0.05 * (i % 2); k.ball(c, nut[i % nut.length], [Math.sin(a2) * q2, -0.24 - 0.15 * (i % 3), Math.cos(a2) * q2], [0.2, 0.24, 0.2], { seg: 4 }); }
    };
  }

  /* leg: số chặng 1–3, hoặc một đoạn tự bày {open:true, part, from, to, box, cau, chua, ben, culao} (web/journey.mjs).
     part: 'troi' chỉ dựng chân trời · 'rung' cây trong box · 'ven' dừa nghiêng, cỏ, đốm nắng dọc bờ · 'ben' bến và cầu; bỏ trống là dựng đủ */
  function config(leg) {
    doan = typeof leg === 'object' ? 0 : leg; DD = doan ? DOAN[leg] : leg; SITES = DD.ben;
    return {
    no: '04', name: 'Rạch dừa Bến Tre', tagline: 'Trưa nắng đốm lá, len giữa vách dừa nước xứ kẹo dừa',
    river: { level: 3, from: DD.from, to: DD.to }, startS: DD.start, seed: 404,
    theme: {
      sky: { top: '#4fb4c6', mid: '#93d6d2', horizon: '#f4f3cf', bottom: '#cfe0b4', draw: drawSky },
      sun: { dir: [-0.42, -0.95, 0.46], color: '#ffeec4', intensity: 1.04 },
      ambient: { sky: '#e8f5e4', ground: '#a8a468', intensity: 0.74 },
      fog: { color: '#dcebc3', start: 55, end: 235 },
      water: { deep: '#3a9a82', shallow: '#a5cf98', foam: '#fbfbe2', streaks: 0.6, flow: 0.9, mirror: 0.26, glint: 0.34, glintColor: '#fff6c8', waves: 0.04 },
      land: { sand: '#ecd096', bank: '#a8693f', grass: '#83b44a', field: '#a9bd55', height: 0.85, rough: 0.16, reach: 62,
        paint: function (d, x, z, c, k) { if (d < 6.5) return null; var n = NTS.util.noise2(x * 0.13 + 9, z * 0.13); return n > 0.28 ? '#bf9355' : n < -0.45 ? '#5f9a45' : null; } },
      post: { contrast: 1.07, exposure: 0.98, saturation: 2, vignette: 1.2, vignetteColor: '#17402a', bloom: 0.12, bloomThreshold: 0.85 }, shadow: 0.42
    },
    hud: { hud: '#143f34', yel: '#ffd45c', paper: '#fff8e2', coral: '#f28a62', mint: '#a6e3a1' },
    views: { lai: { b: 1.235, h: 1.3 }, ngang: { r: 7.9 }, canh: { a: 0.32, b: 1.04, r: 26 } },
    obstacles: { narrow: 0 } /* mỗi loại chỉ còn một mẫu đã chốt; narrow phải khai báo mới dựng */,
    build: function (k) {
      var U = NTS.util, rnd = k.rand, TAU = Math.PI * 2;
      if (!k._protos.nip1) seeds(k); if (!DD.open || DD.part === 'troi') horizon(k); if (DD.part === 'troi') return;

      function seeds(k) {
      k.stock(['chuoi', 'co', 'nhala', 'bui']);
      /* ===== Kho cây riêng: mỗi loại một sắc xanh ===== */
      k.proto('nip1', nipa(['#3f9560', '#57a765', '#2f8558'], 2.5)); k.proto('nip2', nipa(['#72a844', '#86b44c', '#5a9a44'], 2.7, true)); k.proto('nip3', nipa(['#2f8a66', '#46a074', '#64b07a'], 3.9, true)); k.proto('nip4', nipa(['#739c40', '#4f8c44', '#86a348'], 3.6));
      var lean = [[0, -0.5, 0], [0, 0.9, 0.85], [0, 2.9, 2.3], [0, 5.2, 3.35], [0, 7, 3.75]], lean2 = [[0, -0.5, 0], [0.1, 0.8, 1.2], [0.2, 2.2, 2.7], [0.2, 4.0, 3.7], [0, 5.1, 4.0]];
      k.proto('dng1', palm(lean, ['#4f9a46', '#69a849', '#3f8c4a'], ['#8fb544', '#d99a3a', '#a9c450'])); k.proto('dng2', palm(lean2, ['#719f3e', '#87a644', '#58903c'], ['#e0a53c', '#c9862f', '#e8b94c'], { bark: '#bd9a70' }));
      k.proto('dth1', palm([[0, -0.4, 0], [0.2, 2.4, 0.1], [0.15, 5.4, 0.3], [0.5, 8.6, 0.5]], ['#4d9f56', '#6cb356', '#3b8f58'], ['#8fb544', '#b98440']));
      k.proto('dth2', palm([[0, -0.4, 0], [-0.3, 2, 0], [-0.2, 4.6, -0.2], [0.2, 7, -0.5]], ['#7aa143', '#639642', '#8fa84a'], ['#e0a53c', '#a9c450'], { bark: '#a8825c' }));
      k.proto('dlun', palm([[0, -0.3, 0], [0.05, 0.9, 0], [0, 1.9, 0.05]], ['#6fae48', '#559f4e', '#86b34c'], ['#f0a63a', '#f3bb4e', '#e08f30'], { len: 2.5, r: 0.24, n: 11 }));
      k.proto('dxa', palm([[0, -0.4, 0], [0.4, 3.2, 0.2], [0.9, 5.9, 0.3]], ['#5f9f58', '#7db35c', '#4f9160'], [], { lite: true, n: 9, len: 3.3, w: 0.62 }));
      k.proto('bui2', function (r) { k.blob(r, '#8fac48', [0, 0.4, 0], [0.95, 0.75, 0.9], { sub: 4, lump: 0.35, seed: 13 }); k.blob(r, '#a5b954', [0.7, 0.3, 0.3], [0.55, 0.5, 0.6], { sub: 3, lump: 0.35, seed: 19 }); });
      k.proto('bui3', function (r) { k.blob(r, '#3b8c62', [0, 0.6, 0], [1.3, 1.1, 1.2], { sub: 4, lump: 0.32, seed: 23 }); k.blob(r, '#53a06a', [-0.9, 0.4, 0.4], [0.7, 0.65, 0.7], { sub: 3, lump: 0.35, seed: 29 }); });
      k.proto('hoa', function (r) { k.blob(r, '#6fae4c', [0, 0.12, 0], [0.5, 0.26, 0.42], { sub: 3, lump: 0.4, seed: 7 }); for (var i = 0; i < 5; i++) k.ball(r, i % 2 ? '#c58be0' : '#f3e6ff', [Math.sin(i * 2.2) * 0.32, 0.32, Math.cos(i * 2.2) * 0.26], [0.09, 0.06, 0.09], { seg: 5 }); }); k.light('hoa');
      ['#b5803f', '#96653a', '#cda35a', '#8fb347'].forEach(function (c, i) { k.proto('trai' + i, function (r) { k.ball(r, c, [0, 0, 0], [0.2, 0.25, 0.2], { seg: 4 }); k.cone(r, i === 3 ? '#c9b46a' : '#6b452a', [0, 0.25, 0], 0.08, 0.06, { seg: 6 }); }); });
      k.proto('ben', function (r) { // cầu bến thân dừa; +z ra sông
        for (var i = 0; i < 6; i++) k.tube(r, i % 2 ? '#b58c5c' : '#9f764a', [[-0.85, 0.12 + 0.15 * (5 - i), i * 0.52], [0.85, 0.12 + 0.15 * (5 - i), i * 0.52]], 0.15, { smooth: false, seg: 8 }); [-0.95, 0.95].forEach(function (x) { k.cyl(r, '#8a5f3a', [x, 0.35, 2.65], 0.09, 0.08, 1.7, { seg: 7 }); k.torus(r, '#ead29a', [x, 0.85, 2.65], 0.1, 0.03, { seg: 8 }); });
      });
      }

      if (DD.part !== 'ben') {
      if (DD.part === 'kho') return;
      /* ===== Rải cây theo khoảng cách tới mép nước, chừa dải cát và các bến ===== */
      var KHONG = SITES.concat(DD.chua, doan === 1 ? [['', 638, 1, 18]] : []); function gap(s, side, pad) { return KHONG.some(function (q) { return q[2] === side && Math.abs(s - q[1]) < q[3] + (pad || 0); }); }
      var g = DD.box || k.grid, st = 1.75, x1 = DD.box ? g.x1 : g.x0 + (g.nx - 2) * g.st, z1 = DD.box ? g.z1 : g.z0 + (g.nz - 2) * g.st, culao = DD.culao || [{ side: -1, from: 796, to: 844 }];
      if (DD.part !== 'ven') for (var z = g.z0 + 2; z < z1; z += st) for (var x = g.x0 + 2; x < x1; x += st) {
        var px = x + (rnd() - 0.5) * 1.4, pz = z + (rnd() - 0.5) * 1.4, d = k.edge(px, pz), q = rnd(), yaw = rnd() * TAU, sc = 0.82 + rnd() * 0.36; if (d < 2.5 || d > 52) continue;
        var s = k.sOf(px, pz); if (DD.open && (s < DD.from || s >= DD.to)) continue; var P = k.river.path(s), side = (px - P.x) * Math.cos(P.a) - (pz - P.z) * Math.sin(P.a) > 0 ? -1 : 1, open = gap(s, side), h = k.ground(px, pz) - 0.05, patch = U.noise2(px * 0.07, pz * 0.07);
        if (culao.some(function (c) { return side === c.side && s > c.from && s < c.to; }) && Math.hypot(px - P.x, pz - P.z) < 15) { if (q < 0.42) k.put(q < 0.2 ? 'nip1' : 'nip2', px, h, pz, yaw, sc * 0.8); else if (q < 0.5) k.put('bui2', px, h, pz, yaw, 0.7); continue; } // cù lao giữa cửa gắt
        if (d < 3.5 || (open && d < 11.5)) continue;
        if (d < 5.1) { if (q < 0.86) k.put(patch > -0.1 + rnd() * 0.3 ? 'nip2' : 'nip1', px, h, pz, yaw, sc); }
        else if (d < 7.8) { if (q < 0.5) k.put(patch > 0.05 ? 'nip3' : 'nip4', px, h, pz, yaw, sc); else if (q < 0.55) k.put('chuoi', px, h, pz, yaw, 1.3 * sc); }
        else if (d < 17) { if (q < 0.05) k.put('dlun', px, h, pz, yaw, sc * 1.1); else if (q < 0.10) k.put(rnd() < 0.5 ? 'dth1' : 'dth2', px, h, pz, yaw, sc); else if (q < 0.16) k.put('bui3', px, h, pz, yaw, sc); else if (q < 0.20) k.put('bui2', px, h, pz, yaw, sc * 1.2); else if (q < 0.225) k.put('chuoi', px, h, pz, yaw, 1.3 * sc); }
        else if (q < 0.045) k.put('dxa', px, h, pz, yaw, sc * 1.12); else if (q < 0.062) k.put('bui3', px, h, pz, yaw, sc * 1.7);
      }
      if (DD.part === 'rung') return;
      /* dừa nghiêng soi bóng: gốc trên bờ đất, ngọn vươn ra mặt nước cao > 4 m */
      var F0 = DD.open ? DD.from : null, F1 = DD.open ? DD.to : null;
      k.along({ from: F0, to: F1, step: 13, out: [3.9, 5], jitter: 0.8 }, function (p, i, s, sd) { if (gap(s, sd, -4) || DD.cau.some(function (c) { return Math.abs(s - c) < 6; })) return; k.put(i % 2 ? 'dng2' : 'dng1', p.x, p.h - 0.1, p.z, p.yaw + (rnd() - 0.5) * 0.9, 0.9 + rnd() * 0.22); });
      k.along({ from: F0, to: F1, step: 0.75, out: [2.9, 5.5] }, function (p) { k.put('co', p.x, p.h, p.z, rnd() * 6, 0.9 + rnd() * 0.9); });
      k.along({ from: F0, to: F1, step: 5.5, out: [2.7, 3.3], chance: 0.6 }, function (p) { k.put('hoa', p.x, p.h - 0.03, p.z, rnd() * 6, 0.8 + rnd() * 0.5); });
      k.along({ from: F0, to: F1, step: 9, out: [1.7, 2.5], chance: 0.6 }, function (p, i) { k.put('trai' + i % 3, p.x, p.h + 0.12, p.z, rnd() * 6, 0.95, 1.4, 0.3); });

      }
      /* ===== Đồ nghề dựng bến. Trục cục bộ của bến: +z ra sông ===== */
      function site(s, side, out) { var p = k.bank(s, side, out), n = k.group(null, [p.x, p.h, p.z], [0, p.yaw, 0]), c = Math.cos(p.yaw), sn = Math.sin(p.yaw); return { n: n, p: p, h: p.h, w: function (x, z) { return [p.x + x * c + z * sn, p.z - x * sn + z * c]; }, put: function (nm, x, y, z, yw, sc, tx, tz) { var q = this.w(x, z); k.put(nm, q[0], p.h + y, q[1], p.yaw + (yw || 0), sc, tx, tz); } }; }
      function nut() { var q = rnd(); return 'trai' + (q < 0.4 ? 0 : q < 0.63 ? 1 : q < 0.93 ? 2 : 3); }
      function heap(S, x, z, R, H) { // núi dừa khô: lõi đất + lớp trái xếp vảy
        k.lathe(S.n, '#875a34', [[R * 0.97, -0.25], [R * 0.7, H * 0.33], [R * 0.36, H * 0.68], [0, H * 0.95]], { pos: [x, 0, z] });
        for (var v = 0; v < 1; ) { var rr = R * (1 - v * 0.97), n = Math.max(1, Math.round(TAU * rr / 0.37)), o = rnd() * 6; for (var i = 0; i < n; i++) { var a = o + i * TAU / n; S.put(nut(), x + Math.sin(a) * rr, 0.12 + H * Math.pow(v, 0.92) + rnd() * 0.05, z + Math.cos(a) * rr, rnd() * 6, 0.98 + rnd() * 0.2, rnd() * 3, rnd() * 3); } v += 0.33 / Math.hypot(R, H); }
        for (i = 0; i < 9; i++) { a = rnd() * 6.28; rr = R + 0.25 + rnd() * 0.8; S.put(nut(), x + Math.sin(a) * rr, 0.16, z + Math.cos(a) * rr, a, 1, 1.4, 0); }
      }
      function thatch(p, W, D, y, drop, x0, z0) { // mái lá dừa nước ba lớp
        [1, -1].forEach(function (s) { for (var j = 0; j < 3; j++) { var a = [], b = [], c = []; for (var i = 0; i <= 22; i++) { var x = x0 - W / 2 + W * i / 22, u0 = j / 3.3, u1 = (j + 1.35) / 3.35, q = (i % 2) * 0.13; a.push([x, y - drop * u0 + 0.05 * (3 - j), z0 + s * D / 2 * u0]); b.push([x, y - drop * u1 - q + 0.05 * (3 - j), z0 + s * D / 2 * u1]); c.push([x, y - drop * u1 - q - 0.07, z0 + s * (D / 2 * u1 - 0.12)]); } k.ribbon(p, ['#d8ae66', '#c2934c', '#ddb870'][j], [a, b, c]); } });
        k.tube(p, '#a87b40', [[x0 - W / 2 - 0.1, y + 0.13, z0], [x0 + W / 2 + 0.1, y + 0.13, z0]], 0.13, { smooth: false }); for (var i = 0; i < 4; i++) k.torus(p, '#7d5430', [x0 - W / 2 + W * (i + 0.5) / 4, y + 0.13, z0], 0.14, 0.03, { rot: [0, 0, Math.PI / 2], seg: 9 });
      }
      function worker(p, pos, yaw, shirt, o) { // người bến dừa: tròn, nón lá
        o = o || {}; var r = k.group(p, pos, [0, yaw, 0]), sk = '#eba070'; [-0.15, 0.15].forEach(function (x) { k.cyl(r, sk, [x, 0.22, 0], 0.075, 0.08, 0.45, { seg: 8 }); k.ball(r, '#4a3328', [x, 0.04, 0.05], [0.09, 0.05, 0.15], { seg: 6 }); k.cyl(r, '#5c4030', [x, 0.52, 0], 0.13, 0.16, 0.34, { seg: 9 }); });
        var b = k.group(r, [0, 0.68, 0]); k.ball(b, shirt, [0, 0.3, 0], [0.31, 0.4, 0.25]); k.ball(b, sk, [0, 0.83, 0.02], [0.2, 0.22, 0.2]); k.ball(b, '#e08a62', [0, 0.8, 0.22], [0.055, 0.05, 0.05], { seg: 6 }); [-0.075, 0.075].forEach(function (x) { k.ball(b, '#2a1d18', [x, 0.86, 0.195], 0.024, { seg: 5 }); }); k.cone(b, '#f0dca6', [0, 1.06, 0], 0.46, 0.34, { seg: 20 }); k.torus(b, '#cfae6a', [0, 0.9, 0], 0.45, 0.022);
        var arms = k.group(b, [0, 0.5, 0]); [-1, 1].forEach(function (s) { k.tube(arms, shirt, [[s * 0.25, 0, 0], [s * 0.38, -0.12, 0.08]], 0.1, { smooth: false }); k.tube(arms, sk, [[s * 0.37, -0.11, 0.08], [s * 0.36, -0.24, 0.25], [s * 0.14, -0.2, 0.46]], 0.07); k.ball(arms, sk, [s * 0.13, -0.2, 0.48], 0.085, { seg: 6 }); }); r.body = b; r.arms = arms; return r;
      }
      function smoke(p, pos, n, sz, col, sp) { for (var i = 0; i < n; i++) (function (i) { var m = k.ball(p, k.mat(col, { alpha: 0.42, glow: 0.35, flat: true, spec: 0 }), pos, 0.1, { seg: 7 }); m._noCast = true; k.tick(function (t) { var u = (t * sp + i / n) % 1, w = Math.sin(Math.min(1, u * 5) * 1.57) * (u > 0.72 ? (1 - u) / 0.28 : 1); m.position.set(pos[0] + u * u * 1.6 + 0.14 * Math.sin(t + i * 2), pos[1] + u * n * sz * 1.05, pos[2] + 0.12 * Math.cos(t * 0.8 + i)); var r = sz * (0.45 + 0.9 * u) * w + 0.001; m.scaling.set(r, r * 0.88, r); }); })(i); }
      function sign(p, pos, wh, txt, sub, bg, fg, rot) { k._bien = k._bien || {}; var t = k._bien[txt + sub] || (k._bien[txt + sub] = k.canvasTex(512, 256, function (c, w, h) { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = 12; c.strokeRect(18, 18, w - 36, h - 36); c.fillStyle = fg; c.textAlign = 'center'; c.font = '900 ' + (sub ? 104 : 120) + 'px "Be Vietnam Pro","Segoe UI",sans-serif'; c.fillText(txt, w / 2, sub ? 138 : 170, w - 70); if (sub) { c.font = '700 54px "Segoe UI",sans-serif'; c.fillText(sub, w / 2, 210, w - 80); } })); k.box(p, '#8a5a36', pos, [wh[0] + 0.14, wh[1] + 0.14, 0.09], { rot: rot }); return k.pic(p, t, [pos[0], pos[1], pos[2] + 0.06], wh, { rot: [0, Math.PI, 0], glow: 0.25 }); }
      /* xuồng ba lá: đúng ba tấm ván, hai mũi vát */
      function xuong(s, side, out, load, yaw) {
        var p = k.bank(s, side, out), r = k.group(null, [p.x, 0.04, p.z], [0, p.a + (yaw || 0), 0]), N = 12, row = function (x, y) { var a = []; for (var i = 0; i <= N; i++) { var t = -1 + 2 * i / N, f = 1 - 0.86 * Math.pow(Math.abs(t), 2.8); a.push([x * f, y + 0.4 * Math.pow(Math.abs(t), 3), t * 2.5]); } return a; };
        k.ribbon(r, '#7d5233', [row(-0.4, -0.1), row(0.4, -0.1)]); [-1, 1].forEach(function (q) { k.ribbon(r, '#a87142', [row(q * 0.4, -0.1), row(q * 0.66, 0.36)]); k.tube(r, '#d7a45c', row(q * 0.66, 0.36), 0.05, { smooth: false, seg: 6 }); }); [-1.3, 1.3].forEach(function (z) { k.box(r, '#c08a50', [0, 0.32, z], [1.1, 0.06, 0.28]); });
        k.tube(r, '#d8b565', [[0.35, 0.5, -2.4], [0.25, 0.5, 2.7]], 0.035, { smooth: false, seg: 6 });
        if (load) for (var i = 0; i < 46; i++) { var ly = i < 24 ? 0 : i < 38 ? 1 : 2, a = rnd() * 6.28, q = Math.sqrt(rnd()), m = 'trai' + (rnd() < 0.55 ? 3 : 2), lx = Math.sin(a) * q * (0.42 - ly * 0.1), lz = Math.cos(a) * q * (1.15 - ly * 0.3), c = Math.cos(p.a + (yaw || 0)), sn = Math.sin(p.a + (yaw || 0)); k.put(m, p.x + lx * c + lz * sn, 0.2 + ly * 0.27, p.z - lx * sn + lz * c, rnd() * 6, 0.95, rnd() * 3, rnd() * 3); }
        var ph = rnd() * 6; k.tick(function (t) { if (!load) r.rotation.z = 0.03 * Math.sin(t * 1.2 + ph); }); k.cast(r); return r;
      }

      /* ===== Các bến ===== */
      var firstOven = !DD.open, B = {
        nuidua: function (s, sd) {
          var S = site(s, sd, 6.6); heap(S, -2.7, -0.6, 2.9, 2.7); heap(S, 3.1, -1.8, 2.3, 2.0); heap(S, 6.4, 0.2, 1.3, 1.0); S.put('ben', 0.6, -0.72, 3.6, 0, 1);
          // cọc nhọn lột vỏ dừa và người lột
          var st = k.group(S.n, [1.0, 0, 1.5]); k.cyl(st, '#8d5f3a', [0, 0.25, 0], 0.09, 0.07, 0.6, { seg: 7 }); k.cone(st, '#c9d0cc', [0, 0.78, 0], 0.06, 0.5, { seg: 7 }); var nutm = k.ball(st, '#c9984e', [0, 0.95, 0], [0.2, 0.24, 0.2], { seg: 7 });
          var w = worker(S.n, [1.0, 0, 0.85], 0, '#e9e2cf'); k.tick(function (t) { var q = Math.max(0, Math.sin(t * 2.6)); w.body.rotation.x = 0.12 + 0.28 * q; nutm.position.y = 1.02 - 0.16 * q; });
          for (var i = 0; i < 3; i++) { var b = k.group(S.n, [2.3 + i * 0.75, 0, 2.0 + (i % 2) * 0.35]); k.lathe(b, ['#d9ab60', '#c6924a', '#e2bb72'][i], [[0, 0.02], [0.27, 0.02], [0.4, 0.42], [0.36, 0.42], [0.25, 0.1]], { seg: 14 }); k.torus(b, '#a8743a', [0, 0.42, 0], 0.39, 0.035, { seg: 14 }); for (var j = 0; j < 4; j++) k.ball(b, j % 2 ? '#fbf3dc' : '#7c4d2c', [Math.sin(j * 1.57) * 0.17, 0.38, Math.cos(j * 1.57) * 0.17], 0.16, { seg: 6 }); }
          k.cast(S.n); xuong(s - sd * 3.2, sd, 0.1, true, 0.05);
        },
        lokeo: function (s, sd) {
          var S = site(s, sd, 7), n = S.n; k.box(n, '#c79a63', [0, 0.02, -0.4], [7.4, 0.16, 5], { round: 0.06 }); [-3.2, 0, 3.2].forEach(function (x) { [-2.3, 1.7].forEach(function (z) { k.cyl(n, '#94683f', [x, 1.45, z], 0.14, 0.12, 3, { seg: 8 }); }); }); [-2.3, 1.7].forEach(function (z) { k.tube(n, '#a87646', [[-3.6, 2.85, z], [3.6, 2.85, z]], 0.09, { smooth: false, seg: 7 }); }); thatch(n, 8.4, 6.6, 4.5, 2.0, 0, -0.3);
          k.box(n, '#dcae68', [0, 1.3, -2.4], [6.4, 2.3, 0.1], { round: 0.03 }); for (var i = 0; i < 8; i++) k.box(n, '#b98343', [-2.9 + i * 0.83, 1.3, -2.33], [0.07, 2.3, 0.06], { round: 0 });
          // lò đất ba họng, chảo kẹo
          k.box(n, '#c96f45', [-1.3, 0.5, 0.1], [3.7, 0.9, 1.5], { round: 0.25 }); k.box(n, '#e08c58', [-1.3, 0.96, 0.1], [3.8, 0.14, 1.6], { round: 0.06 });
          [-2.45, -1.3, -0.15].forEach(function (x, i) { k.ball(n, '#3a2018', [x, 0.42, 0.86], [0.3, 0.28, 0.06], { seg: 8 }); var f = k.cone(n, k.mat('#ffb03a', { glow: 0.95, flat: true }), [x, 0.4, 0.94], 0.17, 0.4, { seg: 7 }); f._noCast = true; k.tick(function (t) { f.scaling.y = 0.85 + 0.3 * Math.sin(t * 9 + i * 2); f.scaling.x = 1 + 0.15 * Math.sin(t * 7 + i); }); k.lathe(n, '#4d4a45', [[0, 0], [0.3, 0.05], [0.52, 0.24], [0.56, 0.24], [0.33, -0.02]], { pos: [x, 1.0, 0.1] }); k.cyl(n, ['#f3dfae', '#c98542', '#f6e8c6'][i], [x, 1.2, 0.1], 0.47, 0.47, 0.04, { seg: 16 }); });
          k.lathe(n, '#b5623c', [[0.36, 0], [0.3, 2.4], [0.27, 3.9], [0.36, 3.95], [0.36, 4.2], [0.2, 4.2]], { pos: [-3.7, 0.4, -0.5], seg: 12 }); smoke(n, [-3.7, 4.7, -0.5], 8, 0.62, '#f4efdf', 0.085); smoke(n, [-1.3, 1.3, 0.1], 4, 0.26, '#ffffff', 0.25);
          var w = worker(n, [-0.6, 0.08, -0.95], -0.25, '#7fa7c9'); k.tube(w.arms, '#b5854c', [[0, 0.25, 0.32], [0, -0.35, 0.85]], 0.035, { smooth: false, seg: 6 }); k.tick(function (t) { w.arms.rotation.y = 0.35 * Math.sin(t * 2.1); w.body.rotation.x = 0.12 + 0.04 * Math.sin(t * 2.1); });
          // sạp kẹo ngoài mặt sông
          k.box(n, '#b87d48', [2.1, 0.78, 1.25], [2.3, 0.1, 1.1]); [1.1, 3.1].forEach(function (x) { k.box(n, '#94623a', [x, 0.4, 1.25], [0.1, 0.75, 0.9]); }); for (i = 0; i < 12; i++) k.box(n, ['#f6ecd0', '#f0b9a0', '#b9d98a', '#f2cf6a'][(i * 7) % 4], [1.25 + (i % 4) * 0.56, 0.94, 0.9 + Math.floor(i / 4) * 0.34], [0.42, 0.22, 0.26], { round: 0.05 });
          [4.0, 5.2].forEach(function (x) { k.cyl(n, '#94683f', [x, 0.75, 2.0], 0.07, 0.06, 1.7, { seg: 7 }); }); sign(n, [4.6, 1.45, 2.05], [2.0, 0.95], 'KẸO DỪA', 'Bến Tre · nấu củi', '#fff3cf', '#a5492c'); S.put('ben', -2.6, -0.72, 3.95, 0, 0.95); if (firstOven) { var q = S.w(-1.3, 1.3), L = k.lamp(q[0], S.h + 0.8, q[1], '#ff9a45', { range: 6, intensity: 0.7 }); k.tick(function (t) { L.intensity = 0.65 + 0.18 * Math.sin(t * 8) * Math.sin(t * 3.1); }); firstOven = false; }
          k.cast(n); for (i = 0; i < 26; i++) S.put('trai1', 3.9 + rnd() * 1.4, 0.12 + (i > 14 ? 0.26 : 0), -1.5 + rnd() * 1.8, rnd() * 6, 0.9, rnd() * 3, rnd() * 3);
        },
        be: function (s, sd) { // bè dừa trái: khung tre neo sát mép, dừa nổi bên trong
          var a = -3.8, b = 3.8, n = k.group(null); function P(ds, o, h) { var q = k.bank(s + ds, sd, o); return [q.x, h, q.z]; }
          [-0.98, 0.92].forEach(function (o) { var L = []; for (var u = a; u <= b + 0.01; u += 1.9) L.push(P(u, o, 0.13)); k.tube(n, '#d9b45e', L, 0.12, { seg: 8 }); }); [a, 0, b].forEach(function (u) { k.tube(n, '#c39a4b', [P(u, -1, 0.22), P(u, 0.95, 0.22)], 0.09, { smooth: false, seg: 7 }); });
          for (var i = 0; i < 118; i++) { var u = a + 0.3 + (i % 20) * 0.37, o = -0.72 + Math.floor(i / 20) * 0.29, q = P(u + (rnd() - 0.5) * 0.1, o + (rnd() - 0.5) * 0.08, 0); k.put(rnd() < 0.62 ? 'trai3' : nut(), q[0], 0.1 + rnd() * 0.05, q[2], rnd() * 6, 0.9, rnd() * 3, rnd() * 3); }
          [a - 0.2, b + 0.2].forEach(function (u) { var q = P(u, 1.5, 0.5); k.cyl(n, '#94683f', q, 0.1, 0.08, 1.8, { seg: 8 }); k.torus(n, '#f0dca6', [q[0], 0.95, q[2]], 0.11, 0.035, { seg: 9 }); k.tube(n, '#e6cf96', [[q[0], 0.95, q[2]], P(u * 0.9, 0.9, 0.22)], 0.025, { smooth: false, seg: 5 }); });
          k.cast(n); var S = site(s, sd, 6.8); heap(S, 0.5, -0.6, 1.7, 1.35); S.put('dlun', -3, 0, -0.5, 1, 1.05); S.put('dlun', 4, 0, -1, 3, 1);
        },
        xo: function (s, sd) { // sào phơi chỉ xơ dừa vàng óng
          var S = site(s, sd, 6.6), n = S.n, cols = ['#e5aa4e', '#cf8a3c', '#efc06a'];
          [[-0.1, 1.2, 0], [-0.5, -1.4, 1], [0.4, -3.9, 2]].forEach(function (q, ri) { var H = 2.3 + ri * 0.35, W = 8.2; [-W / 2, 0, W / 2].forEach(function (x) { [-1, 1].forEach(function (e) { k.tube(n, '#a87b4a', [[x + q[0], -0.2, q[1] + e * 0.55], [x + q[0], H + 0.3, q[1] - e * 0.08]], 0.07, { smooth: false, seg: 7 }); }); }); k.tube(n, '#d6b160', [[-W / 2 - 0.4 + q[0], H, q[1]], [W / 2 + 0.4 + q[0], H, q[1]]], 0.075, { smooth: false, seg: 8 });
            for (var m = 0; m < 10; m++) { if (ri === 0 && m === 5) continue; (function (m) { var g = k.group(n, [q[0] - W / 2 + 0.5 + m * 0.8, H, q[1]]), rows = [[], [], []], len = 1.55 + ((m * 3) % 4) * 0.13 + ri * 0.2; for (var i = 0; i <= 10; i++) { var x = -0.34 + 0.068 * i, zz = (i % 2 ? 0.09 : -0.02); rows[0].push([x * 0.8, 0.1, zz * 0.5]); rows[1].push([x, -len * 0.55, zz + 0.04]); rows[2].push([x * 1.05, -len + (i % 2 ? 0.14 : 0), zz]); } k.ribbon(g, cols[(m + ri) % 3], rows, { mat: { glow: 0.2, double: true } }); k.tick(function (t) { g.rotation.x = 0.07 * Math.sin(t * 1.3 + m * 0.5 + ri); }); })(m); } });
          [[-3.4, 2.75], [-2.3, 2.75], [-2.85, 2.75, 1], [3.7, 2.7]].forEach(function (q, i) { var c = k.group(n, [q[0], q[2] ? 1.27 : 0.45, q[1]], [Math.PI / 2, 0, 0]); k.cyl(c, cols[i % 3], [0, 0, 0], 0.5, 0.5, 0.9, { seg: 18 }); [0.46, -0.46].forEach(function (y) { k.torus(c, '#a8692e', [0, y, 0], 0.36, 0.035, { seg: 16 }); k.torus(c, '#a8692e', [0, y, 0], 0.18, 0.035, { seg: 12 }); }); });
          var w = worker(n, [0.45, 0, 2.2], 2.7, '#c9788f'); k.tick(function (t) { w.arms.rotation.x = -0.75 + 0.25 * Math.sin(t * 1.8); }); k.cast(n); S.put('ben', 1.6, -0.72, 3.6, 0, 0.9);
        },
        quan: function (s, sd) { // quán dừa tươi, võng giữa hai gốc dừa
          var S = site(s, sd, 6.4), n = S.n; [-1.7, 1.7].forEach(function (x) { [-1.4, 1].forEach(function (z) { k.cyl(n, '#9c6e42', [x - 1.6, 1.2, z], 0.1, 0.09, 2.6, { seg: 7 }); }); }); thatch(n, 4.6, 4.4, 3.5, 1.35, -1.6, -0.2);
          k.box(n, '#d29a55', [-1.6, 0.55, 0.9], [3.2, 0.95, 0.75]); k.box(n, '#f0cd86', [-1.6, 1.06, 0.9], [3.5, 0.1, 0.95]); for (var i = 0; i < 6; i++) k.box(n, '#b67d40', [-2.95 + i * 0.54, 0.55, 1.29], [0.06, 0.9, 0.04], { round: 0 });
          for (i = 0; i < 5; i++) { var x = -2.85 + i * 0.62; k.ball(n, i % 2 ? '#8fc14a' : '#74b04a', [x, 1.32, 0.95], [0.21, 0.24, 0.21], { seg: 8 }); k.cyl(n, '#fff6de', [x, 1.54, 0.95], 0.12, 0.1, 0.07, { seg: 10 }); k.tube(n, i % 2 ? '#f28a62' : '#ffffff', [[x, 1.5, 0.95], [x + 0.1, 1.85, 0.98]], 0.022, { smooth: false, seg: 5 }); }
          [0.45, 1.65].forEach(function (x) { k.cyl(n, '#94683f', [x, 0.7, 1.75], 0.07, 0.06, 1.6, { seg: 7 }); }); sign(n, [1.05, 1.35, 1.8], [1.9, 0.8], 'DỪA TƯƠI', '', '#4f8a43', '#fff6d6'); var w = worker(n, [-1.9, 0.05, 0.1], 0, '#efe6d2'); k.tick(function (t) { w.body.rotation.z = 0.05 * Math.sin(t * 1.5); });
          [1.7, 5.4].forEach(function (x, i) { S.put(i ? 'dth2' : 'dth1', x, -0.05, 0.1, i * 2, 0.95); }); var v = k.group(n, [3.55, 1.65, 0.25]), rows = []; for (var j = 0; j <= 5; j++) { var a = -1.1 + j * 0.44, L = []; for (i = 0; i <= 12; i++) { var t = i / 12, e = Math.pow(Math.sin(Math.PI * t), 0.7); L.push([-1.65 + 3.3 * t, -1.05 * Math.sin(Math.PI * t) + 0.3 * e * (1 - Math.cos(a)), 0.55 * e * Math.sin(a)]); } rows.push(L); } k.ribbon(v, '#efe0ad', rows, { mat: { double: true, glow: 0.12 } }); k.tick(function (t) { v.rotation.x = 0.16 * Math.sin(t * 1.4); });
          k.cast(n); S.put('ben', -1.4, -0.72, 3.4, 0, 0.9); xuong(s + 5.2, sd, 0.05, false, -0.05);
        },
        nha: function (s, sd) { var S = site(s, sd, 8.2); S.put('nhala', 0, -0.35, 0, 0, 1.12); S.put('ben', 1.6, -0.72, 5.2, 0, 0.95); S.put('dlun', -4, 0, 1.2, 1, 1); S.put('chuoi', 4.4, 0, 0.5, 2, 1.35); S.put('chuoi', 5.2, 0, -1.3, 4, 1.2); heap(S, -3.6, -2.2, 1.3, 1.1); xuong(s + sd * 3.6, sd, 0.05, s > 700, 0.04); }
      };
      if (DD.part !== 'ven') SITES.forEach(function (q) { B[q[0]](q[1], q[2]); });

      /* ===== Cầu khỉ thân dừa: chân cắm hai mép, lòng rạch thoáng hơn 5 m, cao hơn cả ống kính góc lái ===== */
      function cau(s) {
        var w = k.river.width(s) / 2, r = k.node(s, 0, 0), H = 5.45, Y = function (x) { return H + 0.42 * Math.cos(x / w * 1.35); }, a = [], b = [], x; for (x = -w - 0.3; x <= w + 0.31; x += (2 * w + 0.6) / 10) { a.push([x, Y(x), 0.12 * Math.sin(x)]); b.push([x, Y(x) + 1.05, 0.34]); }
        k.tube(r, '#b98d5b', a, 0.17, { sub: 4 }); k.tube(r, '#e0bd68', b, 0.06, { sub: 4, seg: 7 });
        [-1, 1].forEach(function (e) { var g = k.ground, q = e * (w + 6.6), base = 0.75; k.tube(r, '#a67a4a', [[e * (w + 0.2), Y(w), 0], [q, base, 0]], 0.17, { smooth: false }); k.tube(r, '#e0bd68', [[e * (w + 0.2), Y(w) + 1.05, 0.34], [q, base + 1, 0.34]], 0.055, { smooth: false, seg: 7 }); for (var i = 1; i < 11; i++) { var u = i / 11; k.box(r, '#e8cd92', [e * (w + 0.2 + 6.4 * u), Y(w) + (base - Y(w)) * u + 0.17, 0], [0.12, 0.1, 0.62]); }
          [[-0.7, 0], [3.1, 0.46]].forEach(function (c) { var px = e * (w + c[0]), py = c[1] ? Y(w) + (0.75 - Y(w)) * c[1] : Y(w); [-1, 1].forEach(function (f) { k.tube(r, '#94683f', [[px, -0.8, f * 0.85], [px, py + 1.15, -f * 0.32]], 0.1, { smooth: false, seg: 8 }); }); k.torus(r, '#f3dfa8', [px, py + 0.15, 0], 0.24, 0.05, { seg: 12, rot: [0, 0, Math.PI / 2] }); }); }); k.cast(r);
      }
      if (DD.part !== 'ven') DD.cau.forEach(cau); if (DD.part === 'ben') return;

      /* ===== Nắng đốm lá: vệt sáng trên nước sát bóng cây + vài vạt nắng xiên ===== */
      var spot = k._dom || (k._dom = k.canvasTex(256, 256, function (c) { for (var i = 0; i < 24; i++) { var a = i * 2.4, q = 104 * Math.sqrt(i / 24), x = 128 + Math.sin(a) * q, y = 128 + Math.cos(a) * q, r = 5 + (i * 7) % 8, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(236,250,190,.85)'); g.addColorStop(0.6, 'rgba(214,240,170,.6)'); g.addColorStop(1, 'rgba(200,232,165,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); } }, true));
      for (var ss = DD.from + 14, si = DD.open ? Math.round(DD.from / 15) : 0; ss < DD.to + (DD.open ? 0 : 45); ss += 15, si++) { var sd = si % 2 ? 1 : -1, bp = k.bank(ss, sd, -2.4); if (bp.d > -1.6) continue; var dm = k.decal(null, spot, [bp.x, 0.06, bp.z], [3.6, 5.2], { yaw: rnd() * 6, alpha: 0.5 }); (function (m, i) { k.tick(function (t) { m.material.alpha = 0.42 + 0.16 * Math.sin(t * 0.9 + i); }); })(dm, si); }

      function horizon(k) {
      /* ===== Rặng dừa chân trời ===== */
      var ring = k.canvasTex(2048, 256, function (c, w, h) {
        [['#c6dcb0', 118, 1.15, 5], ['#adcc9c', 150, 1, 9]].forEach(function (L, li) { c.fillStyle = c.strokeStyle = L[0]; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, h); for (var x = 0; x <= w; x += 8) c.lineTo(x, L[1] + 40 + 9 * Math.sin(x * TAU * 5 / w + li) + 6 * Math.sin(x * TAU * 17 / w + li * 2)); c.lineTo(w, h); c.fill(); for (var i = 0; i < 38; i++) { var X = (i * 53.9 + li * 27 + 14 * Math.sin(i * 5)) % w, Y = L[1] + 22 * Math.sin(i * 3.7), s = L[2] * (1 + 0.2 * Math.sin(i * 2.1)); c.lineWidth = 4 * s; c.beginPath(); c.moveTo(X + 6 * Math.sin(i), L[1] + 60); c.quadraticCurveTo(X + 6, Y + 25, X, Y); c.stroke(); c.lineWidth = 5.5 * s; for (var j = 0; j < 7; j++) { var a = Math.PI * (1.05 + j * 0.15), dx = Math.cos(a) * 27 * s, dy = Math.sin(a) * 15 * s; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + dx * 0.6, Y + dy - 3, X + dx, Y + dy * 0.4 + 11 * s); c.stroke(); } } });
        var g = c.createLinearGradient(0, 190, 0, 256); g.addColorStop(0, 'rgba(220,235,195,0)'); g.addColorStop(0.75, 'rgba(220,235,195,1)'); c.fillStyle = g; c.fillRect(0, 185, w, 71);
      }, true);
      var BB = window.BABYLON, cy = BB.MeshBuilder.CreateCylinder('rang', { diameter: 700, height: 62, tessellation: 64, cap: 0, sideOrientation: 2 }, k.scene), cm = new BB.StandardMaterial('rang', k.scene); ring.uScale = 3; ring.wrapU = 1; cm.emissiveTexture = ring; cm.opacityTexture = ring; cm.disableLighting = true; cm.fogEnabled = false; cy.material = cm; cy.position.y = 14; cy.infiniteDistance = true; cy.isPickable = false;

      /* ===== Đàn cò trắng bay ngang rạch ===== */
      var plan = DD;
      for (var i = 0; i < 6; i++) (function (i) { var r = k.group(null), wh = '#fffaf0'; k.ball(r, wh, [0, 0, 0], [0.16, 0.14, 0.42], { seg: 7 }); k.tube(r, wh, [[0, 0.04, 0.35], [0, 0.18, 0.55], [0, 0.1, 0.78]], 0.05, { seg: 6 }); k.cone(r, '#f0a63a', [0, 0.08, 0.93], 0.035, 0.26, { rot: [Math.PI / 2, 0, 0], seg: 6 }); k.tube(r, '#4a4038', [[0, -0.03, -0.35], [0, -0.05, -0.95]], 0.025, { smooth: false, seg: 5 }); var W = [-1, 1].map(function (s) { var g = k.group(r, [s * 0.1, 0.05, 0]); k.ribbon(g, wh, [[[0, 0, 0.24], [s * 0.6, 0.1, 0.26], [s * 1.15, 0, 0.02]], [[0, 0, -0.24], [s * 0.6, 0.08, -0.2], [s * 1.15, 0, -0.06]]], { mat: { glow: 0.3, flat: true } }); return g; }); k.cast(r);
        k.tick(function (t) { var s = (plan.open ? k.boatS - 60 : plan.from + 20) + ((t * 5 + 34 + (i % 3) * 5 + i * 1.5) % 290), y = 5 * Math.sin(s * 0.03) + (i - 2.5) * 2.2, q = k.river.at(s, y, 9.5 + (i % 3) * 0.9 + 0.4 * Math.sin(t + i)); r.position.copyFrom(q); r.rotation.y = k.river.path(s).a; var f = 0.5 * Math.sin(t * 5 + i); W[0].rotation.z = -f; W[1].rotation.z = f; }); })(i);
      }
    }
    };
  }
  NTS.registerMap('rach-dua-ben-tre', { name: 'Rạch dừa Bến Tre', level: 3, legs: DOAN, stops: LO, config: config });
})();

/* CHỈ DÙNG CHO TRANG XEM THỬ: xuồng tự lái, camera, HUD mẫu. Game thật dùng core/environment.js. */
(function (G) {
  'use strict';
  var B = G.BABYLON, NTS = G.NTS, U = NTS.util, Q = NTS.query, P = NTS.Kit.prototype;
  var NAMES = { rock: 'Đá ngầm', gate: 'Cửa gắt', vortex: 'Xoáy nước', rapid: 'Ghềnh ngược', boost: 'Luồng xuôi', current: 'Dòng đẩy bờ', shoal: 'Bãi cạn', pipe: 'Ống xả', ducks: 'Đàn vịt', buffalo: 'Trâu ngầm', log: 'Gỗ trôi', softGate: 'Phao mềm', hyacinth: 'Lục bình', net: 'Lưới cá', raft: 'Bè chuối', rain: 'Mưa', wind: 'Gió xiên', waves: 'Sóng', narrow: 'Eo hẹp', rest: 'Trạm nghỉ' };
  NTS.names = NAMES;
  function fail(e) { console.error(e); var d = document.getElementById('err') || document.createElement('pre'); d.id = 'err'; d.textContent = 'Lỗi dựng cảnh: ' + (e && e.stack || e); document.body.append(d); G.NTS_ERROR = String(e && e.stack || e); }
  G.addEventListener('error', function (e) { fail(e.error || e.message); });

  /* tuyến lái tránh vật cản */
  function anchors(k) {
    var a = [], R = k.river; R.features.forEach(function (f) {
      var w = R.width(f.s) / 2, y = null, sd = f.side === 'left' ? 1 : -1, e = f.end || f.s;
      if (f.type === 'gate') { var g = f.mirror === 'left-right' ? 1 : -1; a.push([f.s - 9, 3 * g], [f.s + 1, 3 * g], [f.s + 11.5, -3 * g], [f.s + 14, -3 * g], [f.s + 30, 0]); return; }
      if (f.type === 'rock') y = -Math.sign(f.y || 1) * Math.min(w - 2.3, 2.7); if (f.type === 'buffalo' || f.type === 'log') y = -Math.sign(f.y || 1) * Math.min(w - 2.4, 2.9); if (f.type === 'ducks') y = -Math.sign(f.y || 1) * Math.min(w - 2.6, 3.4); if (f.type === 'vortex') y = -Math.sign(f.y || 1) * Math.min(w - 2.4, 5.5); if (f.type === 'shoal') y = -sd * 2.2; if (f.type === 'pipe') y = -sd * 1.2; if (f.type === 'softGate') y = f.y || 0;
      if (y !== null) a.push([f.s - 3, y], [e + 3, y]);
    }); a.sort(function (p, q) { return p[0] - q[0]; }); return function (s) { var p = [s - 60, 0], n = [s + 60, 0]; for (var i = 0; i < a.length; i++) { if (a[i][0] <= s) p = a[i]; else { n = a[i]; break; } } var gap = n[0] - p[0]; if (gap > 44) { if (s < p[0] + 18) return U.lerp(p[1], 0, U.smooth(p[0], p[0] + 18, s)); if (s > n[0] - 18) return U.lerp(0, n[1], U.smooth(n[0] - 18, n[0], s)); return 0; } return gap < 0.01 ? n[1] : U.lerp(p[1], n[1], U.smooth(p[0], n[0], s)); };
  }
  var VIEWS = { lai: { a: -0.13, b: 1.2, r: 9.8, ahead: 2.6, h: 1.15, fov: 0.84, n: 'Góc lái' }, canh: { a: 0.5, b: 1.05, r: 27, ahead: 9, h: 0.5, fov: 0.72, n: 'Toàn cảnh' }, ngang: { a: 1.95, b: 1.40, r: 8.6, ahead: 0.2, h: 0.85, fov: 0.72, n: 'Ngang mạn' }, mat: { a: 2.75, b: 1.33, r: 6.6, ahead: 0.6, h: 0.95, fov: 0.7, n: 'Nhìn mặt' }, tren: { a: 0, b: 0.10, r: 48, ahead: 12, h: 0, fov: 0.7, n: 'Từ trên' } };

  P._boatSetup = function () {
    var k = this, b = this.boatNode = this.boat(); this.crewParts = this.crew(b); this.mergeRig(b, Object.keys(this.crewParts).map(function (n) { return k.crewParts[n]; }).concat(b.engine, b.prop)); this.crewAnim(b, this.crewParts); this.cast(b); b.getChildMeshes(false).forEach(function (m) { m.receiveShadows = true; });
    // vệt nước sau đuôi
    var tx = this.canvasTex(128, 512, function (c, w, h) { c.strokeStyle = '#fff'; c.lineCap = 'round'; [-1, 1].forEach(function (s) { for (var i = 0; i < 15; i++) { var t = i / 15; c.globalAlpha = 0.85 * (1 - t); c.lineWidth = 7 - 4 * t; c.beginPath(); c.moveTo(w / 2 + s * (13 + 44 * t), h * t + 4); c.lineTo(w / 2 + s * (15 + 46 * t), h * t + 22); c.stroke(); } }); for (var i = 0; i < 26; i++) { var t = i / 26; c.globalAlpha = 0.7 * (1 - t); c.lineWidth = 6 - 3 * t; c.beginPath(); c.moveTo(w / 2 + 9 * Math.sin(i * 2.3), h * t * 0.7 + 12); c.lineTo(w / 2 + 9 * Math.sin(i * 2.3 + 1), h * t * 0.7 + 24); c.stroke(); } }, true);
    var wk = this.decal(null, tx, [0, 0.07, -6.1], [2.8, 7.2], { rot: null }); wk.rotation.set(Math.PI / 2, 0, 0); wk.parent = this.wakeNode = this.group(null); wk.scaling.y = 1; wk._noCast = true; this.wakeNode._ntsLive = true;
  };
  P.placeBoat = function (s) { var y = this.lane(s), y2 = this.lane(s + 1.6), p = this.river.at(s, y), a = this.river.path(s).a - Math.atan2(y2 - y, 1.6), b = this.boatNode; b.position.set(p.x, 0.03 + 0.03 * Math.sin(this.time * 1.7), p.z); b.rotation.set(0.018 * Math.sin(this.time * 1.3), a, 0.035 * Math.sin(this.time * 1.1)); this.wakeNode.position.set(p.x, 0, p.z); this.wakeNode.rotation.y = a; this.boatS = s; this.boatY = y; return a; };

  P.setView = function (n) { var v = VIEWS[n]; if (!v) return; if (this.cfg.views && this.cfg.views[n]) v = Object.assign({}, v, this.cfg.views[n]); this.view = v; this.viewName = n; var c = this.camera; c.fov = v.fov; c.beta = v.b; c.radius = v.r; c.alpha = -Math.PI / 2 - (this.heading || 0) - v.a; this._camHead = null; document.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === n); }); };
  P._follow = function (dt) {
    var c = this.camera, v = this.view, R = this.river, h = this.river.path(this.boatS + 5).a; if (this._camHead == null) this._camHead = h; var d = h - this._camHead, st = d * Math.min(1, dt * 1.6); this._camHead += st; c.alpha -= st; this.heading = this._camHead;
    var q = R.at(this.boatS + v.ahead, this.boatY * 0.75, v.h); if (!this._tg) this._tg = q.clone(); B.Vector3.LerpToRef(this._tg, q, Math.min(1, dt * 5), this._tg); c.target.copyFrom(this._tg);
    var gh = Math.max(0.25, this.ground(c.position.x, c.position.z) + 0.5); if (c.position.y < gh && c.beta > 0.3) c.beta -= 0.01;
    this._sun(h);
  };
  P._post = function () {
    var T = this.T.post, pl = new B.DefaultRenderingPipeline('p', true, this.scene, [this.camera]); pl.samples = 4; pl.fxaaEnabled = true; pl.imageProcessingEnabled = true; var i = pl.imageProcessing; i.contrast = T.contrast; i.exposure = T.exposure; i.toneMappingEnabled = false; i.vignetteEnabled = T.vignette > 0; i.vignetteWeight = T.vignette; i.vignetteColor = B.Color4.FromColor3(U.hex(T.vignetteColor), 0); i.vignetteBlendMode = 0;
    var cc = new B.ColorCurves(); cc.globalSaturation = T.saturation; i.colorCurves = cc; i.colorCurvesEnabled = true; if (T.bloom > 0) { pl.bloomEnabled = true; pl.bloomWeight = T.bloom; pl.bloomThreshold = T.bloomThreshold || 0.72; pl.bloomKernel = 64; pl.bloomScale = 0.5; } this.pipeline = pl;
  };

  function hud(k, c) {
    var el = document.createElement('div'); el.id = 'hud'; var lv = k.river.level; var vs = Object.keys(VIEWS).map(function (n) { return '<button data-view="' + n + '">' + VIEWS[n].n + '</button>'; }).join('');
    el.innerHTML = '<div class="title hide"><i>' + c.no + '</i><span></span></div><div class="sub hide"></div><div class="route hide"><div></div><canvas width="300" height="184" aria-hidden="true"></canvas></div><div class="face hide"><img onerror="this.closest(\'.face\').remove()" alt="Mặt Anh Khoa" src="' + NTS.base + 'assets/khoa.jpg"><b><span>Anh Khoa</span><span>Giận 18</span></b><div class="bar"><i style="width:18%"></i></div></div><div class="warn hide off" role="status"></div><div class="chips hide"><div class="chip"><b style="background:var(--coral)">P1</b><span>Chèo tới</span></div><div class="chip"><b style="background:var(--yel)">ANH KHOA</b><span>Ngồi chơi</span></div><div class="chip"><b style="background:var(--mint)">P2</b><span>Tăng ga</span></div></div><nav class="views hide" aria-label="Góc nhìn">' + vs + '<button data-hud>Ẩn giao diện (H)</button><a href="obstacles.html">Xem vật cản</a></nav>';
    document.body.append(el); el.querySelector('.title span').textContent = c.name; el.querySelector('.sub').textContent = c.tagline; el.querySelector('.route div').textContent = lv ? 'Màn ' + lv.id + ' · ' + lv.name : '';
    if (c.hud) for (var p in c.hud) document.documentElement.style.setProperty('--' + p, c.hud[p]);
    el.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.view) k.setView(b.dataset.view); else document.body.classList.add('bare'); });
    G.addEventListener('keydown', function (e) { if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('bare'); var n = +e.key; if (n >= 1 && n <= 5) k.setView(Object.keys(VIEWS)[n - 1]); });
    var cv = el.querySelector('canvas'), x = cv.getContext('2d'), pts = [], R = k.river, s; if (!lv) return function () { };
    for (s = 0; s <= lv.length; s += 10) { var q = R.path(s); pts.push([q.x, q.z, s]); } var bx = [1e9, -1e9, 1e9, -1e9]; pts.forEach(function (q) { bx = [Math.min(bx[0], q[0]), Math.max(bx[1], q[0]), Math.min(bx[2], q[1]), Math.max(bx[3], q[1])]; }); var W = bx[1] - bx[0], H = bx[3] - bx[2], rot = H > W; if (rot) { var t = W; W = H; H = t; } var sc = Math.min(272 / W, 156 / H), M = function (q) { var a = rot ? q[1] - bx[2] : q[0] - bx[0], b = rot ? q[0] - bx[0] : q[1] - bx[2]; return [150 + (a - W / 2) * sc, 92 + (b - H / 2) * sc]; };
    var warn = el.querySelector('.warn'), chips = el.querySelectorAll('.chip span'), last = -1;
    return function () {
      if (Math.abs(k.boatS - last) < 0.5) return; last = k.boatS; x.clearRect(0, 0, 300, 184); x.lineJoin = x.lineCap = 'round'; [['#ffffff44', 9, 1e9], [getComputedStyle(document.documentElement).getPropertyValue('--yel'), 6, k.boatS]].forEach(function (l) { x.strokeStyle = l[0]; x.lineWidth = l[1]; x.beginPath(); pts.forEach(function (q, i) { if (q[2] > l[2]) return; var m = M(q); if (i) x.lineTo(m[0], m[1]); else x.moveTo(m[0], m[1]); }); x.stroke(); }); lv.sections.forEach(function (z) { if (z.kind === 'segment') return; var q = R.path(z.start), m = M([q.x, q.z]); x.fillStyle = z.kind === 'rest' ? '#8fe3cf' : '#fff'; x.beginPath(); x.arc(m[0], m[1], 7, 0, 7); x.fill(); }); var q = R.path(k.boatS), m = M([q.x, q.z]); x.fillStyle = '#f58a6b'; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(m[0], m[1], 9, 0, 7); x.fill(); x.stroke();
      var nx = null; R.features.forEach(function (f) { if (['narrow', 'waves', 'current', 'wind', 'rain'].indexOf(f.type) >= 0) return; var d = f.s - k.boatS - 2.75; if (d > -2 && d < 45 && (!nx || d < nx.d)) nx = { d: d, f: f }; }); warn.classList.toggle('off', !nx); if (nx) warn.innerHTML = NAMES[nx.f.type] + ' <span>' + Math.max(0, Math.round(nx.d)) + ' m</span>'; chips[0].textContent = nx && nx.d < 18 ? 'Chống chèo' : 'Chèo tới'; chips[1].textContent = nx && nx.d < 12 ? 'Chao đảo' : 'Ngồi chơi'; chips[2].textContent = nx && nx.d < 25 ? 'Giảm ga' : 'Tăng ga';
    };
  }

  P.run = function () {
    var k = this, c = this.cfg, R = this.river; this.lane = c.lane || anchors(this); this._boatSetup(); this._flush(); this._mergeStatic(); this._post(); var s0 = R.from + 4, s1 = R.to; var s = Q.has('s') ? +Q.get('s') : (c.startS != null ? c.startS : s0), still = Q.has('still'); this.time = Q.has('t') ? +Q.get('t') : 0; if (Q.has('s') && s < 0) s = s0;
    this.placeBoat(s); this.heading = R.path(s + 5).a; this.setView(Q.get('view') || c.view || 'lai'); var draw = this.drawHud = c.noHud ? function () { } : hud(this, c); this.setView(this.viewName); if (Q.has('shot')) document.body.classList.add('shot'); if (Q.has('shotui')) document.body.classList.add('shotui');
    var cullT = 9, frames = 0, reduce = G.matchMedia('(prefers-reduced-motion: reduce)').matches; this.speed = c.speed == null ? 3.2 : c.speed;
    G.NTS_KIT = this; G.NTS_GOTO = function (ns, v) { s = ns; k.placeBoat(s); k._tg = null; k.heading = R.path(s + 5).a; k.setView(v || k.viewName); cullT = 9; frames = 0; G.NTS_READY = false; };
    this.engine.runRenderLoop(function () {
      var dt = Math.min(0.05, k.engine.getDeltaTime() / 1000); k.time += dt; if (!still && !reduce) { s += k.speed * dt; if (s > s1) { s = s0; k._tg = null; cullT = 9; k.placeBoat(s); k.setView(k.viewName); } } k.placeBoat(s); if ((cullT += dt) > 0.4) { cullT = 0; k._cull(); } for (var i = 0; i < k.ticks.length; i++) k.ticks[i](k.time, dt); k._follow(frames < 3 ? 1 : dt); if (k.holes.length > 2) k.holes.sort(function (a, b) { return Math.abs(a.s - s - 12) - Math.abs(b.s - s - 12); }); draw(); k.scene.render(); if (++frames > 14 && k.scene.isReady()) G.NTS_READY = true;
    });
  };

  /** NTS.map({no, name, tagline, theme, river:{level,from,to}, obstacles:{rock:2,...}, build(k)}) */
  NTS.map = function (cfg) {
    try {
      document.title = cfg.no + ' · ' + cfg.name + ' — Nothing to Say'; var k = new NTS.Kit(cfg);
      if (cfg.build) cfg.build(k);
      if (!Q.has('noobs')) k.placeObstacles();
      k.run();
    } catch (e) { fail(e); }
  };
})(window);

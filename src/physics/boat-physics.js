/* Vật lý xuồng trên sông Map v0.9. Không phụ thuộc Babylon.js; chạy được trong Node và trình duyệt.
   Trục thế giới trùng src/environment: x phải, z xuôi dòng, góc psi tăng khi quay phải. (s, y): y > 0 là bờ TRÁI. */
(function (G) {
  'use strict';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, sm = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* nguồn: V = khớp từ số in trên video Thu-may.mp4 của chủ dự án; Đ = đặc tả; G = giả định, chưa có trong nguồn */
  var C = {
    mass: 630,            // V  kg, sai số khớp 0,034 m/s
    dragK: 0.0725,        // V  lực cản dọc = m·k·u²
    thrustMax: 2500,      // V  F = 2500·ga²·(1 − u/12,16)
    thrustV0: 12.16,      // V
    throttleUp: 0.5, throttleDown: 0.2, // V  mỗi giây
    dipRate: 2,           // V  chân vịt dìm/nhấc trong khoảng 0,5 s
    axisMax: 20 * Math.PI / 180, // V  trục đẩy = 1/2 góc cần lái (cần tối đa 40°)
    paddleSide: 250, paddleBrake: 200, // V  N
    shockGain: 1.2,       // V  sốc tại ghế = 1,2 × tốc độ va
    braceCut: 2.0,        // Đ
    crack: 1.5, stall: 2.0, breakHull: 3.5, paddleBreak: 2.5, shockFall: 3.0, // Đ (3,0: V)
    baseFlow: 0.5,        // Đ  m/s
    latK1: 420, latK2: 520, yawDamp: 420, // G  cản ngang và cản xoay
    restitution: 0.12, friction: 0.25,    // G
    sandMu: 0.55,         // G  ma sát đáy khi toàn bộ 21 điểm chạm cát
    halfLen: 2.75, halfWid: 0.55 // Đ
  };
  C.inertia = C.mass * (5.5 * 5.5 + 1.1 * 1.1) / 12;

  /* ---------- Sông ---------- */
  function River(level, from) {
    var self = this; this.level = level; this.from = from; this.features = level.features;
    var bends = level.bends.slice().sort(function (a, b) { return a.start - b.start; });
    var raw = function (s) { var x = 0, z = 0, a = 0, prev = 0; for (var i = 0; i < bends.length; i++) { var q = bends[i]; if (s <= q.start) break; var st = q.start - prev; x += Math.sin(a) * st; z += Math.cos(a) * st; var len = Math.min(s, q.end) - q.start, sg = q.direction === 'left' ? -1 : 1, da = sg * len / q.radius; x += q.radius / sg * (Math.cos(a) - Math.cos(a + da)); z += q.radius / sg * (Math.sin(a + da) - Math.sin(a)); a += da; prev = Math.min(s, q.end); if (s <= q.end) return { x: x, z: z, a: a }; } return { x: x + Math.sin(a) * (s - prev), z: z + Math.cos(a) * (s - prev), a: a }; };
    var o = raw(from), c = Math.cos(o.a), n = Math.sin(o.a);
    this.path = function (s) { var p = raw(s), dx = p.x - o.x, dz = p.z - o.z; return { x: dx * c - dz * n, z: dx * n + dz * c, a: p.a - o.a }; };
    this.width = function (s) { var b = level.width, lo = b, hi = b; level.features.forEach(function (f) { if (f.type !== 'narrow') return; var w = f.width, tp = (f.params && f.params.taper) || 10, u = s >= f.s && s <= f.end ? 1 : s < f.s ? sm(f.s - tp, f.s, s) : 1 - sm(f.end, f.end + tp, s), v = b + (w - b) * u; if (w < b) lo = Math.min(lo, v); else hi = Math.max(hi, v); }); return lo + hi - b; };
    this.at = function (s, y) { var p = self.path(s); return { x: p.x - y * Math.cos(p.a), z: p.z + y * Math.sin(p.a), a: p.a }; };
    this.toSY = function (x, z, guess) { var s = guess, p, i, y; for (i = 0; i < 12; i++) { p = self.path(s); var d = (x - p.x) * Math.sin(p.a) + (z - p.z) * Math.cos(p.a); s += d; if (Math.abs(d) < 1e-4) break; } p = self.path(s); y = -((x - p.x) * Math.cos(p.a) - (z - p.z) * Math.sin(p.a)); return { s: s, y: y, a: p.a }; };
  }

  /* ---------- Dòng chảy ---------- */
  function trap(s, a, b, ru, rd) { if (s <= a || s >= b) return 0; return Math.min(1, (s - a) / ru, (b - s) / (rd || ru)); }
  /** Vận tốc nước tại (s, y): u dọc (+ xuôi), l ngang (+ về bờ TRÁI). on(f) chọn vật đang bật */
  function flow(R, s, y, on) {
    var u = R.level.baseFlow == null ? C.baseFlow : R.level.baseFlow, l = 0, half = null;
    R.level.sections.forEach(function (z) { if (z.kind !== 'segment') u *= 1 - Math.max(0, Math.min(1, (s - z.start + 10) / 10, (z.end + 10 - s) / 10)); });
    R.features.forEach(function (f) {
      if (s < f.s - 25 || s > (f.end || f.s) + 25 || !on(f)) return; var p = f.params || {}, k;
      if (f.type === 'boost') u += p.addedCurrent * trap(s, f.s, f.end, p.entryRamp || 10, p.exitRamp || 10);
      else if (f.type === 'rapid') { k = trap(s, f.s, f.end, p.entry || 8, p.exit || 6); u = u * (1 - k) + p.coreCurrent * k; } // tổng −3,6, không cộng nền
      else if (f.type === 'current') { var L = f.end - f.s, r = Math.min(p.ramp || 26, L / 2); k = trap(s, f.s, f.end, r); if (p.longitudinal) u = u * (1 - k) + p.longitudinal * k; l += (p.lateral || 0) * k; }
      else if (f.type === 'gate') { k = trap(s, f.s - 4, f.end + 4, 4); l += (f.mirror === 'left-right' ? 1 : -1) * (p.current == null ? 1 : p.current) * k; } // chống hướng lách
      else if (f.type === 'pipe') { half = R.width(f.s) / 2; var sd = f.side === 'left' ? 1 : -1, d = Math.hypot(s - f.s, y - sd * (half - 0.4)); l += -sd * p.crossCurrent * (1 - sm(5.2, 6, d)); }
      else if (f.type === 'vortex') {
        var ds = s - f.s, dy = y - f.y, q = Math.hypot(ds, dy); if (q < 10 && q > 1e-3) { var edge = 1 - sm(7.5, 10, q), vt = (p.maxSwirl || 3) * (q < 3 ? q / 3 : 3 / q) * edge, vr = (p.suctionSpeed || 0.8) * edge * Math.min(1, q / 1.5), dir = f.y > 0 ? 1 : -1; // quay xuôi dòng ở phía luồng thoát
          u *= 1 - edge; /* G: nước trong xoáy quẩn tại chỗ, không cộng dòng nền */ u += -vr * ds / q - dir * vt * dy / q; l += -vr * dy / q + dir * vt * ds / q; }
      }
    });
    return { u: u, l: l };
  }

  /* ---------- Vật rắn ---------- */
  function solids(R, t, on, near) { // mọi vật cứng quanh s ở thời điểm t: đoạn thẳng có bán kính, kèm vận tốc
    var out = [], add = function (f, a, b, r, v) { out.push({ f: f, a: a, b: b, r: r, vx: v ? v[0] : 0, vz: v ? v[1] : 0 }); };
    R.features.forEach(function (f) {
      if (Math.abs(f.s - near) > 26 || !on(f)) return; var P, Q;
      if (f.type === 'rock') { P = R.at(f.s, f.y); add(f, P, P, f.radius); }
      else if (f.type === 'buffalo') { var ph = (t + (f.phase || 0)) % 7; if (ph < 4) { P = R.at(f.s - 0.9, f.y); Q = R.at(f.s + 0.9, f.y); add(f, P, Q, 0.8); } }
      else if (f.type === 'log') { var A = f.params.sweepHalf, w = Math.PI * 2 / 12, y = f.y - A * Math.sin(w * t), vy = -A * w * Math.cos(w * t); P = R.at(f.s, y - 2.5); Q = R.at(f.s, y + 2.5); add(f, P, Q, 0.3, [-vy * Math.cos(P.a), vy * Math.sin(P.a)]); }
      else if (f.type === 'gate') { var g = f.mirror === 'left-right' ? 1 : -1; [[f.s, 3 * g], [f.end, -3 * g]].forEach(function (q) { var h = R.width(q[0]) / 2, r = 0.55; [[q[1] + 1.5 + r, h], [-h, q[1] - 1.5 - r]].forEach(function (e) { if (e[1] - e[0] > 0.05) add(f, R.at(q[0], e[0]), R.at(q[0], e[1]), r); }); }); }
    }); return out;
  }
  function closest(p1, q1, p2, q2) { // hai đoạn thẳng gần nhất (Ericson)
    var dx1 = q1.x - p1.x, dz1 = q1.z - p1.z, dx2 = q2.x - p2.x, dz2 = q2.z - p2.z, rx = p1.x - p2.x, rz = p1.z - p2.z, a = dx1 * dx1 + dz1 * dz1, e = dx2 * dx2 + dz2 * dz2, f = dx2 * rx + dz2 * rz, s, t;
    if (e < 1e-9) { t = 0; s = clamp(-(dx1 * rx + dz1 * rz) / a, 0, 1); } else { var c = dx1 * rx + dz1 * rz, b = dx1 * dx2 + dz1 * dz2, d = a * e - b * b; s = d > 1e-9 ? clamp((b * f - c * e) / d, 0, 1) : 0.5; t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); } }
    return [{ x: p1.x + dx1 * s, z: p1.z + dz1 * s }, { x: p2.x + dx2 * t, z: p2.z + dz2 * t }];
  }

  /* ---------- Đàn vịt: 6 con, 0,3 m/s; né 1,2 m/s sau 0,4 s khi xuồng tới trong 4 m ---------- */
  function Flock(R, f) { // vịt đi vòng bầu dục như phần nhìn; con thứ 6 cưỡi lưng mẹ
    var len = clamp(f.end - f.s, 7, 12), N = 90, P = [], D = [0], i; for (i = 0; i <= N; i++) { var a = i / N * 2 * Math.PI; P.push([len / 2 - Math.cos(a) * (len / 2 - 0.9), 1.18 * Math.sin(a)]); if (i) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
    var T = D[N], at = function (s) { s = ((s % T) + T) % T; var j = 1; while (D[j] < s) j++; var u = (s - D[j - 1]) / (D[j] - D[j - 1]); return [P[j - 1][0] + (P[j][0] - P[j - 1][0]) * u, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * u]; };
    this.f = f; this.ducks = [0, 1.5, 2.5, 3.5, 4.5, 0].map(function (off, i) { return { off: off, ds: 0, y: 0, yaw: 0, r: i ? 0.22 : 0.38, seen: -1, dead: false, rider: i === 5 }; });
    this.step = function (t, dt, boat) {
      this.ducks.forEach(function (d) {
        if (d.dead) return; var p = at(t * 0.3 - 0.6 - d.off), q = at(t * 0.3 - 0.25 - d.off); if (d.seen < 0 || t - d.seen < 0.4) { d.ds = p[0]; d.y = f.y + p[1]; d.yaw = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); d.vy = 0; }
        var w = R.at(f.s + d.ds, d.y), gap = boat.gap(w); if (d.seen < 0 && gap < 4) d.seen = t;
        if (d.seen >= 0 && t - d.seen >= 0.4) { var sd = f.y >= 0 ? 1 : -1, lim = R.width(f.s + d.ds) / 2 - 0.7; if (Math.abs(d.y) < lim) { d.y += sd * 1.2 * dt; d.vy = sd * 1.2; d.yaw = -sd * Math.PI / 2; } else d.vy = 0; } // né về bên định trước: phía bờ gần
      });
    };
  }

  /* ---------- Mô phỏng ---------- */
  function Sim(level, o) {
    this.R = new River(level, o.from); this.on = o.on || function () { return true; }; var p = this.R.at(o.s, o.y || 0), v = o.v || 0;
    this.t = o.t0 || 0; this.x = p.x; this.z = p.z; this.psi = p.a + (o.yaw || 0); this.s = o.s; this.y = o.y || 0; this.vx = v * Math.sin(this.psi); this.vz = v * Math.cos(this.psi); this.r = 0;
    this.throttle = o.throttle || 0; this.dip = 1; this.axis = 0; this.engine = o.engine !== false; this.heat = o.heat || 0; this.anger = o.anger || 0; this.paddle = true; this.hull = 0; this.guest = 'seat'; this.over = null;
    this.events = []; this.shock = 0; this.hit = {}; this.dirty = {}; this.trapT = 0; this.outT = 0; this.sandT = 0; this.warnT = 0; this.propT = 0; this.stopT = 0; this.windF = 0; this.F = {}; this.flocks = []; this.roll = 0; this.rollV = 0; this.pitch = 0; this.pitchV = 0;
    var self = this; this.R.features.forEach(function (f) { if (f.type === 'ducks' && self.on(f)) self.flocks.push(new Flock(self.R, f)); }); this._sense();
  }
  var P = Sim.prototype;
  P.log = function (type, d) { var e = Object.assign({ t: this.t, type: type, s: this.s, y: this.y }, d); this.events.push(e); return e; };
  P.fail = function (code, d) { if (!this.over) { this.over = code; this.log(code, d); } };
  P.point = function (l, w) { return { x: this.x + l * Math.sin(this.psi) + (w || 0) * Math.cos(this.psi), z: this.z + l * Math.cos(this.psi) - (w || 0) * Math.sin(this.psi) }; };
  P.gap = function (p) { var c = closest(this.point(-2.2), this.point(2.2), p, p)[0]; return Math.hypot(c.x - p.x, c.z - p.z) - C.halfWid; };
  P._sense = function () { var q = this.R.toSY(this.x, this.z, this.s); this.s = q.s; this.y = q.y; this.ra = q.a; this.speed = Math.hypot(this.vx, this.vz); this.along = this.vx * Math.sin(q.a) + this.vz * Math.cos(q.a); this.across = -(this.vx * Math.cos(q.a) - this.vz * Math.sin(q.a)); };
  P.water = function (p, s) { var q = this.R.toSY(p.x, p.z, s == null ? this.s : s), f = flow(this.R, q.s, q.y, this.on), c = Math.cos(q.a), n = Math.sin(q.a); return { x: f.u * n - f.l * c, z: f.u * c + f.l * n, u: f.u, l: f.l, s: q.s, y: q.y }; };
  P.bed = function (p) { // 1 = điểm đáy nằm trên cát (dải nông 1,5 m hoặc bãi cạn)
    var q = this.R.toSY(p.x, p.z, this.s), h = this.R.width(q.s) / 2, g = 0, self = this; if (Math.abs(q.y) > h - 1.5) g = 1;
    this.R.features.forEach(function (f) { if (f.type === 'shoal' && self.on(f) && q.s > f.s && q.s < f.end) { var sd = f.side === 'left' ? 1 : -1, e = Math.sin(Math.PI * clamp((q.s - f.s) / (f.end - f.s), 0, 1)); if (q.y * sd > h - f.params.intrusion * Math.pow(e, 0.5)) g = 1; } else if (f.type === 'gate' && self.on(f) && g && q.s > f.params.branchStart && q.s < f.params.branchEnd && (f.mirror === 'left-right' ? 1 : -1) * q.y > 0) g = 0; }); return g;
  };
  /** step(dt, {throttle 0..1, dip 0..1, tiller −1..1 (+ = quay phải), side −1..1 (+ = đẩy mũi sang phải), brake 0/1, brace bool}) */
  P.step = function (dt, u) {
    var self = this, sn = Math.sin(this.psi), cs = Math.cos(this.psi), Fx = 0, Fz = 0, Mz = 0, push = function (f, r, l) { Fx += f * sn + r * cs; Fz += f * cs - r * sn; Mz += l * r; };
    this.t += dt; var run = this.engine && !this.over;
    var tg = run ? clamp(u.throttle || 0, 0, 1) : 0; this.throttle += clamp(tg - this.throttle, -(run ? C.throttleDown : 1.5) * dt, C.throttleUp * dt); this.dip += clamp((u.dip == null ? 1 : u.dip) - this.dip, -C.dipRate * dt, C.dipRate * dt);
    this.axis += clamp(clamp(u.tiller || 0, -1, 1) * C.axisMax - this.axis, -1.2 * dt, 1.2 * dt);
    // lực nước theo 5 mặt cắt thân
    var fu = 0, fr = 0, wu = 0; [-2.2, -1.1, 0, 1.1, 2.2].forEach(function (l) { var p = self.point(l), w = self.water(p), rx = w.x - self.vx - self.r * l * cs, rz = w.z - self.vz + self.r * l * sn, a = rx * sn + rz * cs, b = rx * cs - rz * sn; wu += a / 5; var q = (C.latK1 * b + C.latK2 * b * Math.abs(b)) / 5; fr += q; push(0, q, l); if (!l) self.flowHere = w; });
    fu = C.mass * C.dragK * wu * Math.abs(wu); push(fu, 0, 0); Mz -= C.yawDamp * this.r;
    var adv = Math.max(0, -wu), T = run ? C.thrustMax * this.throttle * this.throttle * Math.max(0, 1 - adv / C.thrustV0) * this.dip : 0; push(T * Math.cos(this.axis), -T * Math.sin(this.axis), -2.9);
    var side = 0, br = 0; if (this.paddle && !this.over && !u.brace) { side = C.paddleSide * clamp(u.side || 0, -1, 1); br = u.brake ? C.paddleBrake : 0; push(0, side, 1.8); push(-br * Math.sign(-wu || 1), 0, 1.8); }
    // gió: lực ngang, tăng/giảm trong 3 s
    var wt = 0; this.R.features.forEach(function (f) { if (f.type === 'wind' && self.on(f) && self.s > f.s && self.s < f.end) wt = (f.params.direction === 'right' ? -1 : 1) * f.params.forceN; }); this.windF += clamp(wt - this.windF, -Math.max(99, Math.abs(wt)) / 3 * dt, Math.max(99, Math.abs(wt)) / 3 * dt); Fx += -this.windF * Math.cos(this.ra); Fz += this.windF * Math.sin(this.ra);
    // đáy cát: 21 điểm dò
    var n = 0, i, j; for (i = 0; i < 7; i++) for (j = -1; j <= 1; j++) n += this.bed(this.point(-2.6 + 5.2 * i / 6, j * 0.5)); this.probes = n;
    this.vx += Fx / C.mass * dt; this.vz += Fz / C.mass * dt; this.r += Mz / C.inertia * dt;
    if (n) { var dec = C.sandMu * 9.81 * Math.pow(n / 21, 1.3) * dt, sp = Math.hypot(this.vx, this.vz), k = sp > dec ? 1 - dec / sp : 0; this.vx *= k; this.vz *= k; this.r *= Math.exp(-4 * n / 21 * dt); }
    this.x += this.vx * dt; this.z += this.vz * dt; this.psi += this.r * dt; this.shock *= Math.exp(-dt / 0.35);
    this._contacts(u); this._sense(); this._rules(dt, u);
    this.F = { thrust: T, drag: fu, lateral: fr, side: side, brake: br, wind: this.windF, axis: this.axis };
    // nghiêng và chúi: phần nhìn, theo gia tốc thật
    var ax = (this.vx - (this._px || this.vx)) / dt, az = (this.vz - (this._pz || this.vz)) / dt; this._px = this.vx; this._pz = this.vz; var al = clamp(ax * cs - az * sn, -9, 9), af = clamp(ax * sn + az * cs, -9, 9); this.rollV += (-22 * this.roll - 3.2 * this.rollV + 1.1 * al) * dt; this.roll += this.rollV * dt; this.pitchV += (-34 * this.pitch - 5 * this.pitchV - 0.9 * af) * dt; this.pitch += this.pitchV * dt;
  };
  P._contacts = function (u) {
    var self = this; solids(this.R, this.t, this.on, this.s).forEach(function (o) {
      var c = closest(self.point(-2.2), self.point(2.2), o.a, o.b), dx = c[0].x - c[1].x, dz = c[0].z - c[1].z, d = Math.hypot(dx, dz) || 1e-6, pen = C.halfWid + o.r - d; if (pen <= 0) return; var nx = dx / d, nz = dz / d;
      self.x += nx * pen; self.z += nz * pen; var rx = c[0].x - nx * C.halfWid - self.x, rz = c[0].z - nz * C.halfWid - self.z, vx = self.vx + self.r * rz - o.vx, vz = self.vz - self.r * rx - o.vz, vn = vx * nx + vz * nz; if (vn >= 0) return;
      var rn = rz * nx - rx * nz, J = -(1 + C.restitution) * vn / (1 / C.mass + rn * rn / C.inertia), tx = -nz, tz = nx, vt = vx * tx + vz * tz, rt = rz * tx - rx * tz, Jt = clamp(-vt / (1 / C.mass + rt * rt / C.inertia), -C.friction * J, C.friction * J), ix = J * nx + Jt * tx, iz = J * nz + Jt * tz;
      self.vx += ix / C.mass; self.vz += iz / C.mass; self.r += (rz * ix - rx * iz) / C.inertia; var v = -vn, id = o.f.id; if (v > 0.25 && !(self.t - self.hit[id] < 0.6)) { self.hit[id] = self.t; self._impact(v, o.f, u); }
    });
    this.flocks.forEach(function (fl) { fl.step(self.t, 1 / 120, self); fl.ducks.forEach(function (d) { if (d.dead) return; var w = self.R.at(fl.f.s + d.ds, d.y); if (self.gap(w) > d.r) return; var rel = Math.hypot(self.vx + (d.vy || 0) * Math.cos(w.a), self.vz - (d.vy || 0) * Math.sin(w.a)); if (rel >= 1) { d.dead = true; self.dead = (self.dead || 0) + 1; self.anger = Math.min(100, self.anger + 15); self.log('duck', { v: rel, dead: self.dead }); if (self.dead >= 3) self.fail('F4'); } }); });
  };
  P._impact = function (v, f, u) {
    var brace = u.brace && this.paddle, eff = Math.max(0, v - (brace ? C.braceCut : 0)), shock = eff * C.shockGain; this.shock = Math.max(this.shock, shock); this.log('hit', { v: v, eff: eff, shock: shock, brace: !!brace, on: f.type }); this.lastHit = this.events[this.events.length - 1];
    if (brace && v >= C.paddleBreak) { this.paddle = false; this.log('paddle'); } if (eff >= C.crack) { this.hull++; this.log('crack'); } if (eff >= C.stall && this.engine) { this.engine = false; this.log('C3'); }
    if (eff >= C.breakHull) { this.guest = 'fell'; this.fail('F2', { v: eff }); } else if (shock > C.shockFall) { this.guest = 'fell'; this.fail('F1', { v: shock }); }
  };
  P._rules = function (dt, u) {
    var self = this; if (this.engine) { this.heat = clamp(this.heat + (this.throttle > 0.2 ? 14 * this.throttle * this.throttle - 5 : -12) * dt, 0, 100); if (this.heat >= 100) { this.engine = false; this.log('C1'); } }
    if (this.probes >= 13 && this.speed < 0.5) { this.sandT += dt; if (this.sandT >= 1) this.fail('F5', { probes: this.probes }); } else this.sandT = 0;
    if (this.bed(this.point(-2.9)) && this.throttle > 0.3 && this.dip > 0.3 && this.engine) { this.propT += dt; if (this.propT >= 0.5) { this.engine = false; this.log('C2'); } } else this.propT = 0;
    this.R.features.forEach(function (f) {
      if (Math.abs(f.s - self.s) > 14 || !self.on(f)) return;
      if (f.type === 'vortex') { var q = Math.hypot(self.s - f.s, self.y - f.y); self.vr = q; if (q < 1.5) self.fail('F7', { r: q }); if (q < 5) { if (!self.trapT) self.log('trap'); self.trapT += dt; self.outT = 0; if (self.trapT >= 8) self.fail('F3'); } else if (self.trapT) { self.outT += dt; if (self.outT >= 1) { self.trapT = 0; self.log('escape'); } } }
      if (f.type === 'pipe') { var sd = f.side === 'left' ? 1 : -1, g = self.point(0.2), sy = self.R.toSY(g.x, g.z, self.s), d = Math.hypot(sy.s - f.s, sy.y - sd * (self.R.width(f.s) / 2 - 0.4)); self.pipeD = d; var k = self.dirty[f.id] || 0; if (k >= 0) { if (d < 4) { k += dt; if (k >= 0.5) { self.anger = Math.min(100, self.anger + (self.guest === 'hang' ? 40 : 25)); self.log('dirty', { anger: self.anger }); k = -1; } } else k = 0; self.dirty[f.id] = k; } }
    });
    if (this.anger >= 100) this.fail('F8'); var z = this.R.level.sections.find(function (z) { return z.kind !== 'segment' && self.s >= z.start && self.s <= z.end; }); this.station = z || null; if (z && this.speed <= 1) { this.stopT += dt; if (this.stopT >= 2 && !this.rested) { this.rested = true; this.hull = 0; this.paddle = true; this.anger = Math.max(0, this.anger - 25); this.log('rest', { anger: this.anger }); } } else this.stopT = 0;
  };

  /* ---------- Người lái: chỉ dùng cần lái, ga, chân vịt và mái chèo như người chơi ---------- */
  /** pilot(sim, {y, v, ga, noPaddle}) → lệnh. y: vị trí ngang muốn tới, v: tốc độ so với bờ; ga đặt cứng nếu có */
  function pilot(sim, g) {
    var ls = g.look || 5.5, ahead = sim.R.path(sim.s + ls * 0.5).a, wrap = function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); }, ey = g.y - sim.y, drift = sim.across, want = ahead - clamp(Math.atan((ey - 0.9 * drift) / ls * 1.5), -0.8, 0.8), e = wrap(want - sim.psi), cmd = clamp(2.6 * e - 1.5 * sim.r, -1, 1), ev = (g.v == null ? 0 : g.v) - sim.along;
    sim._iv = clamp((sim._iv == null ? 0.45 : sim._iv) + ev * 0.004, 0, 1); var ga = g.ga != null ? g.ga : clamp(sim._iv + 0.5 * ev, 0, 1); return { throttle: ga, dip: g.ga == null && ev < -0.8 ? 0 : 1, tiller: cmd, side: g.noPaddle ? 0 : clamp(3 * e - 1.2 * sim.r, -1, 1), brake: g.ga == null && ev < -0.7 ? 1 : 0, brace: false };
  }
  var api = { C: C, River: River, flow: flow, Sim: Sim, pilot: pilot, solids: solids, DT: 1 / 120 }; if (typeof module !== 'undefined' && module.exports) module.exports = api; G.NTS = G.NTS || {}; G.NTS.physics = api;
})(typeof window !== 'undefined' ? window : globalThis);

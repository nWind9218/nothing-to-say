/**
 * Chuyển động phẳng của xuồng trên sông thật: máy, chèo, cản nước, lực nước
 * kéo, gió, cát, bờ và va chạm. Đặc tả tab 3, mục 3–15. Một bước đúng 1/60 giây.
 *
 * Lực máy và lực chèo dùng lại từ src/characters/physics.mjs. Phần còn lại
 * viết riêng vì sông có dòng đổi theo chỗ, cát, vật trôi và kè dài.
 */
import { stroke, heating, DT } from '../characters/physics.mjs';
import { propulsion } from './propulsion.mjs';
import { clamp, VORTEX } from './river.mjs';

export { DT };
const { abs, min, max, sin, cos, hypot, ceil } = Math;
const HL = 2.75, HW = .55, MX = 630, MY = 990, IZ = 2000, BOW = 2.2, EPS = 1e-9;
const SAND = { mu: .175, mass: 550, g: 9.81, limit: .15 };
const FLOOR = [];
for (let i = -3; i <= 3; i++) for (const y of [-.4, 0, .4]) FLOOR.push([i * .8, y]);
const RIM = [[HL, 0], [HL * .8, HW], [HL * .8, -HW], [0, HW], [0, -HW], [-HL, HW], [-HL, -HW]];

const local = (x, y, a) => [x * cos(a) + y * sin(a), y * cos(a) - x * sin(a)];
const world = (x, y, a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];

/** Điểm chạm giữa thân xuồng và một vật: pháp tuyến hướng về phía xuồng. */
export function touch(x, y, yaw, o) {
  if (o.radius) {
    const [u, v] = local(o.x - x, o.y - y, yaw), a = clamp(u, -HL, HL), b = clamp(v, -HW, HW), d = hypot(a - u, b - v);
    if (d >= o.radius) return null;
    if (d < EPS) {                          // tâm vật nằm trong thân: đẩy ra mạn gần nhất
      const side = v >= 0 ? -1 : 1, [nx, ny] = world(0, side, yaw), [rx, ry] = world(a, -side * HW, yaw);
      return { nx, ny, rx, ry, depth: o.radius + HW - abs(v), u: a, v: b };
    }
    const [nx, ny] = world((a - u) / d, (b - v) / d, yaw), [rx, ry] = world(a, b, yaw);
    return { nx, ny, rx, ry, depth: o.radius - d, u: a, v: b };
  }
  // Hai hộp xoay: trục tách nhỏ nhất.
  const dx = x - o.x, dy = y - o.y, c1 = [cos(yaw), sin(yaw)], c2 = [-sin(yaw), cos(yaw)], d1 = [cos(o.a), sin(o.a)], d2 = [-sin(o.a), cos(o.a)];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
  let best = null;
  for (const ax of [c1, c2, d1, d2]) {
    const gap = dx * ax[0] + dy * ax[1];
    const over = HL * abs(dot(c1, ax)) + HW * abs(dot(c2, ax)) + o.hl * abs(dot(d1, ax)) + o.hw * abs(dot(d2, ax)) - abs(gap);
    if (over <= 0) return null;
    if (!best || over < best.over - 1e-7) best = { over, n: gap >= 0 ? ax : [-ax[0], -ax[1]] };
  }
  // Điểm chạm: các góc của hộp này nằm trong hộp kia.
  const hits = [];
  for (const [a, b] of [[HL, HW], [HL, -HW], [-HL, HW], [-HL, -HW]]) {
    const [wx, wy] = world(a, b, yaw), [u, v] = local(x + wx - o.x, y + wy - o.y, o.a);
    if (abs(u) <= o.hl + 1e-6 && abs(v) <= o.hw + 1e-6) hits.push([wx, wy]);
  }
  for (const [a, b] of [[o.hl, o.hw], [o.hl, -o.hw], [-o.hl, o.hw], [-o.hl, -o.hw]]) {
    const [wx, wy] = world(a, b, o.a), [u, v] = local(o.x + wx - x, o.y + wy - y, yaw);
    if (abs(u) <= HL + 1e-6 && abs(v) <= HW + 1e-6) hits.push([o.x + wx - x, o.y + wy - y]);
  }
  let rx = 0, ry = 0;
  if (hits.length) for (const p of hits) { rx += p[0] / hits.length; ry += p[1] / hits.length; }
  else { const [u, v] = local(-best.n[0], -best.n[1], yaw); [rx, ry] = world(clamp(u * 9, -HL, HL), clamp(v * 9, -HW, HW), yaw); }
  const [u, v] = local(rx, ry, yaw);
  return { nx: best.n[0], ny: best.n[1], rx, ry, depth: best.over, u, v };
}

export function createHull(river, start = {}) {
  const ring = Array.from({ length: 15 }, () => [0, 0]);
  let i15 = 0, sinceHit = Infinity, groupMax = 0, groupCrack = false;
  const st = { x: 0, y: 0, yaw: 0, vx: 0, vy: 0, omega: 0, u: 0, v: 0, s: 0, n: 0, cracks: 0, heat: start.heat ?? 0,
    shock: 0, delta: [0, 0], hit: null, sand: 0, propStuck: false, tail: false, thrust: 0, spin: 0, lateral: 0, helm: 0, brake: false, ...start };
  { const p = river.place(st.s, st.n); st.x = p.x; st.y = p.y; st.yaw = p.a + (start.yawOffset ?? 0); }

  const flowAt = (x, y) => river.current(x, y, st.s);
  const depthAt = (x, y) => { const q = river.project(x, y, st.s); return river.depth(q.s, q.n); };
  function uphill(x, y) {                   // hướng ra nước sâu
    const e = .1, gx = depthAt(x + e, y) - depthAt(x - e, y), gy = depthAt(x, y + e) - depthAt(x, y - e), g = hypot(gx, gy);
    return g < 1e-9 ? [0, 0] : [gx / g, gy / g];
  }

  function releaseAngle() {
    const [tx, ty] = world(-2.6, 0, st.yaw);
    const [x, y] = local(...uphill(st.x + tx, st.y + ty), st.yaw);
    return clamp(Math.atan2(y, x) * 180 / Math.PI, -115, 115);
  }

  /** Điểm tựa cho cú đẩy: tia 2,2 m từ mũi theo góc `angle` (độ). */
  function support(angle, t) {
    const [bx, by] = world(BOW, 0, st.yaw), ox = st.x + bx, oy = st.y + by, dir = st.yaw + angle * Math.PI / 180;
    const solid = river.near(st.s, t, 12);
    for (let d = 0; d <= BOW + EPS; d += .1) {
      const px = ox + cos(dir) * d, py = oy + sin(dir) * d;
      for (const o of solid) {
        if (o.radius) {
          const ex = px - o.x, ey = py - o.y, r = hypot(ex, ey);
          if (r <= o.radius) { const cx = st.x - o.x, cy = st.y - o.y, c = hypot(ox - o.x, oy - o.y) || 1; return { normal: r > .05 ? [(ox - o.x) / c, (oy - o.y) / c] : [cx, cy].map(z => z / (hypot(cx, cy) || 1)), kind: o.kind, d }; }
        } else {
          const [u, v] = local(px - o.x, py - o.y, o.a);
          if (abs(u) <= o.hl && abs(v) <= o.hw) {
            const [bu, bv] = local(ox - o.x, oy - o.y, o.a), face = abs(bu) - o.hl > abs(bv) - o.hw ? [Math.sign(bu) || 1, 0] : [0, Math.sign(bv) || 1];
            return { normal: world(...face, o.a), kind: o.kind, d };
          }
        }
      }
      if (depthAt(px, py) < SAND.limit) return { normal: uphill(px, py), kind: 'sand', d };
    }
    return null;
  }

  /**
   * trio: trạng thái P1, P2, NPC sau crew.step. env: {t, wind: [fx, fy], normal}.
   * Trả lại st, hit là cú va mới của bước này hoặc null.
   */
  function step(trio, { t = 0, wind = [0, 0], normal = null, steer = 0, brake = false, gas = false, boost = false } = {}) {
    const { P1: p, P2: e, NPC: g } = trio, h = .05;
    const c = flowAt(st.x, st.y);
    const xp = flowAt(st.x + h, st.y), xm = flowAt(st.x - h, st.y), yp = flowAt(st.x, st.y + h), ym = flowAt(st.x, st.y - h);
    const pull = [0, 1].map(k => (c[0] * (xp[k] - xm[k]) + c[1] * (yp[k] - ym[k])) / (2 * h));
    // Thân dài 5,5 m nằm vắt qua nhiều quãng nước: dòng dọc lấy trung bình năm mặt cắt, như src/physics.
    // Lực theo độ dốc dòng chỉ tính trong xoáy. Ở ghềnh, tốc độ lõi đã gồm phần nước dốc.
    const mean = [-2.2, -1.1, 1.1, 2.2].map(l => { const [a, b] = world(l, 0, st.yaw); return flowAt(st.x + a, st.y + b); }).concat([c]);
    const along = mean.reduce((sum, q) => sum + local(q[0], q[1], st.yaw)[0], 0) / 5, whirl = river.whirls.some(w => hypot(w.x - st.x, w.y - st.y) < VORTEX.pull);
    const v = local(st.vx - c[0], st.vy - c[1], st.yaw)[1], u = local(st.vx, st.vy, st.yaw)[0] - along, [pu, pv] = local(...pull, st.yaw), [wu, wv] = local(...wind, st.yaw);
    // P2 chỉ đẩy dọc thân. P1 lái nhờ trớn so với nước.
    st.helm += clamp(clamp(steer, -40, 40) - st.helm, -90 * DT, 90 * DT);
    const m = propulsion(e, u, st.helm), hanging = g.state === 'grip';
    // Mái chèo đổi hướng nhờ trớn. Không thể tự tạo đà bằng quạt ngang hoặc lùi.
    const sweep = stroke(p), bite = clamp(u, 0, 1);
    const steady = p.strokeWindow?.some(q => ['P1.row', 'P1.reverse', 'P1.paddle'].includes(q.clip) && (abs(q.angle) <= 3 || abs(q.angle) > 120));
    let o = { x: 0, y: sweep.y * bite, moment: steady ? -1400 * st.omega : sweep.moment * bite };
    if (normal && p.clip === 'P1.push') {
      const share = p.strokeWindow ? p.strokeWindow.reduce((sum, q) => sum + (q.clip === 'P1.push' ? q.weight : 0), 0) : 1;
      const [fx, fy] = local(normal[0] * 900 * share, normal[1] * 900 * share, st.yaw);
      o = { x: fx, y: fy, moment: BOW * fy };
    } else if (p.clip === 'P1.push') o = { x: 0, y: 0, moment: 0 };
    st.brake = brake && e.depth < 1;
    const brakeForce = st.brake ? (1 - e.depth) * clamp(500 * u, 0, 900) : 0;
    const dragX = 45 * u * abs(u) * (hanging ? 1.15 : 1) + brakeForce, dragY = 350 * v * abs(v) + 150 * v;
    const turnDrag = st.omega * (900 * abs(st.omega) + 300 + 400 * abs(u));
    const gripMoment = hanging && g.anchor?.pose !== 4 ? 150 * Math.sign(g.anchor?.y ?? 0) : 0;
    let fx = m.fx + o.x - dragX + (whirl ? MX * pu : 0) + wu, fy = m.fy + o.y - dragY + MY * pv + wv;
    if (boost && m.thrust > 0) fx += VORTEX.boostForce;
    let moment = m.moment + o.moment - turnDrag + gripMoment;

    // Bờ: vượt mép nước thì đất dốc đẩy ngược lại, càng sâu càng mạnh.
    for (const [a, b] of RIM) {
      const [rx, ry] = world(a, b, st.yaw), d = depthAt(st.x + rx, st.y + ry);
      if (d >= 0) continue;
      const over = -d / .1, [nx, ny] = uphill(st.x + rx, st.y + ry);
      const vn = (st.vx - st.omega * ry) * nx + (st.vy + st.omega * rx) * ny;
      const f = max(0, 1500 * over * (1 + over) - 700 * min(0, vn)), [lx, ly] = local(nx * f, ny * f, st.yaw);
      fx += lx; fy += ly; moment += a * ly - b * lx;
    }
    // Dây phao chắn hai đầu sông, xuồng không trôi ra khỏi màn.
    for (const [over, dir] of [[3 - st.s, 1], [st.s - river.level.length + 3, -1]]) if (over > 0) {
      const tx = cos(st.river) * dir, ty = sin(st.river) * dir, f = 700 * over - 900 * min(0, st.vx * tx + st.vy * ty), [lx, ly] = local(tx * f, ty * f, st.yaw);
      fx += lx; fy += ly;
    }
    // Cát: ma sát dính và trượt theo số điểm đáy đang nằm trên cát (B-237).
    let grounded = 0, aft = false, bow = false;
    for (const [a, b] of FLOOR) {
      const [rx, ry] = world(a, b, st.yaw);
      if (depthAt(st.x + rx, st.y + ry) >= SAND.limit) continue;
      grounded++;
      if (a < 0) aft = true;
      if (a > BOW) bow = true;
    }
    st.sand = grounded;
    // Mũi đã nổi, chèo có thể không còn vươn tới cát. Nhấc chân vịt để nhả
    // điểm móc, quạt về nước sâu để trượt xuống dốc cát dưới đuôi.
    // Chỉ thay nhịp quạt đang có, không cộng lực vào chế độ chèo tự do.
    const [tx, ty] = world(-2.6, 0, st.yaw);
    let release = 0;
    st.tail = !bow && grounded < 13 && st.speed < 1.2 &&
      (aft || (st.propStuck && depthAt(st.x + tx, st.y + ty) < SAND.limit));
    if (st.tail && e.depth < EPS && !gas && p.strokeWindow?.length) {
      const [nx, ny] = uphill(st.x + tx, st.y + ty);
      release = p.strokeWindow.reduce((sum, q) => {
        if (q.clip !== 'P1.row' && q.clip !== 'P1.paddle') return sum;
        const a = st.yaw + q.angle * Math.PI / 180;
        return sum + (cos(a) * nx + sin(a) * ny > .25 ? q.weight : 0);
      }, 0);
      if (release) {
        const [dx, dy] = local(nx * 900 * release, ny * 900 * release, st.yaw);
        fx += dx - o.x; fy += dy - o.y;
        moment -= o.moment;
        o.y = dy;
      }
    }
    let [ax, ay] = world(fx / MX, fy / MY, st.yaw), vx, vy, omega;
    // Mỗi nhịp lắc chỉ giảm tải đáy trong thời gian quạt.
    const grip = SAND.mu * SAND.mass * SAND.g * grounded / 21 * (1 - .6 * release), speed = hypot(st.vx, st.vy);
    if (grip) {
      if (speed < .05 && hypot(fx, fy) <= grip) { vx = vy = 0; omega = st.omega + DT * (moment - 900 * grounded / 21 * Math.sign(st.omega) * min(1, abs(st.omega) * 20)) / IZ; }
      else {
        const [dx, dy] = speed > 1e-6 ? [st.vx / speed, st.vy / speed] : world(fx / (hypot(fx, fy) || 1), fy / (hypot(fx, fy) || 1), st.yaw);
        const slow = min(grip / MX * DT, speed > 1e-6 ? speed + hypot(ax, ay) * DT : Infinity);
        vx = st.vx + ax * DT - dx * slow; vy = st.vy + ay * DT - dy * slow;
        omega = st.omega + DT * (moment - 500 * grounded / 21 * clamp(st.omega * 10, -1, 1)) / IZ;
      }
    } else { vx = st.vx + ax * DT; vy = st.vy + ay * DT; omega = st.omega + DT * moment / IZ; }

    // Quét va chạm theo từng đoạn ngắn hơn 5 cm.
    let { x, y, yaw } = st, hit = null, impact = 0, push = null, touched = false;
    const old = ring[i15];                   // vận tốc ghế 0,25 giây trước, chưa tính cú va
    let dvx = vx - old[0], dvy = vy - old[1], shock = hypot(dvx, dvy);
    const solid = river.near(st.s, t + DT), brace = p.state === 'brace' && p.clip === 'P1.brace' ? p.time : 0;
    sinceHit += DT;
    const parts = solid.length ? ceil((hypot(vx, vy) + HL * abs(omega) + 1) * DT / .05) : 1;
    for (let j = 0; j < parts; j++) {
      x += vx * DT / parts; y += vy * DT / parts; yaw += omega * DT / parts;
      for (const q of solid) {
        const k = touch(x, y, yaw, q);
        if (!k) continue;
        x += k.nx * (k.depth + 1e-6); y += k.ny * (k.depth + 1e-6);
        touched = true;
        const va = -((vx - omega * k.ry - q.vx) * k.nx + (vy + omega * k.rx - q.vy) * k.ny);
        if (va <= 1e-6) continue;
        // Xung tại điểm chạm, vận tốc pháp tuyến ở đó thành +0,2·v_va.
        const [nu, nv] = local(k.nx, k.ny, yaw), arm = k.u * nv - k.v * nu;
        const J = 1.2 * va / (nu * nu / MX + nv * nv / MY + arm * arm / IZ), [jx, jy] = world(J * nu / MX, J * nv / MY, yaw);
        vx += jx; vy += jy; omega += J * arm / IZ;
        if (sinceHit > .25 + EPS) { groupMax = 0; groupCrack = false; }
        const blocked = brace >= .1 - EPS && hypot(k.u - HL, k.v) <= BOW, eff = max(0, va - (blocked ? 2 : 0));
        if (eff > groupMax + EPS || sinceHit > .25 + EPS || (blocked && va >= 2.5 && !hit)) {
          const crack = eff >= 1.5 && !groupCrack;
          if (crack) { st.cracks++; groupCrack = true; }
          hit = { speed: va, effective: eff, blocked, normal: [k.nx, k.ny], kind: q.kind, id: q.id, crack,
            at: [x + k.rx, y + k.ry], stall: eff >= 2, broken: blocked && va >= 2.5, hull: eff >= 3.5 || st.cracks >= 3 };
          groupMax = max(groupMax, eff);
          if (1.2 * eff > impact) { impact = 1.2 * eff; push = [k.nx, k.ny]; }
        }
        sinceHit = 0;
      }
    }

    // S = max(S đệm, 1,2·v_eff), rồi điền đệm bằng vận tốc mới (B-277).
    if (hit && impact > shock) { shock = impact; dvx = push[0] * impact; dvy = push[1] * impact; }
    const delta = local(dvx, dvy, yaw);
    old[0] = vx; old[1] = vy;
    if (touched) for (const q of ring) { q[0] = vx; q[1] = vy; }
    i15 = (i15 + 1) % 15;

    const at = river.project(x, y, st.s), c2 = river.current(x, y, at.s), [u2, v2] = local(vx - c2[0], vy - c2[1], yaw);
    const [qx, qy] = world(-2.6, 0, yaw);
    const stuck = depthAt(x + qx, y + qy) < SAND.limit || solid.some(q => q.radius ? hypot(x + qx - q.x, y + qy - q.y) < q.radius
      : (([a, b]) => abs(a) < q.hl && abs(b) < q.hw)(local(x + qx - q.x, y + qy - q.y, q.a)));
    Object.assign(st, { x, y, yaw, vx, vy, omega, u: u2, v: v2, s: at.s, n: at.n, river: at.a, shock, delta, hit,
      heat: clamp(e.heat + DT * heating(e.throttle, e.depth), 0, 100), propStuck: stuck, thrust: m.thrust, spin: m.spin,
      lateral: (m.fy + o.y - dragY) / MY, speed: hypot(vx, vy), water: hypot(u2, v2), current: c2 });
    st.gripSpeed = min(st.speed, st.water);
    return st;
  }
  /** Sau khi hồi sinh: đồng hồ va và đệm Độ sốc về trạng thái đứng yên. */
  function settle() { for (const q of ring) { q[0] = st.vx; q[1] = st.vy; } sinceHit = Infinity; }
  // Phao mềm tạt mũi về làn, làm mất đà khi sai tốc. Không phát va cứng,
  // không tính nứt. Giữ nguyên các chênh lệch vận tốc trong đệm sốc của Khoa.
  function buoy(turn, slow) {
    st.omega += turn;
    if (!slow) return;
    const dx = .18 * st.vx, dy = .18 * st.vy;
    st.vx -= dx; st.vy -= dy;
    for (const q of ring) { q[0] -= dx; q[1] -= dy; }
    [st.u, st.v] = local(st.vx - st.current[0], st.vy - st.current[1], st.yaw);
    st.speed = hypot(st.vx, st.vy);
    st.water = hypot(st.u, st.v);
    st.gripSpeed = min(st.speed, st.water);
  }
  Object.assign(st, { river: river.at(st.s).a, speed: 0, water: 0, gripSpeed: 0, current: [0, 0] });
  settle();
  return { state: st, step, support, settle, buoy, releaseAngle };
}

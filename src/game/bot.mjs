/**
 * Bạn Máy chỉ điều khiển qua hai nút, góc ngắm và số lần giật dây.
 * act() điều khiển cả hai ghế, hoặc phối hợp với đầu vào của ghế người.
 */
import { PADDLE_ARM, PADDLE_SWEEP, PADDLE_SIDE, stroke } from '../characters/physics.mjs';
import { helmForce } from './propulsion.mjs';
import { touch } from './hull.mjs';
import { clamp, bypass, GATE, VORTEX, PIPE } from './river.mjs';

const { abs, min, max, sin, cos, atan2, hypot, PI, floor, sqrt, sign, round } = Math;
const rad = PI / 180, HL = 2.75, HW = .55;
// Giới hạn số phép thử theo bước mô phỏng để cùng đầu vào luôn ra cùng lệnh.
// Ngân sách thời gian thực của act() được đo riêng trong test-spec-bots.
const ENTRY = 21.5; // Chuyển sang nhịp điều khiển cửa trước khi mũi bắt đầu bẻ vào khe.
const PREPARE = ENTRY + 4; // Tính trước bảng nước trong lúc vẫn lái theo tuyến.
const wrap = a => a > PI || a < -PI ? a - 2 * PI * round(a / (2 * PI)) : a;
const sq = x => x * x;
const smooth = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u));
const sideOf = g => g.mirror === 'left-right' ? 1 : -1;

// Tọa độ cục bộ của đường lách, nội suy giữa các mốc. Ba cột cuối
// là vị trí ngang, góc mũi và tốc độ. Đảo dấu khi cửa đổi bên.
const guide = [
  [-35,0,0,3.6],[-26,2.65,18,3.45],[-20,4.22,7,3.3],[-14,5.25,0,3.3],
  [-10,5.43,-15,3.3],[-7,5.18,-29,3.4],[-4,4.64,-35,3.7],[-2,3.96,-34,4.0],
  [0,3,-32,4.1],[3,1.5,-35,4.2],[6,0,-36,4.25],[9,-1.5,-33,4.15],
  [12,-2.97,-23,4.0],[15,-4.08,-4,3.8],[18,-4.5,10,3.65],[25,-3,20,3.55],[37,0,0,3.7],
];
function guideAt(x, index) {
  let j = 1;
  while (j < guide.length - 1 && x > guide[j][0]) j++;
  const p = guide[j - 1], q = guide[j];
  return p[index] + (q[index] - p[index]) * clamp((x - p[0]) / (q[0] - p[0]),0,1);
}

// Hướng dẫn thô theo mét, mỗi vật chỉ tác động trong đoạn sông gần nó.
// Bộ điều khiển sẽ chọn đường thực theo dòng chảy và khoảng trống của cả thân.
export function plan(river, { from = 0, gate = 'bypass' } = {}) {
  const rows = max(2, Math.ceil(river.level.length - from) + 1);
  const path = new Float64Array(rows), weights = new Float64Array(rows);
  function target(start, end, y, reach, weight = 1) {
    for (let i = max(0, Math.ceil(start - reach - from)); i < rows && from + i < end + reach; i++) {
      const d = max(0, start - i - from, i + from - end);
      const w = weight * smooth(1 - d / reach);
      path[i] += y * w;
      weights[i] += w;
    }
  }
  for (const o of river.solids) if (o.kind === 'rock') {
    const away = o.n >= 0 ? -1 : 1;
    target(o.s - 2, o.s + 2, away * max(1.2, o.radius + 1.8 - abs(o.n)), 12);
  }
  for (const o of river.logs) target(o.s - 3, o.s + 3, -sign(o.base) * 2.7, 14);
  for (const o of river.buffaloes) target(o.s - 2, o.s + 2, -sign(o.n) * 1.8, 12);
  for (const f of river.flocks) target(f.s - 3, f.end + 3, -sign(f.ducks[0].n + f.ducks.at(-1).n) * 2.1, 13);
  for (const p of river.pipes) target(p.s - 3, p.s + 3, -p.side * 1.4, 10);
  for (const f of river.shoals) {
    // Bãi tập nằm trong tầm với từ giữa luồng. Vẫn dự báo va cát ở cả hai mạn.
    const offset = f.params.practicePush ? 0 : (f.side === 'left' ? -1 : 1) * (f.params.intrusion - 1.5) * .64;
    target(f.s, f.end, offset, 14);
  }
  for (const w of river.whirls) target(w.s - 4, w.s + 4, w.tier === 1 ? 0 : -w.spin * 4.25, 13, 1.4);
  for (const m of river.targets) target(m.s - 1, m.s + 1, m.y, 11, 1.4);
  for (let i = 0; i < rows; i++) path[i] /= max(1, weights[i]);
  for (const g of river.gates) {
    const side = sideOf(g);
    for (let i = max(0, Math.ceil((gate === 'main' ? g.s - 35 : g.params.branchStart) - from)); i < rows && from + i <= g.params.branchEnd; i++) {
      const s = i + from;
      if (gate !== 'main') { path[i] = bypass(g, s).n; continue; }
      const x = s - g.s, w = min(smooth((x + 35) / 9), smooth((37 - x) / 9));
      path[i] = (1 - w) * path[i] + w * side * guideAt(x, 1);
    }
  }
  function n(s) {
    const f = clamp(s - from, 0, rows - 1), j = min(rows - 2, floor(f));
    return path[j] + (path[j + 1] - path[j]) * (f - j);
  }
  return { ok: true, path, n, from };
}

// Lưu mặt cắt từng nửa mét. Mỗi lần chỉ tính đoạn sắp tới.
function channel(river, want, gate, pace) {
  const cache = new Array(Math.ceil(2 * river.level.length) + 280);
  const obstacles = [...river.solids, ...river.logs, ...river.buffaloes];
  function build(j) {
    const s = (j - 100) / 2, h = river.half(s), aim = want(s), angle = river.at(s).a;
    const [cx, cy] = river.stream(s, 0);
    const cf = (river.stream(s, h)[0] - cx) / (h * h);
    const right = s + .25, left = s - .25;
    const [cx1, cy1] = river.stream(left, 0), [cx2, cy2] = river.stream(right, 0);
    const k = 2 * (river.at(right).a - river.at(left).a);
    let lo = -h + 1.5, hi = h - 1.5;
    for (const f of river.shoals) if (s > f.s && s < f.end) {
      const d = h - 1.5 - (f.params.intrusion - 1.5) * min(1, (s - f.s) / 4, (f.end - s) / 4);
      if (f.side === 'left') hi = min(hi, d); else lo = max(lo, -d);
    }
    const g = river.gates.find(g => s > g.params.branchStart && s < g.params.branchEnd);
    const main = !!g && gate === 'main';
    if (g && !main) {
      const b = bypass(g, s), radius = 3 * sqrt(1 + b.slope * b.slope);
      const a = b.n - radius, z = b.n + radius;
      if (a > hi || z < lo) { lo = a; hi = z; }
      else { lo = min(lo, a); hi = max(hi, z); }
    }
    const whirl = river.whirls.find(w => abs(s - w.s) < 17);
    const pipe = river.pipes.find(p => abs(s - p.s) < 10);
    const gradient = (want(s + 1) - want(s - 1)) / 2;
    const gateZone = main && s >= g.s - 20 && s < g.end + 10;
    const rapid = river.rapids.find(o => s >= o.s - 110 && s <= o.end);
    const lead = rapid ? rapid.s - s : Infinity;
    const climb = lead <= 8 && s < rapid.end - rapid.params.exit + 2;
    // Tính trước chênh lệch giữa nước dọc thân và nước tại tâm. Trên
    // dốc vào/ra ghềnh, mũi và đuôi có thể ở hai dòng khác nhau.
    let mean = cx;
    if (lead <= 3 || abs(cx2 - cx1) > .04) {
      mean = (cx + river.stream(s - 2.2, 0)[0] + river.stream(s - 1.1, 0)[0]
        + river.stream(s + 1.1, 0)[0] + river.stream(s + 2.2, 0)[0]) / 5;
    }
    const marker = river.targets.find(m => s >= m.s - (m.index % 2 ? 10 : 22) && s <= m.s + 1);
    const limit = marker ? (marker.low + marker.high) / 2 : g && !main ? 2.7 : gateZone ? guideAt(s - g.s, 3) :
      whirl ? 3.75 : abs(cy) > .7 ? max(pace, 3.6) : pace;
    const obs = obstacles.filter(o => abs(o.s - s) < 8);
    const f = {
      s, h, lo, hi, aim, gradient, k, cx, cy, cf, dcx: 2 * (cx2 - cx1), dcy: 2 * (cy2 - cy1),
      gateZone, aimYaw: gateZone ? guideAt(s - g.s, 2) * sideOf(g) * rad : 0,
      row: gateZone ? g.s + (s - g.s > 6 ? GATE.spacing : 0) : 0,
      center: gateZone ? sideOf(g) * (s - g.s > 6 ? -3 : 3) : 0,
      marker, twoway: !!g && !main, limit, meanDelta: mean - cx, climb,
      heatLimit: lead > 8 ? max(5, .6 * (lead - 35)) : Infinity,
      rapid: lead <= 5, obs, whirl: null, pipe: null,
    };
    if (whirl || pipe || obs.length) {
      const p = river.at(s), ca = cos(angle), sa = sin(angle);
      const local = o => {
        const point = o.kind === 'log' ? river.place(o.s, o.base) : o;
        const u = point.x - p.x, v = point.y - p.y;
        return {
          x: ca * u + sa * v, y: ca * v - sa * u, c: cos(point.a - angle), l: sin(point.a - angle),
          kind: o.kind, radius: o.radius, hl: o.hl, hw: o.hw, amp: o.amp, period: o.period,
          spin: o.spin, side: o.side,
        };
      };
      if (whirl) f.whirl = { ...local(whirl), tier: whirl.tier, speed: whirl.speed, inflow: whirl.inflow };
      if (pipe) f.pipe = local(pipe);
      f.obs = obs.map(local);
    }
    return cache[j] = f;
  }
  return j => cache[j] ?? build(j);
}

// So khoảng cách tới đá, trâu, gỗ trôi và kè. Gỗ trôi phải được
// đặt ở thời điểm mũi xuồng tới nơi. Giữ thứ tự cộng điểm theo bản đồ.
function scoreObstacles(score, obs, offset, n, c, l, time) {
  for (let oi = 0; oi < obs.length; oi++) {
    const o = obs[oi];
    let ex = o.x - offset, ey = o.y - n;
    let gap;
    if (o.radius) {
      const ox = max(0, abs(ex * c + ey * l) - HL), oy = max(0, abs(ey * c - ex * l) - HW);
      gap = sqrt(ox * ox + oy * oy) - o.radius;
    } else {
      if (o.kind === 'log') {
        const shift = o.amp * sin(2 * PI * time / o.period);
        ex -= o.l * shift; ey += o.c * shift;
      }
      const co = abs(c * o.c + l * o.l), so = abs(c * o.l - l * o.c);
      gap = max(abs(ex * c + ey * l) - HL - o.hl * co - o.hw * so,
        abs(ey * c - ex * l) - HW - o.hl * so - o.hw * co,
        abs(ex * o.c + ey * o.l) - o.hl - HL * co - HW * so,
        abs(ey * o.c - ex * o.l) - o.hw - HL * so - HW * co);
    }
    const clearance = o.kind === 'gate' ? .26 : .66;
    if (gap < clearance) score += 55 * sq(clearance - gap);
  }
  return score;
}

// Mỗi nhịp chèo dài 38 bước, trong đó 24 bước phát lực. Dự báo 11 nhịp,
// mỗi nhịp có ba biến điều khiển là lực ngang, tay lái và mốc ga.
// s,n theo trục và pháp tuyến sông. u,v là tốc độ trên bờ theo hai trục đó.
// Giảm số lần tra địa hình bằng cách xấp xỉ mỗi nhịp trong sáu đoạn ngắn.
const BEAT = 38, N = 11, SUB = 6, STRIDE = BEAT / SUB;
// Cần 1,6 s để tăng từ 20% lên hết ga. Hạ nhiệt từ xa để còn sức
// vượt cả lõi và đoạn dốc ra, rồi nhả dần trước khi rời ghềnh.
function targetGas(f, heat, gas) {
  if (f.climb) return heat < 72 ? 1 : .93;
  // Chỉ nhả sâu lúc nước êm. Trong dòng xiên, đuôi cần lực để giữ lái.
  if (heat > f.heatLimit) {
    if (f.whirl || f.pipe || abs(f.cy) > 1) return min(gas, clamp(.43 + abs(f.cy) * .09, .55, .82));
    return min(gas, heat > f.heatLimit + 22 ? .18 : .43);
  }
  if (heat > 85) return min(.48, gas);
  return gas;
}
function predict(b, seq, lookup, phase, dock, cut, human) {
  let { s, n, omega } = b;
  const { P1: p, P2: e, NPC } = b.trio;
  const ca = cos(b.bearing), sa = sin(b.bearing);
  let a = wrap(b.yaw - b.bearing), u = ca * b.vx + sa * b.vy, v = ca * b.vy - sa * b.vx;
  let g = e.throttle, rudder = b.helm, heat = b.heat;
  const hanging = NPC.state === 'grip', spin = hanging && NPC.anchor?.pose !== 4 ? 150 * sign(NPC.anchor?.y ?? 0) : 0;
  let cost = 0, t = 0;
  for (let j = 0; j < N; j++) {
    const move = j * 3;
    const angle = 40 * seq[move + 1], gas = seq[move + 2];
    // Một người buông chèo chỉ còn lực của phần nhịp đã xuống nước.
    // Không dựa vào cú chèo tương lai mà bộ giải không có quyền thực hiện.
    const rowing = !human?.P1 && (j || !phase);
    const row = seq[move];
    const oar = rowing ? stroke({ clip: abs(row) <= .02 ? '' : b.paddleBroken ? 'P1.paddle' : 'P1.row', angle: row * PADDLE_SWEEP }) : stroke(p);
    const rowEnd = rowing ? 24 : phase + 60 * max(0, .4 - p.time);
    for (let sub = j ? 0 : floor(phase / STRIDE); sub < SUB; sub++) {
      const old = max(j ? 0 : phase, sub * STRIDE), end = (sub + 1) * STRIDE;
      const dt = (end - old) / 60;
      if (dt < .00001) continue;
      const f = lookup(round(s * 2) + 100), err = s - f.s;
      const cs = cos(a), sn = sin(a), curvature = f.k;
      const scale = 1 / max(.35, 1 - curvature * n);
      // Dòng chảy và gia tốc đối lưu (c · ∇)c.
      const inBranch = f.twoway && abs(n) > f.h;
      const flowSlope = f.dcx, crossSlope = inBranch ? 0 : f.dcy;
      let cx = f.cx + flowSlope * err + f.cf * min(n * n, f.h * f.h), cy = inBranch ? 0 : f.cy + crossSlope * err;
      let wx = 0, wy = 0, radius = 100, turn = 0, pull = 0, fade = 0, fadeD = 0;
      const whirl = f.whirl;
      if (whirl) {
        wx = err - whirl.x; wy = n - whirl.y;
        radius = sqrt(wx * wx + wy * wy);
        if (radius < VORTEX.pull && radius > .01) {
          const frac = clamp((radius - 8) / 2, 0, 1);
          fade = 1 - smooth(frac); fadeD = -3 * frac * (1 - frac);
          turn = whirl.spin * whirl.speed * VORTEX.peak / max(9, radius * radius);
          pull = -whirl.inflow / radius;
          cx += fade * (pull * wx - turn * wy);
          cy += fade * (pull * wy + turn * wx);
        }
      }
      let px = 0, py = 0, pr = 100;
      if (f.pipe) {
        px = err - f.pipe.x; py = n - f.pipe.y;
        pr = sqrt(px * px + py * py);
        const jet = PIPE.flow * f.pipe.side * smooth(PIPE.radius - pr);
        cx += f.pipe.l * jet; cy -= f.pipe.c * jet;
      }
      let pu = (flowSlope - curvature * f.cy) * cx * scale + 2 * f.cf * n * cy;
      let pv = (crossSlope + curvature * f.cx) * cx * scale;
      if (fade) {
        const dr = (wx * cx + wy * cy) / radius;
        const dp = pull * (fadeD - fade / radius) * dr;
        const dw = turn * (fadeD - (radius > 3 ? 2 * fade / radius : 0)) * dr;
        pu += fade * (pull * cx - turn * cy) + dp * wx - dw * wy;
        pv += fade * (pull * cy + turn * cx) + dp * wy + dw * wx;
      }
      if (pr < 6 && pr > 5) {
        const slope = -6 * (pr - 5) * (6 - pr) * PIPE.flow * f.pipe.side * (px * cx + py * cy) / pr;
        pu += slope * f.pipe.l; pv -= slope * f.pipe.c;
      }
      // Ngoài xoáy, hull.step chỉ giữ gia tốc dòng theo trục ngang thân.
      if (!fade) {
        const longitudinal = pu * cs + pv * sn;
        pu -= longitudinal * cs;
        pv -= longitudinal * sn;
      }
      const along = (u - cx - f.meanDelta) * cs + (v - cy) * sn;
      const across = (v - cy) * cs - (u - cx) * sn;
      const force = human?.P1 ? clamp((.4 - p.time - t) / dt, 0, 1) : clamp((rowEnd - old) / (end - old), 0, 1);
      const target = targetGas(f, heat, gas);
      const g1 = min(e.capped && radius > 10 ? .5 : 1, g + clamp(target - g, -.2 * dt, .5 * dt));
      const a1 = rudder + clamp(angle - rudder, -90 * dt, 90 * dt);
      const throttle = g + (g1 - g) * .58, steer = rudder + (a1 - rudder) * .58;
      const depth = min(1, e.depth + 4 * (t + dt / 2));
      const T = 2500 * throttle * throttle * depth * max(0, 1 - along / 12);
      const fy = helmForce(along, depth, steer);
      const ax = (T - fy * sin(steer * rad / 2) - 45 * along * abs(along) * (hanging ? 1.15 : 1) + b.wind * sn) / 630;
      const bite = clamp(along, 0, 1);
      const ay = (oar.y * bite * force - fy - 350 * across * abs(across) - 150 * across + b.wind * cs) / 990;
      const dw = (2.4 * fy + oar.moment * bite * force + spin - omega * (900 * abs(omega) + 300 + 400 * abs(along))) / 2000;
      const du = (cs * ax - sn * ay + pu) * dt, dv = (sn * ax + cs * ay + pv) * dt;
      const ds = (u + .58 * du) * scale * dt, da = curvature * ds;
      t += dt;
      n += (v + .58 * dv - da * u / 2) * dt;
      s += ds;
      a += (omega + .58 * dw * dt) * dt - da;
      omega += dw * dt;
      const uu = u + du, vv = v + dv;
      u = uu * (1 - .5 * da * da) + da * vv;
      v = vv * (1 - .5 * da * da) - da * uu;
      g = g1; rudder = a1;
      heat = max(0, heat + (14 * g * g - (g < .2 ? 12 : 5)) * dt);
      if (sub % 2 === 0 && !f.gateZone) continue;
      const dx = s - f.s, deviation = n - f.aim - f.gradient * dx;
      const desired = min(hanging ? 2.45 : f.limit, sqrt(max(0, .45 * (dock - s))));
      const speed = sqrt(u * u + v * v);
      const lean = f.gradient * scale, cross = v - u * lean;
      const yaw = f.gateZone ? f.aimYaw : atan2(lean * desired - cy, max(1.55, desired - cx));
      const heading = wrap(a - yaw);
      const w = (f.gateZone ? .5 : 1) * (1 - .055 * t);
      let score = (f.gateZone ? 2 : .85) * deviation * deviation / (1 + lean * lean);
      score += .95 * cross * cross / (1 + lean * lean) + (f.gateZone ? 11 : 3) * heading * heading;
      score += .36 * omega * omega + (f.gateZone ? 4 : .55) * sq(speed - desired) + (u < 0 ? 4 * u * u : 0);
      if (f.rapid) score += 2 * n * n + 12 * sq(heading) + 3 * v * v;
      score += .004 * sq(max(0, heat - 86));
      if (f.marker) {
        score += 4 * sq(speed - desired) + 2 * sq(deviation);
      }
      if (whirl?.tier !== 1 && radius < 5.65) score += 14 * sq(5.65 - radius);
      if (pr < 4.5) score += 5 * sq(4.5 - pr);
      const c = cos(a), l = sin(a);
      const bx = 2.6 * c * scale, by = 2.6 * l;
      const bow = lookup(round((s + bx) * 2) + 100), tail = lookup(round((s - bx) * 2) + 100);
      const margin = min(bow.hi - n - by, n + by - bow.lo, tail.hi - n + by, n - by - tail.lo, f.hi - n, n - f.lo);
      if (margin < 1.05) score += (f.gateZone ? 3 : 11) * sq(1.05 - margin);
      if (f.gateZone) {
        const x = s - f.row;
        const lateral = (n - f.center) * c - x * l;
        const effective = max(.08, 1.5 * c - .675 * abs(l) - .55);
        const near = smooth((4.4 - abs(x)) / 2.8);
        score += near * (12 * lateral * lateral + 42 * sq(max(0, abs(lateral) - effective * .68)));
      }
      if (f.obs.length) score = scoreObstacles(score, f.obs, dx * (1 - curvature * n), n, c, l, b.tick / 60 + t);
      cost += w * score;
      if (cost > cut) return cost;
    }
    // Khi điều khiển cả hai ghế, ưu tiên tay lái theo tải vào cua (u²).
    // Khi người chơi giữ lái, vẫn cần mái chèo chủ động bù hướng ở tốc độ cao.
    const rowCost = 1 + (human ? 2 * abs(u) : sq(u));
    cost += .11 * sq(seq[move + 1]) + rowCost * sq(row);
  }
  return cost;
}

// Cửa chính thẳng. Gốc x tại hàng thứ nhất, y dương về khe đầu tiên.
// Chạy dự báo đúng 60 Hz ở đây vì chỉ cần lệch vài cm là đuôi cạ kè.
const PERIOD = 40;
const rowSamples = center => Array.from({ length: 17 }, (_, i) => center + (i - 8) * .4);
const marks = [-16, -13, -10, -8, -6, -4.5, ...rowSamples(0), 4.5, 6, 7.5,
  ...rowSamples(GATE.spacing), 16.5, 18, 20, 22, 24, 26];
const bound = (x, limit = 1) => clamp(x, -limit, limit);

// Dòng dọc tại mặt cắt là hàm bậc hai theo y. Mỗi lần chỉ lập một
// đoạn ngắn của bảng, gồm cả đạo hàm dùng để tính gia tốc dòng nước.
function* gateWater(river, gate, side, wind) {
  const count = 1401, data = new Float64Array(count * 6);
  for (let i = 0; i < count; i++) {
    const s = gate.s + i * .05 - 32;
    const f = river.stream(s, 0);
    data[6 * i] = f[0];
    data[6 * i + 1] = side * f[1];
    data[6 * i + 2] = river.stream(s, 1)[0] - f[0];
    if ((i + 1) % 100 === 0) yield;
  }
  for (let i = 1; i < count - 1; i++) {
    for (let k = 6 * i; k < 6 * i + 3; k++) data[k + 3] = (data[k + 6] - data[k - 6]) / .1;
  }
  return { data, wind };
}

function gateWind(river, gate, side) {
  const gust = river.winds.find(w => w.s < gate.s + 26 && w.end > gate.s - 32);
  return gust && {
    start: gust.s - gate.s, end: gust.end - gate.s,
    force: gust.params.forceN * side * (gust.params.direction === 'left' ? 1 : -1),
    ramp: gust.params.rampSeconds * 60,
  };
}

// Trục tách của hai hộp xoay. Kiểm cả hai phía của khe, từ lúc mũi
// chạm mặt phẳng vào đến khi đuôi đã qua mặt phẳng ra.
function slitGap(dx, y, a, center) {
  const c = cos(a), s = sin(a), C = abs(c), S = abs(s), thick = GATE.thick / 2;
  let margin = 5;
  for (let side = -1; side <= 1; side += 2) {
    const half = (8.5 - center * side - 1.5) / 2;
    const dy = y - center - side * (1.5 + half);
    const gap = max(abs(dx) - thick - HL * C - HW * S, abs(dy) - half - HL * S - HW * C,
      abs(dx * c + dy * s) - HL - thick * C - half * S, abs(-dx * s + dy * c) - HW - thick * S - half * C);
    margin = min(margin, gap);
  }
  return margin;
}

// Mọi phương án được so ở cùng vị trí dọc đường. Vòng đầu ưu tiên
// đưa trục thân vào khe, sau đó tối ưu khoảng hở của bốn góc.
function measure(out, at, warm, secondWeight, x, y, a, v, omega) {
  const dx = x < 6 ? x : x - GATE.spacing, center = x < 6 ? 3 : -3;
  const tilt = x < -14 ? .36 : x < -10 ? .15 : x < -8 ? -.08 : x < -5 ? -.28 :
    x < 0 ? -.46 : x < 12 ? -.66 : x < 16 ? -.38 : x < 18 ? -.1 : x < 21 ? .18 : .35;
  if (abs(dx) < 3.5) {
    const tan = Math.tan(bound(a, 1.2)), off = y - dx * tan - center;
    if (warm) {
      const footprint = abs(off) + HW / cos(bound(a, 1.2)) + (GATE.thick / 2) * abs(tan);
      out[at++] = 1.45 * off;
      out[at++] = 5 * max(0, footprint - 1.18);
      out[at++] = .47 * (a - tilt);
      out[at++] = .3 * omega;
    } else {
      // Ưu tiên khe đầu. Khi đuôi qua, các mốc này tự rời khỏi dự báo.
      out[at++] = (abs(dx) < 1.3 ? 1 : .33) * off;
      out[at++] = (x < 6 ? 24 : secondWeight) * max(0, .26 - slitGap(dx, y, a, center));
      out[at++] = .4 * (a - tilt);
      out[at++] = .22 * omega;
    }
  } else {
    const aim = x < -15 ? 1.3 : x < -11 ? 2.7 : x < -9 ? 3.65 : x < -7 ? 4.2 :
      x < 0 ? 4.4 : x < 12 ? 3 - x * .5 : x < 17 ? -4.45 : x < 20 ? -4 : x < 22 ? -3 : x < 24 ? -2 : -.6;
    out[at++] = .33 * (x < 0 ? .95 : .6) * (y - aim);
    out[at++] = .8 * (a - tilt);
    out[at++] = .25 * omega;
  }
  out[at++] = 2 * max(0, abs(y) + 2.4 * abs(sin(a)) - 5.65);
  if (x >= 24) {
    out[at++] = .38 * y;
    out[at++] = 1.3 * (a - .25);
    out[at++] = .5 * (v - .6);
    out[at++] = omega;
  }
  return at;
}

// Đoạn hai hàng đá thẳng. Tính dòng dọc ở bốn điểm hai bên tâm
// bằng bảng có sẵn, để cùng cách lấy trung bình như hull.step.
function gateAlong(data, h, y, c, s) {
  const k = clamp(h, 0, 1399), i = floor(k) * 6, z = k - floor(k);
  const lo = (data[i] + data[i + 2] * y * y) * c + data[i + 1] * s;
  const hi = (data[i + 6] + data[i + 8] * y * y) * c + data[i + 7] * s;
  return lo + (hi - lo) * z;
}

function gateTrial(env, ctrl, residual) {
  const { start, flow, warm, gas } = env, { data, wind } = flow;
  let { x, y, a, u, v, w, depth, throttle, angle, force } = start;
  const dt = 1 / 60;
  // Gió về phía khe đầu cản cú chuyển ngang 6 m sang khe sau.
  // Tăng trọng số cho khoảng hở hàng thứ hai, vẫn ưu tiên lọt hàng đầu.
  const secondWeight = wind?.force > 0 ? 18 : 10;
  let mark = 0, at = 0;
  while (marks[mark] <= x) mark++;
  for (let t = 0; t < 1260 && mark < marks.length; t++) {
    const i = min(ctrl.length - 2, 2 * floor(t / PERIOD));
    const row = ctrl[i + 1];
    const finishing = t < PERIOD && start.recovering;
    const sweep = finishing ? (t < start.rowTicks ? start.rowForce : 0)
      : t % PERIOD < 24 ? row * PADDLE_SIDE * start.rowScale : 0;
    const limit = t < start.capLeft ? .5 : 1;
    throttle = throttle < gas ? min(limit, throttle + .5 * dt) : max(0, throttle - .2 * dt);
    depth = min(1, depth + 4 * dt);
    // Đầu nhịp chèo, cùng một con trỏ chọn cả góc quạt và hướng lái.
    const target = t % PERIOD === 0 && !finishing ? PADDLE_SWEEP * row : 40 * ctrl[i];
    angle += bound(bound(target, 40) - angle, 1.5);

    const h = clamp((x + 32) * 20, 0, 1399), j = floor(h) * 6, z = h - floor(h), f = 1 - z;
    const coeff = data[j + 2] * f + data[j + 8] * z;
    const cx = data[j] * f + data[j + 6] * z + coeff * (y * y), cy = data[j + 1] * f + data[j + 7] * z;
    const ax = cx * (data[j + 3] * f + data[j + 9] * z + (data[j + 5] * f + data[j + 11] * z) * (y * y)) + cy * 2 * y * coeff;
    if (wind) force += bound((x >= wind.start && x <= wind.end ? wind.force : 0) - force, abs(wind.force) / wind.ramp);
    const ay = cx * (data[j + 4] * f + data[j + 10] * z);

    const c = cos(a), s = sin(a), V = -(u - cx) * s + (v - cy) * c;
    const mean = (cx * c + cy * s +
      gateAlong(data, h - 44 * c, y - 2.2 * s, c, s) + gateAlong(data, h - 22 * c, y - 1.1 * s, c, s) +
      gateAlong(data, h + 22 * c, y + 1.1 * s, c, s) + gateAlong(data, h + 44 * c, y + 2.2 * s, c, s)) / 5;
    const U = u * c + v * s - mean;
    const paddle = sweep * clamp(U, 0, 1);
    // Bấm thẳng là ghìm đà xoay, kể cả khi chuyển sang lái qua cửa giữa nhịp.
    const steady = finishing ? t < start.rowTicks && start.rowSteady : t % PERIOD < 24 && abs(row * PADDLE_SWEEP) <= 3;
    const moment = steady ? -1400 * w : PADDLE_ARM * paddle;
    const thrust = 2500 * throttle * throttle * depth * max(0, 1 - U / 12);
    const lateral = helmForce(U, depth, angle);
    // Gió thổi ngang sông. Chiếu lên trục thân trước khi chia cho
    // khối lượng hiệu dụng dọc và ngang, như trong hull.step.
    const fx = (thrust - lateral * sin(angle * rad / 2) - 45 * U * abs(U) + force * s) / 630;
    const fy = (-lateral + paddle - (350 * abs(V) + 150) * V + force * c) / 990 + ay * c - ax * s;
    u += dt * (fx * c - fy * s);
    v += dt * (fx * s + fy * c);
    w += dt * (2.4 * lateral + moment - w * (900 * abs(w) + 300 + 400 * abs(U))) / 2000;
    x += dt * u; y += dt * v; a += dt * w;
    while (mark < marks.length && x >= marks[mark]) {
      const point = marks[mark++], back = u > 0 ? (x - point) / u : 0;
      at = measure(residual, at, warm, secondWeight, point, y - back * v, a - back * w, v, w);
    }
    if (abs(y) > 15 || x < start.x - 3 || abs(a) > 1.7) break;
  }
  while (mark < marks.length) {
    at = measure(residual, at, warm, secondWeight, marks[mark++], bound(y, 23), bound(a, 1.19), v, w);
  }
  for (let i = 0; i < ctrl.length; i++) {
    residual[at++] = (i % 2 ? .1 : .08) * ctrl[i];
    residual[at++] = .075 * (ctrl[i] - (ctrl[i - 2] ?? 0));
  }
}

function gateScore(residual) {
  let score = 0;
  for (const value of residual) score += value * value;
  return score;
}

// Một bước Gauss–Newton có giảm chấn. Hai biến đầu là nhịp đang thực hiện.
// Khóa biến vượt hành trình cần lái hoặc lực chèo rồi giải lại hệ con.
function eliminate(A, rhs, n) {
  for (let i = 2; i < n; i++) {
    const d = A[i * n + i];
    for (let j = i + 1; j < n; j++) {
      const q = A[j * n + i] / d;
      if (!q) continue;
      for (let k = i + 1; k < n; k++) A[j * n + k] -= q * A[i * n + k];
      rhs[j] -= q * rhs[i];
    }
  }
  for (let i = n - 1; i >= 2; i--) {
    for (let j = i + 1; j < n; j++) rhs[i] -= A[i * n + j] * rhs[j];
    rhs[i] /= A[i * n + i];
  }
}

function* boundedStep(normal, rhs, ctrl, damping) {
  const n = ctrl.length, matrix = normal.slice(), b = rhs.slice();
  const tmp = new Float64Array(n * n), dx = new Float64Array(n);
  for (let i = 2; i < n; i++) matrix[i * n + i] += damping;
  for (let pass = 0; pass < n; pass++) {
    if (pass && pass % 2 === 0) yield 0;
    tmp.set(matrix); dx.set(b);
    eliminate(tmp, dx, n);
    let worst = 1 + 1e-7, index = -1;
    for (let i = 2; i < n; i++) {
      const value = abs(ctrl[i] + dx[i]);
      if (value > worst) { index = i; worst = value; }
    }
    if (index < 0) break;
    const value = sign(ctrl[index] + dx[index]) - ctrl[index];
    for (let i = 2; i < n; i++) {
      b[i] -= matrix[i * n + index] * value;
      matrix[i * n + index] = matrix[index * n + i] = 0;
    }
    matrix[index * n + index] = 1;
    b[index] = value;
  }
  return dx;
}

// Chia các cột đạo hàm và các lần giải hệ qua nhiều khung hình. Nếu đến
// nhịp chèo mới, chỉ dùng phương án hoàn chỉnh gần nhất đã giảm được sai số.
// Mỗi lần dừng trả số lượt dự báo quỹ đạo. Giải hệ riêng thì trả 0.
function* refine(env, ctrl, publish) {
  // Cùng điểm xuất phát và cùng bộ mốc trong suốt nhịp. Mỗi phép thử
  // ghi đè đủ các sai số, chỉ đổi hai mảng khi phương án mới tốt hơn.
  let r = [], trial = [];
  gateTrial(env, ctrl, r);
  let score = gateScore(r);
  yield 1;
  let damping = 1.5;
  const n = ctrl.length, m = r.length;
  const normal = new Float64Array(n * n), rhs = new Float64Array(n);
  const J = new Float64Array(n * m);
  // Ở đầu cửa, dành nửa số lượt để căn trục qua cả hai khe trước khi
  // tối ưu khoảng hở. Đổi sớm khi còn lệch dễ làm mũi mắc ở trụ đầu.
  const passes = env.passes;
  for (let pass = 0; pass < passes; pass++) {
    if (env.warm && pass === passes / 2) {
      env.warm = false;
      gateTrial(env, ctrl, r);
      score = gateScore(r);
      yield 1;
      damping = 3;
    }
    rhs.fill(0);
    for (let i = 2; i < n; i++) {
      const value = ctrl[i], delta = value > .95 ? -.01 : .01;
      ctrl[i] = value + delta;
      gateTrial(env, ctrl, trial);
      ctrl[i] = value;
      for (let k = 0; k < m; k++) {
        const partial = (trial[k] - r[k]) / delta;
        J[i * m + k] = partial;
        rhs[i] -= r[k] * partial;
      }
      for (let j = 2; j <= i; j++) {
        let dot = 0;
        for (let k = 0; k < m; k++) dot += J[i * m + k] * J[j * m + k];
        normal[i * n + j] = normal[j * n + i] = dot;
      }
      yield 1;
    }
    let improved = false;
    for (let retry = 0; retry < 6; retry++) {
      const dx = yield* boundedStep(normal, rhs, ctrl, damping);
      const candidate = ctrl.map((v, i) => bound(v + dx[i]));
      gateTrial(env, candidate, trial);
      const value = gateScore(trial);
      if (value < score) {
        ctrl = candidate; score = value;
        [r, trial] = [trial, r];
        damping = max(.004, damping * .4);
        improved = true;
        break;
      }
      damping *= 5;
      yield 1;
    }
    publish(ctrl, score);
    yield improved ? 1 : 0; // Lượt thử không cải thiện đã được tính trong vòng retry.
    if (!improved && !env.warm) break;
  }
}

// Dự đoán ban đầu cho hai khe cách nhau 12 m. Tọa độ dọc tại cuối
// mỗi khoảng, góc lái chia cho 40°, lực chèo ngang chia cho lực tối đa.
const turnIn = [
  [-17, -.8, .65], [-14, -.6, -.7], [-10, -.75, -1], [-8, .65, -1],
  [-4, 1, -1], [-2, .9, -1], [1, -.65, -1], [4, .7, -1], [8, 1, -1],
  [10, 1, .6], [15, 1, 1], [18, -.55, 1], [21, -1, .8], [24, -.55, .35], [Infinity, 0, 0],
];

function gatePilot(river, gate) {
  const origin = river.at(gate.s), c = cos(origin.a), s = sin(origin.a), side = sideOf(gate);
  const wind = gateWind(river, gate, side);
  const water = gateWater(river, gate, side, wind);
  // Dòng ngang v0.10 đẩy ngược hướng lách 1,4 m/s. Dành thêm
  // lượt tinh chỉnh trong mỗi nhịp chèo để căn cả đầu và đuôi xuồng.
  const strong = gate.params.current > 1;
  // Giữ đà vừa đủ chuyển làn, thêm một chút khi gió xuôi.
  const gas = wind?.force < 0 ? .62 : .60;
  // Tay lái ăn theo trớn. Quạt vừa ở đường vào để còn đà đổi hướng giữa hai khe.
  const sweep = .4;
  let tick = 0, ctrl, job, flow, remaining, score = Infinity;
  // Chuẩn bị nước sớm để dành trọn 40 bước đầu cho việc tìm đường.
  function prepare(position) {
    if (tick) return true;
    if (!flow) {
      for (let i = 0; i < 2; i++) {
        const part = water.next();
        if (part.done) { flow = part.value; break; }
      }
    }
    return !!flow && position >= gate.s - ENTRY;
  }
  function steer(b, capLeft) {
    const x = (b.x - origin.x) * c + (b.y - origin.y) * s;
    if (x >= 22 || x < -25 || tick > 1500) return null;
    const { P1: p, P2: e } = b.trio, phase = tick % PERIOD;
    if (phase === 0) {
      const a = b.yaw - origin.a;
      const oar = stroke(p);
      const start = {
        x, y: side * ((b.y - origin.y) * c - (b.x - origin.x) * s),
        a: side * atan2(sin(a), cos(a)), u: b.vx * c + b.vy * s,
        v: side * (-b.vx * s + b.vy * c), w: side * b.omega,
        capLeft, depth: e.depth, throttle: e.throttle, angle: b.helm * side, force: b.wind * side,
        // Chuyển sang lái qua cửa giữa nhịp chèo. Dù gió thổi bên nào,
        // nhịp cũ vẫn tạo lực và mômen tới hết 0,4 s như trong stroke().
        recovering: p.rowCooldown > .005, rowTicks: max(0, round((.4 - p.time) * 60)),
        rowSteady: ['P1.row', 'P1.paddle', 'P1.reverse'].includes(p.clip) && (abs(p.angle) <= 3 || abs(p.angle) > 120),
        rowForce: oar.y * side, rowScale: b.paddleBroken ? .25 : 1,
      };
      const step = PERIOD / 60 * 3.97;
      const count = max(4, Math.ceil((26 - x) / step) + 1);
      if (!ctrl) {
        ctrl = new Float64Array(count * 2);
        for (let i = 0; i < count; i++) {
          const knot = turnIn.find(q => x + i * step < q[0]);
          ctrl[2 * i] = knot[1];
          ctrl[2 * i + 1] = knot[2] * sweep;
        }
        const y = start.y + 2 * start.v + .8 * start.a + start.w;
        // Chỉ bẻ gấp khi trôi ngang nhanh và trượt ngang so với trục thân.
        // Nếu xuồng đang đi theo mũi thì giữ đường cong vào khe.
        const slip = start.v * cos(start.a) - start.u * sin(start.a);
        const drift = max(0, min(start.v - .95, slip - .45));
        ctrl[0] = bound(-.8 - 1.8 * (start.a - .1) - 3 * start.w +
          .28 * (4 - start.y) - 3 * drift);
        ctrl[1] = p.rowCooldown > .005 ? 0 : bound(.95 + 1.5 * (5.4 - y) - (e.throttle > .35 ? .75 : 0));
      } else {
        const shifted = new Float64Array(count * 2);
        shifted.set(ctrl.subarray(2, 2 + shifted.length));
        ctrl = shifted;
      }
      const env = { flow, start, gas, passes: strong ? 6 : 2, warm: tick < PERIOD * 2 && score > 45 };
      job = refine(env, ctrl.slice(), (plan, value) => { ctrl.set(plan); score = value; });
      // Đầu cửa mạnh có 36 biến tự do. Dành thêm 15 bước mỗi vòng
      // để thử lại và giải hệ khi góc lái hoặc nhịp chèo chạm giới hạn.
      remaining = strong ? env.passes * 51 : (tick === 0 ? 57 : PERIOD * 2) + (env.warm ? 2 : 1);
    }
    if (job && remaining > 0) {
      // Dự báo 60 Hz tốn hơn giải hệ. Không dồn cả loạt vào một bước.
      const limit = strong ? 7 : 3;
      let trials = 0;
      for (let i = 0; i < 10 && remaining > 0 && trials < limit; i++) {
        const part = job.next();
        if (part.done) { job = null; break; }
        trials += part.value;
        remaining--;
      }
    }
    const row = phase === 0 && (tick > 0 || p.rowCooldown <= .005);
    const dip = tick === 0 && e.depth < .5;
    tick++;
    return {
      P1: { left: row, right: false, angle: side * (row ? PADDLE_SWEEP * ctrl[1] : 40 * ctrl[0]) },
      P2: { left: dip, right: e.throttle < gas, angle: 0 },
    };
  }
  return { prepare, steer };
}

// Quét cả thân theo đà hiện tại trước khi nhường hướng lái cho người chơi.
// Dùng mặt cắt cát và vị trí vật ở thời điểm dự kiến, kể cả gỗ/trâu di động.
function imminent(river, b) {
  if (b.sand.points > 0) return true;
  for (const dt of [.35, .7, 1.05]) {
    const x = b.x + b.vx * dt, y = b.y + b.vy * dt, yaw = b.yaw + b.omega * dt;
    const s = river.project(x, y, b.s).s;
    const c = cos(yaw), l = sin(yaw);
    for (const end of [-2.4, 2.4]) for (const side of [-.4, .4]) {
      const point = river.project(x + end * c - side * l, y + end * l + side * c, s);
      if (river.depth(point.s, point.n) < .15) return true;
    }
    if (river.near(s, b.tick / 60 + dt, 10).some(o => touch(x, y, yaw, o))) return true;
  }
  return false;
}

/** Dùng run.step(bot.act()) một lần mỗi bước 1/60 s. Tạo lại bot khi đổi run. */
export function createBot(run, { gate = 'bypass', pace = run.level.id === 0 ? 2.4 : 3.7 } = {}) {
  const river = run.river;
  const route = plan(river, { gate });
  const want = route.n, lookup = channel(river, want, gate, pace);
  const seq = new Float64Array(N * 3);
  for (let j = 2; j < seq.length; j += 3) seq[j] = .48;
  let pilot = null, capUntil = 0, waitingForHelm = false;
  let pulls = 0, next = 0, phase = 0, tick = 0, cycle = 0, brace = 0, push = 0, pushAngle = 0, toggle = 0, rest = -1;
  // Mỗi bước thử vài thay đổi nhỏ so với phương án tốt nhất của bước trước.
  // Chỉ đổi góc chèo khi bắt đầu nhịp mới.
  function optimise(b, dock, human) {
    if (human?.P1) {
      for (let j = 0; j < seq.length; j += 3) {
        seq[j] = 0;
        seq[j + 1] = human.P1.right || abs(human.P1.angle) > 120 ? 0 : bound((human.P1.angle || 0) / 40);
      }
    } else if (human?.P2) {
      for (let j = 0; j < seq.length; j += 3) {
        seq[j + 2] = b.trio.P2.throttle;
      }
    }
    let best = predict(b, seq, lookup, phase, dock, Infinity, human);
    for (let pass = 0; pass < (tick < 55 ? 1 : 4); pass++) {
      // 7 và 5 nguyên tố cùng nhau với độ dài hai dãy. Thăm mọi biến
      // rồi thăm lại bốn nhịp gần nhất để sửa lệch nhanh hơn.
      const idx = cycle++ % (seq.length + 12);
      const i = idx < seq.length ? idx * 7 % seq.length : (idx - seq.length) * 5 % 12;
      const mode = i % 3;
      if (human?.P1 && mode !== 2 || human?.P2 && mode === 2) continue;
      if (!i && phase) continue;
      const high = 1, low = mode === 2 ? 0 : -high;
      const orig = seq[i], big = (floor(cycle / (seq.length + 12)) + i) % 3 === 0;
      const step = mode === 2 ? big ? .23 : .067 : big ? 1 : .32;
      let pick = orig;
      for (let sign = -1; sign <= 1; sign += 2) {
        const sample = clamp(orig + step * sign, low, high);
        if (sample === orig) continue;
        seq[i] = sample;
        const cost = predict(b, seq, lookup, phase, dock, best, human);
        if (cost < best) { best = cost; pick = sample; }
      }
      seq[i] = pick;
    }
  }
  function driveBoth(b, human) {
    const { P1: p, P2: e, NPC: g } = b.trio;
    const P1 = { left: false, right: false, angle: 0 }, P2 = { left: false, right: false, angle: 0, pulls };
    if (b.result) return { P1, P2 };
    if (b.zone === 'rest' && b.moored > 2.2 && g.state !== 'grip' && g.state !== 'climb') rest = b.section;
    let dock = Infinity;
    for (const z of river.zones) {
      if (z.kind === 'start' || z.end <= b.s || (z.kind === 'rest' && b.s >= z.start && rest === b.section)) continue;
      dock = z.start + min(13, (z.end - z.start) / 2);
      break;
    }
    const f = lookup(round(b.s * 2) + 100);
    if (!human && gate === 'main') {
      // Sau khi giật lại máy vì C1, ga bị giới hạn trong 20 giây.
      if (e.capped && capUntil === 0) capUntil = tick + 20 * 60;
      if (!e.capped) capUntil = 0;
      if (!pilot) {
        const opening = river.gates.find(g => b.s >= g.s - PREPARE && b.s < g.s - 18);
        if (opening) pilot = gatePilot(river, opening);
      }
      if (pilot?.prepare(b.s)) {
        const command = pilot.steer(b, max(0, capUntil - tick));
        if (command) {
          command.P2.pulls = pulls;
          tick++; phase = BEAT;
          return command;
        }
        // Ra cửa, tính lại đường từ hướng và vận tốc đo được.
        pilot = null;
        for (let i = 0; i < N; i++) {
          seq[3 * i] = seq[3 * i + 1] = 0;
          seq[3 * i + 2] = .4;
        }
      }
    }
    if (phase >= BEAT) {
      seq.copyWithin(0, 3);
      seq[seq.length - 3] = 0;
      seq[seq.length - 2] *= .7;
      phase = 0;
    }
    // Làm nóng dần các mặt cắt, tránh dồn chi phí tra sông vào bước đầu.
    if (tick < 16) {
      const j = round(b.s * 2) + 100;
      for (let i = 0; i < 5; i++) lookup(j - 6 + tick * 5 + i);
    } else optimise(b, dock, human);
    const away = dock - b.s;
    const brake = away < 22 && b.speed * b.speed > .55 * max(0, away) && b.speed > .6;
    const gas = away < 3 || brake ? 0 : targetGas(f, b.heat, seq[2]);

    if (e.state === 'dead' || e.state === 'pulling' || e.state === 'restart') {
      P2.right = true;
      if (e.state !== 'restart') {
        if (next < tick) next = tick + 6;
        P2.pullPower = max(0, (6 - (next - tick)) * .15);
        if (tick >= next) { P2.pulls = ++pulls; P2.pullPeak = .9; next = tick + 24; }
      }
    } else {
      P2.right = e.throttle < gas - .002 && e.state !== 'sputter';
      const dip = !(run.hull.state.propStuck && b.speed < 1.2 || brake && away < 10 && b.speed > .9);
      if (dip !== (e.depth > .5) && tick >= toggle) { P2.left = true; toggle = tick + 18; }
    }
    const yaw = wrap(b.yaw - b.bearing), c = cos(yaw), l = sin(yaw);
    const bow = lookup(round((b.s + 2.4 * c) * 2) + 100);
    const n = b.n + 2.4 * l;
    const side = n - bow.lo < bow.hi - n ? -1 : 1;
    const gap = min(n - bow.lo, bow.hi - n);
    const drift = b.vy * cos(b.bearing) - b.vx * sin(b.bearing);
    if (!f.gateZone && gap < 1.15 && (drift * side > .05 || gap < .25) && p.pushCooldown <= 0 && tick >= push) {
      const angle = clamp(side * 90 - yaw / rad, -180, 180);
      if (run.hull.support(angle, b.tick / 60)?.kind === 'sand') {
        push = tick + 34; pushAngle = angle;
      }
    }
    if (f.obs.length && b.speed > 1) {
      const x = b.x + HL * cos(b.yaw), y = b.y + HL * sin(b.yaw);
      for (const o of river.near(b.s, b.tick / 60 + .41, 9)) {
        const dx = x + .41 * b.vx - o.x, dy = y + .41 * b.vy - o.y;
        const d = o.radius ? hypot(dx, dy) - o.radius :
          max(abs(dx * cos(o.a) + dy * sin(o.a)) - o.hl, abs(dy * cos(o.a) - dx * sin(o.a)) - o.hw);
        if (d < .58) brace = tick + 20;
      }
    }
    // Rê để lái. Chỉ lúc bấm trái mới dùng góc của nhịp chèo.
    P1.angle = seq[1] * 40;
    if (tick < brace) P1.right = true;
    else if (tick < push) {
      P1.right = true; P1.left = tick === push - 33; P1.angle = pushAngle;
    } else if (phase === 0) {
      const oar = seq[0];
      if (abs(oar) > .02) { P1.left = true; P1.angle = oar * PADDLE_SWEEP; }
    }
    phase++; tick++;
    return { P1, P2 };
  }
  function act(human) {
    const b = run.state, previousToggle = toggle;
    const command = driveBoth(b, human);
    // Không bẻ lái thay người ngồi mũi. Khi đuôi kẹt, mỗi ghế máy
    // chỉ thực hiện phần mình của động tác gỡ và đợi ghế kia.
    if (b.sand.tail && !b.result && ['running', 'hot'].includes(b.trio.P2.state)) {
      if (!human?.P1) {
        command.P1 = { left: true, right: false, angle: run.hull.releaseAngle() };
      }
      if (!human?.P2) {
        waitingForHelm = false;
        toggle = previousToggle;
        command.P2.left = b.trio.P2.depth > .5 && tick >= toggle;
        if (command.P2.left) toggle = tick + 18;
        command.P2.right = false;
      }
      return command;
    }
    if (human?.P1 && !b.result) {
      // Máy chỉ điều tốc và nhả ga khi mũi lệch nhiều.
      const engine = b.trio.P2;
      const starting = ['dead', 'pulling', 'restart'].includes(engine.state);
      if (!starting) {
        const headingBack = !human.P1.right && abs(human.P1.angle) <= 120 && human.P1.angle * b.n < 0;
        const drift = sign(b.n) * (b.vy * cos(b.bearing) - b.vx * sin(b.bearing));
        // Rê chuột qua bờ trong một nhịp không phải là bỏ ghế. Chỉ neo nếu
        // P1 đã buông và đang trôi về bờ. Lối vòng có trục riêng, không neo ở đó.
        // Cua đầu màn 1 cần dư chỗ lấy lại trớn sau khi nhấc chân vịt.
        const buffer = river.level.id === 1 && b.s < 60 ? 4.8 : 3.5;
        if (!human.P1.left && !human.P1.right && !human.P1.angle && !b.zone && drift > .1 &&
            river.half(b.s) - 1.5 - abs(b.n) < buffer && !river.gates.some(g => b.s > g.params.branchStart && b.s < g.params.branchEnd)) {
          waitingForHelm = true;
        }
        if (waitingForHelm) {
          toggle = previousToggle;
          const resume = headingBack || (abs(b.n) < 1 && !!human.P1.angle);
          command.P2.left = false;
          if (resume !== (engine.depth > .5) && tick >= toggle) {
            command.P2.left = true;
            toggle = tick + 18;
          }
          command.P2.right = resume && engine.heat < 70;
          if (resume && (engine.depth > .5 || command.P2.left)) waitingForHelm = false;
          return command;
        }
        // Ở cua có dòng tạt, mũi phải chếch ngược dòng mới đi thẳng theo bờ.
        // Chỉ bỏ ga khi lệch quá lớn so với hướng đã bù hoặc sắp va.
        const [along, across] = river.stream(b.s, b.n);
        const offset = atan2(-across, max(2.2, pace - along));
        const danger = imminent(river, b) || abs(wrap(b.yaw - b.bearing - offset)) > .58;
        const calm = !river.rapids.some(r => b.s > r.s - 32 && b.s < r.end);
        if (danger || b.sand.points && (engine.depth < .5 || run.hull.state.propStuck)
          || calm && (b.speed > pace || engine.throttle > (river.level.id ? .55 : .38))) command.P2.right = false;
        // Lúc đã hãm sát mép nước, đừng kẹt trong vòng nhả ga vì sắp chạm cát.
        // Chờ P1 chọn lối trở vào và chân vịt thông mới cấp lại trớn cho tay lái.
        if (b.sand.points > 0 && b.sand.points < 7 && b.speed < 1.2 && !run.hull.state.propStuck &&
            headingBack &&
            engine.depth > .5 && engine.state === 'running' && b.heat < 70) {
          command.P2.right = engine.throttle < .42;
        }
      }
    }
    return command;
  }
  return { act, want, route: () => route };
}

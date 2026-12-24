/**
 * Lực tác động lên người ngồi xuồng và lên Anh Khoa khi đang bám mạn.
 * Chỉ phục vụ phần nhìn. Vật lý xuồng, độ bám và luật thua nằm ở
 * src/characters, tệp này không trả gì ngược lại cho chúng.
 *
 * Trục của mô hình: X về đuôi, Y sang mạn phải, Z lên. Xuồng trong
 * physics.mjs dùng x về mũi, y sang trái, nên đổi trục là đổi dấu cả hai.
 * Mọi đại lượng ở đây tính bằng m, giây và m/s².
 *
 * Khi bám mạn, hai nắm tay là khớp cầu và thân người là con lắc. Bốn nguồn lực:
 *   trọng lực  luôn kéo xuống
 *   quán tính  ngược với gia tốc của xuồng: vào cua thì văng ra ngoài khúc cua,
 *              va đá thì lao về mũi, vọt ga thì ngả về đuôi
 *   gió        theo hướng gió trừ vận tốc của người, tỷ lệ bình phương
 *   nước       kéo phần chân còn chìm về phía sau, đồng thời nâng lên
 * Không có lực thì người treo yên cạnh mạn. Hướng văng luôn là hướng của lực.
 */
const G = 9.8;
const { hypot, exp, min, max, abs, sqrt } = Math;
const clamp = (x, lo, hi) => min(hi, max(lo, x));
const add = (a, b, k = 1) => a.map((x, i) => x + k * b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = hypot(...a) || 1; return a.map(x => x / l); };

/** Phóng đại hoạt hình. Để tất cả bằng 1 là đúng tỷ lệ thật với người 70 kg. */
export const DRAMA = { wind: 6.5, inertia: 2.4, lift: 1.5 };
// ½ρCdA/m: không khí 1,2 kg/m³ · 0,7 m², nước 1000 kg/m³ · 0,12 m².
const AIR = 0.5 * 1.2 * 0.7 / 70, WATER = 0.5 * 1000 * 0.12 / 70;
/** Từ hai tay tới trọng tâm, và tới bàn chân. */
const REACH = 0.72, FEET = 1.3;
/** Mặt nước thấp hơn gờ mạn. */
const FREEBOARD = 0.38;
/** Thân không lọt vào trong vỏ xuồng: luôn chếch ra ngoài ít nhất chừng này. */
const CLEAR = 0.3;

const still = { vx: 0, vy: 0, yaw: 0, omega: 0, u: 0, v: 0 };
/** Vector ngang trong hệ sông sang trục của mô hình. */
const toModel = ([x, y], yaw) => [-(x * Math.cos(yaw) + y * Math.sin(yaw)), x * Math.sin(yaw) - y * Math.cos(yaw), 0];

/** Gia tốc xuồng cảm nhận được, đã lọc nhẹ. Một cú va giữ nguyên tổng xung lực. */
export function createMotion() {
  let last = null, felt = [0, 0, 0];
  return {
    reset() { last = null; felt = [0, 0, 0]; },
    step(dt, boat) {
      const now = boat ?? still;
      if (last && dt > 0) {
        const raw = toModel([(now.vx - last.vx) / dt, (now.vy - last.vy) / dt], now.yaw);
        const k = 1 - exp(-dt / 0.06);
        felt = felt.map((x, i) => x + (clamp(raw[i], -90, 90) - x) * k);
      }
      last = { vx: now.vx, vy: now.vy };
      return felt;
    },
  };
}

/** Gió tác động lên một người đang đứng yên trên xuồng, đã phóng đại. */
export function airPush(boat, wind = [0, 0], own = [0, 0, 0]) {
  const b = boat ?? still;
  const flow = add(toModel([wind[0] - b.vx, wind[1] - b.vy], b.yaw), own, -1);
  const speed = hypot(...flow);
  return { speed, push: flow.map(x => x * AIR * DRAMA.wind * speed) };
}

export function createTether() {
  let d, w, legs, swing, out;
  const rest = o => unit([o[0] * CLEAR, o[1] * CLEAR, -sqrt(1 - CLEAR ** 2)]);
  function reset(side) {
    out = side;
    d = rest(side); w = [0, 0, 0];
    legs = [...d]; swing = [0, 0, 0];
  }
  /** side: vector đơn vị ngang chỉ ra ngoài mạn tại chỗ bám. felt: từ createMotion. */
  function step(dt, side, boat, wind, felt) {
    if (!d || dot(side, out) < 0.5) reset(side);
    out = side;
    const b = boat ?? still;
    let air = 0;
    const n = max(1, Math.ceil(dt * 240)), h = min(dt, 0.1) / n;
    for (let i = 0; i < n && h > 0; i++) {
      const own = w.map(x => x * REACH);
      const gale = airPush(b, wind, own);
      air = gale.speed;
      // Người bay chếch như cánh diều nên một phần lực gió thành lực nâng.
      // Gió thổi vào mạn chỉ ép người sát vỏ xuồng, phần đó không nâng.
      const pressed = min(0, dot(gale.push, side));
      const free = hypot(gale.push[0] - pressed * side[0], gale.push[1] - pressed * side[1]);
      let a = [gale.push[0], gale.push[1], gale.push[2] + 0.35 * DRAMA.lift * free - G];
      a = add(a, felt, -DRAMA.inertia);
      const wet = clamp(-(FREEBOARD + FEET * d[2]) / 0.9, 0, 1);
      if (wet > 0) {
        // Dòng nước chảy ngược hướng xuồng chạy.
        const flow = add([b.u, b.v, 0], own, -1);
        const drag = WATER * wet * min(5, hypot(...flow));
        a = add(a, flow, drag);
        a[2] += 0.9 * G * wet;
      }
      // Con lắc cầu, có cơ bắp hãm lại.
      const along = dot(a, d), spin = dot(w, w);
      const turn = a.map((x, j) => (x - along * d[j]) / REACH - spin * d[j] - 2.2 * w[j]);
      w = add(w, turn, h);
      const rate = hypot(...w);
      if (rate > 8) w = w.map(x => x * 8 / rate);
      d = unit(add(d, w, h));
      // Vỏ xuồng chặn phía trong, tay không giữ nổi người quá đầu.
      const inside = CLEAR - dot(d, side);
      if (inside > 0) {
        d = unit(add(d, side, inside));
        const v = dot(w, side);
        if (v < 0) w = add(w, side, -1.1 * v);
      }
      if (d[2] > 0.35) { d = unit([d[0], d[1], 0.35]); w[2] = min(0, w[2]); }
      w = add(w, d, -dot(w, d));
      // Chân là đoạn thứ hai, đi sau thân và trĩu xuống khi gió yếu.
      const goal = unit([d[0], d[1], d[2] - 0.3 * exp(-air / 9)]);
      swing = swing.map((x, j) => x + h * (110 * (goal[j] - legs[j]) - 9 * x));
      legs = unit(add(legs, swing, h));
    }
    return { dir: d, legs, rest: rest(side), air, velocity: w.map(x => x * REACH) };
  }
  return { reset, step, get ready() { return Boolean(d); } };
}

/** Thân trên ngả theo quán tính quanh hông: trễ, vượt nhẹ rồi tắt dần. */
export function createLean({ stiff = 9, damp = 0.38, gain = 0.045, limit = 0.3 } = {}) {
  let x = [0, 0], v = [0, 0];
  return {
    reset() { x = [0, 0]; v = [0, 0]; },
    step(dt, felt, gale = [0, 0, 0]) {
      const n = max(1, Math.ceil(dt * 120)), h = min(dt, 0.1) / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
        // tanh để cú va mạnh vẫn mềm khi chạm giới hạn.
        const goal = limit * Math.tanh((-felt[j] + 0.25 * gale[j]) * gain / limit);
        v[j] += h * (stiff * stiff * (goal - x[j]) - 2 * damp * stiff * v[j]);
        x[j] += h * v[j];
      }
      return x;
    },
  };
}

/**
 * Rơi tự do rồi chìm và nổi, trong hệ của xuồng. Vị trí là hông, tính bằng m
 * so với gốc xuồng. Dưới nước, người đứng lại còn xuồng trôi tiếp.
 */
export function createDrop(position, velocity, side) {
  let p = [...position], v = [...velocity], splash = null, t = 0;
  const beam = x => 0.55 * (1 - 0.5 * min(1, abs(x) / 2.75) ** 3.6) + 0.24;
  // Someone thrown off a seat starts inside the hull and clears the rim first.
  let outside = p[1] * side >= beam(p[0]) - 0.1;
  return {
    step(dt, boat) {
      const b = boat ?? still;
      const n = max(1, Math.ceil(dt * 240)), h = dt / n;
      for (let i = 0; i < n && h > 0; i++) {
        t += h;
        if (p[2] < -0.25) {
          splash ??= t;
          // Nổi quanh mức đầu và vai nhô khỏi nước.
          v[2] += h * (22 * (-0.55 - p[2]) - 5 * v[2]);
          const k = 1 - exp(-5 * h);
          v[0] += (b.u - v[0]) * k;
          v[1] += (b.v - v[1]) * k;
        } else v[2] -= G * h;
        p = add(p, v, h);
        // Không rơi xuyên vỏ xuồng.
        const reach = beam(p[0]);
        outside ||= p[1] * side >= reach;
        if (outside && abs(p[0]) < 2.9 && p[2] < 0.42 && p[1] * side < reach) {
          p[1] = side * reach;
          v[1] = side * max(0, v[1] * side);
        }
      }
      return { position: p, velocity: v, splash };
    },
  };
}

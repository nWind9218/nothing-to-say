/**
 * Nothing to Say, bản thử chuyển động theo đặc tả 2.4–2.5, 4.2–4.8 và 6.7.
 * Mỗi lần step(dt, sample) lấy tín hiệu ở đầu khoảng dt (giây), rồi trả
 * trạng thái ở cuối khoảng. step(0, sample) nhận thao tác ngay tại mốc đó.
 * Nút left/right là mức giữ, phải gửi lại trong mỗi mẫu nếu vẫn giữ.
 *
 *   paddle    {left, right, angle, support, blockedHit, impact, stranded, startle}
 *   engine    {right, angle, toggle, pull, heat, sputter, inVortex, panic}
 *   passenger {delta, peak, dirty, anger, overdueOnly, acceleration, gust}
 *   dock      'rest' hoặc 'finish', speed và gripSpeed tính bằng m/s
 *
 * angle tính bằng độ, trái dương. inVortex báo trong vùng hút r < 10 m.
 * Độ dìm, ga và chuyển trạng thái ở đây phục vụ xem trước.
 * Bên trò chơi xác nhận điểm tựa support (tia 2,2 m), blockedHit (tốc độ
 * trước giảm của cú va đã đỡ được), heat, sự kiện sputter (mảng mã C1–3),
 * pull (true hợp lệ, false hụt, bỏ trống nếu không giật) và anger.
 * delta là [Δvx, Δvy] ở ghế, x về mũi, y trái. peak là đỉnh S đã phát hiện,
 * acceleration là gia tốc ngang của ghế. Gửi mỗi sự kiện một lần, kể cả
 * toggle, dirty và peak. Gọi reset() khi hồi sinh hoặc đổi lượt.
 * Mỗi vai trả clip, time (giây từ đầu clip) và blend (giây hòa trộn).
 * P2.overlays ghép phần tay/chân khi trùng sự kiện. Khi lái, lớp tay đổi
 * ga dùng cùng đồng hồ với P2.throttle hoặc P2.ease lúc cần về giữa.
 *
 * Clip chỉ đọc kết quả. Không lấy độ dài tệp, khung hình hay tư thế diễn
 * của rig để tính va chạm, điều khiển, thắng thua hoặc sửa trạng thái game.
 */
import { PULL_TARGET, RECOIL } from './starter.mjs';
const EPS = 1e-9;
const clamp = (x, low, high) => Math.max(low, Math.min(x, high));
const reached = (t, deadline) => t + EPS >= deadline;
const held = (seconds, condition, dt) => condition ? seconds + dt : 0;

function track(state, clip) {
  return { state, since: 0, clip, start: 0, blend: 0, cue: null };
}

function enter(a, state, t) {
  a.state = state;
  a.since = t;
}

function play(a, clip, t, blend = 0.08, replay = false) {
  if (clip !== a.clip || replay) {
    a.clip = clip;
    a.start = t;
    a.blend = blend;
  }
}

function cue(a, name, t, duration) {
  a.cue = { name, until: t + duration };
  play(a, name, t, 0.05, true);
}

function activeCue(a, t) {
  if (a.cue && reached(t, a.cue.until)) a.cue = null;
  return a.cue?.name;
}

function read(a, t) {
  return { state: a.state, clip: a.clip, time: t - a.start, blend: a.blend };
}

function newPaddle() {
  return {
    ...track('idle', 'P1.idle'), nextRow: 0, nextPush: 0, raised: 0,
    left: false, repeat: false, pending: null, docked: 0, angle: 0, side: -1,
  };
}

function paddle(a, t, dt, input, stopped, fresh) {
  const { left = false, right = false, support = false, angle = 0 } = input;
  const press = fresh && left && !a.left;
  a.left = left;
  a.docked = held(a.docked, stopped, dt);
  const elapsed = t - a.since;
  if (a.state === 'row' && reached(elapsed, 0.4)) enter(a, 'idle', t);
  if (a.state === 'push' && reached(elapsed, 0.4)) {
    a.nextPush = t + 0.8;
    enter(a, right ? 'brace' : 'idle', t);
    if (!right) cue(a, 'P1.lower', t, 0.15);
  }

  // Va có chống hiệu lực do máy chủ xác nhận. Gãy hủy cả cú đẩy đang chạy.
  const broke = fresh && input.blockedHit >= 2.5 && ['brace', 'push'].includes(a.state);
  if (broke) {
    enter(a, 'broken', t);
    a.repeat = false;
    a.pending = null;
    cue(a, 'P1.break', t, 0.5);
  }
  if (a.state === 'broken' && reached(a.docked, 2)) {
    // Nhận chèo ngay. 1,5 s chỉ là phản hồi hình ảnh, lệnh chèo hoặc
    // chống hợp lệ bên dưới có thể cắt nó. Giữ hồi và đệm của nhịp trước.
    enter(a, 'idle', t);
    cue(a, 'P1.replace', t, 1.5);
  }

  if (a.state !== 'broken' && a.state !== 'push') {
    if (right && a.state !== 'brace') {
      enter(a, 'brace', t);
      a.raised = t + 0.15;
      a.pending = null;
      a.repeat = false;
      cue(a, 'P1.raise', t, 0.15);
    } else if (!right && a.state === 'brace') {
      enter(a, 'idle', t);
      a.pending = null;
      cue(a, 'P1.lower', t, 0.15);
    }
  }

  // Phải được xử lý trước trái. Chỉ đệm một cạnh xuống, không lặp đẩy.
  if (!left) a.repeat = false;
  if (a.state === 'brace') {
    if (Math.abs(angle) > 3) a.side = Math.sign(angle);
    const ready = Math.max(a.raised, a.nextPush);
    if (press && reached(t + 0.15, ready)) a.pending = 'push';
    if (a.pending === 'push' && reached(t, ready)) {
      a.pending = null;
      enter(a, 'push', t);
      a.angle = angle;
      cue(a, support ? 'P1.push' : 'P1.miss', t, 0.4);
    }
  } else if (a.state !== 'push') {
    if (press && !broke) {
      a.repeat = true;
      if (reached(t + 0.15, a.nextRow)) a.pending = 'row';
    }
    // Buffer a tap during the break without charging a phantom stroke.
    const breaking = a.state === 'broken' && !reached(t - a.since, .5);
    if (!breaking && (a.repeat || a.pending === 'row') && reached(t, a.nextRow)) {
      a.pending = null;
      a.nextRow = t + 0.625;
      a.angle = angle;
      // Latch a bank for the entire stroke, even if aim changes mid-sweep.
      a.side = Math.abs(angle) > 3 ? Math.sign(angle) : -a.side;
      if (a.state === 'broken') {
        cue(a, 'P1.paddle', t, 0.6);
      } else {
        enter(a, 'row', t);
        cue(a, Math.abs(angle) > 120 ? 'P1.reverse' : 'P1.row', t, 0.4);
      }
    }
  }
  if (a.state === 'idle' && fresh) {
    if (input.impact) cue(a, 'P1.impact', t, 0.6);
    else if (input.startle) cue(a, 'P1.startle', t, 0.6);
  }
  if (a.state === 'idle' || a.state === 'brace') a.angle = angle;
  const base = a.state === 'idle' && input.stranded ? 'stranded' : a.state;
  play(a, activeCue(a, t) ?? 'P1.' + base, t);
}

function newEngine(level) {
  const coldStart = level === 3;
  return {
    ...track(coldStart ? 'dead' : 'running', coldStart ? 'P2.dead' : 'P2.idle'),
    level, heat: 0, throttle: 0, depth: 0, dip: false, angle: 0,
    steering: 0, gasClip: null, gasStart: 0, changingGas: false,
    causes: new Set(), weakUntil: 0, capUntil: 0, fatalHeat: false,
    pulls: 0, nextPull: 0, pullPower: 0, tuckUntil: 0,
  };
}

// Chỉ chọn dáng theo góc thực sau giới hạn tốc độ. Trong khoảng (3°, 6°)
// giữ quyết định trước đó, kể cả lúc clip ưu tiên cao tạm che cần lái.
function drivePose(a, t, right, limit) {
  const magnitude = Math.abs(a.angle);
  if (magnitude >= 6) a.steering = Math.sign(a.angle);
  else if (magnitude <= 3) a.steering = 0;

  // Ra khỏi vùng xoáy có thể làm ga giảm về trần dù vẫn giữ nút.
  const easing = a.throttle > (right ? limit : 0) + EPS;
  const gas = easing ? 'P2.ease' : right ? 'P2.throttle' : null;
  if (gas !== a.gasClip) {
    a.gasClip = gas;
    a.gasStart = t;
  }
  a.changingGas = easing || (right && a.throttle < limit - EPS);
}

function starter(a, t, dt, input, fresh) {
  a.angle = 0;
  a.throttle = 0;
  if (input.heat == null && a.state !== 'restart') a.heat = Math.max(0, a.heat - 12 * dt);
  if (input.right && a.state === 'dead') enter(a, 'pulling', t);
  // A player may release just after crossing the mark, before the next 60 Hz
  // sample. Honour the captured peak only if they already gripped the cord.
  const released = !input.right && a.state === 'pulling';
  if (released && !(input.pull != null && input.pullPeak > 0)) enter(a, 'dead', t);
  if (fresh && a.state === 'pulling' && input.pull != null && reached(t, a.nextPull)) {
    // Direct simulation inputs can supply a pre-qualified stroke. Network inputs
    // always include the measured peak, independently of the live cord position.
    a.pullPower = clamp(input.pullPeak ?? (input.pull ? 1 : .35), 0, 1);
    if (!input.pull || a.pullPower < PULL_TARGET) {
      cue(a, 'P2.weakPull', t, RECOIL);
    } else if (++a.pulls === 4) {
      // Nổ ngay ở nấc thứ tư, tay vẫn giật đủ 0,3 s qua lớp ghép riêng.
      a.pulls = 0;
      enter(a, 'restart', t);
      cue(a, 'P2.restart', t, RECOIL);
    } else {
      a.nextPull = t + RECOIL;
      cue(a, 'P2.pull', t, RECOIL);
    }
  }
  if (released && a.state === 'pulling') enter(a, 'dead', t);
  if (a.state === 'restart' && reached(t - a.since, RECOIL)) {
    a.pullPower = 0;
    if (a.causes.has('C1')) {
      a.capUntil = t + 20;
      a.weakUntil = 0;
    }
    a.causes.clear();
    a.fatalHeat = false;
    enter(a, a.heat >= 75 ? 'hot' : 'running', t);
    play(a, a.state === 'hot' ? 'P2.hot' : a.dip ? 'P2.drive' : 'P2.idle', t);
    return;
  }
  const active = activeCue(a, t);
  if (!active) a.pullPower = input.right ? clamp(input.pullPower ?? 0, 0, 1) : 0;
  play(a, active ?? (a.state === 'pulling' ? 'P2.ready' : 'P2.dead'), t);
}

function sputter(a, t, right, lifting) {
  // Tập nguyên nhân chỉ lớn lên trong một lần lọc xọc, đồng hồ giữ nguyên.
  if (a.state !== 'sputter') {
    // Hủy cả khi cứu máy ngay bước này, tránh phát lại phản ứng hoảng cũ.
    a.cue = null;
    enter(a, 'sputter', t);
  }
  const heat = a.causes.has('C1');
  const jam = a.causes.has('C2');
  const fatal = a.causes.has('C3') || a.fatalHeat;
  if (reached(t - a.since, 1)) {
    enter(a, 'dead', t);
    a.throttle = a.angle = 0;
    drivePose(a, t, false, 1);
    cue(a, 'P2.stall', t, 0.5);
  } else if (!fatal && (!heat || !right) && (!jam || !right || lifting)) {
    if (heat) {
      a.heat = 85;
      a.weakUntil = t + 20;
    }
    a.causes.clear();
    enter(a, heat ? 'hot' : 'running', t);
  } else {
    play(a, 'P2.sputter', t, 0.04);
  }
}

function engine(a, t, dt, input, tucked, fresh) {
  const { right = false, angle = 0 } = input;
  if (fresh && input.heat != null) a.heat = clamp(input.heat, 0, 100);
  if (tucked) a.tuckUntil = t + 1;
  if (['dead', 'pulling', 'restart'].includes(a.state)) {
    starter(a, t, dt, input, fresh);
    return;
  }
  const toggle = fresh && input.toggle;
  if (toggle) a.dip = !a.dip;
  a.depth = clamp(a.depth + (a.dip ? 4 : -4) * dt, 0, 1);
  a.angle += clamp(clamp(angle, -40, 40) - a.angle, -90 * dt, 90 * dt);
  const limit = !reached(t, a.capUntil) && !input.inVortex ? 0.5 : 1;
  a.throttle = right && a.throttle <= limit
    ? Math.min(limit, a.throttle + 0.5 * dt)
    : Math.max(right ? limit : 0, a.throttle - 0.2 * dt);
  drivePose(a, t, right, limit);

  if (fresh) {
    for (const reason of input.sputter ?? []) {
      if (reason === 'C3' && a.level <= 2) continue;
      if (!['C1', 'C2', 'C3'].includes(reason)) throw new RangeError('Mã máy không hợp lệ');
      if (reason === 'C1' && !a.causes.has('C1')) a.fatalHeat = !reached(t, a.weakUntil);
      a.causes.add(reason);
    }
  }
  if (a.causes.size) {
    sputter(a, t, right, toggle && !a.dip);
    if (a.state === 'sputter' || a.state === 'dead') return;
  }
  if (toggle) cue(a, a.dip ? 'P2.dip' : 'P2.lift', t, 0.25);
  if (a.state === 'running' && a.heat >= 75) enter(a, 'hot', t);
  if (a.state === 'hot' && a.heat < 65) enter(a, 'running', t);
  if (fresh && input.panic) cue(a, 'P2.panic', t, 0.6);
  const action = activeCue(a, t);
  const pose = !reached(t, a.tuckUntil) ? 'P2.tuck' : a.state === 'hot' ? 'P2.hot'
    : a.steering > 0 ? 'P2.steerL' : a.steering < 0 ? 'P2.steerR'
    : a.gasClip ?? (a.dip ? 'P2.drive' : 'P2.idle');
  // Qua giữa mất khoảng 0,1 s khi đảo hết lái. Cho thân người theo sau
  // bàn tay để không dựng thẳng lên giữa hai lần nghiêng. Cần vẫn đi ngay.
  const steering = pose === 'P2.steerL' || pose === 'P2.steerR';
  const straightening = (a.clip === 'P2.steerL' || a.clip === 'P2.steerR') &&
    (pose === a.gasClip || pose === 'P2.drive' || pose === 'P2.idle');
  play(a, action ?? pose, t, action ? 0.05 : straightening ? 0.18 : steering ? 0.15 : 0.08);
  // Giữ cùng pha khi chuyển giữa một lớp và clip toàn thân.
  if (a.clip === 'P2.tuck') a.start = a.tuckUntil - 1;
  if (a.clip === a.gasClip) a.start = a.gasStart;
}

function newGuest() {
  return {
    ...track('sit', 'NPC.sit'), grip: 1, anchor: null, flag: false, climb: 0, caughtRim: false,
    still: 0, fast: 0, slow: 0, nextPeak: 0, anger: 10, mood: 1, terminal: null,
    bend: 0, rate: 0, overdueOnly: false, hasMood: false, stain: false,
  };
}

function anchor(dx, dy, shock) {
  const side = dy < 0 ? 1 : -1;
  const rimY = side * 0.55;
  if (Math.abs(dy) >= 0.6 * shock) return { pose: 1, x: 0, y: rimY };
  if (dx <= 0) return { pose: 4, x: 2.5, y: rimY };
  if (shock >= 2) return { pose: 2, x: -2.75, y: 0 };
  return { pose: 3, x: -2.2, y: side * 0.3 };
}

function cling(a, t, dt, speed, peak, gust) {
  if (peak >= 0.6 && reached(t, a.nextPeak)) {
    a.grip -= (peak - 0.6) / 2;
    a.nextPeak = t + 0.25;
  }
  if (speed > 2) a.grip -= 0.03 * dt;
  else if (speed <= 1) a.grip = Math.min(1, a.grip + 0.1 * dt);
  // Gió chỉ chọn dáng bay. Hao và hồi sức vẫn theo vận tốc bám thật.
  a.fast = held(a.fast, gust || speed > 3, dt);
  a.slow = held(a.slow, !gust && speed <= 2.5, dt);
  if (reached(a.fast, 0.5)) a.flag = true;
  if (reached(a.slow, 0.5)) a.flag = false;
}

function guest(a, t, dt, input, dock, speed, gripSpeed, fresh, reduced) {
  if (a.terminal) return;
  const [dx, dy] = input.delta ?? [0, 0];
  const peak = fresh ? input.peak ?? 0 : 0;
  const shock = Math.max(input.peak ?? 0, Math.hypot(dx, dy));
  const canClimb = dock === 'rest' || dock === 'finish';
  const was = a.state;
  if (fresh && input.anger != null) {
    a.hasMood = true;
    a.anger = clamp(input.anger, 0, 100);
    a.mood = 1 + [25, 50, 70, 90].filter(threshold => a.anger >= threshold).length;
    a.overdueOnly = Boolean(input.overdueOnly);
  }
  if (fresh && input.dirty) {
    a.stain = true;
    if (was === 'sit') cue(a, 'NPC.splash', t, 1);
  }
  if (shock >= 3) {
    a.grip = 0;
  } else if (was === 'sit' || was === 'sway') {
    a.still = held(a.still, shock < 0.6, dt);
    if (shock >= 1.2) {
      a.anchor = anchor(dx, dy, shock);
      a.caughtRim = false;
      a.nextPeak = t + 0.25;
      a.grip = 1;
      enter(a, 'grip', t);
    } else if (was === 'sit' && shock >= 0.6) {
      enter(a, 'sway', t);
    } else if (was === 'sway' && reached(a.still, 1)) {
      enter(a, 'sit', t);
    }
  } else if (was === 'climb') {
    if (!canClimb || shock >= 1.2) {
      enter(a, 'grip', t);
    } else if (speed <= 1) {
      a.climb += dt;
      if (reached(a.climb, 3)) {
        a.grip = 1;
        a.anchor = null;
        a.caughtRim = false;
        a.climb = 0;
        enter(a, 'sit', t);
      }
    }
  } else {
    cling(a, t, dt, gripSpeed, peak, input.gust);
    // Sau khi chụp gờ gỗ, Khoa vẫn ở ngoài cho tới lúc leo hoặc rơi.
    // Neo vật lý giữ nguyên để không làm đổi mô men của xuồng.
    if (a.flag && a.anchor.pose === 3) a.caughtRim = true;
    if (canClimb && speed <= 1 && shock < 1.2) {
      a.flag = false;
      a.fast = a.slow = 0;
      enter(a, 'climb', t);
    }
  }
  if (a.grip <= EPS || a.anger >= 100) {
    a.terminal = a.grip <= EPS ? 'F1' : 'F8';
    a.anchor = null;
    a.caughtRim = false;
    if (a.terminal === 'F1') {
      a.grip = 0;
      enter(a, 'fall', t);
    }
    play(a, a.terminal === 'F1' ? 'NPC.fall' : 'NPC.quit', t, 0.04);
    return;
  }

  // Lớp nghiêng hình ảnh theo gia tốc, ω = 2π × 2 Hz, ζ = 0,25.
  const w = 4 * Math.PI;
  const gain = (a.state === 'sway' ? 1.5 : 1) * (reduced ? 0.4 : 1);
  a.rate += (-(input.acceleration ?? 0) * gain - 0.5 * w * a.rate - w * w * a.bend) * dt;
  a.bend = clamp(a.bend + a.rate * dt, -0.15, 0.15);

  if (a.state === 'grip') {
    play(a, 'NPC.grip' + (a.flag ? 5 : a.anchor.pose), t, 0.3);
  } else if (a.state === 'climb') {
    play(a, 'NPC.climb', t, 0.3);
    a.start = t - a.climb;
  } else if (a.state === 'sway') {
    play(a, 'NPC.sway', t);
  } else {
    const mood = a.mood === 5 && a.overdueOnly ? 4 : a.mood;
    const pose = a.hasMood ? 'NPC.mood' + mood : 'NPC.sit';
    play(a, activeCue(a, t) ?? pose, t, was === 'climb' ? 0.3 : 0.08);
  }
}

export function createTrio({ level = 1, reducedMotion = false } = {}) {
  let t, p, e, g;
  function reset() {
    t = 0;
    p = newPaddle();
    e = newEngine(level);
    g = newGuest();
    return snapshot();
  }
  function snapshot() {
    const overlays = [];
    const tuck = !reached(t, e.tuckUntil);
    if (tuck && e.clip !== 'P2.tuck') {
      overlays.push({ clip: 'P2.tuck', time: t + 1 - e.tuckUntil, mask: 'legs' });
    }
    if (e.state === 'restart') {
      overlays.push({ clip: 'P2.pull', time: t - e.since, mask: 'arms' });
    } else if (e.changingGas && (e.clip === 'P2.steerL' || e.clip === 'P2.steerR')) {
      overlays.push({ clip: e.gasClip, time: t - e.gasStart, mask: 'arms' });
    }
    return {
      P1: { ...read(p, t), angle: p.angle, side: p.side, rowCooldown: Math.max(0, p.nextRow - t),
        pushCooldown: Math.max(0, p.nextPush - t) },
      P2: { ...read(e, t), angle: e.angle, depth: e.depth, throttle: e.throttle,
        heat: e.heat, pulls: e.pulls, pullPower: e.pullPower, causes: [...e.causes], weak: !reached(t, e.weakUntil),
        capped: !reached(t, e.capUntil), tuck, overlays },
      NPC: { ...read(g, t), grip: g.grip, climb: g.climb, mood: g.mood, anger: g.anger,
        stain: g.stain, bend: g.bend, anchor: g.anchor && { ...g.anchor },
        caughtRim: g.caughtRim, terminal: g.terminal },
    };
  }
  function step(dt, { paddle: bow = {}, engine: stern = {}, passenger = {},
    dock, speed = 0, gripSpeed = speed } = {}) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('dt phải hữu hạn và không âm');
    function tick(delta, fresh) {
      t += delta;
      const oldAnchor = g.anchor;
      guest(g, t, delta, passenger, dock, speed, gripSpeed, fresh, reducedMotion);
      paddle(p, t, delta, bow, dock === 'rest' && speed <= 1, fresh);
      engine(e, t, delta, stern, oldAnchor !== g.anchor && g.anchor?.pose === 3, fresh);
    }
    tick(0, true);
    // 120 Hz chia trọn 0,625 s, 0,15 s và các mốc 30/60 Hz của game.
    // Integrate the paddle over the interval it actually occupied. A stroke
    // ending exactly on this tick still contributes its last slice of force.
    const strokes = [];
    for (let remaining = dt; remaining > EPS; remaining -= 1 / 120) {
      const slice = Math.min(remaining, 1 / 120);
      if (['P1.row','P1.paddle','P1.reverse','P1.push'].includes(p.clip)) {
        const previous = strokes.at(-1);
        if (previous && previous.clip === p.clip && previous.angle === p.angle) previous.weight += slice / dt;
        else strokes.push({clip: p.clip, angle: p.angle, weight: slice / dt});
      }
      tick(slice, false);
    }
    const state = snapshot();
    if (dt > EPS) state.P1.strokeWindow = strokes;
    return state;
  }
  reset();
  return { step, snapshot, reset };
}

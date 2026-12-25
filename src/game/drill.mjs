// Đoạn lái thử trong Khám phá 12 km. Mỗi lần thử dùng một mô phỏng riêng,
// không có phòng trực tuyến, không phát sinh lượt hồi sinh hoặc điểm chiến dịch.
import { createRun, DT } from './run.mjs';
import { createBot } from './bot.mjs';
import { TIERS } from './encounters.mjs';

export function drillsFor(river) {
  return [
    ...(river.level.id === 3 ? [{ s: 15, title: 'Giật dây máy', starter: true, end: 27 }] : []),
    ...(river.opening.length ? [
      { s: river.opening[0].s, title: 'Phao khởi động', warmup: true, index: 0, end: river.opening[1].s + 3 },
      { s: 70, title: 'Gỡ đuôi khỏi cát', sand: true, end: 78 },
    ] : []),
    ...river.whirls.map(w => ({ s: w.s, title: 'Xoáy ' + TIERS[w.tier], tier: w.tier, end: w.s + 13 })),
    ...river.markers.filter(m => m.index % 2 === 0).map(m => ({
      s: m.s, title: 'Cặp phao ' + (m.index / 2 + 1), index: m.index, end: river.markers[m.index+1].s + 3,
    })),
  ].sort((a,b) => a.s - b.s);
}

export function createDrill(level, target, role) {
  const s = target.sand || target.starter ? target.s : target.warmup ? 15 : target.s - 35;
  const bounds = { start:s, end:target.end, limit:60, starter:!!target.starter };
  const fromDock = target.warmup || target.starter;
  const section = fromDock ? 0 : level.sections.findIndex(z => z.kind === 'segment' && s >= z.start && s < z.end) - 1;
  if (section < 0 || !['P1','P2'].includes(role)) throw RangeError('Không có đoạn lái thử này');
  // Keep the real cold start at the level 3 dock. Mid-route drills resume with the motor on.
  const run = createRun({ level, start: fromDock ? null : { section } });
  const turn = target.sand ? Math.PI / 4 : 0;
  const n = target.sand ? -(run.river.half(s) - level.shallowEdge + .6 - 2.6 * Math.sin(turn)) : 0;
  const p = run.river.place(s,n);
  Object.assign(run.hull.state,{ x:p.x, y:p.y, yaw:p.a + turn, river:p.a, s, n });
  // Đón xoáy khi đã có trớn dọc luồng, như khi đang chạy giữa chặng.
  // Mũi hơi ngược dòng ngang để người lái còn thời gian bẻ lái.
  if (target.tier) {
    const speed = 3.5, current = run.river.current(p.x,p.y,s);
    const vx = speed * Math.cos(p.a), vy = speed * Math.sin(p.a);
    const yaw = Math.atan2(vy-current[1],vx-current[0]);
    const water = Math.hypot(vx-current[0],vy-current[1]);
    Object.assign(run.hull.state, { yaw, vx, vy, speed, current, u:water, v:0, water, gripSpeed:Math.min(speed,water) });
  }
  run.hull.settle();
  // Nhúng chân vịt trước khi giao quyền để cả hai ghế có thể tập gỡ ngay.
  if (target.sand) for (let i = 0; i < 18; i++) run.step({ P2: { left: i === 0 } });
  const initialTick = run.state.tick;
  bounds.initialTick = initialTick;
  const bot = createBot(run);
  const rows = [];
  let outcome = null, closest = Infinity, boosted = false;
  function step(input) {
    if (outcome) return run.state;
    const human = { ...input, angle: role === 'P1' ? input.angle ?? 0 : 0 };
    const both = bot.act({ [role]:human });
    both[role] = human;
    const q = run.step(both);
    const whirl = run.river.whirls.find(w => w.s === target.s);
    if (whirl) closest = Math.min(closest,Math.hypot(q.x-whirl.x,q.y-whirl.y));
    for (const event of run.events) {
      if (event.type === 'rhythmRow' || event.type === 'warmupRow') rows.push(event);
      if (event.type === 'vortexPhase' && event.phase === 'boost') boosted = true;
    }
    const seconds = (q.tick - initialTick) * DT;
    const arrived = target.starter ? q.trio.P2.state === 'running'
      : target.sand ? !q.sand.points && !run.hull.state.propStuck : q.s >= target.end;
    if (q.result || arrived || seconds >= bounds.limit) {
      const success = target.starter || target.sand || target.tier || rows.length === 2 && rows.every(r => r.onLine && r.onPace);
      outcome = { result: q.result ?? (!arrived ? 'timeout' : success ? 'passed' : 'miss'),
        closest, boosted, rows, seconds };
    }
    return q;
  }
  return { step, run, role, target, bounds, get outcome() { return outcome; } };
}

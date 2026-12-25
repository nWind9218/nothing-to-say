import { createRun } from '../../src/game/run.mjs';

// Xuất phát từ tim sông, cùng đà và hướng ngắm để so hai cách xử lý.
// Dùng cho phép đo 11 m lẫn bản phát lại có thể thay đổi cự ly.
export function startWhirlTrial(level, whirl, section, distance = 11, speed = 3.5) {
  const run = createRun({ level, start: { section } });
  const s = whirl.s - distance;
  const { x, y, a } = run.river.place(s, 0);
  const yaw = Math.atan2(whirl.y - y, whirl.x - x);
  const vx = speed * Math.cos(yaw), vy = speed * Math.sin(yaw);
  const current = run.river.current(x, y, s);
  const dx = vx - current[0], dy = vy - current[1], water = Math.hypot(dx, dy);
  Object.assign(run.hull.state, { x, y, s, n: 0, river: a, yaw, vx, vy, speed, current, water,
    u: dx * Math.cos(yaw) + dy * Math.sin(yaw), v: dy * Math.cos(yaw) - dx * Math.sin(yaw),
    gripSpeed: Math.min(speed, water) });
  run.hull.settle();
  return run;
}

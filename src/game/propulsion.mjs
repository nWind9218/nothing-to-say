import { drive } from '../characters/physics.mjs';

// Lái bằng dòng nước qua chân vịt. Không dùng áp lực do ga tạo ra
// để bẻ lái. Dùng chung với cả hai bộ dự báo của Bạn Máy.
export function helmForce(u, depth, degrees) {
  const load = depth * Math.min(1100, 130 * Math.max(0, u) ** 2);
  const sine = Math.sin(degrees * Math.PI / 360);
  return load * sine;
}

export function propulsion(engine, u, helm) {
  const motor = drive({ ...engine, angle: 0 }, u);
  const lateral = helmForce(u, engine.depth, helm);
  return { ...motor, fx: motor.thrust - lateral * Math.sin(helm * Math.PI / 360),
    fy: -lateral, moment: 2.4 * lateral };
}

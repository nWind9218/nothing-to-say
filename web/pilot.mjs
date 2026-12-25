/**
 * Tay lái giả để thử hai ghế trong trình duyệt, chỉ nạp khi có `?test`.
 * Nó chỉ di con trỏ và bấm nút như người chơi, đi qua đúng đường nhắm của game.
 */
export function pilot(game, { top = 3, lane = () => 0 } = {}) {
  let n = 0;
  const { min, max } = Math;
  const beat = setInterval(() => {
    if (game.info?.phase !== 'run' || !game.view || !game.world) return;
    const v = game.view, r = game.world.river, q = game.hand.state, P2 = v.trio.P2, side = lane(v.s);
    const p = r.place(min(v.s + 11, r.level.length - 4), side), at = game.world.spot(p.x, p.y);
    game.hand.point(max(5, min(innerWidth - 5, at.x)), max(5, min(innerHeight - 5, at.y))); n++;
    const stop = r.zones.some(z => z.kind !== 'start' && v.s >= z.start && v.s < z.end && !(z.kind === 'rest' && game.rested?.has(z.start)));
    if (v.moored >= 2) (game.rested ??= new Set()).add(r.zones.find(z => v.s >= z.start && v.s <= z.end)?.start);
    if (game.me === 'P1') { if (n % 45 === 0 && !(stop && v.speed < .5)) { if (stop) q.y = innerHeight - 5; q.presses++; } return; }
    if (['dead', 'pulling'].includes(P2.state)) {
      q.right = true; q.pullPower = max(0, (n % 25 - 18) / 7);
      if (n % 25 === 0) { q.pulls++; q.pullPeak = .95; }
      return;
    }
    if ((P2.depth < .5) !== stop && n % 30 === 0) q.presses++;
    q.right = !stop && v.speed < top && v.heat < 62 && P2.state !== 'sputter';
  }, 16);
  return () => clearInterval(beat);
}

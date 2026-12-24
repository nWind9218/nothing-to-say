/** Dựng nhanh các cảnh khó gặp để nhìn tận mắt. Chỉ dùng trong chế độ tập, khi có `?test`. */
export async function scene(game, { level = 1, role = 'P1', at, push = 0, act = {} }) {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  if (!game.link) { document.querySelector(`[data-solo=${role}]`).click(); await wait(700); }
  game.link.send({ t: 'pause' }); game.link.send({ t: 'vote', kind: 'lobby' }); await wait(200);
  game.link.send({ t: 'level', id: level }); await wait(100); game.link.send({ t: 'ready' }); await wait(3300);
  const { run } = game.link.room, { river } = run, real = run.step, spot = at(river, river.level), st = run.hull.state;
  const p = river.place(spot.s, spot.n ?? 0), to = spot.to, yaw = to ? Math.atan2(to.y - p.y, to.x - p.x) : p.a + (spot.turn ?? 0);
  Object.assign(st, { x: p.x, y: p.y, yaw, vx: 0, vy: 0, omega: 0, s: spot.s, n: spot.n ?? 0 });
  let n = 0;
  run.step = cmd => {
    n++;
    if (push && Math.hypot(st.vx, st.vy) < push) { st.vx += .035 * Math.cos(yaw); st.vy += .035 * Math.sin(yaw); st.yaw = yaw; st.omega = 0; }
    return real({ P1: { ...cmd.P1, left: false, right: false, ...act.P1?.(n, run) }, P2: { ...cmd.P2, left: false, right: false, ...act.P2?.(n, run) } });
  };
  return spot;
}

/** Cho máy lái cả hai ghế và tua nhanh, để xem trọn một màn trong trang. Trả về nhật ký chuyến. */
export async function voyage(game, { level = 1, role = 'P1', times = 6 } = {}) {
  const { createBot } = await import('/src/game/bot.mjs'), wait = ms => new Promise(r => setTimeout(r, ms));
  if (!game.link) { document.querySelector(`[data-solo=${role}]`).click(); await wait(700); }
  const { link } = game, { room } = link, log = { level, fails: [], done: false };
  if (room.phase === 'run') link.send({ t: 'pause' });
  if (room.phase !== 'lobby') { link.send({ t: 'vote', kind: 'lobby' }); await wait(200); }
  link.send({ t: 'level', id: level }); await wait(100); link.send({ t: 'ready' });
  let run = null, was = '';
  const beat = setInterval(() => {
    if (room.run && room.run !== run) { run = room.run; const drive = createBot(run), real = run.step; run.step = () => real(drive.act()); }
    if (room.phase !== was) { was = room.phase; if (was === 'fail') log.fails.push([game.info.fail?.code, Math.round(run.state.s)]); if (was === 'result') { log.done = true; log.result = game.info.result; clearInterval(beat); } }
    if (room.phase === 'run') for (let i = 0; i < times && room.phase === 'run'; i++) room.advance(1 / 60);
  }, 16);
  log.stop = () => clearInterval(beat);
  return log;
}

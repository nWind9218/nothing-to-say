// Đo cùng 40 giây sau lúc giao quyền. Không dịch chuyển xuồng hay đặt lại ga.
import { createRun, DT } from '../../src/game/run.mjs';
import { createBot } from '../../src/game/bot.mjs';
import { createSignals } from '../../src/game/signals.mjs';

const round = x => Math.round(x * 100) / 100;
const modes = ['both', 'hold', 'stern', 'bow', 'idle'];

function trial(level, mode) {
  const run = createRun({ level });
  const pilot = createBot(run);
  const cue = createSignals(level, 'P1');
  const rows = [];
  let notice = null, farthest = run.state.s;
  for (let tick = 0; tick < 40 / DT && !run.state.result; tick++) {
    const fixed = { left: !tick, right: true };
    const input = mode === 'both' ? pilot.act() :
      mode === 'hold' ? { P1: pilot.act({ P2: fixed }).P1, P2: fixed } :
      mode === 'stern' ? { P2: { left: !tick, right: run.state.speed < (run.state.s < 42 ? 2.2 : 3.5), angle: tick % 120 < 60 ? -40 : 40 } } :
      mode === 'bow' ? { P1: { left: true, angle: tick % 120 < 60 ? -40 : 40 } } : {};
    const q = run.step(input);
    farthest = Math.max(farthest, q.s);
    if (notice === null && cue(q)?.title === 'Phao khởi động') notice = round(q.tick * DT);
    for (const e of run.events) if (e.type === 'warmupRow') {
      rows.push({ seconds: round(q.tick * DT), onLine: e.onLine, onPace: e.onPace, slowed: e.slowed });
    }
    if (rows.length === 2) break;
  }
  return { notice, rows, farthest: round(farthest), result: run.state.result ?? (rows.length === 2 ? 'crossed' : 'limit') };
}

export function measureOpening() {
  return [100001, 777123, 20261223].map(seed => {
    const level = createRun({ level: 1, seed }).level;
    return { seed, ...Object.fromEntries(modes.map(mode => [mode, trial(level, mode)])) };
  });
}

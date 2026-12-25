// node scripts/game/probe-roles.mjs [--json]
// Cùng thao tác ở mỗi bản. Đo tại phòng, không đặt lại vị trí, lực hay trạng thái.
// Đây là người lái giả lập có tọa độ chính xác, không phải tỉ lệ thắng của người thật.
import assert from 'node:assert/strict';
import { createRoom, TIMES } from '../../src/server/room.mjs';
import { NEUTRAL, packInput, openState, TICK, ROLES } from '../../src/net/protocol.mjs';

const round = x => Number(x.toFixed(2));
const bound = (x, limit) => Math.max(-limit, Math.min(limit, x));
const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
const row = angle => ({ left: true, angle });
const gas = (b, angle = 0) => ({ left: b.tick === 0, right: b.speed < 2.4, angle });

// Luôn nhắm tim luồng cách 8 m, trừ đà xoay trong 1,5 s. Không đọc danh sách
// vật cản hoặc lời giải của Bạn Máy. 'transfer' chuyển nguyên lệnh góc từ
// P2 sang con trỏ P1, không chèo. 'both' dùng nhịp chèo thay cho cần lái.
function follow(b, river, role) {
  const goal = river.place(b.s + 8, 0);
  const turn = wrap(Math.atan2(goal.y - b.y, goal.x - b.x) - b.yaw) - 1.5 * b.omega;
  const angle = bound(120 * turn, 40);
  if (role === 'transfer') return { P1: { angle }, P2: gas(b) };
  return {
    P1: role === 'P2' ? null : row(bound(100 * turn, 45)),
    P2: role === 'P1' ? null : gas(b, role === 'P2' ? angle : 0),
  };
}

function play(name, seconds, input, { level = 0, seed = 100001, bot = null, toRest = false } = {}) {
  const humans = ROLES.filter(role => role !== bot), latest = {};
  const room = createRoom({
    bot,
    random: () => (seed - 100000 + .5) / (99999998 - 100000 + 1),
    send(role, m) { if (m[0] === 's') latest[role] = m; },
  });
  for (const role of humans) room.join(role);
  room.receive(humans[0], { t: 'level', id: level });
  for (const role of humans) room.receive(role, { t: 'ready' });
  room.advance(TIMES.count);
  assert.equal(room.phase, 'run');
  const { run } = room, origin = run.state;
  assert.equal(run.seed, level ? seed : 0);
  const hands = { P1: NEUTRAL, P2: NEUTRAL };
  let maxS = origin.s, b = origin, hits = 0;
  while (room.phase === 'run' && b.tick < seconds / TICK && !(toRest && b.section > 0)) {
    const command = input(b, run.river);
    for (const role of humans) {
      const q = { ...NEUTRAL, ...command[role] };
      q.presses = hands[role].presses + Number(q.left && !hands[role].left);
      room.receive(role, packInput(room.epoch, b.tick, q));
      hands[role] = q;
    }
    room.advance(TICK);
    b = run.state;
    maxS = Math.max(maxS, b.s);
    hits += run.events.filter(e => e.type === 'hit').length;
  }
  // Nếu bước cuối lẻ, gói trạng thái được phép chậm một bước.
  for (const role of humans) {
    const wire = openState(JSON.parse(JSON.stringify(latest[role])), run.river);
    assert.ok(wire.tick === b.tick || wire.tick === b.tick - 1);
    if (wire.tick === b.tick) assert.ok(Math.abs(wire.s - b.s) <= .005001);
  }
  if (!bot) assert.deepEqual(latest.P1, latest.P2);
  return {
    name, level, seed: run.seed, bot, seconds: round(b.tick * TICK),
    start: round(origin.s), end: round(b.s), advance: round(b.s - origin.s), maxS: round(maxS),
    n: round(b.n), yawDeg: round(wrap(b.yaw - origin.yaw) * 180 / Math.PI),
    speed: round(b.speed), section: b.section, hits, result: b.result ?? (toRest && b.section ? 'checkpoint' : 'limit'),
  };
}

const pulse = b => b.tick >= 4 / TICK && b.tick < 6 / TICK;
const cases = [
  play('idle', 60, () => ({})),
  play('row', 60, () => ({ P1: row(0) })),
  play('rowReverse', 10, () => ({ P1: row(175) })),
  play('rowWithPropDown', 30, b => ({ P1: row(0), P2: { left: b.tick === 0 } })),
  play('sweepAlternating', 30, b => ({ P1: row(Math.floor(b.tick / 38) % 2 ? -45 : 45) })),
  play('gas', 10, b => ({ P2: gas(b) })),
  play('gasAndP2Turn', 10, b => ({ P2: gas(b, pulse(b) ? 40 : 0) })),
  play('gasAndP1Aim', 10, b => ({ P1: { angle: pulse(b) ? 40 : 0 }, P2: gas(b) })),
  play('gasAndP1Turn', 10, b => ({ P1: pulse(b) ? row(45) : null, P2: gas(b) })),
  play('rowColdEngine', 10, () => ({ P1: row(0) }), { level: 3 }),
  play('gasStraight', 120, b => ({ P2: gas(b) }), { level: 1 }),
  play('idleWithBotP2', 120, () => ({}), { level: 1, bot: 'P2' }),
  play('gasWithBotP1', 120, b => ({ P2: gas(b) }), { level: 1, bot: 'P1' }),
];
for (const seed of [100001, 777123]) {
  for (const role of ['P1', 'P2', 'transfer', 'both']) {
    cases.push(play('follow-' + role, 340, (b, river) => follow(b, river, role), { level: 1, seed, toRest: true }));
  }
}
if (process.argv.includes('--json')) console.log(JSON.stringify(cases, null, 2));
else console.table(cases);

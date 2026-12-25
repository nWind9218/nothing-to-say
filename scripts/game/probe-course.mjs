// node scripts/game/probe-course.mjs [100001 777123 20261223] > course.json
// Đo mô phỏng thật, một lượt từ bến mỗi chiến thuật, không hồi sinh.
// Chỉ phép thử lõi xoáy đặt lại vị trí, vận tốc và bộ nhớ va chạm.
import { createRun, DT } from '../../src/game/run.mjs';
import { startWhirlTrial } from './whirl-trial.mjs';
import { createBot } from '../../src/game/bot.mjs';

const seeds = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [100001, 777123, 20261223];
if (seeds.some(n => !Number.isInteger(n) || n < 1 || n > 99_999_998)) throw new RangeError('Seed ngoài 1–99.999.998');
const rounded = value => Math.round(value * 100) / 100;
const scenarios = ['straight', 'center', 'bot'];

// Hai tay lái đối chứng đều biết hạ chân vịt, giật máy và cập bến.
// Không đọc vật cản, cú va, vùng xoáy hay sự kiện để thay đổi thao tác.
function basic(run, center) {
  let pulls = 0;
  const finish = run.level.sections.at(-1).start;
  return q => {
    const goal = run.river.place(q.s + 9, 0);
    const offset = Math.atan2(goal.y - q.y, goal.x - q.x) - q.yaw;
    const error = Math.atan2(Math.sin(offset), Math.cos(offset));
    const angle = center ? Math.max(-40, Math.min(40, 110 * (error - 1.2 * q.omega))) : 0;
    const dead = ['dead', 'pulling', 'restart'].includes(q.trio.P2.state);
    if (dead && q.tick % 17 === 0) pulls++;
    const docking = q.s >= finish - 8;
    const P1 = { left: !docking && (!center || Math.abs(angle) > 4), angle };
    const P2 = { left: !dead && q.tick % 30 === 0 && q.trio.P2.depth < .5,
      right: dead || (!docking && q.speed < 3.5), angle, pulls };
    return { P1, P2 };
  };
}

function voyage(level, policy) {
  const run = createRun({ level });
  const bot = policy === 'bot' && createBot(run, { gate: 'bypass' });
  const input = bot ? () => bot.act() : basic(run, policy === 'center');
  let q = run.state, farthest = q.s, firstIncident = null, peakTrap = 0;
  const events = {};
  while (!q.result && q.tick * DT < 1500) {
    q = run.step(input(q));
    farthest = Math.max(farthest, q.s);
    peakTrap = Math.max(peakTrap, q.vortex.trap);
    for (const { type, phase } of run.events) {
      if (['hit', 'sandWarn', 'dirty', 'duckDead', 'stall', 'fail'].includes(type)) {
        firstIncident ??= { type, s: rounded(q.s) };
      }
      if (/^(vortex|rhythm|gate|station)/.test(type) || ['hit', 'sandWarn', 'dirty', 'duckDead', 'stall'].includes(type)) {
        const key = type === 'vortexPhase' ? type + '.' + phase : type;
        events[key] = (events[key] ?? 0) + 1;
      }
    }
  }
  return {
    result: q.result ?? 'timeout', seconds: rounded(q.tick * DT), farthest: rounded(farthest),
    section: q.section, stars: q.stars, firstIncident, peakTrap: rounded(peakTrap),
    ...(level.id === 1 && { rhythmHits: q.rhythm?.hits ?? null }), events,
  };
}

// Cùng đà cho mọi xoáy. Dòng chảy quyết định quỹ đạo thật sau khi thả tay.
function coast(level, whirl, section) {
  const run = startWhirlTrial(level, whirl, section);
  let q = run.state, peakSpeed = q.speed, closest = Infinity, peakTrap = 0;
  while (!q.result && q.tick * DT < 15 && q.s < whirl.s + 10) {
    q = run.step();
    closest = Math.min(closest, Math.hypot(q.x - whirl.x, q.y - whirl.y));
    peakSpeed = Math.max(peakSpeed, q.speed);
    peakTrap = Math.max(peakTrap, q.vortex.trap);
  }
  return { result: q.result ?? (q.s >= whirl.s + 10 ? 'passed' : 'timeout'),
    seconds: rounded(q.tick * DT), closest: rounded(closest), peakSpeed: rounded(peakSpeed), peakTrap: rounded(peakTrap) };
}

function course(level) {
  const { river } = createRun({ level });
  const sections = [];
  for (const [index, segment] of level.sections.entries()) {
    if (segment.kind !== 'segment') continue;
    const here = s => segment.start <= s && s < segment.end;
    const encounters = level.encounters.filter(e => here(e.start));
    sections.push({
      section: index - 1, start: segment.start, end: segment.end, encounters: encounters.length,
      domino: encounters.filter(e => e.domino).length, gates: river.gates.filter(g => here(g.s)).length,
      whirls: river.whirls.filter(w => here(w.s)).map(w => ({
        s: w.s, tier: w.tier ?? null, speed: w.speed, inflow: w.inflow,
        limit: w.limit === undefined ? 8 : w.limit, grace: w.grace === undefined ? 0 : w.grace,
        coast: coast(level, w, index - 1),
      })),
    });
  }
  return { seed: level.seed, level: level.id, tightBends: level.bends.filter(b => b.radius <= 28).length,
    sections, ...Object.fromEntries(scenarios.map(policy => [policy, voyage(level, policy)])) };
}

function outcomes(rows) {
  const totals = {};
  for (const { result } of rows) totals[result] = (totals[result] ?? 0) + 1;
  return totals;
}

const runs = seeds.flatMap(seed => globalThis.MAP_DATA.buildCampaign(seed).levels.map(course));
const whirls = runs.flatMap(r => r.sections.flatMap(z => z.whirls));
const summary = { coast: outcomes(whirls.map(w => w.coast)) };
for (const policy of scenarios) {
  const rows = runs.map(r => r[policy]);
  summary[policy] = { results: outcomes(rows), reachedFirstRest: rows.filter(q => q.section > 0).length,
    reachedFirstRestM1: runs.filter(r => r.level === 1 && r[policy].section > 0).length };
}
console.log(JSON.stringify({ seeds, protocol: {
  voyage: 'Từ bến, giới hạn 1.500 s, không hồi sinh. section là chỉ số trong level.sections. Mỗi chặng ghi section của bến hoặc trạm ngay trước đó.',
  straight: 'Giữ chèo thẳng và ga tới 3,5 m/s, không đổi hướng.',
  center: 'Hai vai bám tim sông 9 m phía trước, ga tới 3,5 m/s, bỏ qua chướng ngại vật.',
  bot: 'Bạn Máy điều khiển hai vai, đi đường vòng ở các cửa gắt.',
  coast: 'Đặt xuồng trên tim sông trước xoáy 11 m, vận tốc 3,5 m/s hướng vào tâm, thả tay tới sau mốc xoáy 10 m hoặc hết 15 s. Timeout chỉ ghi nhận hết thời gian quan sát.',
  scope: 'Đây là kịch bản mô phỏng. Số lượt thắng không đại diện cho người chơi thật.',
}, summary, runs }, null, 2));

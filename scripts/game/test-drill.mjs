// node --test scripts/game/test-drill.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun } from '../../src/game/run.mjs';
import { createDrill, drillsFor } from '../../src/game/drill.mjs';
import { createBot } from '../../src/game/bot.mjs';

const campaign = Array.from({length:6}, (_,i) => createRun({ level:i+1,seed:20261223 }));
const cases = campaign.flatMap(run => drillsFor(run.river).map(t => [run.level,t]));
test('Khám phá có 18 xoáy, 3 cặp phao, 1 bãi cát và 1 bài giật máy, tách khỏi lượt chơi', () => {
  assert.equal(cases.length,23);
  assert.equal(cases.filter(([,t]) => t.starter).length,1);
  assert.equal(cases.filter(([,t]) => t.tier).length,18);
  const [level,t] = cases[0];
  const a = createDrill(level,t,'P1'), b = createDrill(level,t,'P2');
  for (let i=0;i<120;i++) a.step({angle:20});
  assert.equal(b.run.state.tick,0);
  assert.equal(b.run.state.s,15);
  assert.equal(b.run.state.rhythm.passed,0);
  assert.equal(campaign[0].state.s,15);
});

for (const [level,t] of cases) {
  for (const role of ['P1','P2']) {
    test('M' + level.id + ' · ' + t.title + ' ' + t.s + ' m · ' + role + ' chơi với Bạn Máy', () => {
      const d = createDrill(level,t,role);
      // P1 thử bằng lệnh góc và chèo của bộ dự báo. P2 chỉ nhấn theo tốc độ
      // so với bờ và qua vạch. Cả hai chỉ điều khiển đúng ghế đang kiểm.
      const helm = role === 'P1' && createBot(d.run);
      let q = d.run.state;
      if (t.sand) {
        assert.ok(q.sand.tail && d.run.hull.state.propStuck);
        assert.equal(q.trio.P2.depth, 1);
      } else assert.equal(q.speed,t.tier ? 3.5 : 0);
      while (!d.outcome && q.tick < 3601) {
        const target = t.tier ? 3.25 : q.s < t.s ? 2.2 : 3.35;
        const hand = t.starter ? { right:role === 'P2', pulls: Math.floor(q.tick/25), pullPeak:.9 } :
          t.sand ? { left: role === 'P1' || q.tick === d.bounds.initialTick, angle: 40 } :
          helm ? helm.act().P1 : { left:q.tick === 0, right:q.speed < target, angle:-40 };
        q = d.step(hand);
        assert.equal(q.trio.P2.angle,0);
      }
      assert.equal(d.outcome?.result,'passed');
      assert.equal(q.result,null);
      assert.equal(q.stars,0);
      assert.equal(d.step({}).tick,q.tick);
      if (t.tier === 1) assert.equal(d.outcome.boosted,true);
      if (t.starter) {
        assert.equal(q.trio.P2.state, 'running');
        assert.ok(q.tick >= 72 && q.tick <= 125);
      } else if (t.sand) {
        assert.ok(d.outcome.seconds < 5 && !q.sand.points && !d.run.hull.state.propStuck);
      } else if (!t.tier) {
        assert.equal(q.rhythm.hits,t.warmup ? 0 : 2);
        assert.deepEqual(d.outcome.rows.map(r => r.index),[t.index,t.index+1]);
      }
    });
  }
}

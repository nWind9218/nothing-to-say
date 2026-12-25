// node --test scripts/game/test-vortex-water.mjs · Chrome/Edge hoặc đặt CHROME_PATH
import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { VORTEX } from '../../src/game/encounters.mjs';
import { start } from '../../src/server/index.mjs';
import { openBrowser } from '../environment/browser.mjs';

// Đo trực tiếp lưới và thông số shader trong cảnh đang chạy, kể cả hai bên bờ khi đổi màn.
function inspect(index) {
  const { river, trip, scene } = game.world;
  const w = river.whirls[index];
  const meshes = trip.root(w.id)?.getChildMeshes(false) ?? [];
  const water = meshes.filter(m => m.name === 'vortex-water');
  const m = water[0];
  if (!m?.isEnabled() || !m.isReady() || !m.material.getEffect()) return null;
  const { vectors4, floats } = m.material.serialize();
  const pos = m.getVerticesData('position');
  let extent = 0;
  for (let i = 0; i < pos.length; i += 3) extent = Math.max(extent, Math.hypot(pos[i], pos[i + 2]));
  return {
    count: water.length, error: m.material.getEffect().getCompilationError(),
    offset: Math.hypot(m.absolutePosition.x - w.x, m.absolutePosition.z + w.y),
    flow: vectors4.flow, radii: vectors4.radii, time: floats.time,
    expected: [-w.spin, w.speed, w.inflow, w.tier], extent,
    ground: pos[1], hole: trip.kit.holes.find(h => h.s === w.s)?.r ?? 0,
    belowAim: m.alphaIndex < scene.getMeshByName('hướng P1').alphaIndex,
  };
}

test('18 xoáy cùng tâm, chiều, tốc độ và bán kính với mô phỏng, không che hướng chèo', async t => {
  globalThis.WebSocket ??= WebSocket;
  const server = await start({ port: 0, quiet: true });
  t.after(() => server.close());
  const { send, evaluate, close } = await openBrowser([960, 540]);
  t.after(close);
  const waitFor = async expression => {
    const end = Date.now() + 45000;
    while (Date.now() < end) {
      const result = await evaluate(expression);
      if (result) return result;
      await sleep(80);
    }
    assert.fail('Chờ quá lâu để dựng xoáy ở ' + await evaluate('location.search'));
  };
  await send('Page.navigate', { url: server.at + '?test=vortex&map=1&s=356' });
  await waitFor('!!window.game?.world?.river && !!document.getElementById("tryHere")?.offsetWidth');
  const tiers = new Set(), turns = new Set();
  let seen = 0;
  for (let map = 1; map <= 6; map++) {
    if (map !== 1) await evaluate(`document.querySelectorAll('#tour nav button')[${map - 1}].click()`);
    const spots = await evaluate('game.world.river.whirls.map(w => w.s)');
    for (const [i, s] of spots.entries()) {
      await evaluate(`(() => {
        const slider = document.getElementById('distance');
        slider.value = ${s - 5};
        slider.dispatchEvent(new Event('input'));
      })()`);
      const probe = `(${inspect})(${i})`;
      const v = await waitFor(probe);
      assert.equal(v.count, 1);
      assert.equal(v.error, '');
      assert.ok(v.offset < .001 && Math.abs(v.extent - VORTEX.pull) < .001);
      assert.deepEqual(v.flow, v.expected);
      assert.deepEqual(v.radii, [VORTEX.pull, VORTEX.trap, VORTEX.core, VORTEX.peak]);
      const tier = v.expected[3];
      if (tier === 1) assert.ok(v.hole === 0 && v.ground > 0);
      else assert.ok(v.hole > 0 && v.hole <= VORTEX.trap && v.ground < 0);
      assert.ok(v.belowAim);
      await waitFor(`${probe}?.time > ${v.time}`);
      turns.add(v.flow[0]);
      tiers.add(tier);
      seen++;
    }
  }
  assert.deepEqual([...tiers], [1, 2, 3, 4]);
  assert.deepEqual(turns, new Set([-1, 1]));
  assert.equal(seen, 18);
});

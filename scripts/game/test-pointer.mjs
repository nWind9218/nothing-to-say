// node --test scripts/game/test-pointer.mjs · Chrome/Edge hoặc đặt CHROME_PATH
import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { start } from '../../src/server/index.mjs';
import { openBrowser } from '../environment/browser.mjs';

test('Hai ghế dùng chung một con trỏ, bấm chuột không làm lệch tâm', async t => {
  globalThis.WebSocket ??= WebSocket; // Node 18
  const server = await start({ port: 0, quiet: true });
  t.after(() => server.close());
  const browser = await openBrowser([1280, 640]);
  t.after(() => browser.close());
  const { send, evaluate } = browser;
  async function waitFor(expression, timeout = 5000) {
    const until = Date.now() + timeout;
    while (Date.now() < until) {
      if (await evaluate(expression)) return;
      await sleep(60);
    }
    assert.fail('Chờ quá lâu: ' + expression);
  }
  await send('Page.navigate', { url: server.at + 'web/two.html' });
  await waitFor('!!window.two', 60000);
  // Dùng chuột tự do để đi qua cả hai khung. Hạ độ phân giải WebGL khi chạy
  // cùng lúc hai cảnh, vẫn giữ nguyên tọa độ CSS và kích thước màn hình.
  await evaluate(`for (const w of [two.A, two.B]) {
    w.document.getElementById('view').requestPointerLock = undefined;
    w.game.world.engine.setHardwareScalingLevel(2);
  }`);
  await evaluate('two.ready(0)');
  await waitFor('[two.A,two.B].every(w => w.game.info.phase === "run" && w.game.view)', 30000);

  const mouse = (type, x, y, button = 'none', buttons = 0) =>
    send('Input.dispatchMouseEvent', { type, x, y, button, buttons, clickCount: button === 'none' ? 0 : 1 });
  async function press(seat, x, y, button) {
    const left = button === 'left', key = left ? 'down' : 'hold';
    const pageX = x + await evaluate(`two.${seat}.frameElement.getBoundingClientRect().x`);
    await mouse('mouseMoved', pageX, y);
    await mouse('mousePressed', pageX, y, button, left ? 1 : 2);
    await waitFor(`two.${seat}.document.getElementById('cursor').classList.contains('${key}')`);
    const result = await evaluate(`[two.A, two.B].map(w => {
      const d = w.document, r = d.getElementById('cursor').getBoundingClientRect();
      const scene = w.game.world.scene;
      return {
        x: r.left + r.width / 2, y: r.top + r.height / 2, visible: r.width > 0,
        phase: w.game.info.phase, pause: w.game.info.pause?.reason, hidden: d.getElementById('cursor').hidden,
        hover: w.frameElement.matches(':hover'), native: w.getComputedStyle(d.getElementById('view')).cursor,
        rings: scene.meshes.filter(m => m.isVisible && m.name.startsWith('nhắm ')).length,
        way: scene.getMeshByName('hướng P1')?.isVisible,
        brace: scene.getMeshByName('tầm với')?.isVisible
      };
    })`);
    assert.deepEqual(result.map(r => r.visible), [seat === 'A', seat === 'B'], JSON.stringify(result));
    assert.ok(result.every(r => r.native === 'none' && r.rings === 0 && r.way));
    const current = result.find(r => r.visible);
    assert.ok(Math.hypot(current.x - x, current.y - y) < .1, JSON.stringify(result));
    assert.equal(current.brace, seat === 'A' && !left);
    await mouse('mouseReleased', pageX, y, button);
    await waitFor(`!two.${seat}.document.getElementById('cursor').classList.contains('${key}')`);
  }
  await press('A', 570, 400, 'left');
  await press('A', 191, 411, 'right');
  await press('B', 340, 350, 'left');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
  await waitFor('[two.A,two.B].every(w => w.game.info.phase === "pause")');
  assert.ok(await evaluate(`[two.A,two.B].every(w =>
    !w.document.getElementById('cursor').getBoundingClientRect().width &&
    w.getComputedStyle(w.document.getElementById('view')).cursor !== 'none')`));
});

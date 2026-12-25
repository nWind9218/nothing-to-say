// node --test scripts/game/test-cord-browser.mjs · Chrome/Edge hoặc đặt CHROME_PATH
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';
import { openBrowser } from '../environment/browser.mjs';
import { start } from '../../src/server/index.mjs';

test('Giật dây ở màn 3, rung nhẹ không lên nấc, giật đủ bốn lần mới nổ máy', async t => {
  globalThis.WebSocket ??= WebSocket;
  const capture = process.env.NTS_CORD_CAPTURE === '1';
  const server = await start({ port: 0, quiet: true });
  t.after(() => server.close());
  const { send, evaluate, shot, close } = await openBrowser([1440, 900]);
  t.after(close);
  async function waitFor(expression, timeout = 5000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (await evaluate(expression)) return;
      await sleep(25);
    }
    assert.fail(expression + '\n' + await evaluate('document.body.innerText'));
  }

  await send('Page.navigate', { url: server.at + '?test=cord&map=3&s=15' });
  await waitFor(`!!window.game?.world && document.querySelector('#tryHere [data-try="P2"]')?.offsetWidth`, 60000);
  assert.match(await evaluate("document.querySelector('#tryHere strong').textContent"), /Giật dây máy/);
  if (!capture) await evaluate('game.world.engine.setHardwareScalingLevel(2)');
  const [x, y] = await evaluate(`(() => {
    const b = document.querySelector('#tryHere [data-try="P2"]').getBoundingClientRect();
    return [Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2)];
  })()`);
  const mouse = (type, x, y, button, buttons, timestamp) =>
    send('Input.dispatchMouseEvent', { type, x, y, button, buttons, timestamp, clickCount: type === 'mouseMoved' ? 0 : 1 });
  await mouse('mousePressed', x, y, 'left', 1);
  await mouse('mouseReleased', x, y, 'left', 0);
  await waitFor(`document.body.classList.contains('drilling') && !document.getElementById('count').textContent &&
    document.getElementById('cordTrack').offsetWidth && document.getElementById('tryPanel').hidden`, 30000);
  const dots = `document.querySelectorAll('#pulls i.on').length`;
  const power = `Number(document.getElementById('cordTrack').getAttribute('aria-valuenow'))`;
  const ready = `document.getElementById('motorname').textContent.includes('Sẵn sàng') && ${power} === 0`;
  assert.equal(await evaluate(dots), 0);
  assert.equal(await evaluate("document.getElementById('cordTarget').innerText"), 'Đạt 80%');
  const cx = 720, cy = 450;
  await mouse('mouseMoved', cx, cy, 'none', 0);
  await mouse('mousePressed', cx, cy, 'right', 2);
  await waitFor(ready);

  // Đặt thời điểm cho từng mẫu để nhịp kéo không phụ thuộc tốc độ dựng WebGL.
  // Chrome có thể gộp các mẫu vào một pointermove như với chuột quét nhanh.
  async function sweep(offsets, interval = .025) {
    const end = Date.now() / 1000;
    await Promise.all(offsets.map((dx, i) =>
      mouse('mouseMoved', cx + dx, cy, 'right', 2, end - (offsets.length - 1 - i) * interval)));
  }
  // Rung ±3 px trong 120 ms. Tổng đường đi 120 px vượt ngưỡng 108 px nhưng dây không căng.
  await sweep([...Array.from({ length: 20 }, (_, i) => i % 2 ? -3 : 3), 0], .006);
  await sleep(350);
  await waitFor(ready);
  assert.equal(await evaluate(dots), 0);

  for (let n = 1; n <= 4; n++) {
    const dx = n % 2 ? 0 : 124, step = n % 2 ? 31 : -31;
    await sweep([1, 2, 3, 4].map(i => dx + step * i));
    await waitFor(`${dots} === ${n} && ${power} >= 80 && document.querySelector('#cord.good') !== null`);
    if (n === 2 && capture) {
      await sleep(65);
      await shot(fileURLToPath(new URL('../../web/review/cord.jpg', import.meta.url)), 93);
    }
    if (n < 4) {
      await waitFor(ready);
      assert.equal(await evaluate(dots), n);
      assert.equal(await evaluate("document.getElementById('tryPanel').hidden"), true);
    }
  }
  await mouse('mouseReleased', cx, cy, 'right', 0);
  await waitFor("!document.getElementById('tryPanel').hidden");
  assert.equal(await evaluate("document.getElementById('tryTitle').innerText"), 'Máy đã nổ!');
  assert.match(await evaluate("document.getElementById('tryNote').innerText"), /Đủ 4 nấc/);
});

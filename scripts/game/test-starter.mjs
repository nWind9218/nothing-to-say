import test from 'node:test';
import assert from 'node:assert/strict';
import { createCord, PULL_TARGET } from '../../src/characters/starter.mjs';
import { createTrio } from '../../src/characters/actions.mjs';
import { createRun } from '../../src/game/run.mjs';
import { NEUTRAL, openInput, packInput, openState, packState } from '../../src/net/protocol.mjs';

function rig() {
  const q = { ...NEUTRAL, right: true }, cord = createCord(q);
  const draw = (at, dx, dy = 0) => {
    for (let i = 0; i < 6; i++) cord.move(dx/6, dy/6, at + i*16, 100);
  };
  return { q, cord, draw };
}

test('Dây · hụt 1%, rung qua lại, một mẫu nhảy và kéo rề đều không qua', () => {
  const {q, cord, draw} = rig();
  draw(0, 99);
  assert.ok(q.pullPower < PULL_TARGET && q.pullPower > .78);
  cord.tick(220);
  assert.equal(q.weakPulls, 1);
  for (let i = 0; i < 110; i++) cord.move(i%2 ? 17 : -17, 0, 700 + i*15, 100);
  cord.move(800, 800, 3000, 100);
  for (let i = 0; i < 80; i++) cord.move(2, 0, 4000 + i*22, 100);
  assert.equal(q.pulls, 0);
});

test('Dây · một cú dài chỉ ăn một nấc, đổi hướng liên tục không tự nạp', () => {
  const {q, cord, draw} = rig();
  draw(0, 60, -80);
  assert.equal(q.pulls, 1);
  for (let i = 0; i < 120; i++) cord.move(i%40 < 20 ? 35 : -35, 0, 100 + i*12, 100);
  assert.equal(q.pulls, 1);
  assert.equal(q.pullPhase, 'wait');
  cord.tick(1800);
  assert.equal(q.pullPhase, 'ready');
  draw(1810, 0, 110);
  assert.equal(q.pulls, 2);
});

test('Dây · buông nút, mất tiêu điểm và chỉnh độ dài không cộng dồn lực', () => {
  const {q, cord, draw} = rig();
  draw(0, 65);
  q.right = false; cord.tick(90);
  draw(500, 160);
  assert.equal(q.pulls, 0);
  q.right = true;
  draw(700, -60);
  cord.reset();
  draw(790, -50);
  assert.equal(q.pulls, 0);
  cord.reset();
  for (let i = 0; i < 6; i++) cord.move(-10, 0, 1000+i*18, 60);
  assert.equal(q.pulls, 1);
});

test('Màn 3 · phải có đỉnh lực qua ngưỡng, đủ bốn lần mới nổ, hai ghế cùng thấy lực', () => {
  const run = createRun({level:3}), {q, cord} = rig();
  let total = 0, restart = 0;
  const step = () => {
    const input = openInput(packInput(1, run.state.tick, q));
    const s = run.step({P2:input});
    total += run.events.filter(x => x.type === 'pull').length;
    restart += run.events.filter(x => x.type === 'restart').length;
    const view = openState(packState(1, s, run.river), run.river);
    assert.equal(view.trio.P1.side, s.trio.P1.side);
    assert.ok(Math.abs(view.trio.P2.pullPower - s.trio.P2.pullPower) < .001);
    return view.trio.P2;
  };
  step();
  q.pulls++;
  q.pullPeak = .79999;
  assert.equal(step().clip, 'P2.weakPull');
  assert.equal(total, 0);
  for (let i = 0; i < 22; i++) step();
  for (let i = 0; i < 4; i++) {
    const at = 500 + 500*i;
    for (let j = 0; j < 6; j++) {
      cord.move(18, 0, at + j*16, 100);
      const p = step();
      if (j === 3) assert.ok(p.pullPower > 0 && p.pullPower < PULL_TARGET && p.clip === 'P2.ready');
      if (j === 5) assert.equal(p.clip, i === 3 ? 'P2.restart' : 'P2.pull');
    }
    assert.equal(total, i+1);
    for (let j = 0; j < 24; j++) { cord.tick(at+96+j*16); step(); }
  }
  assert.equal(restart, 1);
  assert.equal(run.state.trio.P2.state, 'running');
});

test('Chèo · chốt mạn lúc vào nước, đổi bên khi giữ thẳng và chờ hết cảnh gãy mới quạt tay', () => {
  const trio = createTrio();
  const stroke = (dt, angle) => trio.step(dt, {paddle:{left:true,angle}}).P1;
  assert.equal(stroke(.2, 35).side, 1);
  assert.equal(stroke(.1, -35).side, 1);
  assert.equal(stroke(.325, -35).side, -1);
  assert.equal(stroke(.625, 0).side, 1);
  assert.equal(stroke(.625, 0).side, -1);
  trio.step(.3, {paddle:{right:true,angle:40}});
  trio.step(0, {paddle:{right:true,blockedHit:3}});
  assert.equal(stroke(.3, -35).clip, 'P1.break');
  const hand = stroke(.35, -35);
  assert.equal(hand.clip, 'P1.paddle');
  assert.equal(hand.side, -1);
});

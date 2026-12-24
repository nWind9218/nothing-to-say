/**
 * Test nghiệm thu cho F-01 và F-02 trong art/characters/export/CONTRACT.md,
 * kèm một lượt nhập ngẫu nhiên có seed cố định.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrio } from '../../src/characters/actions.mjs';

const DT = 1 / 60;

function clips(seconds, input) {
  const trio = createTrio();
  return Array.from({ length: seconds * 60 }, (_, i) => trio.step(DT, input(i * DT, i)).P2.clip);
}
const changes = list => list.filter((c, i) => i && c !== list[i - 1]).length;

test('F-01 · tay rung quanh 0° không làm Điều tốc đổi dáng liên tục', () => {
  for (const [size, hz] of [[.3, 6], [1, 3], [2, 2]]) {
    const n = changes(clips(10, t => ({ engine: { right: true, angle: size * Math.sin(2 * Math.PI * hz * t) } })));
    assert.ok(n <= 3, `rung ±${size}° ở ${hz} Hz đổi clip ${n} lần trong 10 giây`);
  }
});

test('F-01 · rung quanh bất kỳ góc giữ nào cũng không đổi dáng liên tục', () => {
  for (let hold = 0; hold <= 12; hold += .5) {
    const n = changes(clips(5, t => ({ engine: { right: true, angle: hold + .3 * Math.sin(12 * Math.PI * t) } })));
    assert.ok(n <= 3, `giữ ${hold}° rung ±0,3° đổi clip ${n} lần trong 5 giây`);
  }
});

test('F-01 · tăng ga và nhả ga vẫn hiện khi lái lệch rất ít', () => {
  const list = clips(8, t => ({ engine: { right: t < 4, angle: .5 } }));
  assert.ok(list.includes('P2.throttle'), 'không thấy P2.throttle');
  assert.ok(list.includes('P2.ease'), 'không thấy P2.ease');
});

test('F-01 · bẻ lái rõ vẫn đổi dáng đúng phía', () => {
  assert.ok(clips(1, () => ({ engine: { angle: 30 } })).includes('P2.steerL'));
  assert.ok(clips(1, () => ({ engine: { angle: -30 } })).includes('P2.steerR'));
});

test('F-02 · cứu máy xong không phát lại dáng hoảng cũ', () => {
  const trio = createTrio();
  trio.step(DT, { engine: { panic: true, toggle: true } });
  trio.step(DT, { engine: { right: true, sputter: ['C2'] } });
  trio.step(.1, { engine: { right: true } });
  const { P2 } = trio.step(DT, { engine: {} });
  assert.equal(P2.state, 'running');
  assert.notEqual(P2.clip, 'P2.panic');
});

test('Nhập ngẫu nhiên 300 nghìn nhịp · giá trị luôn hợp lệ', () => {
  let seed = 7;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  for (let run = 0; run < 200; run++) {
    const trio = createTrio({ level: 1 + run % 6 });
    let left = false, right = false, gas = false, speed = 0, dock;
    for (let i = 0; i < 1500; i++) {
      if (random() < .05) left = !left;
      if (random() < .04) right = !right;
      if (random() < .03) gas = !gas;
      if (random() < .02) speed = random() * 5;
      if (random() < .01) dock = [undefined, 'rest', 'finish'][Math.floor(random() * 3)];
      const peak = random() < .02 ? random() * 2.8 : 0, a = random() * 6.28;
      const s = trio.step(DT, { dock, speed,
        paddle: { left, right, angle: random() * 360 - 180, support: random() < .5,
          blockedHit: random() < .01 ? random() * 4 : 0 },
        engine: { right: gas, angle: random() * 80 - 40, toggle: random() < .02,
          pull: random() < .1 ? random() < .8 : undefined,
          sputter: random() < .004 ? [['C1', 'C2', 'C3'][Math.floor(random() * 3)]] : [] },
        passenger: { peak, delta: [Math.cos(a) * peak, Math.sin(a) * peak], acceleration: random() * 4 - 2 } });
      for (const role of ['P1', 'P2', 'NPC']) {
        assert.ok(s[role].time >= -1e-6 && s[role].blend >= 0 && s[role].clip.startsWith(role + '.'));
      }
      for (const [x, top] of [[s.P2.throttle, 1], [s.P2.depth, 1], [s.P2.heat, 100], [s.NPC.grip, 1]]) {
        assert.ok(x >= 0 && x <= top);
      }
    }
  }
});

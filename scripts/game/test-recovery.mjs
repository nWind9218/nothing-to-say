import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, DT } from '../../src/game/run.mjs';
import { training } from '../../src/game/training.mjs';
import { floatContact, floatMotion, flexNet, waterImpulses } from '../../web/float-contact.mjs';

// Đặt xuồng một lần rồi chỉ gửi lệnh như người chơi. Hai bờ, nước lặng,
// có dòng và cua R30. Độ lấn đo từ chân vịt, không phải tâm thân.
function strand(s, side, degrees, offset) {
  const run = createRun({ level: training() });
  const angle = degrees * Math.PI / 180;
  const edge = s === 141 ? 1.4 : run.river.half(s) - run.level.shallowEdge;
  const n = side * (edge + offset - 2.6 * Math.sin(angle));
  const p = run.river.place(s, n);
  Object.assign(run.hull.state, p, { s, n, river: p.a, yaw: p.a - side * angle });
  run.hull.settle();
  for (let i = 0; i < 21; i++) run.step({ P2: { left: i === 0 } });
  assert.equal(run.hull.state.propStuck, true);
  assert.equal(run.state.trio.P2.depth, 1);
  return run;
}

test('Gỡ đuôi ở hai bờ, kể cả khi mũi ngoài tầm chống', t => {
  let clear = 0, tooFar = 0, heavy = 0, fastest = Infinity, slowest = 0;
  for (const s of [15, 65, 225]) for (const side of [-1, 1]) {
    for (const degrees of [10, 20, 30, 40, 45, 55, 65, 80]) for (const offset of [.2, .6, 1]) {
      const run = strand(s, side, degrees, offset);
      if (run.state.sand.points >= 13) {
        // Giữ nguyên luật F5 sau một giây ở bãi cạn nặng.
        assert.equal(run.state.sand.tail, false);
        for (let i = 0; i < 39; i++) run.step({ P1: { left: true, angle: -side * 40 }, P2: { left: i === 0 } });
        assert.equal(run.state.result, 'F5');
        heavy++;
        continue;
      }
      assert.equal(run.state.sand.tail, true);
      let reach = false;
      for (let a = -180; a < 180 && !reach; a += 2) reach = run.hull.support(a, 0)?.kind === 'sand';
      if (!reach) tooFar++;
      let elapsed = 0;
      for (let i = 0; i < 300; i++) {
        const prev = run.state;
        const b = run.step({ P1: { left: true, angle: -side * 40 }, P2: { left: i === 0 } });
        assert.equal(b.result, null);
        assert.equal(b.thrust, 0);
        assert.equal(b.cracks, 0);
        assert.ok(Math.hypot(b.x - prev.x, b.y - prev.y) < .04, 'Gỡ bằng lực liên tục');
        if (!b.sand.points && !run.hull.state.propStuck) {
          elapsed = (i + 1) * DT;
          break;
        }
      }
      assert.ok(elapsed, JSON.stringify({ s, side, degrees, offset }));
      clear++;
      fastest = Math.min(fastest, elapsed);
      slowest = Math.max(slowest, elapsed);
    }
  }
  assert.deepEqual({ clear, tooFar, heavy }, { clear: 133, tooFar: 85, heavy: 11 });
  t.diagnostic(`${clear} lần gỡ trong ${fastest.toFixed(2)}–${slowest.toFixed(2)} s, ${tooFar} ngoài tầm chống. ${heavy} lần F5 nặng.`);
});

test('Bãi cát nhô vào luồng tại 141 m, tâm xuồng có thể đã qua phía đối diện', () => {
  const run = strand(141, -1, 65, .6);
  assert.ok(run.state.n > 0 && run.state.sand.tail);
  for (let i = 0; i < 150; i++) run.step({ P1: { left: true, angle: 40 }, P2: { left: i === 0 } });
  assert.equal(run.state.result, null);
  assert.equal(run.state.sand.points, 0);
  assert.equal(run.state.sand.tail, false);
  assert.equal(run.hull.state.propStuck, false);
});

test('Không tự gỡ nếu bỏ chèo, quạt ngược vào bờ, giữ ga hoặc chưa nhấc chân vịt', () => {
  const sweep = { left: true, angle: -40 };
  for (const [P1, lift, gas] of [[{}, true, false], [{ ...sweep, angle: 90 }, true, false],
    [sweep, false, false], [sweep, true, true]]) {
    const run = strand(15, 1, 45, .6);
    const { x, y } = run.state;
    for (let i = 0; i < 180; i++) run.step({ P1, P2: { left: lift && i === 0, right: gas } });
    assert.ok(run.state.sand.tail);
    assert.ok(Math.hypot(x - run.state.x, y - run.state.y) < .01);
  }
});

test('Lục bình, phao vịt và bè dạt theo mạn xuồng, trở lại sau khi đuôi qua', () => {
  for (const discs of [[[0, 0, .68]], [[0, 0, 1], [1.31, .5, .42], [2.06, .95, .34]],
    [[0, -2.1, 1], [0, 0, 1], [0, 2.1, 1]]]) {
    for (const yaw of [0, .9, -1.5]) for (const side of [-1, 1]) {
      const root = { position: { x: 47, z: -4 }, rotation: { y: yaw + Math.PI / 2 } };
      const boat = Object.freeze({ yaw, x: 47 + side * .3 * Math.sin(yaw), y: 4 - side * .3 * Math.cos(yaw) });
      const shift = floatContact(boat, root, discs);
      assert.ok(Math.abs(shift.x) > .5 && Math.abs(shift.z) < 1e-6);
      for (const [x, , r] of discs) assert.ok(Math.abs(x + side * .3 + shift.x) > r + .55);
      const beyond = { yaw, x: 47 + 12 * Math.cos(yaw), y: 4 + 12 * Math.sin(yaw) };
      assert.equal(floatContact(beyond, root, discs, shift.side).side, 0);
    }
  }
});

test('Lưới võng gần thân, đầu xa và bờ đối diện đứng yên, xuồng qua thì lưới hồi', () => {
  const points = [3.43, 0, 10, 3.43, 0, 20, -3.43, 0, 10];
  const mesh = { getVerticesData: () => points, setVerticesData() {},
    updateVerticesData(name, v) { assert.equal(name, 'position'); this.xyz = [...v]; } };
  const root = { position: { x: 0, z: 0 }, rotation: { y: Math.PI / 2 }, getChildMeshes: () => [mesh] };
  const update = flexNet({ root, len: 22, f: { s: 0 }, at: (s, n) => [-n, 0, s] });
  update({ s: 10, n: 3.3, x: 10, y: 3.3, yaw: 0 });
  assert.ok(mesh.xyz[0] > 4);
  const base = [...Float32Array.from(points)];
  assert.deepEqual(mesh.xyz.slice(3), base.slice(3));
  update({ s: 32, n: 3.3, x: 32, y: 3.3, yaw: 0 });
  assert.deepEqual(mesh.xyz, base);
});

test('Dạt có quán tính ở 30, 60 và 120 khung/giây, mỗi lần chạm chỉ phát một gợn', t => {
  const shapes = {
    hyacinth: [[0, 0, .88]], net: [[0, 0, .47]],
    softGate: [[0, 0, 1], [1.31, .5, .42], [2.06, .95, .34]],
    raft: [[0, -2.1, 1], [0, 0, 1], [0, 2.1, 1]],
  };
  const root = { position: { x: 0, z: 0 }, rotation: { y: Math.PI / 2 } };
  let trials = 0, nearest = Infinity, jump = 0;
  for (const [kind, discs] of Object.entries(shapes)) for (const fps of [30, 60, 120]) {
    for (const speed of [1.5, 3, 5, 7]) for (const side of [-1, 1]) for (const yaw of [-.47, 0, .47]) {
      const move = floatMotion(kind), c = Math.cos(yaw), s = Math.sin(yaw);
      let x = 0, z = 0, count = 0, lift = 0, drift = 0;
      const hit = () => { count++; };
      for (let i = 0; i < fps * (20 / speed + 3); i++) {
        const u = speed * i / fps - 10;
        const boat = { x: u * c + side * .2 * s, y: u * s - side * .2 * c, yaw, tick: i * 60 / fps };
        const q = move(boat, root, discs, hit);
        jump = Math.max(jump, Math.hypot(q.x - x, q.z - z) * fps);
        x = q.x; z = q.z;
        lift = Math.max(lift, q.lift);
        // Sau khi rời vùng tác động, vật còn dạt một đoạn rồi mới hồi.
        if (!floatContact(boat, root, discs).side) drift = Math.max(drift, Math.hypot(x, z));
        for (const [a, b, radius] of discs) {
          const dx = b + z - boat.x, dy = a + x - boat.y;
          const du = Math.max(0, Math.abs(dx * c + dy * s) - 2.75);
          const dv = Math.max(0, Math.abs(dy * c - dx * s) - .55);
          nearest = Math.min(nearest, Math.hypot(du, dv) - radius);
        }
      }
      const label = JSON.stringify({ kind, fps, speed, side, yaw });
      assert.ok(lift > .01 && drift > .005 && !x && !z, label);
      assert.equal(count, 1, label);
      trials++;
    }
  }
  assert.ok(nearest > 0 && jump < 14);
  t.diagnostic(`${trials} lượt không xuyên thân, khe tối thiểu ${nearest.toFixed(2)} m.`);
});

test('Dừng, tua lại và chuyển cảnh không gây gợn giả, gợn gần nhau gộp và tắt sau 1,65 giây', () => {
  const water = waterImpulses();
  water.advance(1);
  water.hit(1, 0, .45);
  water.hit(1.3, .1, .6);
  assert.equal(water.waves.length, 1);
  assert.equal(water.waves[0].power, .6);
  for (let j = 1; j <= 5; j++) water.hit(2 * j, 0, .5);
  assert.equal(water.waves.length, 4);
  water.advance(1);
  for (let step = 1; step <= 98; step++) water.advance(1 + step / 60);
  assert.equal(water.waves.length, 4);
  water.advance(2.65);
  assert.equal(water.waves.length, 0);
  water.hit(4, 5, .6);
  water.advance(1);
  assert.equal(water.waves.length, 0);
  const root = { position: { x: 0, z: 0 }, rotation: { y: Math.PI / 2 } };
  const move = floatMotion('raft'), discs = [[0, 0, 1]];
  const sample = (x, tick) => move({ x, y: 0, yaw: 0, tick }, root, discs, water.hit);
  sample(-10, 1);
  const pose = sample(0, 2);
  assert.deepEqual(sample(0, 2), pose);
  assert.deepEqual(sample(-10, 1), { x: 0, z: -0, lift: 0, roll: 0 });
  assert.equal(water.waves.length, 0);
});

test('Chạm vật vô hại không đổi vận tốc, góc, Giận, Nhiệt, Độ sốc hay hỏng xuồng', () => {
  for (const [type, y] of [['hyacinth', 0], ['raft', 3], ['net', 3.3], ['softGate', -3.04]]) {
    const level = training();
    level.features = [];
    const clear = createRun({ level });
    const feature = { type, id: 'gentle', s: 65, params: { harmless: true } };
    if (type === 'raft') feature.y = y;
    if (type === 'softGate') Object.assign(feature, { width: 4, y: 0 });
    if (type === 'hyacinth' || type === 'net') feature.end = 80;
    const contact = createRun({ level: { ...level, features: [feature] } });
    for (const run of [clear, contact]) {
      Object.assign(run.hull.state, { x: 60, s: 60, y, n: y, vx: 3 });
      run.hull.settle();
    }
    for (let i = 0; i < 600; i++) {
      const command = { P2: { left: i === 0, right: clear.state.speed < 3 } };
      const a = clear.step(command), b = contact.step(command);
      for (const field of ['vx', 'vy', 'yaw', 'anger', 'heat', 'shock', 'cracks', 'result'])
        assert.equal(b[field], a[field], type + ' · ' + field);
      assert.equal(contact.hull.state.propStuck, false);
      assert.equal(contact.hull.state.hit, null);
    }
    assert.ok(contact.state.s > (feature.end ?? feature.s) + 3);
  }
});

// Chạy thêm bằng NTS_CHECK_3D=1 trên máy có Chrome hoặc Edge. Giữ nguyên
// tick khi so ba vị trí để loại phần dao động tự nhiên theo thời gian.
if (process.env.NTS_CHECK_3D === '1') test('Babylon · đo ngay trên bốn vật nổi trong game', async t => {
  const { openBrowser } = await import('../environment/browser.mjs');
  const { start } = await import('../../src/server/index.mjs');
  const web = await start({ port: 0, quiet: true });
  t.after(() => web.close());
  const browser = await openBrowser([922, 576]);
  t.after(() => browser.close());
  await browser.evaluate(`location.href='${web.at}?test=recovery'; true`);
  for (let i = 0; i < 150; i++) {
    await new Promise(done => setTimeout(done, 300));
    if (await browser.evaluate('!!globalThis.game?.world')) break;
  }
  const samples = await browser.evaluate(`(${measureScene.toString()})()`);
  for (const { id, shift, moving, rest, shader } of samples) {
    assert.ok(shift > .5 && moving > .5 && rest < .001 && shader, JSON.stringify({ id, shift, moving, rest, shader }));
    t.diagnostic(`${id} dạt ${shift.toFixed(2)} m khi đặt tại tâm, ${moving.toFixed(2)} m khi chạy 3 m/s, còn lệch ${rest.toFixed(3)} m sau khi qua`);
  }
});

async function measureScene() {
  const { training } = await import('/src/game/training.mjs');
  const { createRun } = await import('/src/game/run.mjs');
  const { packState, openState } = await import('/src/net/protocol.mjs');
  const world = globalThis.game.world, level = training();
  // Hai vật còn thiếu chỉ được cắm thêm trong bản sao dùng đo 3D.
  level.seed = 777;
  level.features = level.features.filter(o => o.type !== 'rock');
  level.features.push({ type: 'raft', id: 'T-RAFT', s: 69, y: 3.4, params: {} },
    { type: 'net', id: 'T-NET', s: 90, end: 111, params: {} });
  const run = createRun({ level }), river = world.build(level);
  const view = openState(packState(1, run.state, river), river);
  const draw = (s, n) => {
    const p = river.place(s, n);
    world.show({ ...view, tick: 390, s, n, ...p, yaw: p.a }, .05,
      { cut: true, shot: { back: 5.5, up: 10, ahead: 1, turn: -.1, solo: true } });
    world.render();
  };
  const results = [];
  for (const [id, s, n, offset] of [['T-WARM-A', 42, -2.49, 2.15], ['T-HYACINTH', 52.5, 0, .7],
    ['T-RAFT', 69, 3.1, 4.55], ['T-NET', 100, 3.23, 11.8]]) {
    draw(s - 20, n);
    const root = world.trip.root(id);
    const coords = () => id === 'T-NET'
      ? root.getChildMeshes(false).flatMap(m => Array.from(m.getVerticesData('position')))
      : root.getChildren().flatMap(m => [m.position.x, m.position.z]);
    const base = coords();
    const delta = () => coords().reduce((d, u, i) => Math.max(d, Math.abs(u - base[i])), 0);
    draw(s, n);
    const shift = delta();
    // Đo tiếp cận liên tục ở 60 Hz. Khung cuối cùng tick 390 như đối chứng.
    for (let tick = 1; tick < 390; tick++) {
      const at = s - offset + (tick - 390) * 3 / 60, p = river.place(at, n);
      world.trip.update({ ...view, tick, s: at, n, ...p, yaw: p.a }, 1 / 60, tick / 60);
    }
    draw(s - offset, n);
    const moving = delta();
    const shader = world.scene.meshes.some(m => m.material?.name === 'water' &&
      m.subMeshes?.[0]?.effect?.fragmentSourceCode?.includes('ntsRipple'));
    draw(s + 20, n);
    results.push({ id, shift, moving, rest: delta(), shader });
  }
  return results;
}

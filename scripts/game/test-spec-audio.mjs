import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../../web/audio.mjs';

// Đồng hồ ảo. Kiểm đường ra và dữ liệu đầu vào, không mô phỏng bộ lọc hay loa.
const contexts = [];
const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
beforeEach(() => { contexts.length = 0; globalThis.AudioContext = AudioMock; });
afterEach(() => {
  if (original) Object.defineProperty(globalThis, 'AudioContext', original);
  else delete globalThis.AudioContext;
});

function param(value = 0, clock) {
  // Đọc mức đặt cuối, không nội suy đường tăng giảm âm lượng.
  let changes = [];
  return {
    get value() {
      while (changes.length && changes[0].time <= clock.currentTime) value = changes.shift().v;
      return value;
    },
    set value(v) { assert.ok(Number.isFinite(v)); value = v; },
    setValueAtTime(v, time) {
      if (clock && time > clock.currentTime) {
        changes.push({ v, time });
        changes.sort((a, b) => a.time - b.time);
      } else this.value = v;
      return this;
    },
    setTargetAtTime(v, time) { return this.setValueAtTime(v, time); },
    linearRampToValueAtTime(v, time) { return this.setValueAtTime(v, time); },
    cancelScheduledValues(time) { changes = changes.filter(c => c.time < time); return this; }
  };
}
function node(fields = {}) {
  return { ...fields, outputs: new Set(),
    connect(next) { this.outputs.add(next); return next; },
    disconnect() { this.outputs.clear(); }
  };
}
class AudioMock {
  currentTime = 0;
  state = 'suspended';
  sampleRate = 48000;
  destination = node();
  sources = [];
  constructor() { contexts.push(this); }
  async resume() { this.state = 'running'; }
  createGain() { return node({ gain: param(1, this), isGain: true }); }
  createBiquadFilter() { return node({ frequency: param(350), Q: param(1), gain: param(), detune: param() }); }
  createStereoPanner() { return node({ pan: param() }); }
  createDynamicsCompressor() {
    return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
  }
  createBuffer(n, length, sampleRate) {
    const channels = Array.from({ length: n }, () => new Float32Array(length));
    return { numberOfChannels: n, length, sampleRate, duration: length / sampleRate,
      getChannelData(i) { return channels[i]; }
    };
  }
  createBufferSource() {
    const clock = this;
    return node({ playbackRate: param(1), detune: param(), loop: false,
      start(when = 0, offset = 0, duration) {
        assert.ok(this.buffer && this.startAt === undefined);
        this.startAt = Math.max(when, clock.currentTime);
        this.end = this.loop ? Infinity : this.startAt + (duration ?? this.buffer.duration - offset) / this.playbackRate.value;
        clock.sources.push(this);
      },
      stop(when = 0) { this.end = Math.min(this.end, Math.max(when, clock.currentTime)); }
    });
  }
  get active() { return this.sources.filter(s => s.startAt <= this.currentTime && s.end > this.currentTime); }
  level(s) {
    if (s === this.destination) return 1;
    return (s.isGain ? s.gain.value : 1) * [...s.outputs].reduce((sum, n) => sum + this.level(n), 0);
  }
  routed(s) { return this.level(s) !== 0; }
  advance(dt) {
    this.currentTime += dt;
    for (const s of this.sources) if (!s.ended && s.end <= this.currentTime) {
      s.ended = true;
      s.onended?.();
    }
  }
}

const state = {
  speed: 3, water: 1, throttle: .6, depth: 1, engine: 'running', heat: 35, anger: 10,
  grip: 1, npc: 'sit', sand: false, vortex: null, wind: 0, rain: false, dockNear: false, paused: false
};
const events = [{ type: 'hit', kind: 'rock' }, { type: 'paddleBreak' }, { type: 'duckScare' }, { type: 'restart' }];
const say = (audio, text = 'Trời ơi!') => audio.say({ id: 'C01', text, seconds: 1 }, { shout: false, volume: 1 });
const pcm = s => s.buffer.getChannelData(0);
const different = (a, b) => a.length !== b.length || a.some((x, i) => Math.abs(x - b[i]) > 1e-5);
async function open() {
  const audio = createAudio();
  await audio.unlock();
  audio.frame(1 / 60, state);
  return { audio, ctx: contexts.at(-1) };
}

test('Im trước khi mở âm thanh, mở lại không nhân đôi nguồn nền', async () => {
  const audio = createAudio();
  audio.frame(1 / 60, state);
  audio.event(events[0]);
  say(audio);
  assert.equal(contexts.flatMap(c => c.sources).length, 0);
  await Promise.all([audio.unlock(), audio.unlock()]);
  audio.frame(1 / 60, state);
  const ctx = contexts[0];
  const loops = () => ctx.active.filter(s => s.loop);
  const count = loops().length;
  assert.ok(loops().some(s => ctx.routed(s)));
  ctx.state = 'suspended';
  await audio.unlock();
  assert.equal(contexts.length, 1);
  assert.equal(ctx.state, 'running');
  assert.equal(loops().length, count);
});

test('Âm lượng tổng, hiệu ứng, thoại và nhạc tắt mở độc lập', async () => {
  const { audio, ctx } = await open();
  for (const [master, sfx, voice] of [[0, 1, 1], [1, 0, 1], [1, 1, 0]]) {
    audio.set({ master, sfx, voice, music: 0 });
    audio.frame(1 / 60, state);
    const first = ctx.sources.length;
    audio.event(events[0]);
    const second = ctx.sources.length;
    say(audio);
    ctx.advance(.03);
    const audible = s => ctx.active.includes(s) && ctx.routed(s);
    if (!master) assert.ok(!ctx.active.some(audible), 'Tắt tổng còn đường phát');
    assert.equal(ctx.sources.slice(first, second).some(audible), !!(master && sfx), 'Hiệu ứng');
    assert.equal(ctx.sources.slice(second).some(audible), !!(master && voice), 'Thoại');
    ctx.advance(3);
  }
  for (const music of [0, 1, 0]) {
    audio.set({ master: 1, sfx: 0, voice: 0, music });
    audio.frame(1 / 60, state);
    ctx.advance(.2);
    assert.equal(ctx.active.some(s => s.loop && ctx.routed(s)), !!music, 'Nhạc nền');
  }
});

test('Tạm dừng ngắt tiếng trong game, vẫn nghe nút bấm và nghe lại nền khi tiếp tục', async () => {
  const { audio, ctx } = await open();
  audio.frame(1 / 60, { ...state, paused: true });
  audio.event(events[0]);
  say(audio);
  ctx.advance(.1);
  assert.ok(!ctx.active.some(s => ctx.routed(s)));
  audio.event({ type: 'ui' });
  assert.ok(ctx.active.some(s => !s.loop && ctx.routed(s)));
  ctx.advance(.2);
  audio.frame(1 / 60, state);
  assert.ok(ctx.active.some(s => s.loop && ctx.routed(s)));
});

test('Va đá, gãy chèo, vịt hoảng và nổ máy phát bốn âm riêng', async () => {
  const { audio, ctx } = await open();
  const samples = [];
  for (const e of events) {
    const first = ctx.sources.length;
    audio.event(e);
    const hit = ctx.sources.slice(first).find(s => !s.loop && ctx.routed(s));
    assert.ok(hit, e.type);
    const data = pcm(hit);
    assert.ok(data.every(Number.isFinite) && data.some(x => Math.abs(x) > .001), e.type);
    assert.ok(samples.every(other => different(data, other)), e.type);
    samples.push(data);
    ctx.advance(3);
  }
});

test('Máy hụt chỉ phát theo sự kiện, có tám xung trong một giây cách nhau 125 ms', async () => {
  const { audio, ctx } = await open();
  const first = ctx.sources.length;
  const sputter = { ...state, engine: 'sputter' };
  audio.frame(1 / 60, sputter);
  assert.equal(ctx.sources.slice(first).filter(s => !s.loop).length, 0);
  audio.event({ type: 'sputter', causes: ['C1'] });
  const shots = () => ctx.sources.slice(first).filter(s => !s.loop);
  const [shot] = shots();
  assert.ok(shot && ctx.routed(shot));
  assert.equal(shot.buffer.duration, 1);
  assert.equal(shot.playbackRate.value, 1);
  const data = pcm(shot);
  for (let i = 0; i < 60; i++) { ctx.advance(1 / 60); audio.frame(1 / 60, sputter); }
  assert.equal(shots().length, 1);
  // Đo năng lượng từng cửa sổ 5 ms để tìm đầu xung và khoảng lặng.
  const energy = Array.from({ length: 200 }, (_, i) => data
    .subarray(Math.round(i * data.length / 200), Math.round((i + 1) * data.length / 200))
    .reduce((sum, x) => sum + x * x, 0));
  const peak = Math.max(...energy);
  assert.ok(peak > 0 && Number.isFinite(peak));
  const onset = [];
  for (let i = 0; i < 200; i += 25) {
    const beat = energy.slice(i, i + 25);
    const local = Math.max(...beat);
    assert.ok(local > .02 * peak, 'Thiếu xung ở ' + i * 5 + ' ms');
    assert.ok(Math.min(...beat.slice(-5)) < .08 * local, 'Thiếu khoảng nghỉ giữa hai xung');
    const start = beat.findIndex(v => v > .15 * local);
    const end = beat.findLastIndex(v => v > .15 * local);
    for (let j = start; j < end - 1; j++) {
      assert.ok(Math.max(beat[j], beat[j + 1]) > .01 * local, 'Xung thừa ở nhịp ' + (1 + i / 25));
    }
    onset.push(start);
  }
  assert.ok(Math.max(...onset) - Math.min(...onset) <= 2, 'Đầu xung lệch quá 10 ms');
});

test('Lọc xọc hạ lời thoại đang phát còn 20% rồi trả về mức cũ', async () => {
  const { audio, ctx } = await open();
  say(audio);
  const line = ctx.sources.at(-1);
  ctx.advance(.03);
  const baseline = ctx.level(line);
  assert.ok(baseline > 0);
  audio.event({ type: 'sputter', causes: ['C1'] });
  ctx.advance(.1);
  audio.frame(.1, { ...state, engine: 'sputter' });
  assert.ok(ctx.active.includes(line));
  assert.ok(Math.abs(ctx.level(line) / baseline - .2) < .01);
  for (let i = 0; i < 100; i++) { ctx.advance(1 / 60); audio.frame(1 / 60, state); }
  say(audio);
  ctx.advance(.03);
  assert.ok(ctx.active.includes(ctx.sources.at(-1)));
  assert.ok(Math.abs(ctx.level(ctx.sources.at(-1)) / baseline - 1) < .01);
});

test('Tính cả vòng lặp, tối đa 24 nguồn và tái dùng được sau khi phát xong', async () => {
  const { audio, ctx } = await open();
  audio.frame(1 / 60, { ...state, sand: true, wind: 1, rain: true, vortex: 5, dockNear: true });
  const burstEvents = [...events, ...['stroke', 'push', 'miss', 'crack', 'dirty', 'duckDead',
    'buffaloRise', 'climbDone', 'pull', 'stall', 'rescued', 'paddleNew'].map(type => ({ type }))];
  for (let burst = 0; burst < 2; burst++) {
    const first = ctx.sources.length;
    let peak = 0;
    for (let i = 0; i < 80; i++) {
      audio.event(burstEvents[i % burstEvents.length]);
      if (i % 10 === 0) say(audio);
      peak = Math.max(peak, ctx.active.length);
      ctx.advance(.002);
    }
    assert.equal(peak, 24);
    const before = ctx.sources.length;
    audio.event({ type: 'sputter', causes: ['C1'] });
    assert.equal(ctx.sources.length, before + 1, 'Mất cảnh báo lúc đầy nguồn');
    const warning = ctx.sources.at(-1);
    assert.ok(ctx.active.length <= 24 && ctx.routed(warning));
    assert.equal(warning.buffer.duration, 1);
    ctx.advance(10);
    assert.ok(ctx.active.every(s => s.loop));
    assert.ok(ctx.sources.slice(first).every(s => !ctx.routed(s)), 'Còn đường tín hiệu sau khi âm đã kết thúc');
  }
});

test('Cùng âm tiết có dấu thanh và ngữ điệu câu hỏi riêng', async () => {
  async function spoken(text) {
    const { audio, ctx } = await open();
    const first = ctx.sources.length;
    say(audio, text);
    const source = ctx.sources.slice(first).find(s => !s.loop && ctx.routed(s));
    assert.ok(source, text);
    const data = pcm(source);
    assert.ok(data.every(Number.isFinite) && data.some(x => Math.abs(x) > .001), text);
    return data;
  }
  const plain = await spoken('Ma.');
  assert.ok(!different(plain, await spoken('Ma.')), 'Cùng đầu vào và hạt giống');
  assert.ok(different(plain, await spoken('Má.')), 'Dấu sắc');
  assert.ok(different(plain, await spoken('Ma?')), 'Câu hỏi');
});

test('Nút đầu vẫn kêu khi nhạc chưa sẵn sàng, bảng kết quả giữ tèn ten và tuân theo thanh âm lượng', async () => {
  const audio = createAudio();
  const ready = audio.unlock(), ctx = contexts.at(-1);
  audio.event({ type: 'ui' });
  assert.ok(ctx.routed(ctx.active[0]));
  await ready;
  audio.frame(.01, state);
  ctx.advance(.4);
  const versions = [];
  for (const stars of [1, 2, 3]) {
    audio.event({ type: 'win', stars });
    audio.frame(.01, { ...state, paused: true });
    ctx.advance(.1);
    const heard = ctx.active.filter(s => ctx.routed(s));
    assert.equal(heard.length, 1);
    assert.equal(heard[0].buffer.duration, 2);
    assert.ok(versions.every(other => different(other, pcm(heard[0]))));
    versions.push(pcm(heard[0]));
    for (const key of ['music', 'master']) {
      audio.set({ [key]: 0 });
      ctx.advance(.02);
      assert.equal(ctx.routed(heard[0]), false, key);
      audio.set({ [key]: 1 });
      ctx.advance(.02);
      assert.equal(ctx.routed(heard[0]), true, key);
    }
    ctx.advance(2);
  }
});

test('Dìm, nhấc và bốn cú giật có nấc riêng, không phát đôi khi nhận xác nhận của phòng', async () => {
  const { audio, ctx } = await open();
  const cmd = { type: 'dipLocal', kind: 'idle' }; // Some clients omit the direction.
  const shots = () => ctx.sources.filter(s => !s.loop);
  audio.event(cmd);
  ctx.advance(.08);
  audio.frame(.08, { ...state, depth: 0 });
  ctx.advance(.5);
  audio.event(cmd);
  ctx.advance(.08);
  audio.frame(.08, state);
  const [lift, dip] = shots();
  assert.equal(shots().length, 2);
  assert.ok(different(pcm(lift), pcm(dip)));
  const tones = [];
  for (let count = 1; count <= 4; count++) {
    audio.event({ type: 'pullLocal', kind: 'ok' });
    ctx.advance(.06);
    audio.event({ type: 'pull', count });
    assert.equal(shots().length, count + 2);
    const step = shots().at(-1);
    assert.equal(step.buffer.duration / step.playbackRate.value, .3);
    // Count positive-going zero crossings of the bell at the end of each pull.
    const tail = pcm(step).slice(Math.round(step.buffer.sampleRate * .205));
    tones.push(tail.reduce((n, x, i) => n + (x > 0 && tail[i - 1] <= 0), 0));
    ctx.advance(.11);
  }
  assert.ok(tones.slice(1).every((f, i) => f > tones[i]), tones.join(', '));
});

test('Sự cố C1 phân biệt trần ga sau nổ lại với máy yếu sau cứu. Vào xoáy tạm bỏ trần', async () => {
  const { audio, ctx } = await open();
  const full = { ...state, throttle: 1 };
  const motor = ctx.active.find(s => s.loop && Math.abs(s.playbackRate.value - 1.28) < .001);
  assert.ok(motor);
  const pitch = () => Number(motor.playbackRate.value.toFixed(4));
  audio.event({ type: 'stall', causes: ['C1'] });
  audio.event({ type: 'restart' });
  audio.frame(.01, full);
  assert.equal(pitch(), 1.2);
  audio.frame(.1, { ...full, vortex: 9.99 });
  assert.equal(pitch(), 1.6);
  audio.frame(.1, { ...full, vortex: 10 });
  assert.equal(pitch(), 1.2);
  audio.frame(20, full);
  assert.equal(pitch(), 1.6);
  audio.event({ type: 'rescued', causes: ['C1'] });
  const rates = [];
  for (let i = 0; i < 60; i++) { audio.frame(1 / 60, full); rates.push(pitch()); }
  assert.ok(Math.min(...rates) < 1.5 && Math.max(...rates) === 1.6);
  audio.frame(20, full);
  assert.equal(pitch(), 1.6);
});

test('Gió trái và phải cùng cường độ, đàn vịt phát đúng bên, xoáy chỉ phát từ 45 m', async () => {
  const { audio, ctx } = await open();
  const first = ctx.sources.length;
  audio.frame(.1, { ...state, wind: -135, vortex: 45.1 });
  assert.equal(ctx.sources.length, first + 1);
  const wind = ctx.sources.at(-1);
  const gain = ctx.level(wind);
  assert.ok(gain > 0);
  audio.frame(.1, { ...state, wind: 1, vortex: 45, duckNear: 1, duckPan: -.77 });
  assert.equal(ctx.level(wind), gain);
  assert.equal(ctx.sources.length, first + 3);
  const [vortex, ducks] = ctx.sources.slice(-2);
  const pan = [...[...ducks.outputs][0].outputs][0].pan;
  const far = vortex.playbackRate.value;
  assert.equal(pan.value, -.77);
  audio.frame(.1, { ...state, vortex: 8, duckNear: .6, duckPan: .85 });
  assert.equal(pan.value, .85);
  assert.ok(vortex.playbackRate.value > far);
});

test('Màn 1 · seed 100001 · cứu C1 rồi nóng lại sau 44 bước, luôn nghe đủ lần báo thứ hai', async () => {
  const { createRun } = await import('../../src/game/run.mjs');
  const run = createRun({ level: 1, seed: 100001 });
  const { audio, ctx } = await open();
  const alarms = [];
  for (let tick = 1; tick <= 430; tick++) {
    run.step({ P1: {}, P2: { left: false, right: tick <= 327, angle: 0, pulls: 0 } });
    ctx.advance(1 / 60);
    for (const e of run.events) {
      const first = ctx.sources.length;
      audio.event(e);
      if (e.type !== 'sputter') continue;
      audio.event(e); // duplicate notifications must not start additional voices
      assert.equal(ctx.sources.length, first + 1);
      const shot = ctx.sources.at(-1);
      assert.equal(shot.buffer.duration, 1);
      assert.ok(ctx.routed(shot));
      assert.equal(ctx.active.filter(x => x.buffer === shot.buffer).length, 1);
      alarms.push({ tick, shot });
    }
    const p = run.state.trio.P2;
    audio.frame(1 / 60, { ...state, engine: p.state, heat: p.heat, throttle: p.throttle, depth: p.depth });
  }
  assert.deepEqual(alarms.map(a => a.tick), [327, 371]);
  assert.ok(alarms[0].shot.end <= alarms[1].shot.startAt);
  assert.equal(alarms[1].shot.end - alarms[1].shot.startAt, 1);
});

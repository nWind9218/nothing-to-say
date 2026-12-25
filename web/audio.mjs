/**
 * Nhạc và hiệu ứng của Hai Người Một Xuồng, Tab 6.8.
 * Tất cả mẫu được tổng hợp trong bộ nhớ. Chỉ unlock() tạo AudioContext.
 * frame() điều chế các vòng lặp, event() phát âm tại đúng sự kiện của phòng.
 */
const RATE = 24000;
const TAU = 2 * Math.PI;
const { sin, cos, exp, min, max, round, abs } = Math;
const clamp = (n, a = 0, b = 1) => Number.isFinite(n) ? min(b, max(a, n)) : a;
const midi = note => 440 * 2 ** ((note - 69) / 12);
const envelope = (t, length, attack, release) => min(1, t / attack, (length - t) / release);
const silent = seconds => new Float32Array(round(seconds * RATE));

// A seeded excitation makes the same sound on both clients. It is never used by the map.
function hiss(seed) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 2147483648 - 1;
  };
}

// Add an enveloped chirp or a band of noise to one monophonic sample.
function chirp(out, at, length, hz, endHz, level, decay = 4, attack = .003) {
  const start = round(at * RATE), n = min(round(length * RATE), out.length - start);
  for (let i = 0; i < n; i++) {
    const t = i / RATE, u = i / n;
    out[start + i] += level * sin(TAU * t * (hz + (endHz - hz) * u / 2)) *
      envelope(t, n / RATE, attack, .012) * exp(-decay * u);
  }
}

function spray(out, at, length, lo, hi, level, decay = 3, attack = .005) {
  const start = round(at * RATE), n = min(round(length * RATE), out.length - start);
  const rand = hiss(start + lo + 731);
  const f = 1 - exp(-TAU * lo / RATE), g = 1 - exp(-TAU * hi / RATE);
  let low = 0, high = 0;
  for (let i = 0; i < n; i++) {
    const x = rand(), t = i / RATE;
    low += (x - low) * f;
    high += (x - high) * g;
    out[start + i] += (high - low) * level * exp(-decay * i / n) * envelope(t, n / RATE, attack, .035);
  }
}

function splash(out, at, length, gain = 1) {
  chirp(out, at, length * .62, 172, 49, .29 * gain);
  spray(out, at, length, 160, 2300, .46 * gain, 3, .018);
  for (let j = 0; j < 7; j++) {
    const f = 345 + (j * 263) % 750;
    chirp(out, at + length * (.09 + j * .11), .068, f, f * 1.8, .073 * gain);
  }
}

// Exact 24,000-sample A08. No random pitch, frame polling or JS timers.
function sputter() {
  const out = silent(1);
  for (let j = 0; j < 8; j++) {
    const at = j / 8;
    chirp(out, at, .12, 520, 305, .24, 3);
    chirp(out, at + .003, .055, 2160, 1890, .22, 3.9, .0008);
    chirp(out, at, .052, 2550, 2340, .23, 3.7, .001);
    chirp(out, at, .049, 3170, 3070, .22, 4, .0008);
    chirp(out, at + .009, .049, 4010, 3660, .225, 4, .001);
    chirp(out, at + .042, .06, 425, 315, .15);
    spray(out, at, .075, 1300, 4800, .44, 4, .001);
  }
  return out;
}

// Sample a glottal pulse train through three damped vocal-tract resonances.
// The marks for tone are independent of the vowel signs in ă, â, ê, ô, ơ, ư.
const vowels = {
  a: [810, 1390, 2600], ă: [770, 1480, 2510], â: [590, 1460, 2420],
  e: [630, 1860, 2700], ê: [460, 2110, 2840], i: [325, 2360, 3080],
  o: [580, 920, 2530], ô: [460, 850, 2310], ơ: [550, 1340, 2530],
  u: [330, 770, 2260], ư: [380, 1510, 2520], y: [330, 2220, 2920],
};
const toneMarks = /[\u0300\u0301\u0303\u0309\u0323]/u;
function melody(mark, x) {
  switch (mark) {
    case '\u0300': return 1 - .35 * x;                         // huyền
    case '\u0301': return .93 + .56 * x * x;                  // sắc
    case '\u0309': return .95 - .31 * sin(Math.PI * x) + .2 * x; // hỏi
    case '\u0303': return .94 + .44 * x - .16 * sin(TAU * x); // ngã
    case '\u0323': return 1.01 - .4 * x;                       // nặng
    default: return 1 + .045 * sin(Math.PI * x);
  }
}

function syllable(out, at, duration, word, pitch, shout) {
  const raw = word.toLowerCase().normalize('NFD');
  const mark = raw.match(toneMarks)?.[0];
  const letters = raw.replace(toneMarks, '').normalize('NFC');
  const vs = Array.from(letters).filter(l => vowels[l]);
  const a = vowels[vs[0]] ?? vowels.ơ, b = vowels[vs.at(-1)] ?? a;
  const question = word.endsWith('?'), nasal = /(?:ng?|m|nh)[!?,.…]*$/u.test(letters);
  const clipped = mark === '\u0323' || /[ctpk][!?,.…]*$/u.test(letters);
  const n = round(RATE * duration * (clipped ? .7 : .93));
  const start = round(at * RATE), gain = shout ? .42 : .32;
  let phase = 0;
  for (let i = 0; i < n && start + i < out.length; i++) {
    const t = i / RATE, u = i / n, blend = clamp(1.8 * u - .34);
    const hz = pitch * melody(mark, u) * (1 + .026 * sin(TAU * 7 * t) +
      (question ? .43 * u ** 3 : -.06 * u) - .09 * exp(-60 * t));
    phase = (phase + hz / RATE) % 1;
    const pulse = phase / hz;
    let voice = .52 * sin(phase * TAU) + .12 * sin(phase * TAU * 2);
    for (let f = 0; f < 3; f++) {
      const resonance = (a[f] + (b[f] - a[f]) * blend) * (shout ? 1.13 : 1.04);
      voice += sin(TAU * resonance * pulse) * exp(-(680 + 240 * f) * pulse) * (.78 - .22 * f);
    }
    const catchBreath = mark === '\u0303' ? 1 - .94 * exp(-180 * (u - .47) ** 2) : 1;
    const mouth = nasal ? 1 - .55 * u ** 3 : 1;
    out[start + i] += gain * voice * envelope(t, n / RATE, .012, .023) * catchBreath * mouth;
  }
}

function speech(text, seconds, shout) {
  const out = silent(seconds);
  const words = text.normalize('NFC').match(/[\p{L}\p{N}]+[!?.,…]*/gu) ?? ['ơ'];
  const weights = words.map(w => 1 + .06 * min(w.length, 7) + (/[!?,.…]/u.test(w) ? .43 : 0));
  const unit = seconds / weights.reduce((n, w) => n + w, 0);
  let at = 0;
  words.forEach((w, i) => {
    const beat = unit * weights[i], space = /[!?,.…]/u.test(w) ? .76 : .98;
    const f = (shout ? 293 : 227) * (1 + .08 * sin(i * 2.4) - .075 * at / seconds);
    syllable(out, at, min(.43, beat * space), w, f, shout);
    at += beat;
  });
  return out;
}

// A29. Original 8-bar pentatonic tune in 2/4. Three phase-locked stems at 96 bpm.
const beat = 60 / 96, bars = 16 * beat;
function music(layer) {
  const out = silent(bars);
  if (layer === 'strings') {
    const notes = [62, 69, 74, 76, 74, 69, 67, null, 64, 69, 71, 74, 76, 74, 69, null,
      67, 71, 74, 79, 76, 74, 71, 69, 64, 67, 69, 64, 62, null, 57, 59];
    notes.forEach((note, i) => {
      if (!note) return;
      const at = (i + (i % 2) * .08) * beat / 2, f = midi(note);
      for (const [ratio, strength] of [[1, .19], [2.002, .078], [3.01, .049], [5.02, .02]]) {
        chirp(out, at, .62, f * ratio * 1.009, f * ratio * .986, strength, 4 + ratio / 2);
      }
      spray(out, at, .033, 1100, 3200, .076);
    });
  } else if (layer === 'flute') {
    for (const [pos, key, len] of [[1.5, 81, .25], [1.75, 83, .8], [2.6, 81, .58], [3.25, 79, .57],
      [5, 76, .65], [5.75, 79, .2], [6, 81, 1.4], [9.5, 86, .7], [10.25, 83, .45],
      [10.75, 81, 1], [12, 79, .43], [12.5, 76, .4], [13, 74, 1.65]]) {
      const at = round(pos * beat * RATE), hz = midi(key), d = len * beat;
      let p = 0;
      for (let j = 0; j < d * RATE; j++) {
        const t = j / RATE;
        p += TAU * hz * (1 - .05 * exp(-60 * t) + .006 * sin(TAU * 5.5 * t)) / RATE;
        out[at + j] += .125 * envelope(t, d, .044, .09) * (sin(p) + .16 * sin(2 * p));
      }
      spray(out, pos * beat, d, 950, 3700, .035, .8, .045);
    }
  } else {
    for (let j = 0; j < 16; j++) {
      const at = j * beat;
      if (j % 2 === 0) chirp(out, at, .37, 163, 65, .24, 5);
      else {
        chirp(out, at, .097, 849, 758, .10);
        chirp(out, at, .119, 1310, 1290, .08);
      }
      spray(out, at + .33, .085, 1900, 4950, .057);
    }
  }
  return out;
}

// A02/A14/A18/A20–23/A32. Adjacent samples wrap without a hard edge.
function ambience(id) {
  const out = silent(2), random = hiss(121 + id.length);
  let low = 0, mid = 0, high = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE, p = TAU * t, x = random();
    low += (x - low) * .044;
    mid += (x - mid) * .19;
    high += (x - high) * .64;
    const swell = .77 + .14 * sin(p * 1.5) + .09 * sin(p * 3.5);
    let y;
    switch (id) {
      case 'motor': {
        const crank = 23 * p + .08 * sin(p * 3);
        const pop = (.55 + .45 * cos(crank)) ** 5;
        y = .22 * sin(4 * crank) + .15 * sin(6 * crank) + .12 * sin(9 * crank)
          + pop * (.23 * sin(13 * crank) + .18 * mid);
        break;
      }
      case 'sand': y = (low + .32 * mid) * (.55 + .34 * sin(p * 9 + sin(p * 2.5))); break;
      case 'pipe': y = .58 * (high - low) * swell + .14 * sin(74 * p); break;
      case 'boost': y = (.71 * mid + .45 * low) * (.6 + .35 * t / 2); break;
      case 'vortex': y = (.85 * low + .16 * sin(77 * p + 6 * sin(p * 2))) * swell; break;
      case 'rain': y = .41 * (high - low) + .16 * mid; break;
      case 'wind': y = (low + .1 * sin(311 * p + 9 * sin(p * 2))) * (.62 + .38 * sin(p)); break;
      case 'rapid': y = (.62 * low + .43 * high) * swell + .095 * sin(410 * p + 22 * sin(p * 3)); break;
      default: y = (low + .56 * (mid - low)) * swell;
    }
    out[i] = id === 'motor' ? y : y * envelope(t, 2, .033, .033);
  }
  if (id === 'rain') {
    for (let i = 0; i < 88; i++) {
      const f = 970 + 730 * random();
      chirp(out, .97 * (1 + random()), .025, f, f * 1.7, .11);
    }
  } else if (id === 'vortex') bubbles(out, .01, 1.7, 20);
  return out;
}

function bubbles(out, start, length, count) {
  for (let i = 0; i < count; i++) {
    const f = 115 + (i * 313) % 422;
    chirp(out, start + length * (i + .25 * sin(i)) / count, .082, f, f * 2.4, .15, 3);
  }
}

function quack(out, at, length, pitch) {
  const n = round(length * RATE), start = round(at * RATE);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    p += TAU * pitch * (1.15 - .39 * u + .055 * sin(11 * u)) / RATE;
    const bill = sin(p) + .72 * sin(2 * p) + .65 * sin(3 * p) + .33 * sin(6 * p);
    out[start + i] += .29 * Math.tanh(2.3 * bill) * envelope(i / RATE, length, .019, .047);
  }
  spray(out, at, length, 440, 2100, .27, 2);
}

function bell(out, at, length, hz, level = .25) {
  chirp(out, at, length, hz, hz, level);
  chirp(out, at, length * .67, hz * 2.012, hz * 2, level * .35);
  chirp(out, at, length * .42, hz * 3.72, hz * 3.72, level * .16);
}

// Each recipe is mixed into one buffer. A multi-part effect uses just one voice.
const effects = {
  ui: [.1, a => bell(a, 0, .1, 1030, .18)],                                      // A01
  dip: [.25, a => splash(a, 0, .25, .83)],                                        // A03
  lift: [.25, a => { spray(a, 0, .25, 530, 3000, .51); bubbles(a, .04, .15, 4); }],
  stroke: [.4, a => { splash(a, 0, .24); spray(a, .07, .33, 160, 1500, .52, 1.9, .06); }], // A04
  push: [.4, a => {                                                               // A05
    for (const hz of [270, 548, 1317]) chirp(a, 0, .22, hz, hz * .85, .19, 5);
    spray(a, .03, .37, 60, 860, .55, 3);
  }],
  miss: [.3, a => {                                                               // A06
    spray(a, 0, .3, 230, 1500, .48, 1.8, .11);
    chirp(a, .02, .23, 600, 155, .155, 1.3, .065);
  }],
  break: [.6, a => {                                                              // A07
    for (const t of [0, .036, .11, .222]) {
      spray(a, t, .118, 510, 5600, .55, 6, .001);
      chirp(a, t, .23, 540 - t * 950, 130, .21);
    }
    splash(a, .29, .31, .55);
  }],
  stall: [.5, a => { chirp(a, 0, .27, 180, 38, .42); spray(a, .07, .43, 800, 3950, .42); }], // A09
  restart: [.6, a => {                                                            // A11
    for (const t of [0, .123, .22, .293]) chirp(a, t, .15, 135, 68, .28);
    chirp(a, .2, .4, 67, 205, .28, .84, .135);
    spray(a, .15, .45, 80, 1300, .47, 1.2, .13);
  }],
  hit: [.6, a => {                                                                // A12
    chirp(a, 0, .6, 117, 47, .47, 5);
    chirp(a, .007, .38, 263, 72, .38, 5);
    spray(a, 0, .41, 120, 1950, .64, 6);
  }],
  crack: [.8, a => {                                                              // A13
    for (let i = 0; i < 14; i++) {
      const t = .006 * i ** 1.76;
      spray(a, t, .079, 650, 5600, .49 - .014 * i, 6, .001);
      chirp(a, t, .123, 782 - 32 * i, 253, .145);
    }
  }],
  ducks: [3.25, a => { quack(a, 0, .236, 467); quack(a, .31, .19, 516); quack(a, 1.28, .25, 390); }], // A15
  scare: [.65, a => { quack(a, 0, .204, 518); quack(a, .183, .265, 395); quack(a, .39, .228, 593); }],
  duckDead: [.8, a => { quack(a, 0, .277, 613); chirp(a, .19, .6, 567, 47, .22, 1.3); }], // A16
  bubbles: [1.5, a => { bubbles(a, 0, 1.45, 15); spray(a, .1, 1.4, 63, 450, .31, .6, .6); }], // A17
  buffalo: [1.5, a => {
    splash(a, 0, .45);
    spray(a, .18, .46, 83, 870, .52);
    syllable(a, .24, .42, 'ụm', 119, false);
    syllable(a, .56, .93, 'bò', 99, false);
  }],
  dirty: [.5, a => { splash(a, 0, .5); chirp(a, .026, .24, 490, 82, .22); }],       // A19
  thunder: [2.9, a => {                                                          // A22
    spray(a, 0, 2.9, 28, 320, 1.3, 2, .15);
    spray(a, .42, 2.46, 43, 160, 1.2, 3, .09);
    chirp(a, .23, 1.27, 81, 41, .14);
  }],
  breath: [2, a => { for (const t of [0, .34, .84, 1.13, 1.6]) spray(a, t, .31, 450, 2100, .32, 2, .07); }], // A24
  tension: [2, a => { for (let i = 0; i < 8; i++) chirp(a, i / 4, .24, 141 + 16 * (i % 2), 96, .25); }],
  dock: [5, a => {                                                                // A25
    bell(a, .08, .88, 825, .16); bell(a, .35, .9, 1236, .1);
    for (const t of [1.32, 1.47, 3.15]) chirp(a, t, .131, 1380, 2260, .09, 1.2, .03);
  }],
  climb: [1.5, a => {                                                              // A26
    spray(a, 0, .6, 186, 1900, .41, 2, .045);
    syllable(a, .03, .48, 'phù', 246, false);
    for (let j = 0; j < 3; j++) syllable(a, .69 + j * .225, .17, 'ha', 307 - j * 23, false);
  }],
  fail: [1.5, a => {                                                               // A27
    [62, 69, 66, 61, 62].forEach((note, i) => {
      const hz = midi(note);
      chirp(a, i * .185, i === 4 ? .76 : .19, hz, i === 4 ? hz / 2 : hz * .91, .29, 2.6);
      chirp(a, i * .185, .17, hz * 2, hz * 1.9, .13);
    });
  }],
  attention: [.2, a => bell(a, 0, .2, 1250)],                                    // A30a
  slow: [.4, a => { bell(a, 0, .2, 520); bell(a, .18, .22, 349); }],              // A30b
  rescued: [.5, a => { spray(a, 0, .39, 600, 3300, .41); chirp(a, .08, .42, 241, 92, .25); }], // A33
  fall: [.82, a => { chirp(a, 0, .19, 690, 185, .19); splash(a, .164, .65, 1.42); }],
};

function render(id) {
  if (id === 'sputter') return sputter();
  if (['strings', 'flute', 'drum'].includes(id)) return music(id);
  if (id.startsWith('pull')) { // A10. Change pitch without shortening a pull.
    const out = silent(.3), pitch = .78 + .12 * Number(id.at(-1));
    spray(out, 0, .19, 370, 2700, .46);
    chirp(out, 0, .177, 190 * pitch, 750 * pitch, .21, 1.1);
    bell(out, .17, .13, 428 * pitch, .24);
    return out;
  }
  if (id.startsWith('win')) {                                                        // A28
    const out = silent(2);
    [62, 69, 74, 78, 81, 86].slice(0, 3 + Number(id.at(-1))).forEach((note, i) =>
      bell(out, [0, .21, .47, .85, 1.09, 1.33][i], .66, midi(note)));
    return out;
  }
  if (!Object.hasOwn(effects, id)) return ambience(id);
  const [seconds, fill] = effects[id], out = silent(seconds);
  fill(out);
  return out;
}

export function createAudio() {
  let ctx, mix, master, lowPass, score, voice, warning, warming, ready = false, paused = false;
  let simTime = 0, weakUntil = 0, capUntil = 0, hotStall = false, nextPull = 1;
  let lastDepth, lastMood, lastEngine, warnedRain = false, musicStart;
  const active = new Set(), loops = new Map(), bank = new Map(), lastCue = new Map();
  const opts = { master: 1, sfx: 1, voice: 1, music: 1, alert: 1, calls: 1 };
  const bus = {}, duck = {}, lingering = {};
  const now = () => ctx.currentTime;

  function gain(to, level = 1) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(to);
    return node;
  }
  function smooth(param, value, tau = .024) {
    param.setTargetAtTime(value, now(), tau);
  }
  function set(values = {}) {
    for (const name of Object.keys(opts)) {
      if (Number.isFinite(values[name])) opts[name] = clamp(values[name], name === 'alert' ? .7 : 0);
    }
    if (!ctx) return;
    for (const key of ['engine', 'world', 'ui']) smooth(bus[key].gain, opts.sfx, .008);
    for (const key of ['music', 'voice', 'alert']) smooth(bus[key].gain, opts[key], .008);
    smooth(bus.finale.gain, opts.music, .008);
    smooth(master.gain, opts.master, .008);
  }

  function makeBuffer(samples) {
    const b = ctx.createBuffer(1, samples.length, RATE);
    b.getChannelData(0).set(samples);
    return b;
  }
  function sample(id) {
    if (!bank.has(id)) bank.set(id, makeBuffer(render(id)));
    return bank.get(id);
  }
  // Build the loops between UI tasks during the initial click. No game frame
  // should need to synthesize ten seconds of music synchronously.
  async function prepare() {
    sample('sputter');
    for (const id of ['motor', 'water', 'strings', 'drum', 'flute', 'rain',
      'wind', 'vortex', 'sand', 'pipe', 'boost', 'rapid', 'dock', 'ducks']) {
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else if (typeof window !== 'undefined') await new Promise(resolve => setTimeout(resolve, 0));
      sample(id);
    }
    ready = true;
    return true;
  }
  async function unlock() {
    if (!ctx) {
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Audio) return false;
      ctx = new Audio({ latencyHint: 'interactive' });
      master = gain(ctx.destination, opts.master);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 5;
      limiter.ratio.value = 12;
      limiter.attack.value = .002;
      limiter.release.value = .12;
      limiter.connect(master);
      mix = gain(limiter);
      // The room stops the simulation during countdown and on the win screen.
      bus.ui = gain(limiter, opts.sfx);
      bus.finale = gain(limiter, opts.music);
      for (const key of ['world', 'engine', 'voice', 'music', 'alert']) {
        bus[key] = gain(mix, opts[key] ?? opts.sfx);
        duck[key] = gain(bus[key]);
      }
      score = gain(duck.music);
      lowPass = ctx.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = 3200;
      lowPass.Q.value = .55;
      lowPass.connect(duck.engine);
    }
    if (ctx.state !== 'running') await ctx.resume();
    return warming ??= prepare();
  }

  function release(v) {
    if (!active.delete(v)) return;
    if (loops.get(v.id) === v) loops.delete(v.id);
    if (voice === v) voice = null;
    if (warning === v) warning = null;
    v.src.disconnect();
    v.fader.disconnect();
    v.pan?.disconnect();
  }
  function stop(v) {
    if (!v || !active.has(v)) return;
    v.src.stop();
    release(v);
  }
  function start(id, to, level, { repeat = false, rate = 1, pan = 0, priority = 2, buffer, offset = 0 } = {}) {
    if (active.size >= 24) {
      let victim;
      for (const v of active) if (!victim || v.priority < victim.priority) victim = v;
      if (victim.priority > priority) return;
      stop(victim);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer ?? sample(id);
    src.loop = repeat;
    src.playbackRate.value = rate;
    const stereo = (pan || id === 'ducks') && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (stereo) {
      stereo.pan.value = clamp(pan, -1, 1);
      stereo.connect(to);
    }
    const fader = gain(stereo ?? to, level);
    src.connect(fader);
    const v = { src, id, fader, priority, pan: stereo, level, rate };
    active.add(v);
    if (repeat) loops.set(id, v);
    src.onended = () => release(v);
    src.start(now(), offset);
    return v;
  }

  function loop(id, to, level, rate = 1, pan = 0) {
    let v = loops.get(id);
    if (!v && level > .0001) {
      const isMusic = to === score;
      const buffer = sample(id);
      // Offset all music layers to the same downbeat even after voice stealing.
      const offset = isMusic ? (now() - musicStart) % bars : 0;
      // At saturation, cut background loops before effects and preserve hazard cues.
      const hazard = ['ducks', 'pipe', 'vortex', 'rapid'].includes(id);
      v = start(id, to, .00001, { repeat: true, rate, pan, priority: hazard ? 8 : 1, offset, buffer });
    }
    if (!v) return;
    if (level <= .0001) {
      v.quietSince ??= now();
      if (now() - v.quietSince > .35) return stop(v);
    } else v.quietSince = undefined;
    if (level !== v.level) {
      smooth(v.fader.gain, level, .044);
      v.level = level;
    }
    if (v.rate !== rate) {
      smooth(v.src.playbackRate, rate, .027);
      v.rate = rate;
    }
    if (v.pan && v.position !== pan) {
      smooth(v.pan.pan, clamp(pan, -1, 1));
      v.position = pan;
    }
  }

  // Independent automation for warnings and speech. A change to the settings
  // or the end of a sentence cannot accidentally lift an active warning duck.
  function dip(node, target, attack, holdUntil, releaseTime) {
    const p = node.gain, t = now();
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
    else {
      const level = p.value;
      p.cancelScheduledValues(t);
      p.setValueAtTime(level, t);
    }
    p.linearRampToValueAtTime(target, t + attack);
    p.setValueAtTime(target, t + max(attack, holdUntil));
    p.linearRampToValueAtTime(1, t + max(attack, holdUntil) + releaseTime);
  }

  function say(line, { shout = line?.shout, volume = 1 } = {}) {
    if (!ctx || paused || !line) return;
    const text = typeof line === 'string' ? line : line.text;
    const content = Array.isArray(text) ? text[0] : text;
    if (!content) return;
    const seconds = clamp(line.seconds ?? 1.8, .08, 2.5);
    const buffer = makeBuffer(speech(content, seconds, shout));
    stop(voice);
    voice = start('khoa', duck.voice, clamp(volume), { priority: 6, buffer }); // A31
    dip(score, .39, .06, seconds, .25);
  }

  function event(e) {
    if (!ctx || !e) return;
    const { type, kind } = e;
    if (paused && !['ui', 'count', 'call', 'win', 'fail'].includes(type)) return;
    const play = (id, dest = 'world', level = 1, rate = 1, priority = 2, gap = .05) => {
      if (now() - (lastCue.get(id) ?? -Infinity) < gap) return;
      lastCue.set(id, now());
      return start(id, duck[dest] ?? bus[dest], level,
        { rate, priority, pan: clamp(e.pan ?? 0, -1, 1) });
    };
    const causes = e.causes ?? [];
    switch (type) {
      case 'ui': play('ui', 'ui'); break;
      case 'count': play('attention', 'ui', .87, +kind === 0 || kind === 'go' ? 1.24 : .72); break;
      case 'call':
        if (opts.calls > 0) play(kind === 2 || kind === 'slow' ? 'slow' : 'attention', 'ui', opts.calls);
        break;
      case 'stroke': {
        const move = String(kind ?? '').replace(/^P1\./, '');
        play(['push', 'brace'].includes(move) ? 'push' : move === 'miss' ? 'miss' : 'stroke');
        break;
      }
      case 'push': case 'miss': play(type); break;
      case 'paddleBreak': play('break', 'world', 1, 1, 9); break;
      case 'paddleNew': play('push', 'world', .42, 1.32); break;
      case 'dipLocal': {
        const lift = kind === 'lift' || kind === false || (kind !== 'dip' && kind !== true && lastDepth >= .5);
        play(lift ? 'lift' : 'dip', 'engine', .92, 1, 3, .25);
        break;
      }
      case 'sputter': {
        if (now() - (lastCue.get('sputter') ?? -Infinity) < 1) break;
        stop(warning);
        warning = play('sputter', 'alert', 1, 1, 10, 1);
        for (const k of ['world', 'music']) dip(duck[k], 10 ** (-6 / 20), .15, 1.3, .3);
        dip(duck.voice, .2, .008, 1.3, .3);
        hotStall = causes.includes('C1');
        break;
      }
      case 'stall':
        if (causes.length) hotStall = causes.includes('C1');
        nextPull = 1;
        play('stall', 'engine');
        break;
      case 'pullLocal': case 'pull': {
        // Local feedback and its remote acknowledgement are one pull.
        if (now() - (lastCue.get('pull') ?? -Infinity) < .135) break;
        const count = round(clamp(e.count ?? e.pulls ?? (+kind || nextPull), 1, 4));
        lastCue.set('pull', now());
        play('pull' + count, 'engine', .97, 1, 4);
        nextPull = min(4, count + 1);
        break;
      }
      case 'restart':
        if (hotStall) {
          capUntil = simTime + 20;
          weakUntil = 0;
        }
        hotStall = false;
        nextPull = 1;
        play('restart', 'engine', 1, 1, 5);
        break;
      case 'weak': weakUntil = simTime + 20; break;
      case 'rescued':
        // Heat can reach 100 again before the previous second has elapsed.
        // Keep the tail until a new warning actually starts, never overlap two rhythms.
        lastCue.delete('sputter');
        if (hotStall || causes.includes('C1')) weakUntil = simTime + 20;
        hotStall = false;
        play('rescued', 'engine');
        break;
      case 'hit': play('hit', 'world', .2 + .8 * clamp((e.speed ?? 2) / 3.5), 1, 7); break;
      case 'crack': play('crack', 'world', 1, 1, 7); break;
      case 'duckScare': play('scare'); break;
      case 'duckDead': play('duckDead'); break;
      case 'buffaloRise': play(e.stage === 'bubbles' ? 'bubbles' : 'buffalo', 'world', 1, 1, 8); break;
      case 'dirty': play('dirty'); lingering.pipe = simTime + 1.6; break;
      case 'boostEnter': lingering.boost = simTime + 3; break;
      case 'rhythmRow':
        if (e.onLine && e.onPace) play('attention', 'ui', .72, 1.18);
        else play('miss', 'world', .86, .85);
        break;
      case 'vortexPhase':
        if (e.phase === 'boost') lingering.boost = simTime + 1;
        if (e.phase === 'trap' || e.phase === 'core') play('slow', 'ui', .85, e.phase === 'core' ? 1.3 : .91, 6, .4);
        break;
      case 'rapidEnter': lingering.rapid = simTime + 3; break;
      case 'rainStart':
        if (!warnedRain) play('thunder', 'world', .8, 1, 3, 6);
        warnedRain = true;
        break;
      case 'mood':
        if (e.to === 5) {
          play('breath', 'voice', .78, 1, 4, 2);
          play('tension', 'music', .64, 1, 3, 2);
        }
        break;
      case 'climbDone': play('climb', 'voice', .66); break;
      case 'fail':
        if (e.code === 'F1' || e.also?.includes('F1')) play('fall', 'world', 1, 1, 6);
        play('fail', 'finale', 1, 1, 6);
        dip(score, .2, .04, 1.5, .3);
        break;
      case 'win':
        play('win' + round(clamp(e.stars ?? 1, 1, 3)), 'finale', 1, 1, 6);
        dip(score, .16, .04, 2, .3);
        break;
    }
  }

  function frame(dt, v = {}) {
    if (!ctx) return;
    if (!!v.paused !== paused) {
      paused = !!v.paused;
      smooth(mix.gain, paused ? 0 : 1, .008);
    }
    if (!ready || paused) return;
    simTime += max(0, Number.isFinite(dt) ? dt : 0);
    const speed = clamp(abs(v.speed) / 6), water = clamp(abs(v.water) / 6);
    const depth = clamp(v.depth), heat = clamp(v.heat / 100), anger = clamp(v.anger / 100);
    // Accept normalized intensity or the signed force from a room snapshot.
    const force = abs(v.wind);
    const wind = clamp(force > 1 ? force / 135 : force);
    const rain = clamp(+v.rain), dock = clamp(+v.dockNear);
    const sand = clamp(v.sand?.points != null ? v.sand.points / 21 : +v.sand);
    const r = Number.isFinite(v.vortex) ? max(0, v.vortex) : Infinity;
    const mood = anger >= .9 ? 5 : 0;
    if (lastMood != null && mood === 5 && lastMood !== 5) event({ type: 'mood', to: 5 });
    if (lastDepth != null && (depth >= .5) !== (lastDepth >= .5)) event({ type: 'dipLocal', kind: depth >= .5 ? 'dip' : 'lift' });
    if (lastEngine !== 'restart' && v.engine === 'restart' && now() - (lastCue.get('restart') ?? -Infinity) > .6) event({ type: 'restart' });
    lastMood = mood;
    lastDepth = depth;
    lastEngine = v.engine;
    // A34 uses an engine low-pass and a 50% ceiling. A35 misses a beat.
    const capped = (v.capped ?? simTime < capUntil) && r >= 10;
    const weak = v.weak ?? simTime < weakUntil;
    const gas = min(capped ? .5 : 1, clamp(v.throttle));
    const activeMotor = ['running', 'hot', 'sputter', 'restart'].includes(v.engine);
    const cough = v.engine === 'sputter';
    const miss = weak ? (.5 + .5 * sin(15.4 * simTime)) ** 8 : 0;
    const motor = activeMotor ? (.154 + .146 * gas) * (1 - .52 * miss) * (cough ? .44 : 1) : 0;
    const rate = (.8 + .8 * gas) * (1 - .09 * miss);
    smooth(lowPass.frequency, capped ? 295 : 1440 + 1550 * gas + 320 * heat);
    loop('motor', lowPass, motor, rate);
    loop('water', duck.world, .037 + .16 * water + .1 * speed + .064 * gas * depth, .76 + .53 * speed);
    loop('sand', duck.world, sand * (.18 + .39 * speed), .71 + speed * .57);
    loop('wind', duck.world, .34 * wind, .76 + .44 * wind);
    loop('rain', duck.world, .36 * rain);
    if (Number.isFinite(v.rainIn) && v.rainIn >= 0 && v.rainIn <= 5) {
      if (!warnedRain) event({ type: 'rainStart' });
    } else if (!rain && now() - (lastCue.get('thunder') ?? -Infinity) > 6) warnedRain = false;
    // Optional map proximity signals are normalized by the caller at 45 m.
    const vortex = r <= 45 ? .16 + .84 * (1 - r / 45) : 0;
    loop('vortex', duck.world, .49 * vortex, .73 + vortex * .88);
    loop('dock', duck.world, .74 * dock);
    loop('ducks', duck.world, .65 * clamp(v.duckNear), 1, clamp(v.duckPan ?? 0, -1, 1));
    loop('pipe', duck.world, .42 * clamp(v.pipeNear ?? +(simTime < lingering.pipe)));
    loop('rapid', duck.world, .42 * clamp(v.rapidNear ?? +(simTime < lingering.rapid)));
    loop('boost', duck.world, .36 * clamp(+(v.boost ?? simTime < lingering.boost)), 1 + speed * .26);

    musicStart ??= now();
    const intensity = max(speed * .81, wind, rain, anger, vortex, v.npc === 'grip' ? 1 - .4 * clamp(v.grip) : 0);
    loop('strings', score, .38);
    loop('drum', score, .08 + .34 * intensity);
    loop('flute', score, .31 * (1 - .84 * intensity) + .09 * dock);
  }

  return { unlock, frame, event, say, set };
}

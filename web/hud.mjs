/**
 * Bảng thông tin trong chuyến. Chỉ đọc trạng thái và ghi vào HTML, và chỉ ghi
 * khi giá trị đổi để trình duyệt khỏi dàn trang lại mỗi khung.
 */
import { createSignals, practiceCue, countdown } from '../src/game/signals.mjs';
import { PULL_TARGET } from '../src/characters/starter.mjs';
const $ = id => document.getElementById(id);
const { round, max, min, ceil, floor, abs } = Math;
const MOODS = ['', 'Thong thả', 'Hơi nhăn', 'Khó chịu', 'Bực mình', 'Sắp bỏ về'];
export const NAMES = { P1: 'Điều hướng', P2: 'Điều tốc' };
const ENGINE = { running: 'Máy êm', hot: 'Máy nóng, nhả ga!', sputter: 'Lọc xọc!', dead: 'Giữ phải, giật 4 lần', pulling: 'Giật tiếp!', restart: 'Nổ máy rồi!' };
const comma = (v, d = 1) => v.toFixed(d).replace('.', ',');

/** Bài học theo vai. `done` nhìn trạng thái, đủ `need` lần thì sang bài sau. */
const LESSONS = {
  P1: [
    { text: 'Chờ đuôi lên ga. <b>Rê chuột</b> để lái, trỏ về trước để trả lái.', need: 1, done: v => abs(v.helm) > 10 && v.speed > 1 },
    { text: 'Khi xuồng có trớn, <b>bấm trái</b> lệch bên để quạt mũi qua nhanh hơn.', need: 1, done: v => v.trio.P1.clip === 'P1.row' && abs(v.trio.P1.angle) >= 15 && v.speed >= 1 },
    { text: 'Trỏ về <b>thẳng</b> và bấm trái để giảm đà xoay.', need: 1, done: v => v.trio.P1.clip === 'P1.row' && abs(v.trio.P1.angle) <= 3 },
    { text: '<b>Giữ chuột phải</b> để chống chèo trước khi va.', need: 1, done: v => v.trio.P1.state === 'brace' },
    { text: 'Sát đá hay cát, trỏ vào chỗ tựa, <b>giữ phải rồi bấm trái</b> để đẩy ra.', hold: 6 },
    { text: 'Giữ hướng vào trạm. Nhờ bạn <b>hãm về 1 m/s</b> trong 2 giây.', hold: 6 },
  ],
  P2: [
    { text: '<b>Bấm chuột trái</b> để hạ chân vịt xuống nước.', need: 1, done: v => v.trio.P2.depth > .8 },
    { text: '<b>Giữ phải</b> để lên ga, nhả sớm để tập chạy 2–2,5 m/s.', need: 1, done: v => v.speed >= 2 },
    { text: 'Mũi lo hướng. <b>Nhả ga và bấm trái</b> nhấc chân vịt để hãm.', need: 1, done: v => v.brake },
    { text: '<b>Hạ chân vịt</b> cho bạn lái rồi lên ga trở lại.', need: 1, done: v => v.trio.P2.depth > .9 && v.speed >= 1 },
    { text: 'Ga lớn thì máy nóng. <b>Nhả ga</b> trước vạch đỏ.', hold: 6 },
  ],
};

export function createHud({ store }) {
  const q = Object.fromEntries(['hud', 'boat', 'stops', 'clock', 'stars', 'cracks', 'nextstop', 'guest', 'faceframe', 'moodname', 'ducks', 'grip', 'alert', 'coach', 'oar', 'oarname', 'motor', 'motorname', 'pulls', 'cap', 'sand', 'speed', 'whirl', 'says', 'friend', 'nett', 'count', 'cursor', 'flash'].map(id => [id, $(id)]));
  const old = new Map();
  const put = (key, value, write) => { if (old.get(key) !== value) { old.set(key, value); write(value); } };
  const html = (el, v) => put(el, v, x => { el.innerHTML = x; });
  const text = (el, v) => put(el, v, x => { el.textContent = x; });
  const show = (el, on) => put(el.id + ':on', on, x => { el.style.display = x ? '' : 'none'; });
  const flag = (el, name, on) => put(el.id + '.' + name, !!on, x => el.classList.toggle(name, x));
  const bar = (key, el, v) => put(key, round(200 * v), x => { el.style.width = x / 2 + '%'; });
  const angerBar = document.querySelector('.anger i'), heatBar = document.querySelector('.heat i'), heatBox = document.querySelector('.heat'), gasBar = document.querySelector('.gas i');
  const paddleDial = document.querySelector('#oar .oar');
  const cord = $('cord'), track = $('cordTrack'), value = $('cordPower'), forceBar = track.querySelector('i');
  const target = round(PULL_TARGET * 100);
  cord.style.setProperty?.('--goal', target + '%');
  text($('cordTarget'), 'Đạt ' + target + '%');
  const cool = document.querySelector('#oar .cool'), whirlArc = document.querySelector('#whirl .go'), whirlNumber = document.querySelector('#whirl b'), dots = [...document.querySelectorAll('#pulls i')];
  heatBox.id = 'heat';

  let signal, trial = null, level = null, me = null, note = null, line = null, lesson = 0, tally = 0, since = 0, before = null, sunk = { clean: true }, weakUntil = -1, base = 0, frozen = null;

  function begin(next, role, fails, solo, drill = null) {
    clearDock(); trial = drill;
    level = next; me = role; signal = createSignals(next, role); note = line = null; before = null; weakUntil = -1; base = fails; frozen = null;
    sunk = { clean: true, fails };
    lesson = drill || next.id && store.get('lessons2')?.[role] ? 99 : 0; tally = 0; since = 0;
    rested = false;
    html(q.stops, trial ? '' : next.sections.filter(s => s.kind === 'rest' || s.kind === 'finish').map(s => `<u style="left:${100 * (s.start + s.end) / 2 / next.length}%"></u>`).join(''));
    flag(q.oar, 'mine', role === 'P1'); flag(q.motor, 'mine', role === 'P2');
    text(q.friend, NAMES[role] + (drill ? ' · Lái thử · Esc để dừng' : solo ? ' · Bạn Máy cùng chơi' : ''));
  }
  const say = (message, seconds = 2.2, { loud = false } = {}) => { note = { message, until: performance.now() + 1000 * seconds, loud }; };
  const speak = (who, message, seconds, shout) => { line = { who, message, shout, until: performance.now() + 1000 * seconds }; };

  const checkpoint = $('checkpoint'), mooring = $('mooring'), cue = $('cue');
  let rested = false, badgeTime = 0;
  function clearDock() { badgeTime = 0; checkpoint.hidden = mooring.hidden = true; flag(checkpoint, 'aside', false); }
  function saved(map, section, preview = false, win = false) {
    const total = map.sections.filter(s => s.kind === 'segment').length;
    const n = win ? total : section / 2;
    checkpoint.querySelector('strong').textContent = win ? 'Về đích!' : 'Xong chặng ' + n + '/' + total;
    checkpoint.querySelector('span').textContent = (preview ? 'Xem thử · ' : '') + (win ? 'Đã cập bến' : 'Đã lưu tại trạm ' + n);
    checkpoint.hidden = false; badgeTime = 2.55;
  }
  function dock(v, count, dt, preview = false) {
    badgeTime = max(0, badgeTime - dt);
    const hide = badgeTime <= 0 || !!count;
    if (checkpoint.hidden !== hide) checkpoint.hidden = hide;
    const finish = v.zone === 'finish', done = v.moored >= 2;
    const showGauge = !count && (finish || v.zone === 'rest') && !(done || (!preview && !finish && rested && !v.cracks));
    if (mooring.hidden === showGauge) mooring.hidden = !showGauge;
    if (!showGauge) return;
    const fast = v.speed > 1;
    flag(mooring, 'fast', fast);
    const task = finish ? 'Cập bến' : 'Nghỉ và vá xuồng';
    text(mooring.firstElementChild, fast ? (me === 'P1' && !preview ? 'Giữ hướng, gọi bạn hãm xuống 1 m/s' : preview ? 'Hãm xuống 1 m/s' : v.trio.P2.depth > .5 ? 'Nhả ga, nhấc chân vịt để hãm' : 'Nhả ga, chờ xuống 1 m/s') : task + ' · ' + comma(v.moored) + ' / 2 s');
    bar('dock', mooring.querySelector('i'), min(1,v.moored/2));
  }
  function coach(v, dt) {
    if (!level.id) {
      const prompt = practiceCue(v, me, rested);
      if (prompt) return prompt;
    }
    const list = LESSONS[me];
    if (lesson >= list.length || !before) return '';
    const l = list[lesson]; since += dt;
    if (l.done?.(v, before)) tally++;
    if (l.done ? tally >= l.need || since > 45 : since > l.hold) { lesson++; tally = 0; since = 0; if (lesson >= list.length) store.set('lessons2', { ...store.get('lessons2'), [me]: true }); }
    // Ở Bến tập, bài phanh vào trạm xuất hiện theo vị trí trong practice().
    if (!level.id && me === 'P1' && lesson === list.length - 1) return '';
    return list[lesson]?.text ?? '';
  }

  /** Cảnh báo to nhất lúc này, hoặc rỗng. */
  function warning(v, gas) {
    const { P1, P2, NPC } = v.trio, on = (message, loud = true, pulse = false) => ({ message, loud, pulse });
    if (P2.state === 'sputter') return on(me === 'P1' ? 'Máy lọc xọc! Giữ mũi thẳng' : P2.causes.includes('C1') && P2.causes.length === 1 && !P2.weak ? 'THẢ GA!' : 'MÁY SẮP CHẾT!', true, true);
    if (v.sand.tail && !['dead', 'pulling', 'restart'].includes(P2.state)) {
      if (me === 'P1') return on('Đuôi vướng! Trỏ vào nước sâu, giữ chuột trái để quạt', false);
      return on(gas ? 'Đuôi vướng! Nhả ga trước' : P2.depth > .5
        ? 'Đuôi vướng! Bấm trái nhấc chân vịt' : 'Giữ chân vịt trên nước, chờ bạn quạt ra', false);
    }
    if (NPC.state === 'grip') return on(me === 'P1' ? 'Khoa đang bám! Lái vào trạm' : 'Khoa đang bám! Giảm tốc chờ vào trạm');
    if (NPC.state === 'climb') return on(`Khoa đang leo (${min(3, floor(NPC.climb) + 1)}/3). Giữ xuồng chậm`, false);
    if (['dead', 'pulling'].includes(P2.state)) return on(me === 'P2'
      ? `Giữ chuột phải, giật mạnh tới vạch xanh (${P2.pulls}/4)`
      : `Máy chết! Chèo giữ hướng, chờ ${NAMES.P2} giật dây`, false);
    if (v.sand.points > 0) {
      const tip = me === 'P1' ? 'Trỏ vào cát, giữ phải rồi bấm trái để đẩy'
        : P2.depth >= .5 ? 'Nhả ga, nhấc chân vịt để bạn đẩy' : 'Đã nhấc chân vịt. Nhả ga, chờ bạn đẩy';
      return on(`Đáy chạm cát ${round(100 * v.sand.points / 21)}%. ${tip}`, v.sand.points >= 13);
    }
    if (me === 'P2' && gas && P2.depth < .5 && P2.throttle > .15 &&
      ['running', 'hot'].includes(P2.state)) return on('Chân vịt còn trên không! Bấm chuột trái để hạ', true);
    if (P1.state === 'broken' && me === 'P1') return on('Chèo gãy! Giữ trái để quạt bằng tay, tới trạm lấy chèo mới', false);
    return null;
  }

  function starter(e, cursor) {
    const mine = me === 'P2', phase = mine && cursor?.pullPhase;
    const done = e.state === 'restart', good = done || e.clip === 'P2.pull';
    const short = phase === 'short' || e.clip === 'P2.weakPull';
    const power = !done && phase && phase !== 'ready' ? cursor.pullPower : e.pullPower;
    const percent = floor((power || 0) * 100 + 1e-6);
    bar('cord', forceBar, percent / 100);
    put('cord-value', percent, n => track.setAttribute?.('aria-valuenow', n));
    text(value, percent + '%');
    flag(cord, 'good', good && !short);
    flag(cord, 'short', short);
    if (done) return 'Đủ 4 nấc · Máy đã nổ!';
    if (!mine) return 'Máy tắt · Đã kéo ' + e.pulls + '/4';
    if (phase === 'wait') return 'Dừng chuột để lấy đà';
    if (short) return 'Hụt lực · Kéo dài hơn';
    if (good) return 'Đạt ' + e.pulls + '/4 · Đang thu dây';
    if (phase === 'recoil') return 'Đang thu dây';
    if (phase === 'draw') return 'Kéo thẳng một nhịp';
    return cursor?.right ? 'Sẵn sàng · Kéo nhanh' : 'Giữ phải để nắm dây';
  }

  function draw(v, dt, { cursor, straight, solo, silent, count }) {
    const { P1, P2, NPC } = v.trio, now = performance.now();
    if (v.zone !== 'rest') rested = false;
    else if (v.moored >= 2) rested = true;
    dock(v, count, dt);
    const progress = trial?.starter ? (['restart','running'].includes(P2.state) ? 1 : P2.pulls / 4)
      : trial ? max(0,min(1,(v.s - trial.start) / (trial.end - trial.start))) : v.s / level.length;
    put('boat', round(1000 * progress), x => { q.boat.style.left = x / 10 + '%'; });
    // Trạm hoặc bến gần nhất phía trước.
    const next = level.sections.find(s => (s.kind === 'rest' || s.kind === 'finish') && s.end > v.s);
    text(q.nextstop, next ? (v.s >= next.start ? (next.kind === 'finish' ? 'Tới bến' : 'Trạm nghỉ') : `${next.kind === 'finish' ? 'Bến đến' : 'Trạm nghỉ'} còn ${5 * ceil((next.start - v.s) / 5)} m`) : '');
    const trip = v.clock + 10 * base, stamp = s => { const n = round(s); return `${floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };   // làm tròn như thẻ kết quả
    const limit = trial ? trial.limit : level.id >= 3 ? level.deadline : null;
    const time = trial ? floor((v.tick - (trial.initialTick ?? 0))/60) : trip;
    text(q.clock, limit ? stamp(time) + ' / ' + stamp(limit) : stamp(v.clock));
    flag(q.clock, 'late', !trial && (v.late || (limit && trip > limit)));
    const two = sunk.clean && !(level.id >= 3 && trip > level.deadline), three = two && !base && !v.ducksKilled && v.anger <= 40 && (level.id !== 1 || v.rhythm.passed !== 15 || v.rhythm.pair);
    html(q.stars, level.id ? `<b>★</b>${two ? '<b>★</b>' : '<i>★</i>'}${three ? '<b>★</b>' : '<i>★</i>'}` : '');
    text(q.cracks, v.cracks ? `Nứt ${v.cracks}/3` : '');

    bar('anger', angerBar, v.anger / 100); put('angertone', v.anger >= 90 ? 3 : v.anger >= 70 ? 2 : v.anger >= 35 ? 1 : 0, x => { angerBar.style.background = ['var(--leaf)', 'var(--sun)', 'var(--p1)', 'var(--red)'][x]; });
    text(q.moodname, `${['grip', 'climb', 'fall'].includes(NPC.state) ? 'Hoảng!' : MOODS[NPC.mood] ?? ''} · Giận ${round(v.anger)}`); text(q.ducks, v.ducksKilled ? `Vịt ${v.ducksKilled}/3` : '');
    const holding = NPC.state === 'grip' || NPC.state === 'climb'; show(q.grip, holding); flag(q.guest, 'shaky', NPC.state === 'grip');
    if (holding) { text(q.grip.firstElementChild, NPC.state === 'grip' ? 'Sức bám' : 'Đang leo'); bar('grip', q.grip.querySelector('i'), NPC.state === 'grip' ? NPC.grip : NPC.climb / 3); }

    const full = P1.pushCooldown > 0 ? .8 : .625, left = max(P1.rowCooldown, P1.pushCooldown);
    put('cool', round(100 * (1 - min(1, left / full))), x => { cool.style.strokeDashoffset = 100 - x; });
    put('helm', round(v.helm), angle => { paddleDial.style.rotate = angle + 'deg'; });
    flag(q.oar, 'broken', P1.state === 'broken'); flag(q.oar, 'up', P1.state === 'brace');
    const stroke = P1.clip === 'P1.reverse' ? 'Ghìm mũi' : P1.clip === 'P1.row'
      ? abs(P1.angle) <= 3 ? 'Ghìm mũi' : P1.angle > 0 ? 'Chèo trái' : 'Chèo phải' : null;
    const broken = P1.clip === 'P1.paddle' ? (P1.side > 0 ? 'Quạt tay trái' : 'Quạt tay phải') : 'Chèo gãy';
    text(q.oarname, { broken, brace: 'Đang chống', push: P1.clip === 'P1.miss' ? 'Hụt điểm tựa' : 'Đẩy!' }[P1.state] ?? stroke ?? (left > 0 ? 'Hồi chèo' : abs(v.helm) >= 3 ? (v.helm > 0 ? 'Trái ' : 'Phải ') + round(abs(v.helm)) + '°' : 'Thẳng'));

    bar('heat', heatBar, v.heat / 100); flag(heatBox, 'hot', P2.state === 'hot' || v.heat >= 75); flag(heatBox, 'warm', v.heat >= 65 && v.heat < 75 && P2.state !== 'hot'); bar('gas', gasBar, P2.throttle); show(q.cap, P2.capped);
    const stopped = ['dead', 'pulling', 'restart'].includes(P2.state);
    flag(q.motor, 'dead', stopped);
    flag(q.hud, 'cord-active', stopped && me === 'P2');
    dots.forEach((d, i) => put('dot' + i, i < P2.pulls || P2.state === 'restart', x => d.classList.toggle('on', x)));
    text(q.motorname, stopped ? starter(P2, cursor) : v.sand.tail && P2.depth <= .5 && ['running', 'hot'].includes(P2.state) ? 'Giữ chân vịt trên nước' :
      P2.state === 'running' ? (P2.weak ? 'Máy yếu, đừng để nóng' : v.brake ? me === 'P1' ? 'Đuôi đang hãm' : 'Đang hãm · Hạ để đi' : P2.depth < .5 ? 'Chân vịt đang nhấc' : 'Chân vịt dưới nước') : ENGINE[P2.state]);

    show(q.sand, v.sand.points > 0); if (v.sand.points > 0) { bar('sand', q.sand.querySelector('i'), v.sand.points / 21); flag(q.sand, 'bad', v.sand.points >= 13); text(q.sand.firstElementChild, v.sand.hard > 0 ? `Mắc cạn sau ${comma(max(0, 1 - v.sand.hard))} giây` : 'Đáy trên cát'); }
    // Mốc cập bến được tính theo bờ. Ngưỡng làm Khoa giận dùng vận tốc nhỏ hơn.
    text(q.speed, comma(v.speed) + ' m/s'); flag(q.speed, 'fast', min(v.speed, v.water) > 4.5);
    const whirl = v.vortex, inCore = whirl.core > 0 && whirl.grace > 0;
    const duration = inCore ? whirl.grace : whirl.limit;
    const elapsed = inCore ? whirl.core : whirl.trap;
    show(q.whirl, elapsed > 0 && duration > 0);
    if (elapsed > 0 && duration > 0) {
      put('arc', round(100 * elapsed / duration), x => { whirlArc.style.strokeDasharray = `${x} 100`; });
      text(whirlNumber, countdown(duration - elapsed));
    }
    const urgent = warning(v, cursor?.right);
    flag(checkpoint, 'aside', !!urgent);
    const w = urgent ?? (checkpoint.hidden && note && now < note.until ? { message: note.message, loud: note.loud } : null);
    const info = !count && checkpoint.hidden && mooring.hidden ? signal(v) : null;
    cue.hidden = !info;
    if (info) {
      put('cue-tone', info.tone, value => { cue.dataset.tone = value; });
      text(cue.firstElementChild, info.badge);
      text(cue.querySelector('strong'), info.title + ' · ' + info.status);
      text(cue.querySelector('span'), info.action);
      text(cue.lastElementChild, info.detail);
    }
    flag(q.alert, 'below', !!info);
    text(q.alert, w && !count ? w.message : ''); flag(q.alert, 'soft', !w?.loud); flag(q.alert, 'pulse', w?.pulse);
    const tip = info || w || count || !checkpoint.hidden || !mooring.hidden ? '' : coach(v, dt); html(q.coach, tip); before = v;
    talk();
    text(q.count, count || ''); show(q.nett, false); flag(q.nett, 'on', silent); if (silent) q.nett.style.display = '';
    if (cursor) {
      // Dịch riêng để scale khi bấm chỉ thu vòng ngắm, giữ nguyên tọa độ tâm.
      q.cursor.style.translate = `${cursor.x}px ${cursor.y}px`;
      flag(q.cursor, 'down', cursor.left); flag(q.cursor, 'hold', cursor.right); flag(q.cursor, 'straight', straight);
    }
    void solo;
  }
  function talk() {
    const on = line && performance.now() < line.until;
    put('says', on ? line.who + '|' + line.message : '', () => { q.says.replaceChildren(); if (on) { const b = document.createElement('b'); b.textContent = line.who + ': '; q.says.append(b, line.message); } });
    flag(q.says, 'shout', on && line.shout);
  }
  /** Viền khung mặt khớp đúng cỡ khung vừa vẽ, kể cả lúc xem lại. */
  const frame = portrait => put('guestbox', round(portrait?.size ?? 200), x => { q.guest.style.width = x + 'px'; q.faceframe.style.height = x + 'px'; });
  return { begin, draw, frame, say, speak, talk, saved, dock, clearDock, watching: on => flag(q.hud, 'watching', on), clear: () => { text(q.count, ''); text(q.alert, ''); html(q.coach, ''); cue.hidden = true; },
    /** Trả về true khi lần này làm mất sao hai. Bến tập và màn 1 không tính cửa gắt. */
    gate: ok => { const lost = !ok && sunk.clean && level.id > 1; if (lost) sunk.clean = false; return lost; },
    gatesFrom: gates => { sunk.clean = level.id <= 1 || !Object.values(gates ?? {}).some(g => g === 'bypass' || g === 'touched'); },
    flash() { q.flash.classList.add('on'); setTimeout(() => q.flash.classList.remove('on'), 120); },
    weak() { q.pulls.classList.remove('weak'); void q.pulls.offsetWidth; q.pulls.classList.add('weak'); } };
}

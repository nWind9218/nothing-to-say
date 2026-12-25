/**
 * Bảng thông tin trong chuyến. Chỉ đọc trạng thái và ghi vào HTML, và chỉ ghi
 * khi giá trị đổi để trình duyệt khỏi dàn trang lại mỗi khung.
 */
const $ = id => document.getElementById(id);
const { round, max, min, ceil, floor, abs } = Math;
const MOODS = ['', 'Thong thả', 'Hơi nhăn', 'Khó chịu', 'Bực mình', 'Sắp bỏ về'];
export const NAMES = { P1: 'Điều hướng', P2: 'Điều tốc' };
const ENGINE = { running: 'Máy êm', hot: 'Máy nóng, nhả ga!', sputter: 'Lọc xọc!', dead: 'Giữ phải, giật 4 lần', pulling: 'Giật tiếp!', restart: 'Nổ máy rồi!' };
const comma = (v, d = 1) => v.toFixed(d).replace('.', ',');

/** Bài học theo vai. `done` nhìn trạng thái, đủ `need` lần thì sang bài sau. */
const LESSONS = {
  P1: [
    { text: 'Trỏ <b>thẳng tới</b> và bấm trái để đẩy xuồng đi.', need: 1, done: v => v.trio.P1.clip === 'P1.row' && abs(v.trio.P1.angle) < 5 },
    { text: 'Trỏ <b>chếch sang một bên</b> và bấm trái để đưa mũi xuồng về phía đó.', need: 1, done: v => v.trio.P1.clip === 'P1.row' && abs(v.trio.P1.angle) >= 15 },
    { text: 'Đưa con trỏ <b>ra sau lưng</b> rồi bấm trái để chèo lùi, xuồng chậm lại.', need: 1, done: v => v.trio.P1.clip === 'P1.reverse' },
    { text: '<b>Giữ chuột phải</b> để chống chèo. Làm trước khi va thì đỡ được đá.', need: 1, done: v => v.trio.P1.state === 'brace' },
    { text: 'Sát đá hay cát, trỏ vào chỗ tựa, <b>giữ phải rồi bấm trái</b> để đẩy ra.', hold: 6 },
    { text: 'Trước khi vào trạm, <b>chèo lùi</b>. Giữ tốc độ không quá 1 m/s trong trạm 2 giây.', hold: 6 },
  ],
  P2: [
    { text: '<b>Bấm chuột trái</b> để hạ chân vịt xuống nước.', need: 1, done: v => v.trio.P2.depth > .8 },
    { text: '<b>Giữ phải</b> để lên ga, nhả sớm để tập chạy 2–2,5 m/s.', need: 1, done: v => v.speed >= 2 },
    { text: 'Máy chỉ đẩy thẳng. <b>Bấm trái nhấc chân vịt</b> cho xuồng chậm lại, bạn chèo dễ quay mũi.', need: 1, done: (v, before) => before.trio.P2.depth >= .5 && v.trio.P2.depth < .5 },
    { text: 'Ga lớn thì máy nóng. <b>Nhả ga</b> trước khi thanh Nhiệt chạm vạch đỏ.', hold: 6 },
    { text: 'Gần trạm nghỉ hoặc bến đến, <b>nhả ga và nhấc chân vịt</b> để bạn chèo hãm xuồng.', hold: 6 },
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
  const cool = document.querySelector('#oar .cool'), whirlArc = document.querySelector('#whirl .go'), whirlNumber = document.querySelector('#whirl b'), dots = [...document.querySelectorAll('#pulls i')];
  heatBox.id = 'heat';

  let level = null, me = null, note = null, line = null, lesson = 0, tally = 0, since = 0, before = null, sunk = { clean: true }, weakUntil = -1, base = 0, frozen = null;

  function begin(next, role, fails, solo) {
    level = next; me = role; note = line = null; before = null; weakUntil = -1; base = fails; frozen = null;
    sunk = { clean: true, fails };
    lesson = next.id && store.get('lessons')?.[role] ? 99 : 0; tally = 0; since = 0;
    rested = false;
    html(q.stops, next.sections.filter(s => s.kind === 'rest' || s.kind === 'finish').map(s => `<u style="left:${100 * (s.start + s.end) / 2 / next.length}%"></u>`).join(''));
    flag(q.oar, 'mine', role === 'P1'); flag(q.motor, 'mine', role === 'P2');
    text(q.friend, solo ? '' : `Bạn là ${NAMES[role]}`);
  }
  const say = (message, seconds = 2.2, { loud = false } = {}) => { note = { message, until: performance.now() + 1000 * seconds, loud }; };
  const speak = (who, message, seconds, shout) => { line = { who, message, shout, until: performance.now() + 1000 * seconds }; };

  let rested = false;
  function practice(v) {
    const rower = me === 'P1', s = v.s;
    if (s >= 282 || (s >= 154 && s < 170)) return rower
      ? 'Cờ phía trước! <b>Trỏ ra sau, bấm trái</b> để hãm. Vào giữa hai cờ với tốc độ tối đa 1 m/s.'
      : 'Cờ phía trước! <b>Nhả ga, nhấc chân vịt</b> để bạn chèo hãm. Vào trạm ở 1 m/s trở xuống.';
    if (v.zone === 'rest') {
      if (rested) return rower ? 'Chèo thẳng rời trạm. Sắp tới cua trái.' : 'Hạ chân vịt nếu đang nhấc, lên ga nhẹ để rời trạm.';
      return rower ? 'Đã lưu. Chèo lùi để hãm, giữ tối đa 1 m/s trong 2 giây.' : 'Đã lưu. Nhả ga, giữ tối đa 1 m/s trong 2 giây để vá xuồng.';
    }
    if (s >= 243) return rower
      ? 'Luồn giữa hai phao, chờ đuôi qua rồi đổi hướng. Cửa đá ở màn 1 còn có lối vòng.'
      : 'Luồn giữa hai phao. <b>Nhả ga</b> cho bạn kịp đổi hướng. Cửa đá ở màn 1 còn có lối vòng.';
    if (s >= 200) return rower
      ? '<b>Chèo chếch trái</b> vào cua, trả dần về thẳng. Chừa chỗ cho đuôi tránh đá.'
      : 'Cua trái! <b>Nhả ga, nhấc chân vịt</b> cho bạn chèo quay mũi. Hết cua thì hạ lại.';
    if (s >= 130) return rower
      ? 'Thử đẩy khỏi cát. <b>Trỏ sang mép cát bên phải, giữ phải rồi bấm trái</b> khi mũi ở sát bãi.'
      : 'Bãi cát bên phải. <b>Nhả ga</b>, giữ giữa luồng cho bạn tập đẩy. Chạm cát thì nhấc chân vịt.';
    if (s >= 96) return rower
      ? 'Né đàn vịt. Gặp xoáy ở màn 1, đi lối ngoài. Trước ghềnh ngược, giữ thẳng và lấy đà.'
      : 'Gần đàn vịt thì bớt ga. Gặp xoáy ở màn 1, chờ bạn chèo ra lối ngoài. Trước ghềnh ngược, lên ga lấy đà.';
    if (s >= 67) return rower ? 'Đá bên trái. Chèo lệch phải để né, <b>giữ phải</b> trước khi va.' : 'Đá bên trái. <b>Nhả ga</b> cho bạn chèo né sang phải.';
    return '';
  }
  function coach(v, dt) {
    if (!level.id) {
      const prompt = practice(v);
      if (prompt) return prompt;
    }
    const list = LESSONS[me];
    if (lesson >= list.length || !before) return '';
    const l = list[lesson]; since += dt;
    if (l.done?.(v, before)) tally++;
    if (l.done ? tally >= l.need || since > 45 : since > l.hold) { lesson++; tally = 0; since = 0; if (lesson >= list.length) store.set('lessons', { ...store.get('lessons'), [me]: true }); }
    // Ở Bến tập, bài phanh vào trạm xuất hiện theo vị trí trong practice().
    if (!level.id && lesson === list.length - 1) return '';
    return list[lesson]?.text ?? '';
  }

  /** Cảnh báo to nhất lúc này, hoặc rỗng. */
  function warning(v, gas) {
    const { P1, P2, NPC } = v.trio, on = (message, loud = true, pulse = false) => ({ message, loud, pulse });
    if (P2.state === 'sputter') return on(P2.causes.includes('C1') && P2.causes.length === 1 && !P2.weak ? 'THẢ GA!' : 'MÁY SẮP CHẾT!', true, true);
    if (NPC.state === 'grip') return on('Khoa đang bám! Chậm lại, đưa vào trạm');
    if (NPC.state === 'climb') return on(`Khoa đang leo (${min(3, floor(NPC.climb) + 1)}/3). Giữ xuồng chậm`, false);
    if (['dead', 'pulling'].includes(P2.state)) return on(me === 'P2' ? `Máy chết! Giữ chuột phải và giật mạnh (${P2.pulls}/4)` : `Máy chết! Chèo giữ hướng, chờ ${NAMES.P2} giật dây`, false);
    if (v.sand.points > 0) {
      const tip = me === 'P1' ? 'Trỏ vào cát, giữ phải rồi bấm trái để đẩy'
        : P2.depth >= .5 ? 'Nhả ga, nhấc chân vịt để bạn đẩy' : 'Đã nhấc chân vịt. Nhả ga, chờ bạn đẩy';
      return on(`Đáy chạm cát ${round(100 * v.sand.points / 21)}%. ${tip}`, v.sand.points >= 13);
    }
    if (v.zone === 'finish' && v.moored < 2) return on('Tới bến! Giữ tốc độ không quá 1 m/s trong 2 giây', false);
    if (v.zone === 'rest' && !rested && v.moored > 0 && v.moored < 2) return on('Đã lưu. Giữ tối đa 1 m/s trong 2 giây để vá xuồng.', false);
    if (me === 'P2' && gas && P2.depth < .5 && P2.throttle > .15 &&
      ['running', 'hot'].includes(P2.state)) return on('Chân vịt còn trên không! Bấm chuột trái để hạ', true);
    if (P1.state === 'broken' && me === 'P1') return on('Chèo gãy! Quạt tạm bằng nón, tới trạm có chèo mới', false);
    return null;
  }

  function draw(v, dt, { cursor, straight, solo, silent, count }) {
    const { P1, P2, NPC } = v.trio, now = performance.now();
    if (v.zone !== 'rest') rested = false;
    else if (v.moored >= 2) rested = true;
    put('boat', round(1000 * v.s / level.length), x => { q.boat.style.left = x / 10 + '%'; });
    // Trạm hoặc bến gần nhất phía trước.
    const next = level.sections.find(s => (s.kind === 'rest' || s.kind === 'finish') && s.end > v.s);
    text(q.nextstop, next ? (v.s >= next.start ? (next.kind === 'finish' ? 'Tới bến' : 'Trạm nghỉ') : `${next.kind === 'finish' ? 'Bến đến' : 'Trạm nghỉ'} còn ${5 * ceil((next.start - v.s) / 5)} m`) : '');
    const trip = v.clock + 10 * base, stamp = s => { const n = round(s); return `${floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };   // làm tròn như thẻ kết quả
    text(q.clock, level.deadline && level.id >= 3 ? `${stamp(trip)} / ${stamp(level.deadline)}` : stamp(v.clock)); flag(q.clock, 'late', v.late || (level.id >= 3 && level.deadline && trip > level.deadline));
    const two = sunk.clean && !(level.id >= 3 && trip > level.deadline), three = two && !base && !v.ducksKilled && v.anger <= 40;
    html(q.stars, level.id ? `<b>★</b>${two ? '<b>★</b>' : '<i>★</i>'}${three ? '<b>★</b>' : '<i>★</i>'}` : '');
    text(q.cracks, v.cracks ? `Nứt ${v.cracks}/3` : '');

    bar('anger', angerBar, v.anger / 100); put('angertone', v.anger >= 90 ? 3 : v.anger >= 70 ? 2 : v.anger >= 35 ? 1 : 0, x => { angerBar.style.background = ['var(--leaf)', 'var(--sun)', 'var(--p1)', 'var(--red)'][x]; });
    text(q.moodname, `${['grip', 'climb', 'fall'].includes(NPC.state) ? 'Hoảng!' : MOODS[NPC.mood] ?? ''} · Giận ${round(v.anger)}`); text(q.ducks, v.ducksKilled ? `Vịt ${v.ducksKilled}/3` : '');
    const holding = NPC.state === 'grip' || NPC.state === 'climb'; show(q.grip, holding); flag(q.guest, 'shaky', NPC.state === 'grip');
    if (holding) { text(q.grip.firstElementChild, NPC.state === 'grip' ? 'Sức bám' : 'Đang leo'); bar('grip', q.grip.querySelector('i'), NPC.state === 'grip' ? NPC.grip : NPC.climb / 3); }

    const full = P1.pushCooldown > 0 ? .8 : .625, left = max(P1.rowCooldown, P1.pushCooldown);
    put('cool', round(100 * (1 - min(1, left / full))), x => { cool.style.strokeDashoffset = 100 - x; });
    flag(q.oar, 'broken', P1.state === 'broken'); flag(q.oar, 'up', P1.state === 'brace');
    const stroke = P1.clip === 'P1.reverse' ? 'Chèo hãm' : P1.clip === 'P1.row'
      ? abs(P1.angle) < 5 ? 'Chèo tiến' : P1.angle > 0 ? 'Chèo trái' : 'Chèo phải' : null;
    text(q.oarname, { broken: 'Chèo gãy', brace: 'Đang chống', push: P1.clip === 'P1.miss' ? 'Hụt điểm tựa' : 'Đẩy!' }[P1.state] ?? stroke ?? (left > 0 ? 'Lấy đà' : 'Chèo được'));

    bar('heat', heatBar, v.heat / 100); flag(heatBox, 'hot', P2.state === 'hot' || v.heat >= 75); flag(heatBox, 'warm', v.heat >= 65 && v.heat < 75 && P2.state !== 'hot'); bar('gas', gasBar, P2.throttle); show(q.cap, P2.capped);
    flag(q.motor, 'dead', ['dead', 'pulling', 'restart'].includes(P2.state)); dots.forEach((d, i) => put('dot' + i, i < P2.pulls || P2.state === 'restart', x => d.classList.toggle('on', x)));
    text(q.motorname, P2.state === 'running' ? (P2.weak ? 'Máy yếu, đừng để nóng' : P2.depth < .5 ? 'Chân vịt đang nhấc' : 'Chân vịt dưới nước') : me === 'P1' && ['dead', 'pulling'].includes(P2.state) ? 'Máy chết, chờ giật dây' : ENGINE[P2.state]);

    show(q.sand, v.sand.points > 0); if (v.sand.points > 0) { bar('sand', q.sand.querySelector('i'), v.sand.points / 21); flag(q.sand, 'bad', v.sand.points >= 13); text(q.sand.firstElementChild, v.sand.hard > 0 ? `Mắc cạn sau ${comma(max(0, 1 - v.sand.hard))} giây` : 'Đáy trên cát'); }
    // Mốc cập bến được tính theo bờ. Ngưỡng làm Khoa giận dùng vận tốc nhỏ hơn.
    text(q.speed, comma(v.speed) + ' m/s'); flag(q.speed, 'fast', min(v.speed, v.water) > 4.5);
    show(q.whirl, v.vortex.trap > 0); if (v.vortex.trap > 0) { put('arc', round(100 * v.vortex.trap / 8), x => { whirlArc.style.strokeDasharray = `${x} 100`; }); text(whirlNumber, ceil(8 - v.vortex.trap)); }

    const w = warning(v, cursor?.right) ?? (note && now < note.until ? { message: note.message, loud: note.loud } : null);
    text(q.alert, w && !count ? w.message : ''); flag(q.alert, 'soft', !w?.loud); flag(q.alert, 'pulse', w?.pulse);
    const tip = w || count ? '' : coach(v, dt); html(q.coach, tip); before = v;
    talk();
    text(q.count, count || ''); show(q.nett, false); flag(q.nett, 'on', silent); if (silent) q.nett.style.display = '';
    if (cursor) { q.cursor.style.transform = `translate(${cursor.x}px,${cursor.y}px)`; flag(q.cursor, 'down', cursor.left); flag(q.cursor, 'hold', cursor.right); flag(q.cursor, 'straight', straight); }
    void solo;
  }
  function talk() {
    const on = line && performance.now() < line.until;
    put('says', on ? line.who + '|' + line.message : '', () => { q.says.replaceChildren(); if (on) { const b = document.createElement('b'); b.textContent = line.who + ': '; q.says.append(b, line.message); } });
    flag(q.says, 'shout', on && line.shout);
  }
  /** Viền khung mặt khớp đúng cỡ khung vừa vẽ, kể cả lúc xem lại. */
  const frame = portrait => put('guestbox', round(portrait?.size ?? 200), x => { q.guest.style.width = x + 'px'; q.faceframe.style.height = x + 'px'; });
  return { begin, draw, frame, say, speak, talk, watching: on => flag(q.hud, 'watching', on), clear: () => { text(q.count, ''); text(q.alert, ''); html(q.coach, ''); },
    /** Trả về true khi lần này làm mất sao hai. Bến tập và màn 1 không tính cửa gắt. */
    gate: ok => { const lost = !ok && sunk.clean && level.id > 1; if (lost) sunk.clean = false; return lost; },
    gatesFrom: gates => { sunk.clean = level.id <= 1 || !Object.values(gates ?? {}).some(g => g !== 'clean'); },
    flash() { q.flash.classList.add('on'); setTimeout(() => q.flash.classList.remove('on'), 120); },
    weak() { q.pulls.classList.remove('weak'); void q.pulls.offsetWidth; q.pulls.classList.add('weak'); } };
}

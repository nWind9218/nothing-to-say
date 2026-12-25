/**
 * Điều phối máy khách: màn chào, sảnh, chuyến đi, thua, kết quả.
 *
 * Máy khách không tự mô phỏng. Nó nhận trạng thái 30 gói mỗi giây, vẽ lùi lại
 * một chút để nội suy, và gửi thao tác chuột 60 lần mỗi giây.
 */
import { createRiver, findLevel, clamp } from '/src/game/river.mjs';
import { levelFor, training } from '/src/game/training.mjs';
import { LEVEL_TEXT, failCard, winText } from '/src/game/text.mjs';
import { createTrio } from '/src/characters/actions.mjs';
import { openState, packInput, packState } from '/src/net/protocol.mjs';
import { createInput } from './input.mjs';
import { createHud, NAMES } from './hud.mjs';
import { online, practice } from './net.mjs';
import { createWorld } from './world.mjs';
import { createTour, routeShape } from './tour.mjs';

const { min, max, hypot, abs, round } = Math;
const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
const store = { get(k) { try { return JSON.parse(localStorage.getItem('nts:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('nts:' + k, JSON.stringify(v)); } catch { /* chế độ riêng tư */ } } };
// ?test: mở hai ghế trong một trình duyệt, không dừng khi mất tiêu điểm.
const testing = new URLSearchParams(location.search).has('test') && 'test' + new URLSearchParams(location.search).get('test');
const FAIL = { freeze: .6, replay: 3 };
const TEXTS = [{ id: 0, name: 'Bến tập', goal: 'Làm quen tay chuột trên khúc sông 330 m.', tip: 'Mũi lái, đuôi giữ ga. Tập ghé trạm rồi cập bến.' }, ...LEVEL_TEXT];
const KICK = { version: 'Bản game vừa cập nhật. Tải lại trang nhé.', busy: 'Bạn tạo phòng hơi nhanh. Đợi một phút rồi thử lại.', link: 'Link mời bị thiếu hoặc sai. Nhờ bạn gửi lại.', gone: 'Phòng này đã đóng. Tạo phòng mới nhé.',
  full: 'Xuồng đủ hai người rồi.', moved: 'Bạn đang chơi ở cửa sổ khác.', flood: 'Kết nối gửi quá nhiều dữ liệu. Tải lại trang nhé.', broken: 'Phòng gặp lỗi. Tạo phòng mới giúp mình nhé.' };

const canvas = $('view');
let world = null, audio = { unlock: async () => {}, frame() {}, event() {}, say() {}, set() {} };
let link = null, me = null, info = null, level = null, river = null, runKey = '', solo = false, code = null;
let frames = [], offset = 0, resync = true, pending = [], seq = 0, phaseAt = 0, lastView = null, cut = true, clips = null, unlocked = false;
let demo = null, wasPhase = null, tour = null, fireworks = 0;
const stats = { n: 0, dry: 0, silent: 0 };
const hud = createHud({ store });
const hand = createInput(canvas, { onPause: reason => { if (tour?.drill.active) return tour.drill.pause(); if (testing && ['focus', 'hidden'].includes(reason)) { hand.lock(); return; } link?.send({ t: 'pause', reason }); live(); }, onCall: shout });
const out = { calls: 0, callKind: 1, callX: 0, callY: 0 };

// ---- Cài đặt ----
const options = { master: .8, sfx: .8, voice: .9, music: .6, sensitivity: 1, pull: .12, toggle: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, contrast: false, size: 1, ...store.get('options') };
function applyOptions() {
  audio.set({ master: options.master, sfx: options.sfx, voice: options.voice, music: options.music });
  Object.assign(hand.settings, { sensitivity: options.sensitivity, pull: options.pull, toggle: options.toggle });
  if (world) world.calm = options.calm;
  document.body.classList.toggle('calm', options.calm);
  document.body.classList.toggle('contrast', options.contrast); document.documentElement.style.setProperty('--size', options.size);
}
for (const el of all('#options input')) {
  if (el.type === 'checkbox') el.checked = options[el.name]; else el.value = options[el.name];
  el.addEventListener('input', () => { options[el.name] = el.type === 'checkbox' ? el.checked : +el.value; store.set('options', options); applyOptions(); });
}
for (const b of all('[data-open]')) b.addEventListener('click', () => $(b.dataset.open).showModal());

// ---- Màn hình ----
const screen = name => { document.body.dataset.screen = name; };
const live = () => document.body.classList.toggle('live', hand.active);
const note = (text, bad = false) => { $('note').textContent = text; $('note').classList.toggle('bad', bad); };
function unlock() { if (!unlocked) { unlocked = true; audio.unlock().catch?.(() => {}); } }
document.addEventListener('pointerdown', unlock, { capture: true });
document.addEventListener('click', e => { if (e.target.closest('button')) audio.event({ type: 'ui', kind: 'click' }); });

function home(text = '', bad = false) {
  opening++;
  delete $('result').dataset.key; hud.clearDock(); $('hud').classList.remove('halted','after');
  link?.close(); link = null; info = null; me = null; frames = []; runKey = ''; hand.release(); live(); wasPhase = null;
  for (const id of ['failcard', 'pause', 'result']) $(id).hidden = true;
  hud.watching(false); note(text, bad); screen('home'); startDemo();
}
let seated = false;                          // đã nhận ghế ở kết nối hiện tại chưa
function onState(state, why) {
  if (state !== 'open') { seated = false; hand.release(); live(); }
  reach();
  if (state === 'opening') note('Đang vào phòng...');
  if (state === 'again') { note('Mất kết nối, đang thử lại...', true); if (info) hud.say('Mất kết nối, đang nối lại', 3, { loud: true }); }
  if (state === 'lost') home('Không nối lại được máy chủ. Kiểm tra mạng rồi thử lại.', true);
  if (state === 'kicked') home(KICK[why] ?? 'Không vào được phòng.', true);
  if (state === 'taken') { note('Bạn đang chơi ở cửa sổ khác. Chuyển sang cửa sổ này?'); $('invited').hidden = false; $('starters').hidden = true; $('enter').textContent = 'Chuyển sang đây'; $('enter').onclick = () => link.take(); }
}
/** Chưa có ghế thì lệnh gửi đi sẽ mất: khoá các nút lệnh, chỉ để Rời phòng và Cài đặt. */
function reach() { for (const b of all('#resume, #ready, #swap, #again, #replaylevel, #skip, #levels button, [data-vote]')) b.disabled = !seated; }
function order(msg) { if (!seated) return false; link.send(msg); return true; }
function connect(to) { opening++; solo = false; link?.close(); link = online(to, { onMessage, onState, session: testing, lag: testing ? +new URLSearchParams(location.search).get('lag') : 0 }); }
let opening = 0;                             // chỉ lần mở mới nhất được giữ
async function alone(role) {
  const turn = ++opening; solo = true; link?.close(); link = null; note('Đang gọi Bạn Máy...');
  const got = await practice(role, { onMessage: m => { if (turn === opening) onMessage(m); }, onState: (...x) => { if (turn === opening) onState(...x); } });
  if (turn !== opening) return got.close();
  link = got; onMessage(link.room.info());
}

$('create').onclick = () => connect(null);
for (const b of all('[data-solo]')) b.onclick = () => alone(b.dataset.solo).catch(fault);
$('codeform').onsubmit = e => { e.preventDefault(); const got = $('code').value.trim().match(/[\w-]{38}/); if (got) connect(got[0]); else note('Link này chưa đúng. Dán cả link mời nhé.', true); };
$('leave').onclick = () => { history.replaceState(null, '', '/' + location.search); invited(); home(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('link').value); $('copy').textContent = 'Đã sao chép'; } catch { $('link').select(); $('copy').textContent = 'Nhấn Ctrl+C'; } setTimeout(() => { $('copy').textContent = 'Sao chép link mời'; }, 1800); };
$('swap').onclick = () => order({ t: 'swap', on: info.swap !== me });
$('ready').onclick = () => order({ t: 'ready', on: !info.seats[me].ready, level: info.level, role: me });
$('quit').onclick = () => $('leave').click();
$('resume').onclick = () => { if (!order({ t: 'resume' })) return; hand.lock().then(live); live(); };
$('again').onclick = () => { const next = min(6, info.result.level + 1); order({ t: 'level', id: next }); order({ t: 'ready', level: next, role: me }); };
$('replaylevel').onclick = () => { order({ t: 'level', id: info.result.level }); order({ t: 'ready', level: info.result.level, role: me }); };
for (const b of all('[data-vote]')) b.onclick = () => order({ t: 'vote', kind: b.dataset.vote, on: !(info.votes[b.dataset.vote] ?? []).includes(me) });
function invited() {
  code = location.hash.slice(1).match(/^[\w-]{38}$/)?.[0] ?? null;
  $('invited').hidden = !code; $('starters').hidden = !!code; $('enter').textContent = 'Vào phòng'; $('enter').onclick = () => connect(code);
}
addEventListener('hashchange', () => { if (!link) invited(); });

// ---- Tin từ phòng ----
function onMessage(m) {
  if (Array.isArray(m)) return onFrame(m);
  if (m.t === 'welcome') { seated = true; me = m.role; code = m.code; if (code) { history.replaceState(null, '', '/r' + location.search + '#' + code); $('link').value = location.origin + '/r#' + code; } note(''); seq = 0; return; }
  if (m.t === 'you') { me = m.role; if (info) paint(); return; }
  if (m.t === 'events') { if (m.epoch === info?.epoch) pending.push(...m.list); return; }
  if (m.t === 'room') { info = m; phase(); paint(); reach(); foresee(); }
}
/** Phòng báo trước seed của lượt kế: dựng sẵn cảnh trong lúc ở sảnh hoặc xem lại cảnh thua. */
let foreseen = '';
function foresee() {
  const n = info?.next, id = n && [n.level, n.seed, n.start?.section ?? 0].join(':');
  if (!n || !world || id === foreseen) return;
  foreseen = id; world.prepare(levelFor(n.level, n.seed, findLevel), n.start?.section ?? 0);
}
function onFrame(m) {
  if (!river || m[1] !== info?.epoch) return;
  const v = openState(m, river), now = performance.now() * .06, off = now - v.tick;
  if (frames.length && frames[0].epoch !== v.epoch) frames = [];
  // Không nội suy xuyên đất liền khi nối lại ở vị trí xa hoặc nhảy cảnh thử.
  if (frames.length && abs(frames.at(-1).s - v.s) > 28) { frames = []; resync = cut = true; }
  if (resync || !frames.length) { offset = off; resync = info.phase !== 'run'; } else offset = off < offset ? off : offset + (off - offset) * .01;
  frames.push(v);
  while (frames.length > 2 && frames[0].tick < v.tick - 230) frames.shift();
}
/** Đổi giai đoạn: dựng sông mới, khoá hoặc nhả chuột, chuẩn bị đoạn xem lại. */
function phase() {
  const { phase: now, run } = info, fresh = now !== wasPhase;
  if (run) {
    const key = run.id + ':' + run.level + ':' + run.seed + ':' + (run.start?.section ?? 0) + ':' + (run.start?.fails ?? 0);
    if (key !== runKey) {
      runKey = key; demo = null; frames = []; pending = []; fireworks = 0; aim = null;
      level = levelFor(run.level, run.seed, findLevel); river = createRiver(level); world?.build(level); cut = true;
      hud.begin(level, me, run.start?.fails ?? 0, solo); hud.gatesFrom(run.gates ?? run.start?.gates);
      // Ở Bến tập, lời nhắc chuyển theo động tác thực tế của từng ghế.
      if (level.id && !run.start) hud.say(TEXTS[level.id].tip, 8);
    }
  }
  if (!fresh) return;
  $('hud').classList.toggle('halted', now === 'pause' || now === 'held' || now === 'result');
  phaseAt = performance.now(); wasPhase = now; hud.clear(); $('hud').classList.remove('after');
  if (now === 'count') { frames = []; pending = []; resync = true; cut = true; enterPlay(); }
  if (now === 'run') resync = true;
  if (now === 'fail') { hand.release(); }
  if (now === 'result') { hand.release(); const s = store.get('stars') ?? {}; s[info.result.level] = max(s[info.result.level] ?? 0, info.result.stars); store.set('stars', s); }
  if (now === 'lobby') { hand.release(); delete $('result').dataset.key; hud.clearDock(); runKey = ''; frames = []; startDemo(); }
  if (now === 'held' || now === 'pause') hand.release();
  live();
}
function enterPlay() {
  if (hand.active || info.seats[me].away) return;   // đang vắng thì chờ người chơi tự bấm Chơi tiếp
  if (!document.hasFocus() && !testing) { link.send({ t: 'pause', reason: 'focus' }); return; }
  hand.lock().then(live);
}

// ---- Vẽ sảnh và các thẻ ----
function paint() {
  const { phase: p, seats, votes } = info, other = me === 'P1' ? 'P2' : 'P1', mine = seats[me];
  screen(p === 'lobby' ? 'lobby' : 'play');
  for (const b of all('[data-vote]')) b.classList.toggle('voted', (votes[b.dataset.vote] ?? []).includes(me));
  const asked = kind => (votes[kind] ?? []).includes(other);
  if (p === 'lobby') lobby(seats, other);
  $('pause').hidden = !(p === 'pause' || p === 'held' || (mine.away && ['run', 'count'].includes(p)));
  if (!$('pause').hidden) {
    const mineToo = info.pause?.by.includes(me) || mine.away, back = info.pause?.back.includes(me);
    $('resume').hidden = !mineToo || back || p === 'held';
    const gone = !seats[other].here; $('quit').hidden = !gone;
    for (const kind of ['station', 'level']) $('pause').querySelector(`[data-vote=${kind}]`).hidden = gone || p === 'held';
    $('pausewhy').textContent = p === 'held' ? `${NAMES[other]} rời xuồng rồi. Gửi lại link mời, vào là chạy tiếp từ trạm.` : back || !mineToo
      ? !seats[other].here ? `Mạng của ${NAMES[other]} bị rớt. Chờ một chút nhé.`
        : info.pause?.reason === 'net' ? `${NAMES[other]} đã vào lại, đang chờ bấm Chơi tiếp.` : `Đang chờ ${NAMES[other]} quay lại.` : 'Bấm Chơi tiếp để khóa chuột. Xuồng chạy sau 3 giây đếm.';
    $('pausefoot').textContent = asked('station') ? 'Bạn kia muốn chơi lại từ trạm.' : asked('level') ? 'Bạn kia muốn chơi lại cả màn.' : asked('lobby') ? 'Bạn kia muốn về bến.' : `Bạn còn ${mine.pauses} lượt tạm dừng.`;
  }
  $('result').hidden = p !== 'result'; if (p === 'result') result(info.result, seats, other);
  if (p !== 'fail') $('failcard').hidden = true;
  $('failcard').querySelector('.row').hidden = p !== 'fail';
}
const routes = [training(), ...globalThis.MAP_DATA.levels];
const shapes = new Map();
function lobby(seats, other) {
  $('invite').hidden = solo; $('localonly').hidden = solo || !/^(localhost|127\.|\[::1\])/.test(location.hostname);
  for (const el of all('[data-seat]')) {
    const role = el.dataset.seat, s = seats[role], who = el.querySelector('.who');
    el.classList.toggle('me', role === me); who.classList.toggle('on', s.ready);
    who.textContent = (role === me ? 'Bạn' : s.bot ? 'Bạn Máy' : s.here ? 'Bạn của bạn' : 'Đang chờ bạn vào phòng') + (s.ready && s.here ? ', đã sẵn sàng' : '');
  }
  $('swap').textContent = info.swap === me ? 'Đã xin đổi chỗ' : info.swap === other ? 'Đồng ý đổi chỗ' : 'Đổi chỗ';
  const stars = store.get('stars') ?? {};
  $('levels').replaceChildren(...TEXTS.map(t => {
    const b = document.createElement('button'), n = document.createElement('b'), name = document.createElement('span'), s = document.createElement('small');
    const l = routes[t.id];
    if (!shapes.has(t.id)) shapes.set(t.id, routeShape(l));
    n.textContent = (t.id ? 'Màn ' + t.id : 'Tập') + ' · ' + l.length + ' m';
    name.textContent = t.name; s.textContent = t.id in stars ? '★'.repeat(stars[t.id]) : '';
    b.append(n, shapes.get(t.id), name, s); b.className = t.id === info.level ? 'on' : '';
    b.setAttribute('aria-pressed', t.id === info.level);
    b.onclick = () => order({ t: 'level', id: t.id }); return b;
  }));
  const t = TEXTS[info.level], a = document.createElement('p'), b = document.createElement('p'); a.textContent = t.goal;
  b.textContent = solo && me === 'P2' && info.level >= 2 ? 'Bạn Máy cầm mũi ưu tiên đi vòng. Qua đường vòng chỉ được một sao.' : t.tip;
  $('brief').replaceChildren(a, b);
  const ready = seats[me].ready; $('ready').textContent = ready ? 'Đang chờ bạn kia' : 'Sẵn sàng'; $('ready').classList.toggle('on', ready);
}
function result(r, seats, other) {
  const w = winText(r), box = $('result'), t = r.tally;
  if (box.dataset.key !== runKey) {
    box.dataset.key = runKey;
    box.querySelector('.medal').innerHTML = [0, 1, 2].map(i => i < r.stars ? `<b style="animation-delay:${.25 + .3 * i}s">★</b>` : '<i>★</i>').join('');
    box.querySelector('h2').textContent = r.level ? w.title : 'Ra khơi được rồi!';
    if (r.level === 6) {
      const won = Object.entries(store.get('stars') ?? {}).reduce((sum, [id, n]) => sum + (+id ? n : 0), 0);
      box.querySelector('h2').textContent = 'Hết sông rồi!';
      w.lines = ['Khoa bước lên bờ, nhìn hai người, và lần đầu tiên không còn gì để nói.', ...w.lines, `Cả chuyến gom được ${won}/18 sao.`];
    }
    box.querySelector('.lines').replaceChildren(...w.lines.map(x => { const p = document.createElement('p'); p.textContent = x; return p; }));
    // Mấy con số để hai người cãi nhau.
    const facts = [['Suýt va', t.near], ['Giật dây', t.pulls], ['Đẩy chèo', t.pushes], ['Khoa treo mép', t.falls], ['Gọi nhau', t.calls], ['Vịt giận', t.ducks]].filter(x => x[1]);
    box.querySelector('dl').replaceChildren(...facts.map(([k, v]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; d.append(a, b); return d; }));
  }
  $('again').hidden = r.level >= 6; $('again').textContent = 'Đi tiếp màn ' + (r.level + 1);
  $('resultfoot').textContent = info.votes.lobby?.includes(other) ? 'Bạn kia muốn về bến.' : seats[me].ready ? 'Đang chờ bạn kia đồng ý.' : seats[other].ready && !seats[other].bot ? `Bạn kia muốn đi màn ${info.level || 'tập'}.` : '';
}

// ---- Thao tác ----
let aim = null;
function shout(kind) { if (!lastView || !aim) return; out.calls++; out.callKind = kind; out.callX = aim.point.x - lastView.x; out.callY = aim.point.y - lastView.y; audio.event({ type: 'call', kind: kind === 2 ? 'slow' : 'look' }); }
function sendInput() {
  if (!link || !seated || !lastView || !['run', 'count'].includes(info?.phase) || !hand.active || info.seats[me].away) return;
  const q = hand.state;
  link.send(packInput(info.epoch, ++seq, { view: max(0, round(lastView.tick)), left: q.left, right: q.right, presses: q.presses, angle: me === 'P1' && hand.aimed ? aim?.angle ?? 0 : 0,
    pulls: q.pulls, weakPulls: q.weakPulls, pullPower: q.pullPower, pullPeak: q.pullPeak, ...out }));
}
setInterval(sendInput, 1000 / 60);

// ---- Sự kiện trong chuyến ----
function happen(e, v = lastView, role = me, map = level, drill = false) {
  // Sound the ratchet only when the simulation actually advances one notch.
  audio.event(e);
  const at = e.x !== undefined ? e : v;
  switch (e.type) {
    case 'line': hud.speak('Khoa', e.text, e.seconds + .6, e.shout); audio.say(e, { shout: e.shout, volume: ['sputter'].includes(v?.trio.P2.state) ? .2 : 1 }); break;
    case 'hit': {
      const [x,y] = e.at ?? [v.x, v.y], speed = e.speed ?? 2;
      world.jolt(.35 + .12 * speed);
      world.splash(x, y, clamp(.45 + .4 * speed, .5, 2));
      world.trip.impact(x, y, speed);
      if (e.blocked && !e.broken) hud.say('Chống kịp!', 1.2);
      break;
    }
    case 'crack': hud.flash(); hud.say(`Xuồng nứt ${e.count}/3`, 2, { loud: true }); break;
    case 'near': hud.say('Suýt nữa!', 1); break;
    case 'gateClean': hud.gate(true); hud.say('Qua cửa sạch đẹp!', 2); break;
    case 'gateTouched': hud.say(hud.gate(false) ? 'Cạ cửa rồi, mất sao thứ hai' : 'Cạ cửa một phát nghe rõ to', 2.2); break;
    case 'gateBypass': hud.say(hud.gate(false) ? 'Đi đường vòng, mất sao thứ hai' : 'Đi đường vòng cho lành', 2.2); break;
    case 'duckScare': hud.say('Vịt! Vịt! Vịt!', 1.3); break;
    case 'duckDead': world.splash(at.x, at.y, 1.2, [1, .95, .7]); world.jolt(.3); hud.say(`Trúng vịt rồi (${e.count}/3)`, 2, { loud: true }); break;
    case 'dirty': world.splash(v.x, v.y, 1.6, [.42, .34, .12]); hud.say('Nước xả tạt trúng Khoa', 2); break;
    case 'push': if (e.kind === 'sand') hud.say('Đã đẩy khỏi mép cát. Trả hướng về giữa luồng.', 2); break;
    case 'stationEnter':
      if (e.saved) {
        hud.saved(map, e.section);
        if (!options.calm) world.cheer(v.x, v.y, v.yaw);
      }
      break;
    case 'stationRest': hud.say('Xuồng đã vá, Khoa đã nghỉ. Đi tiếp thôi!', 3.2); break;
    case 'buffaloRise': if (e.stage === 'bubbles') hud.say('Bong bóng kìa, có trâu!', 1.6); break;
    case 'warmupRow': {
      const result = !e.onLine && !e.onPace ? 'Lệch làn và sai tốc' : !e.onLine ? 'Lệch làn' : !e.onPace ? 'Sai tốc' : 'Đúng cả làn và tốc!';
      hud.say((e.index ? 'B' : 'A') + ' · ' + result + (e.slowed ? ' · Mất đà' : ''), 1.6);
      break;
    }
    case 'rhythmRow': {
      const hit = e.onLine && e.onPace;
      const reason = !e.onLine && !e.onPace ? 'Lệch làn, sai tốc' : !e.onLine ? 'Lệch làn, trả lái!' : 'Sai tốc, mất đà!';
      hud.say(hit ? 'Đúng nhịp! ' + e.hits + (drill ? '/2 hàng' : '/4 hàng') : reason + ' · Giận +12', 1.6);
      break;
    }
    case 'vortexPhase':
      if (e.phase === 'boost' && !options.calm) world.splash(v.x, v.y, .85);
      break;
    case 'vortexLeave': hud.say(e.tier === 1 ? 'Qua xoáy Chill!' : 'Đã ra khỏi vùng hút', 1.2); break;
    case 'rapidEnter': hud.say('Ghềnh ngược! Ga lớn, giữ thẳng', 2.2); break;
    case 'boostEnter': hud.say('Luồng xuôi, bám chắc!', 1.8); world.jolt(.3); break;
    case 'windStart': hud.say(role === 'P1' ? 'Gió tạt ngang, lái bù' : 'Gió tạt ngang, giữ ga đều', 2); break;
    case 'rescued': hud.say('Cứu được máy!', 1.6); break;
    case 'weak': hud.weak(); break;
    case 'restart': hud.say('Nổ máy rồi!', 1.4); world.jolt(.25); break;
    case 'paddleBreak': hud.say('Rắc! Chèo gãy rồi', 2, { loud: true }); world.jolt(.45); break;
    case 'gripStart': world.splash(v.x, v.y, 2); break;
    case 'climbDone': hud.say('Khoa ngồi yên lại rồi', 1.8); break;
    case 'overdue': hud.say('Trễ giờ hẹn!', 2, { loud: true }); break;
    case 'win': fireworks = options.calm ? 0 : 4; break;
    case 'fail': hud.flash(); world.jolt(1); break;
  }
}
/**
 * Tay của chính mình: chạy riêng máy trạng thái của vai để động tác hiện ngay
 * khi bấm, không chờ gói mạng đi về. Chỉ là hình và tiếng, lực vẫn do máy chủ tính.
 */
const PLAIN = new Set(['P1.idle', 'P1.row', 'P1.reverse', 'P1.raise', 'P1.brace', 'P1.lower']);
let own = null;
function ownHands(view, dt) {
  const q = hand.state, angle = aim?.angle ?? 0;
  if (me === 'P2') return view;
  if (own?.epoch !== info.epoch || !own.trio) own = { epoch: info.epoch, trio: createTrio({ level: 1 }), spare: 0, presses: q.presses, tap: 0, clip: '' };
  own.tap += q.presses - own.presses; own.presses = q.presses; own.spare = min(.1, own.spare + dt);
  while (own.spare >= 1 / 60) {
    own.spare -= 1 / 60;
    // Cú bấm nhanh hơn một khung hình vẫn thành một nhịp cao rồi thấp.
    const left = q.left || own.tap > 0; own.tap = max(0, own.tap - 1);
    own.trio.step(1 / 60, { paddle: { left, right: q.right, angle } });
  }
  const mine = own.trio.snapshot().P1;
  if (mine.clip !== own.clip) { own.clip = mine.clip; if (mine.clip === 'P1.row' || mine.clip === 'P1.reverse') audio.event({ type: 'stroke', kind: 'stroke' }); }
  if (!PLAIN.has(view.trio.P1.clip)) return view;
  return { ...view, trio: { ...view.trio, P1: { ...view.trio.P1, ...mine } } };
}

// ---- Nội suy ----
const mix = (a, b, k) => a + (b - a) * k, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function blend(a, b, k) {
  if (a === b || k <= 0) return a;
  const step = (b.tick - a.tick) / 60 * k, trio = {};
  for (const role of ['P1', 'P2', 'NPC']) {
    const p = a.trio[role], q = b.trio[role], same = p.clip === q.clip && q.time >= p.time;
    trio[role] = { ...p, time: same ? mix(p.time, q.time, k) : p.time + step, blend: q.blend >= p.blend ? mix(p.blend, q.blend, k) : p.blend };
    if ('angle' in p) trio[role].angle = mix(p.angle, q.angle, abs(q.angle - p.angle) > 180 ? 0 : k);
    if ('throttle' in p) { trio[role].throttle = mix(p.throttle, q.throttle, k); trio[role].depth = mix(p.depth, q.depth, k); }
    if (role === 'P2' && same) trio.P2.pullPower = mix(p.pullPower, q.pullPower, k);
    if (role === 'NPC') { trio[role].bend = mix(p.bend, q.bend, k); trio[role].grip = mix(p.grip, q.grip, k); }
  }
  const seen = new Map(b.ducks.map(d => [d.key, d]));
  const v = { ...a, trio, yaw: turn(a.yaw, b.yaw, k), ducks: a.ducks.map(d => { const e = seen.get(d.key); return e ? { ...d, x: mix(d.x, e.x, k), y: mix(d.y, e.y, k) } : d; }) };
  for (const key of ['tick', 'x', 'y', 'vx', 'vy', 'omega', 's', 'n', 'speed', 'water', 'lateral', 'wind', 'rain', 'heat', 'anger', 'clock', 'helm']) v[key] = mix(a[key], b[key], k);
  return v;
}
function sampleAt(list, tick) {
  let i = list.length - 1;
  while (i > 0 && list[i].tick > tick) i--;
  const a = list[i], b = list[i + 1];
  if (b) return blend(a, b, clamp((tick - a.tick) / (b.tick - a.tick), 0, 1));
  const over = min(6, max(0, tick - a.tick)) / 60;             // hết dữ liệu: kéo dài tối đa 100 ms
  return over ? { ...a, x: a.x + a.vx * over, y: a.y + a.vy * over, yaw: a.yaw + a.omega * over } : a;
}

// ---- Cảnh nền ở màn chào: Bạn Máy tự lái cả hai ghế ----
async function startDemo() {
  try {
    const [{ createRun }, { createBot }] = await Promise.all([import('/src/game/run.mjs'), import('/src/game/bot.mjs')]);
    if (tour?.active || info && info.phase !== 'lobby') return;
    const run = createRun({ level: 1, seed: 100001 });
    demo = { run, bot: createBot(run, { gate: 'bypass' }), spare: 0, view: null };
    world?.build(run.level); cut = true;
  } catch (error) { console.warn('Không dựng được cảnh nền', error); demo = null; }
}
function stepDemo(dt) {
  demo.spare = min(.05, demo.spare + dt);
  while (demo.spare >= 1 / 60) { demo.spare -= 1 / 60; demo.run.step(demo.bot.act()); if (demo.run.state.result) { startDemo(); break; } }
  demo.view = openState(packState(0, demo.run.state, demo.run.river), demo.run.river);
  return demo.view;
}

// ---- Vòng vẽ ----
let then = performance.now(), counted = 0, shown = 0, fps = 60, calls0 = 0, perf = false;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = min(.1, (now - then) / 1000); then = now;
  if (!world) return;
  if (tour?.active) return tour.draw(dt);
  hand.tick(); if (hand.active !== document.body.classList.contains('live')) live();
  fps += (1 / max(dt, .001) - fps) * .05;
  const p = info?.phase, playing = info && p !== 'lobby' && frames.length;
  if (!playing) {
    if (demo) {
      const shot = { back: 5.75, up: 2.7, turn: -2.29, ahead: 0, pan: min(2.15, innerWidth / innerHeight * 1.2), look: 1.02, solo: true };
      world.show(stepDemo(options.calm ? 0 : dt), dt, { cut, idle: true, shot });
      cut = false; world.render(); audio.frame(dt, sound(demo.view, true));
    }
    return;
  }

  let view, opts = { me, aim, brace: hand.state.right };
  const since = (now - phaseAt) / 1000;
  if (p === 'fail') view = failing(since, opts);
  else {
    const tick = p === 'run' ? performance.now() * .06 - offset - link.delay : frames.at(-1).tick;
    view = sampleAt(frames, tick);
    while (pending.length && (pending[0].tick <= view.tick + 1 || p !== 'run')) { lastView = view; happen(pending.shift()); }
    hud.watching(false);
    const silent = p === 'run' && tick - frames.at(-1).tick > 9, dry = tick > frames.at(-1).tick; if (testing) { stats.n++; stats.dry += dry; stats.silent += silent; }
    const left = p === 'count' ? Math.ceil(max(.01, info.left - since)) : '';
    if (left && left !== counted) audio.event({ type: 'count', kind: left });
    counted = left;
    hand.pulling = p === 'run' && me === 'P2' && ['dead', 'pulling'].includes(view.trio.P2.state);
    if (!hand.pulling || !aim) aim = hand.readAim(world, me, view);
    opts.aim = aim;
    if (p === 'run') view = ownHands(view, dt);
    if (p === 'result') {
      if (fireworks && since >= (4 - fireworks)*.52) { fireworks--; world.cheer(view.x,view.y,view.yaw); }
      opts.shot = {back:7.6, up:4.1, ahead:1, pan:innerWidth > 900 ? 2.8 : 0, turn:-.7, solo:true};
      opts.aim = null; opts.me = null;
    }
    hud.draw(view, p === 'run' ? dt : 0, { cursor: hand.active ? hand.state : null, straight: me === 'P1' && aim?.angle === 0, solo, silent, count: left });
  }
  lastView = view;
  world.show(view, p === 'pause' || p === 'held' ? 0 : dt, { ...opts, cut, idle: p !== 'run' }); cut = false;
  hud.frame(world.portrait); $('faceframe').style.visibility = world.portrait ? '' : 'hidden'; $('guest').style.visibility = p === 'fail' && !world.portrait ? 'hidden' : '';
  world.render(); if (p === 'run' && view.speed > .5) world.pace(dt);   // lúc đang dựng cảnh thì khung dài không nói lên máy yếu
  audio.frame(dt, sound(view, p !== 'run' && p !== 'fail'));
  if (perf && ++shown % 15 === 0) { $('perf').textContent = `${round(fps)} hình/giây  mức ${world.tier}  lệnh vẽ ${round((world.engine._drawCalls.current - calls0) / 15)}\nđi về ${round(link?.rtt ?? 0)} ms  bước ${round(view.tick)}  s ${view.s.toFixed(1)}  n ${view.n.toFixed(1)}`; calls0 = world.engine._drawCalls.current; }
}
/** Đứng hình, xem lại 3 giây cuối, rồi để tai nạn diễn nốt sau thẻ. */
function failing(t, opts) {
  const last = frames.at(-1); opts.me = null;
  while (pending.length) { lastView = last; happen(pending.shift()); }
  if (t < FAIL.freeze) { hud.watching(false); hud.talk(); return last; }
  const back = t - FAIL.freeze;
  hud.watching(back < FAIL.replay); $('hud').classList.toggle('after', back >= FAIL.replay); hud.talk();
  if ($('failcard').hidden) { showFail(info.fail); cut = true; }
  if (back < FAIL.replay) { opts.shot = { back: 5.6, up: 3.1, turn: .85, ahead: 1, pan: 2.2, solo: true }; return sampleAt(frames, last.tick - 60 * (FAIL.replay - back)); }
  const after = back - FAIL.replay, NPC = last.trio.NPC;
  opts.shot = { back: 7.6, up: 3.9, turn: .85 - .08 * after, ahead: .6, pan: 3 };   // xuồng nằm bên phải, thẻ nằm bên trái
  if (info.fail.code === 'F2') opts.crash = after;
  if (info.fail.code === 'F7') { opts.fling = after; Object.assign(opts.shot, { back: 11, up: 3.2, look: 2.6 }); }
  return { ...last, trio: { ...last.trio, NPC: { ...NPC, time: NPC.time + after } } };
}
function showFail(r) {
  const c = failCard(r), box = $('failcard');
  box.querySelector('h2').textContent = c.title; box.querySelector('.what').textContent = c.what;
  box.querySelector('.P1').textContent = c.P1; box.querySelector('.P2').textContent = c.P2;
  box.querySelector('.both').textContent = r.lag ? 'Mạng khựng ngay trước đó nên lần này không tính thua.' : c.both;
  box.hidden = false;
}
function sound(v, paused) {
  const whirl = world.river.whirls.reduce((d, w) => min(d, hypot(w.x - v.x, w.y - v.y)), 99), stops = world.river.zones.filter(z => z.end > v.s && z.kind !== 'start');
  const { P2, NPC } = v.trio;
  const r = world.river, a = r.at(v.s).a, forward = v.vx * Math.cos(a) + v.vy * Math.sin(a);
  const ahead = r.rains.reduce((d,f) => f.s > v.s ? min(d,f.s - v.s) : d, Infinity);
  const near = (items, range) => items.reduce((best, f) => max(best, 1 - max(0,f.s - v.s,v.s - (f.end ?? f.s)) / range),0);
  const rainIn = !paused && forward > .1 ? ahead / forward : Infinity;
  return { speed: v.speed, water: v.water, throttle: P2.throttle, depth: P2.depth, engine: P2.state, heat: v.heat, anger: v.anger, grip: NPC.grip, npc: NPC.state, sand: v.sand.points / 21, vortex: whirl,
    rainIn, rapidNear: near(r.rapids,45), pipeNear: near(r.pipes,24), duckNear: near(r.flocks,30), boost: near(r.boosts,1) > 0,
    wind: min(1, abs(v.wind) / 135), rain: v.rain, dockNear: stops.length ? clamp(1 - max(0, stops[0].start - v.s) / 60, 0, 1) : 0, paused };
}

function fault(error) { console.error(error); note('Có lỗi khi mở game: ' + error.message, true); }
addEventListener('beforeunload', e => { if (link && !solo && ['run', 'count', 'pause'].includes(info?.phase)) e.preventDefault(); });
addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); perf = !perf; $('perf').hidden = !perf; } });
canvas.addEventListener('webglcontextlost', () => { link?.send({ t: 'pause', reason: 'gpu' }); hud.say('Card đồ họa bị ngắt, đang khôi phục', 4, { loud: true }); });

// ---- Khởi động ----
const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
if (touch) { $('gate').hidden = false; $('gate').textContent = 'Game cần chuột có hai nút. Hãy mở trên máy tính.'; for (const b of all('.menu button')) b.disabled = true; }
else if (/Edg\//.test(navigator.userAgent)) { $('gate').hidden = false; $('gate').textContent = 'Edge có cử chỉ chuột phải dễ làm gián đoạn. Bạn dùng phím Space thay chuột phải cũng được.'; }
invited(); applyOptions();
import('./audio.mjs').then(m => { audio = m.createAudio(); applyOptions(); if (unlocked) audio.unlock(); }).catch(error => console.warn('Chưa có âm thanh', error));
requestAnimationFrame(frame);
try {
  const ready = await createWorld(canvas, k => { $('loading').firstElementChild.style.width = 100 * k + '%'; });
  world = ready; applyOptions(); $('loading').classList.add('done');
  tour = createTour(world, hud, () => home(), () => options.calm, !link && !info, {
    hand, live, happen, touch, sound: (v,dt,paused) => audio.frame(dt,sound(v,paused)),
  });
  if (river && info?.run) { world.build(level); cut = true; } else if (!tour.active) await startDemo();
  foresee();
  if (demo) { stepDemo(1 / 60); await world.warm(demo.view); }
  const gl = world.engine.getGlInfo();
  if (/swiftshader|llvmpipe|basic render/i.test(gl.renderer)) { $('gate').hidden = false; $('gate').textContent = 'Trình duyệt đang vẽ bằng CPU nên sẽ giật. Bật tăng tốc phần cứng trong cài đặt trình duyệt nhé.'; }
} catch (error) { fault(error); }
if (testing) globalThis.game = { rested: null, scene: async o => (await import('./scenes.mjs')).scene(globalThis.game, o), pilot: async o => (await import('./pilot.mjs')).pilot(globalThis.game, o), get world() { return world; }, get info() { return info; }, get view() { return lastView; }, get me() { return me; }, get frames() { return frames; }, hand, stats, get link() { return link; }, get fps() { return fps; }, hud };

import { createDrill, drillsFor } from '/src/game/drill.mjs';
import { failCard } from '/src/game/text.mjs';
import { DT } from '/src/game/run.mjs';
import { packState, openState } from '/src/net/protocol.mjs';

const $ = id => document.getElementById(id);
const number = n => n.toLocaleString('vi-VN',{maximumFractionDigits:2});

export function createDrillView({ world, hud, hand, live, happen, sound, resetCamera, touch }) {
  const group = $('tryHere'), panel = $('tryPanel');
  let drill = null, nearby = null, options = [], level, view, aim, cut, count = 0, spare = 0, presses = 0;
  const targets = river => { level = river.level; options = drillsFor(river); };
  const preview = s => {
    const target = options.find(t => s >= t.s - (t.sand ? 4 : 45) && s <= t.end + 8);
    if (target === nearby) return;
    nearby = target;
    group.hidden = !target || touch;
    if (target) group.querySelector('strong').textContent = 'Lái thử · ' + target.title;
  };
  function snapshot() {
    const { run } = drill;
    return openState(packState(0,run.state,run.river),run.river);
  }
  function resume() {
    panel.hidden = true;
    count = 2;
    hand.pulling = false;
    hand.lock().then(live); live();
    presses = hand.state.presses;
  }
  function start(role) {
    if (!nearby) return;
    drill = createDrill(level,nearby,role);
    cut = true; spare = 0; aim = null;
    view = snapshot();
    document.body.dataset.screen = 'play';
    document.body.classList.add('drilling');
    hud.begin(level,role,0,true,drill.bounds);
    hud.watching(false);
    resume();
  }
  function pause() {
    if (!drill || !panel.hidden) return;
    hand.release(); hand.pulling = false; live();
    sound(view,0,true);
    const { outcome, role, target, run } = drill;
    $('tryLabel').textContent = target.title + ' · Màn ' + level.id + ' · ' + target.s + ' m';
    let message = 'Thử riêng một đoạn cùng Bạn Máy. Kết quả không ảnh hưởng đến sao hoặc trạm đã lưu.';
    let title = 'Tạm dừng';
    if (outcome) {
      const {result, rows, closest, boosted, seconds} = outcome;
      if (result === 'timeout') {
        title = 'Hết một phút thử';
        message = 'Xuồng chưa đi hết đoạn. Có thể thử lại ngay hoặc đổi ghế.';
      } else if (run.state.record) {
        const card = failCard(run.state.record);
        title = card.title;
        message = card.what + ' ' + card.both;
      } else if (target.starter) {
        title = 'Máy đã nổ!';
        message = 'Đủ 4 nấc trong ' + number(seconds) + ' giây. Khi chơi tiếp, hạ chân vịt rồi lên ga.';
      } else if (target.sand) {
        title = 'Đuôi đã nổi!';
        message = 'Gỡ trong ' + number(seconds) + ' giây. Khi chơi tiếp, hạ chân vịt rồi lên ga nhẹ.';
      } else if (target.tier) {
        title = boosted ? 'Đã bắt được đà!' : 'Qua xoáy!';
        message = 'Đi hết đoạn trong ' + number(seconds) + ' giây. Gần tâm nhất ' + number(closest) + ' m.';
      } else {
        title = result === 'passed' ? 'Trọn cặp phao!' : 'Còn lệch nhịp';
        message = rows.map(e => (e.index%2 ? 'B' : 'A') + ' · ' +
          (e.onLine ? 'đúng làn' : 'lệch làn') + ', ' + (e.onPace ? 'đúng tốc độ' : 'sai tốc độ')).join('  /  ');
      }
    }
    $('tryTitle').textContent = title; $('tryNote').textContent = message;
    $('tryResume').hidden = !!outcome;
    $('tryOther').textContent = role === 'P1' ? 'Đổi sang cầm máy' : 'Đổi sang cầm chèo';
    panel.hidden = false;
    $(outcome ? 'tryAgain' : 'tryResume').focus({preventScroll:true});
  }
  function leave() {
    hand.release(); hand.pulling = false; live(); hud.clear(); hud.clearDock();
    document.body.classList.remove('drilling');
    document.body.dataset.screen = 'tour';
    drill = null; view = null; panel.hidden = true;
    resetCamera();
  }
  for (const b of group.querySelectorAll('button')) b.onclick = () => start(b.dataset.try);
  $('tryResume').onclick = resume;
  $('tryOther').onclick = () => start(drill.role === 'P1' ? 'P2' : 'P1');
  $('tryAgain').onclick = () => start(drill.role);
  $('tryBack').onclick = leave;

  function draw(dt) {
    if (!panel.hidden) return;
    const { run, role } = drill;
    const q = hand.state;
    hand.tick();
    if (!hand.active) { pause(); return; }
    hand.pulling = !count && role === 'P2' && ['dead','pulling'].includes(view.trio.P2.state);
    if (!cut && !hand.pulling) aim = hand.readAim(world,role,view);
    if (count > 0) {
      count = Math.max(0,count-dt);
      presses = q.presses;
    } else {
      spare += dt;
      while (spare >= DT && !drill.outcome) {
        const left = q.left || presses < q.presses;
        if (presses < q.presses) presses++;
        const state = drill.step({ left, right:q.right, angle:aim?.angle ?? 0, pulls:q.pulls, weakPulls:q.weakPulls,
          pullPower:q.pullPower, pullPeak:q.pullPeak });
        for (const e of run.events) happen(e,state,role,level,true);
        spare -= DT;
      }
      view = snapshot();
    }
    world.show(view,dt,{ cut, me:role, aim, brace:q.right, idle:!!count });
    cut = false;
    hud.draw(view,count ? 0 : dt,{ cursor:q, straight:role === 'P1' && aim?.angle === 0, solo:true, count:count ? Math.ceil(count) : '' });
    hud.frame(world.portrait);
    $('faceframe').style.visibility = world.portrait ? '' : 'hidden';
    $('guest').style.visibility = '';
    world.render();
    sound(view,dt,!!count);
    if (drill.outcome) pause();
  }
  return { draw, pause, preview, targets, get active() { return !!drill; } };
}

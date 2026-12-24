import { renderer, loadModel } from './scene.mjs';
import { paintRiver } from './water.mjs';
import { director, takes, cases, titles, cast, keys, handling } from './controls.mjs';

const $ = id => document.getElementById(id);
const roles = Object.keys(cast);
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const text = (node, value) => { if (node.textContent !== value) node.textContent = value; };
const title = clip => {
  const [role, name] = clip.split('.');
  return titles[role][name];
};
const canvas = $('scene');
const status = $('loading');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

async function init() {
  const model = await loadModel();
  const run = director(model.clips, reduced);
  const render = renderer(canvas, model, paintRiver($('water')));
  const aft = -Math.PI/2;
  let follow = true, yaw = aft, pitch = .97, drag, spin, paused = reduced, rate = 1;
  let redraw = true, cut = true, sceneTime = 0, last = performance.now(), accumulator = 0;
  const keyButtons = {};
  const badges = {};
  function controls(box,entries) {
    for (const [code, caption] of Object.entries(entries)) {
      const b = document.createElement('button');
      b.dataset.key = code;
      const sign = { arrowleft:'←',arrowright:'→' }[code] ?? code.toUpperCase();
      b.innerHTML = '<span>' + caption + '</span><kbd>' + sign + '</kbd>';
      keyButtons[code] = b;
      b.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        b.setPointerCapture(e.pointerId);
        press(code, true);
      });
      b.addEventListener('lostpointercapture', () => press(code, false));
      b.addEventListener('click', e => {
        if (e.detail === 0) { press(code, true); press(code, false); }
      });
      box.append(b);
    }
  }
  for (const role of roles) {
    const label = document.createElement('div');
    label.className = role;
    label.innerHTML = '<b></b>' + cast[role] + '<span></span>';
    $('labels').append(label);
    badges[role] = label.querySelector('span');
    const group = document.createElement('optgroup');
    group.label = cast[role];
    for (const [name, caption] of Object.entries(titles[role])) {
      const id = role + '.' + name;
      if (!model.clips[id]) throw new Error('Thiếu hoạt ảnh ' + id);
      group.append(new Option(caption, id));
    }
    $('library').append(group);
    const box = document.createElement('section');
    box.className = role;
    box.innerHTML = '<h3>' + cast[role] + '</h3>';
    controls(box,keys[role]);
    $('keys').append(box);
  }
  controls($('handling'),handling);
  const routes = [...$('course').querySelectorAll('button')];
  for (const b of routes) b.onclick = () => select('manual',Number(b.dataset.distance));
  const shots = takes.map((take, i) => {
    const b = document.createElement('button');
    b.innerHTML = icon(take.icon) + take.name;
    b.addEventListener('click', () => select('demo', i));
    $('takes').append(b);
    return b;
  });
  const trials = cases.map((item,i) => {
    const b = document.createElement('button');
    b.innerHTML = icon(['engine','boat','oar','crack'][i]) + item.name;
    b.addEventListener('click',()=>select('trial',i));
    $('trials').append(b);
    return b;
  });
  const speed = n => n == null ? '—' : n.toFixed(2).replace('.',',')+' m/s';

  function select(mode, value) {
    run.set(mode, value);
    if (mode !== 'solo') $('library').value = '';
    cut = redraw = true;
    $('viewer').dataset.mode = mode;
    setPause(false);
    refresh();
  }

  function press(code, down) {
    if (!down && (!run.held.has(code) || run.mode !== 'manual')) return;
    if (run.mode !== 'manual') select('manual');
    if (down && keyButtons[code].disabled) return;
    if (down) setPause(false);
    run.key(code, down);
    redraw = true;
    refresh();
  }

  function setPause(next) {
    paused = next;
    $('play').innerHTML = icon(paused ? 'start' : 'pause');
    $('play').title = paused ? 'Tiếp tục' : 'Tạm dừng';
    $('play').setAttribute('aria-label', $('play').title);
    last = performance.now();
    accumulator = 0;
    redraw = true;
  }

  function refresh() {
    const { state, mode, scene, frame, duration } = run;
    const manual = mode === 'manual', solo = mode === 'solo', trial = mode === 'trial';
    const course = !!run.course;
    const { NPC: guest, P2: motor, P1: bow } = state;
    const { u, v, thrust } = run.boat;
    const wreck = run.crash > 0;
    text($('depth'),Math.round(100*motor.depth)+'%');
    text($('throttle'),Math.round(100*(wreck ? 0 : motor.throttle))+'%');
    text($('thrust'),Math.round(wreck ? 0 : thrust)+' N');
    text($('speed'),speed(wreck ? 0 : Math.hypot(u,v)));
    $('viewer').classList.toggle('crash', run.crash != null);
    $('viewer').classList.toggle('obstacle',course);
    $('course').hidden = !manual;
    for (const b of routes) b.setAttribute('aria-pressed', String(Number(b.dataset.distance)===run.course));
    $('manual').setAttribute('aria-pressed', String(manual));
    $('demo').setAttribute('aria-pressed', String(mode === 'demo'));
    $('trial').setAttribute('aria-pressed',String(trial));
    $('keys').hidden = !manual;
    $('handling').hidden = !manual;
    $('takes').hidden = manual || trial;
    $('seek').hidden = $('trials').hidden = !trial;
    $('impact').hidden = !trial && !course;
    $('line').hidden = trial;
    if (trial || course) {
      text($('contact'),speed(run.hit?.speed));
      text($('effective'),speed(run.hit?.effective));
      text($('shock'),speed(run.hit?.shock ?? run.boat.shock));
    }
    if (trial) {
      $('seek').max = duration-1;
      $('seek').value = frame;
      trials.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===scene)));
    }
    shots.forEach((b, i) => b.setAttribute('aria-pressed', String(mode === 'demo' && i === scene)));
    text($('now'), manual ? run.result || (run.passed ? 'Đã né đá!' : course ? 'Tự lái · '+String(run.course).replace('.',',')+' m' : 'Tự lái') : solo ? title($('library').value)
      : run.crash > 0 ? 'Vỡ xuồng · F2' : trial ? cases[scene].name : takes[scene].name);
    const progress = manual ? (guest.state === 'climb' ? guest.climb / 3 : motor.throttle)
      : Math.min(frame / duration, 1);
    $('fill').style.transform = 'scaleX(' + progress + ')';
    const gauge = guest.state === 'climb' ? 'Leo ' + guest.climb.toFixed(1) + ' / 3 s' :
      'Ga ' + Math.round(100 * motor.throttle) + '%';
    text($('counter'), manual ? gauge : (Math.min(frame, duration) / 60).toFixed(1) + ' / ' + duration / 60 + ' s');
    for (const role of roles) {
      const clip = state[role].clip;
      const label = clip === 'NPC.grip3' && guest.caughtRim ? 'Bám mạn cạnh P2' : title(clip);
      const count = !solo && role === 'P2' && ['pulling', 'dead'].includes(motor.state)
          ? ' ' + motor.pulls + '/4' : '';
      const gas = role === 'P2' && motor.overlays.find(o => o.clip === 'P2.throttle' || o.clip === 'P2.ease');
      const hint = gas ? (gas.clip === 'P2.throttle' ? ' · ga ↑' : ' · ga ↓') : '';
      const soaked = { P1: 'Va mạnh', NPC: 'Rơi tõm!', P2: 'Hoảng hốt' };
      text(badges[role], run.crash > 0
        ? (run.crash > (role === 'NPC' ? 1.86 : 2.52) ? 'Ngó lên' : soaked[role])
        : label + count + hint);
    }
    let hint = solo ? 'Đang lặp riêng một hoạt ảnh. Chọn tình huống bên trên để xem cả đội.' :
      'Chọn một tình huống để xem lại, hoặc vào Tự lái để thử điều khiển.';
    if (trial) {
      hint = run.hit?.hull ? 'Xuồng vỡ do va quá mạnh. Cảnh tách đôi minh họa F2.' :
        run.hit?.blocked ? 'Chống kịp! So sánh tốc độ va với phần còn lại sau khi chống.' :
        run.hit ? 'Không kịp chống. Tốc độ va tác động trực tiếp lên xuồng.' :
        run.rock ? 'Chú ý mũi xuồng. Kéo thanh thời gian để xem lại lúc va đá.' :
        'Quan sát lực đẩy khi tăng ga, đổi hướng, nhấc rồi dìm chân vịt.';
      if (run.result==='F1') hint += ' Anh Khoa rơi xuống nước (F1).';
    } else if (run.crash != null) hint = run.hit?.hull
      ? 'Va đá ở ' + speed(run.hit.speed) + '. Hai nửa xuồng tách ra để minh họa F2.'
      : 'Va đá từ 3,5 m/s làm vỡ xuồng (F2).';
    else if (!solo && !manual && scene === 1)
      hint = 'Gãy chèo vẫn đi tiếp được. Quạt bằng tay rồi vào trạm lấy chèo mới.';
    if (manual) {
      const stalled = ['dead', 'pulling'].includes(motor.state);
      text(keyButtons.a.firstChild, bow.state === 'broken' ? 'Quạt tay' : 'Chèo');
      text(keyButtons.j.firstChild, motor.depth > 0.5 ? 'Nhấc' : 'Dìm');
      text(keyButtons.x.firstChild, guest.state === 'grip' ? 'Gọi gió' : 'Bám mạn');
      const disabled = {
        d: bow.state === 'broken', f: bow.state === 'broken', s: bow.state === 'broken',
        j: stalled, k: stalled, l: stalled || motor.state === 'sputter', i: !stalled, o: !stalled,
        q: bow.state === 'broken', b: guest.state !== 'sit',
        arrowleft:stalled, arrowright:stalled,
        z: guest.state === 'grip' || guest.state === 'climb',
      };
      for (const [key, b] of Object.entries(keyButtons)) {
        b.classList.toggle('pressed', run.held.has(key) || (key === 'c' && run.docked));
        b.disabled = Boolean(disabled[key] && !guest.terminal);
      }
      hint = guest.terminal ? 'Hết lượt! Chọn Chơi lại hoặc bấm phím bất kỳ bên trên để bắt đầu lượt mới.' :
        stalled ? 'Máy đã tắt. Nhấn Giật dây bốn lần, mỗi lần cách nhau một nhịp.' :
        (guest.state === 'climb' || guest.state === 'grip') && run.docked && run.boat.speed > 1
          ? 'Xuồng còn chạy nhanh. Giảm còn 1 m/s hoặc thấp hơn để Anh Khoa leo lên.' :
        guest.state === 'climb' ? 'Chờ Anh Khoa leo đủ ba nhịp để trở lại ghế.' :
        bow.state === 'broken' ? 'Quạt bằng tay hoặc vào trạm nghỉ hai giây để nhận chèo mới.' :
        guest.state === 'grip' ? 'Bấm G để gọi gió. Khi xuồng chậm, bấm C để Anh Khoa leo lên.' :
        bow.state === 'brace' ? 'Đang chống. Nhấn Chèo để đẩy xuồng, thả Giữ chống để hạ chèo.' :
        motor.depth === 0 && motor.throttle > .01 ? 'Chân vịt đang nhấc khỏi nước. Bấm Dìm để tạo lực đẩy.' :
        'Bấm Dìm rồi giữ Tăng ga để tăng tốc. Thả để giảm ga, giữ Rẽ trái hoặc Rẽ phải để lái.';
      if (course) {
        hint = run.result==='F2' ? 'Va mạnh làm vỡ xuồng (F2). Chọn đường chạy để thử lại.' :
          run.result==='F1' ? 'Anh Khoa rơi xuống nước (F1). Thử lại và giữ chống sớm hơn.' :
          run.hit?.blocked ? (run.hit.broken ? 'Chống kịp! Chèo gãy, xuồng còn nguyên.' : 'Chống kịp! Lực va đã giảm.') :
          run.hit ? 'Đã va đá. Chọn lại đường chạy để thử một nhịp chống khác.' :
          run.passed ? 'Đã né được đá! Chọn đường chạy để thử lại từ đầu.' :
          'Dìm (J), giữ ga (K). Giữ chống (Q) trước khi va hoặc dùng ← → để né đá.';
      }
    }
    text($('hint'), hint);
  }

  $('manual').onclick = () => select('manual');
  $('demo').onclick = () => select('demo', 0);
  $('trial').onclick = () => select('trial', 0);
  $('seek').oninput = () => {
    setPause(true);
    run.seek($('seek').valueAsNumber);
    cut = redraw = true;
    refresh();
  };
  $('library').onchange = e => e.target.value ? select('solo', e.target.value) : select('demo', 0);
  $('play').onclick = () => setPause(!paused);
  $('reset').onclick = () => { run.reset(); cut = true; setPause(false); refresh(); };
  $('rate').onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1;
    text($('rate'), String(rate).replace('.', ',') + '×');
  };
  function camera(next) {
    follow = next;
    spin = null;
    yaw = follow ? aft : 0;
    pitch = follow ? .97 : .17;
    $('viewer').classList.toggle('follow',follow);
    $('follow').setAttribute('aria-pressed',String(follow));
    $('side').setAttribute('aria-pressed',String(!follow));
    (follow ? $('activity') : canvas.parentElement).append($('labels'));
    redraw = true;
  }
  $('follow').onclick = () => camera(true);
  $('side').onclick = () => camera(false);
  $('angle').onclick = () => {
    spin = spin ? null : { start: performance.now(), yaw };
    if (!spin) camera(follow);
    redraw = true;
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    spin = null;
    drag = [e.clientX, e.clientY, yaw, pitch];
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('lostpointercapture', () => { drag = undefined; });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    yaw = drag[2] + (e.clientX - drag[0]) * 2 * Math.PI / canvas.clientWidth;
    pitch = Math.max(follow ? .28 : -.04, Math.min(follow ? 1.45 : .42,
      drag[3] + (e.clientY - drag[1]) / 355));
    redraw = true;
  });
  window.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ['SELECT','INPUT'].includes(e.target.tagName)) return;
    const key = e.key.toLowerCase();
    if (keyButtons[key]) { e.preventDefault(); press(key, true); }
    if (key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPause(!paused); }
  });
  window.addEventListener('keyup', e => {
    const key = e.key.toLowerCase();
    if (keyButtons[key]) press(key, false);
  });
  window.addEventListener('blur', () => { for (const code of run.held) press(code, false); });
  window.addEventListener('resize', () => { redraw = true; });
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  function loop(now) {
    if (!paused) {
      accumulator += Math.min(0.125, Math.max(0, (now - last) / 1000)) * rate;
      while (accumulator >= 1 / 60) {
        const scene = run.scene;
        run.tick();
        if (scene !== run.scene) cut = true;
        sceneTime += 1 / 60;
        accumulator -= 1 / 60;
        redraw = true;
      }
    }
    if (spin) {
      const s = Math.min(1, Math.max(0, (now - spin.start) / 4400));
      yaw = spin.yaw + s * s * (3 - 2 * s) * Math.PI * 2;
      if (s === 1) spin = null;
      redraw = true;
    }
    last = now;
    if (redraw) {
      refresh();
      render(run.state, run.mode==='trial' ? run.frame/60 : sceneTime, yaw, pitch, cut, run.crash, follow, run.stage);
      cut = redraw = false;
    }
    requestAnimationFrame(loop);
  }

  $('viewer').classList.toggle('boat', model.meshes.some(m => m.role === 'stage'));
  camera(true);
  $('viewer').setAttribute('aria-busy', 'false');
  setPause(paused);
  loop(performance.now());
  status.hidden = true;
}

init().catch(error => {
  status.hidden = false;
  status.textContent = 'Chưa mở được bản 3D. ' + error.message;
  console.error(error);
});

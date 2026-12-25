(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const data = window.COOP_REVIEW;
  const [before, now] = data.samples;
  const local = location.protocol === 'file:';
  const base = local ? 'http://127.0.0.1:4200/' : location.origin + '/';
  const format = (n, digits=2) => n.toLocaleString('vi-VN', { maximumFractionDigits: digits });
  const meters = n => format(n) + ' m';
  const seconds = n => format(n) + ' s';
  const roman = ['', 'I', 'II', 'III', 'IV'];
  const image = name => window.COOP_IMAGES?.[name] ?? 'review/' + name + '.jpg';
  const mapLink = (id, s) => base + '?map=' + id + '&s=' + s;
  const append = (parent, tag, text) => {
    const child = document.createElement(tag);
    if (text !== undefined) child.textContent = text;
    parent.append(child);
    return child;
  };
  const link = (parent, label, url) => {
    const a = append(parent, 'a', label);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  };
  function pressed(group, active) {
    for (const btn of all('[data-' + group + ']:is(button)')) {
      btn.setAttribute('aria-pressed', String(+btn.dataset[group] === active));
    }
  }
  for (const img of all('[data-shot]')) img.src = image(img.dataset.shot);
  for (const a of all('a[data-play]')) a.href = base + a.dataset.play;
  document.querySelector('.offline').hidden = !local;
  for (const m of data.buoys) {
    const row = append($('rows'), 'tr');
    const pair = Math.floor(m.index / 2) + 1;
    for (const text of [pair + (m.index % 2 ? 'B' : 'A'), meters(m.s), m.y > 0 ? 'Trái' : 'Phải',
      format(m.low) + '–' + format(m.high)]) append(row, 'td', text);
  }

  // Hai cách lái có cùng vị trí và cùng vận tốc tại thời điểm bắt đầu.
  const titles = ['','Đi xuyên để lấy đà','Thoát vòng hút trong 11 giây','Một giây để sửa hướng','Phải chọn lối từ trước'];
  const tips = ['', 'P1 nhắm xuôi dòng, P2 giữ lực máy. Với tốc độ từ 1 m/s và mũi đủ thẳng, xuồng nhận thêm 630 N trong tối đa 0,9 giây. Lướt xuyên tâm vẫn an toàn.',
    'Khi khoảng cách tới tâm dưới 5 m, thời gian kẹt bắt đầu cộng. P1 đưa mũi ra ngoài, P2 tăng ga sau khi mũi đã quay. Ở ngoài đủ một giây để xóa đếm kẹt.',
    'Ở chặng này, kẹt đủ 8 giây là thua. Nếu lọt vào lõi dưới 1,5 m, hai người chỉ còn một giây để thoát. Các chặng sau rút ngắn cả hai mốc.',
    'Kẹt đủ 5,5 giây hoặc vừa lọt vào lõi là thua. Ở vị trí này, thử đổi cự ly từ 16 m xuống 11 m để xem bot còn kịp thoát hay không.'];
  const phases = { clear:'Ngoài xoáy', warning:'Cảnh báo', surf:'Lướt', boost:'Tăng tốc', pull:'Đang hút',
    trap:'Đang kẹt', escape:'Sắp thoát', core:'Trong lõi' };
  const resultName = { passed:'Qua mốc', F3:'F3 · Hết giờ kẹt', F7:'F7 · Lọt lõi', timeout:'Hết 15 giây' };
  const path = pts => 'M' + pts.map(p => p.join(' ')).join('L');
  const trail = frames => path(frames.map(f => [f[1], f[2]]));
  let tier = 1, policy = 0, distance = 0;
  let scene, track, frameIndex = 0, anim = 0, jumps = [];
  const paint = idx => {
    frameIndex = idx;
    const f = track.frames[idx], last = track.frames.length - 1;
    const [time,x,y,angle,speed,phase,r,stuck,core,boost] = f;
    $('time').value = idx;
    $('time').setAttribute('aria-valuetext', seconds(time) + ' · ' + phases[phase]);
    $('timer').textContent = format(time,1) + ' / ' + seconds(track.frames[last][0]);
    $('skiff').setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + angle + ')');
    $('track').setAttribute('d', trail(track.frames.slice(0, idx+1)));
    const helm = Math.round(f[10]);
    $('p1data').textContent = 'P1 · ' + (helm ? (helm > 0 ? 'Trái ' : 'Phải ') + Math.abs(helm) + '°' : 'Thẳng');
    $('p2data').textContent = 'P2 · Ga ' + Math.round(100*f[11]) + '%';
    for (const [i,jump] of jumps.entries()) {
      const active = idx >= jump.idx && (!jumps[i+1] || idx < jumps[i+1].idx);
      jump.btn.setAttribute('aria-pressed',String(active));
    }
    $('speed').textContent = format(speed) + ' m/s';
    $('radius').textContent = meters(r);
    $('phase').textContent = phases[phase];
    $('outcome').textContent = (idx === last ? '' : 'Kết quả · ') + resultName[track.result];
    const label = tier === 1 ? 'Đẩy thêm' : core > 0 ? 'Cứu lõi' : 'Giờ kẹt còn';
    const value = tier === 1 ? boost : core > 0 ? scene.grace-core : scene.limit-stuck;
    $('meter').textContent = label;
    append($('meter'), 'b', seconds(Math.max(0,value)));
  };
  const stop = () => {
    cancelAnimationFrame(anim); anim = 0;
    $('play').textContent = frameIndex === track.frames.length - 1 ? 'Phát lại' : frameIndex ? 'Tiếp' : 'Phát';
  };
  $('time').oninput = () => { paint(+$('time').value); stop(); };
  $('play').onclick = () => {
    if (anim) { stop(); return; }
    if (frameIndex === track.frames.length-1) paint(0);
    $('play').textContent = 'Dừng';
    const offset = performance.now() - track.frames[frameIndex][0]*1000;
    const onTick = t => {
      let i = frameIndex;
      while (i+1 < track.frames.length && track.frames[i+1][0]*1000 <= t-offset) i++;
      if (i !== frameIndex) paint(i);
      if (i === track.frames.length-1) stop();
      else anim = requestAnimationFrame(onTick);
    };
    anim = requestAnimationFrame(onTick);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  function loadTrial() {
    pressed('tier',tier);
    pressed('policy',policy);
    pressed('distance',distance);
    scene = data.cases[tier-1];
    const pair = scene.trials[distance];
    track = pair[policy];
    $('time').max = track.frames.length-1;
    const names = ['', 'chill','medium','large','death'];
    $('scene').src = image(names[tier]);
    $('scene').alt = 'Xoáy ' + data.names[tier] + ' trong game, màn ' + scene.id;
    $('site').textContent = 'Màn ' + scene.id + ' · ' + meters(scene.s);
    $('tour').href = mapLink(scene.id,scene.s-(tier===1 ? 13 : 12));
    $('idea').textContent = titles[tier];
    $('tactic').textContent = tips[tier];
    const tint = getComputedStyle(document.querySelector('button[data-tier="' + tier + '"]')).getPropertyValue('--tier');
    $('xoay').style.setProperty('--tint', tint);
    const [left,right] = scene.banks;
    const banks = path(left) + path(right);
    $('banks').setAttribute('d',banks);
    const edges = path(left.concat([...right].reverse())) + 'Z';
    $('canal').setAttribute('d',edges);
    $('texture').setAttribute('d',edges);
    $('outer').setAttribute('r',data.rules.pull);
    $('trap').setAttribute('r',tier > 1 ? data.rules.trap : 0);
    $('core').setAttribute('r',tier > 2 ? data.rules.core : 0);
    $('ghost').setAttribute('d',trail(pair[1-policy].frames));
    $('comment').textContent = 'Gần tâm nhất ' + meters(track.closest) + '. ' +
      (track.result === 'timeout' ? 'Khi hết thời gian theo dõi, xuồng vẫn chưa qua mốc và chưa thua.' :
       tier === 4 && distance && !policy ? 'Đã phối hợp từ 11 m nhưng vẫn lọt lõi. Thử lại từ 16 m.' :
       'Khi ' + (policy ? 'phối hợp' : 'thả trôi') + ' ở cùng cự ly, kết quả là “' + resultName[pair[1-policy].result] + '” sau ' + seconds(pair[1-policy].frames.at(-1)[0]) + '.');
    $('states').replaceChildren();
    jumps = [];
    track.frames.forEach((f, idx) => {
      if (idx && track.frames[idx-1][5] === f[5]) return;
      const btn = append($('states'),'button',phases[f[5]]);
      btn.title = seconds(f[0]);
      btn.setAttribute('aria-label', phases[f[5]] + ' · ' + seconds(f[0]));
      btn.onclick = () => { paint(idx); stop(); };
      jumps.push({btn,idx});
    });
    paint(0); stop();
  }
  for (const b of all('button[data-tier]')) b.onclick = () => { tier = +b.dataset.tier; loadTrial(); };
  for (const b of all('button[data-policy]')) b.onclick = () => { policy = +b.dataset.policy; loadTrial(); };
  for (const b of all('button[data-distance]')) b.onclick = () => { distance = +b.dataset.distance; loadTrial(); };
  loadTrial();

  const loadLevel = id => {
    pressed('level',id);
    const c = data.campaign[id-1];
    $('name').textContent = c.name;
    $('length').textContent = format(c.length/1000) + ' km · ' + c.legs.length + ' chặng';
    $('axis').replaceChildren(); $('legs').replaceChildren();
    const position = (node,s) => { node.style.left = s / c.length * 100 + '%'; };
    position(append($('axis'),'i'),0); position(append($('axis'),'i'),c.length);
    c.legs.forEach((leg,i) => {
      const {tier,limit,grace,speed,inflow} = leg;
      if (i) {
        const rest = append($('axis'),'i');
        rest.className = 'stop';
        position(rest, (c.legs[i-1].end + leg.start) / 2);
      }
      const card = append($('legs'),'article'); card.dataset.tier = tier;
      append(card,'strong', roman[tier] + ' · ' + data.names[tier]);
      append(card,'b','Chặng ' + (i+1) + ' · ' + format(leg.start)+'–'+meters(leg.end));
      append(card,'p','Xoay ' + format(speed) + ' · Hút ' + format(inflow) + ' m/s');
      append(card,'p',!limit ? 'Đi xuyên được · Có tăng tốc' : 'Kẹt ' + seconds(limit) + (grace === null ? ' · Lõi an toàn' :
        grace ? ' · Cứu lõi ' + seconds(grace) : ' · Lọt lõi là thua'));
      for (const s of leg.sites) {
        const href = mapLink(id,s-12);
        const dot = link($('axis'),roman[tier],href);
        dot.dataset.tier = tier;
        dot.title = 'Xem xoáy ' + data.names[tier] + ' ở ' + meters(s);
        dot.setAttribute('aria-label',dot.title);
        position(dot,s);
        link(card,meters(s) + ' ↗',href);
      }
    });
  };
  for (const {id} of data.campaign) {
    const b = append($('levels'),'button','Màn ' + id);
    b.dataset.level = id;
    b.onclick = () => loadLevel(id);
  }
  loadLevel(1);
  for (const [key, text, unit] of [
    ['row','P1 chèo thẳng 60 giây ở Bến tập',' m'],
    ['cold','P1 chèo 10 giây khi máy tắt ở màn 3',' m'],
    ['yawP2','Chỉ P2 rê chuột khi đang chạy','°'],
    ['yawP1','P1 rê chuột, P2 giữ tốc độ','°'],
    ['alone','Chỉ P2 đưa xuồng tới trạm đầu','/2'],
  ]) {
    const row = append($('scores'),'tr');
    append(row,'td',text);
    for (const sample of data.samples) append(row,'td',format(sample[key]) + unit);
  }
  for (const s of data.samples) {
    const labels = { F7:'lọt lõi', F3:'kẹt quá lâu', passed:'qua mốc', timeout:'hết giờ quan sát' };
    const counts = s.results.coast;
    const sum = Object.values(counts).reduce((a,b) => a+b,0);
    append($('coast'),'b',s === before ? 'Trước cập nhật' : 'Sau cập nhật');
    const bar = append($('coast'),'div'); bar.className='stack';
    const list = [];
    for (const [code,label] of Object.entries(labels)) {
      const n=counts[code];
      if (!n) continue;
      const piece = append(bar,'span');
      piece.style.width = n/sum*100 + '%';
      piece.className = code;
      list.push(n + ' ' + label);
    }
    append($('coast'),'p',list.join(' · '));
  }
  function finding(result, note) {
    const span = append($('finding'),'span');
    append(span,'b',result);
    span.append(note);
  }
  const runs = data.campaign.length*now.seeds.length;
  finding(now.results.center.reachedFirstRestM1 + '/3','lượt bám tim sông tới trạm đầu màn 1, bằng bản cũ. Cách lái này chỉ đạt ' + now.hits + '/12 hàng phao.');
  finding('0/' + runs,'lượt bám tim về bến. Một lượt hết giờ. Chỉ chạy thẳng cũng không lần nào tới trạm đầu.');
  finding(now.results.bot.results.win + '/' + runs, 'lượt bot phối hợp về bến qua đường vòng. Bot nghỉ đủ ' + now.rests + '/30 trạm và đạt ' + now.both + '/12 hàng phao.');

  const check = $('check');
  const fields = [...check.elements].filter(el => el.name);
  const storageKey = 'nts.coop.review.form.1';
  const read = field => field.type === 'checkbox' ? field.checked : field.value;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    for (const f of fields) if (Object.hasOwn(saved,f.name)) {
      if (f.type === 'checkbox') f.checked = !!saved[f.name];
      else f.value = saved[f.name];
    }
  } catch { $('saved').textContent = 'Dùng nút tải phiếu để giữ kết quả.'; }
  check.oninput = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(fields.map(f => [f.name,read(f)]))));
      $('saved').textContent = 'Đã lưu nháp trên máy này.';
    } catch { $('saved').textContent = 'Dùng nút tải phiếu để giữ kết quả.'; }
  };
  check.onsubmit = event => {
    event.preventDefault();
    const lines=['Nothing to Say · Phiếu thử hai vai',new Date().toLocaleString('vi-VN'),''];
    for (const f of fields) {
      const label = f.labels[0].firstChild.textContent.trim() || f.labels[0].textContent.trim();
      lines.push(f.type === 'checkbox' ? (f.checked ? '[x] ' : '[ ] ') + label : label + ' · ' + (f.value || '—'));
    }
    const url = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\r\n')],{ type:'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href=url; a.download = 'Nothing-to-Say-' + (check.elements.pair.value.trim().replace(/[^a-zA-Z0-9_-]/g,'-') || 'playtest') + '.txt';
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 3000);
  };
})();

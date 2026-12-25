// Xem trước seed mẫu, dùng chung cảnh với game. Không tạo phòng, không ghi sao.
import { createDrillView } from './drill.mjs';
import { TIERS } from '/src/game/encounters.mjs';
import { createRun } from '/src/game/run.mjs';
import { createRiver } from '/src/game/river.mjs';
import { packState, openState } from '/src/net/protocol.mjs';

const $ = id => document.getElementById(id);
const landmarks = ['Nhà canh', 'Sạp trái cây', 'Lò gốm', 'Kho lúa', 'Guồng gió', 'Thủy đình'];

// Vẽ đường đi của seed mẫu, quay dọc theo hướng bến đầu → bến cuối.
export function routeShape(level) {
  const river = createRiver(level), canvas = document.createElement('canvas');
  canvas.width = 312; canvas.height = 112;
  const ctx = canvas.getContext('2d'), end = river.at(level.length), a = Math.atan2(end.y, end.x);
  const point = s => {
    const p = river.at(s);
    return [p.x * Math.cos(a) + p.y * Math.sin(a), p.x * Math.sin(a) - p.y * Math.cos(a)];
  };
  const path = Array.from({length: 321}, (_, i) => point(i * level.length / 320));
  const xs = path.map(p => p[0]), ys = path.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  const scale = Math.min(280 / w, 84 / h);
  const at = ([u,v]) => [156 + (u-x-w/2)*scale, 56 + (v-y-h/2)*scale];
  ctx.beginPath();
  for (const p of path) ctx.lineTo(...at(p));
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = '#0d4948'; ctx.lineWidth = 14; ctx.stroke();
  ctx.strokeStyle = '#61e0cf'; ctx.lineWidth = 7; ctx.stroke();
  for (const z of river.zones) {
    ctx.beginPath(); ctx.arc(...at(point(z.start+15)), 9, 0, Math.PI*2);
    ctx.fillStyle = z.kind === 'rest' ? '#ffc13c' : '#fff9e5'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#0d4948'; ctx.stroke();
  }
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

export function createTour(world, hud, exit, calm, autoOpen, controls) {
  const root = $('tour'), slider = $('distance'), travel = $('travel'), query = new URLSearchParams(location.search);
  const tag = root.querySelector('output'), levels = root.querySelector('nav'), stops = root.querySelector('section');
  let on = false, moving = false, s = 0, cut = true, elapsed = 0, run, pose, preview = false, time = 0, ducks;
  const drill = createDrillView({ world, hud, ...controls, resetCamera: () => { cut = true; move(false); } });
  const button = (text, click) => {
    const el = document.createElement('button'); el.textContent = text; el.onclick = click; return el;
  };
  const move = yes => { moving = yes; travel.textContent = moving ? 'Dừng' : 'Đi dọc sông'; };
  function jump(m) {
    move(false); s = Math.max(0, Math.min(m, run.level.length)); cut = true;
    const zone = run.river.zoneAt(s);
    preview = zone?.kind === 'rest' || zone?.kind === 'finish';
    hud.clearDock();
    if (preview) {
      // Thử trạm bằng luật trong run.step(), không tác động tới chuyến đang chơi.
      run = createRun({level:run.level.id, seed:run.level.seed});
      const p = run.river.at(s);
      Object.assign(run.hull.state, {x:p.x, y:p.y, yaw:p.a, s, n:0, vx:0, vy:0, omega:0});
      elapsed = 0;
    }
    query.set('map', run.level.id); query.set('s', Math.round(s));
    history.replaceState(null, '', '/?' + query);
  }
  function select(id, m = 32) {
    on = true; document.body.dataset.screen = 'tour';
    run = createRun({level:id, seed:20261223});
    const l = run.level;
    pose = openState(packState(0,run.state,run.river),run.river);
    ducks = run.state.flocks.flatMap((f,i) => f.ducks.map((d,j) => ({...d,key:i+'-'+j})));
    world.build(l);
    drill.targets(run.river);
    root.querySelector('h2').textContent = id + ' · ' + l.name;
    slider.max = l.length;
    [...levels.children].forEach((b,i) => b.setAttribute('aria-pressed', i + 1 === id));
    const sites = [[landmarks[id-1], world.trip.plan.landmarks[0][1] - 18]];
    if (id === 1) sites.push(['Phao tập', 32], ['Gỡ đuôi', 70]);
    if (id === 3) sites.unshift(['Giật máy', 15]);
    for (const [type,name] of [['gate','Cửa gắt'],['rapid','Ghềnh'],['vortex','Xoáy'],['rain','Mưa']]) {
      const f = l.features.find(v => v.type === type);
      if (f) sites.push([name, type === 'rain' ? f.s + 4 : f.s - (type === 'gate' ? 25 : 12)]);
    }
    let index = 0;
    for (const z of run.river.zones) if (z.kind !== 'start') sites.push([z.kind==='rest' ? 'Trạm ' + (++index) : 'Về đích', z.start + 12]);
    stops.replaceChildren(...sites.map(([name,d]) => button(name, () => jump(d))));
    jump(m);
  }
  for (let id=1; id<=6; id++) levels.append(button('Màn ' + id, () => select(id)));
  slider.oninput = () => jump(+slider.value);
  travel.onclick = () => {
    if (moving) jump(s);
    else { if (s >= run.level.length) jump(0); preview = false; hud.clearDock(); move(true); }
  };
  $('closeTour').onclick = () => {
    on = false; hud.clearDock(); query.delete('map'); query.delete('s');
    history.replaceState(null, '', '/' + (query.size ? '?' + query : '')); exit();
  };
  $('explore').onclick = () => select(1);
  $('explore').disabled = false;
  if (autoOpen && !location.hash && /^[1-6]$/.test(query.get('map'))) select(+query.get('map'),query.has('s') && Number.isFinite(+query.get('s')) ? +query.get('s') : 32);
  function draw(dt) {
    if (drill.active) return drill.draw(dt);
    time += dt;
    if (moving) {
      s = Math.min(s + dt * 13, run.level.length);
      if (s >= run.level.length) { if (run.level.id < 6) { select(run.level.id + 1,0); move(true); } else jump(s-15); }
    }
    if (preview) {
      elapsed += dt;
      while (elapsed >= 1 / 60 && !run.state.result) {
        run.step(); elapsed -= 1 / 60;
        for (const e of run.events) {
          if (e.type === 'stationEnter' && e.saved) hud.saved(run.level, e.section, true);
          if (e.type === 'win') hud.saved(run.level, e.section, true, true);
          if ((e.saved || e.type === 'win') && !calm()) world.cheer(run.state.x,run.state.y,run.state.yaw);
        }
      }
      pose = openState(packState(0,run.state,run.river),run.river);
      hud.dock(pose, false, dt, true);
    }
    const p = run.river.at(s), view = {...pose, tick: Math.round(time*60), s,x:p.x,y:p.y,yaw:p.a};
    if (!preview) {
      view.ducks = ducks;
      const here = f => f.s <= s && s <= f.end, wind = run.river.winds.find(here);
      view.rain = +run.river.rains.some(here);
      view.wind = wind ? (wind.params.direction === 'left' ? 1 : -1)*wind.params.forceN : 0;
    }
    const [,first,bank] = world.trip.plan.landmarks[0];
    const focus = Math.max(0, 1 - Math.abs(s - first + 18)/17);
    const shot = preview ? {back:9.3,up:4.8,ahead:1.3,look:.32,turn:-.25}
      : {back:13,up:10,ahead:3.6,look:1.15*focus,pan:-bank*4.8*focus,turn:-.12};
    world.show(view, dt, {cut, idle: !moving, shot:{...shot,solo:true}});
    cut = false; world.render();
    slider.value = Math.round(s);
    drill.preview(s);
    const nearby = run.river.whirls.find(w => Math.abs(w.s - s) <= 24);
    const label = Math.round(s) + ' / ' + run.level.length + ' m' + (nearby ? ' · Xoáy ' + TIERS[nearby.tier] : '');
    if (tag.textContent !== label) tag.textContent = label;
  }
  return {get active() {return on;}, draw, drill};
}

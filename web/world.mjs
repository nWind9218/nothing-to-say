/**
 * Cảnh trong Babylon.js: cả đội trên xuồng, dấu nhắm, bọt nước và camera.
 * Sông, đất, trời, bến và vật cản nằm ở web/journey.mjs, lấy từ gói src/environment.
 *
 *   const world = await createWorld(canvas, progress);
 *   world.build(level);                      // dựng sông của một màn
 *   world.show(view, dt, { cut, crash, me }); // mỗi khung hình, view như run.state
 *   world.aim(x, y, role)                    // điểm ảnh → góc nhắm và điểm trên nước
 *
 * Chỉ vẽ. Không có luật chơi nào ở đây. Trục game (x, y trái) sang Babylon là
 * (x, cao, -y), xem src/game/CONTRACT.md.
 */
import { createRiver, clamp, smooth, bypass } from '/src/game/river.mjs';
import { createCrew, ROLES as CAST } from '/art/characters/export/crew-babylon.mjs';
import { createJourney } from './journey.mjs';

const { abs, min, max, sin, cos, hypot, atan2, PI, sqrt, exp } = Math;
const B = globalThis.BABYLON, { Vector3, Color3, Color4, Quaternion, Matrix } = B;
const V = (x, y, h = 0) => new Vector3(x, h, -y);
const wrap = a => atan2(sin(a), cos(a));
const FACE = 0x20000000;                     // lớp chỉ khung mặt Khoa thấy
export const TINT = { P1: '#ff8a1f', P2: '#12b5b0' };

export async function createWorld(canvas, progress = () => {}) {
  const engine = new B.Engine(canvas, true, { stencil: false, audioEngine: false, powerPreference: 'high-performance' });
  const scene = new B.Scene(engine);
  scene.useRightHandedSystem = true;
  scene.skipPointerMovePicking = true;
  scene.autoClear = true;
  const paint = (name, hex, more = {}) => {
    const m = new B.StandardMaterial(name, scene);
    m.diffuseColor = Color3.FromHexString(hex); m.specularColor = Color3.Black();
    return Object.assign(m, more);
  };
  /** Vẽ một họa tiết nhỏ bằng canvas, dùng cho nước, bọt và xoáy. */
  function sketch(name, size, draw, alpha = true) {
    const t = new B.DynamicTexture(name, size, scene, true), g = t.getContext();
    g.clearRect(0, 0, size, size); draw(g, size); t.update(); t.hasAlpha = alpha;
    return t;
  }

  // ---- Tải mô hình ----
  const load = (dir, file) => B.SceneLoader.ImportMeshAsync('', dir, file, scene);
  let done = 0;
  const total = CAST.length + 2, tick = got => { progress(++done / total); return got; };
  const [villages, ...people] = await Promise.all([
    load('/web/', 'riverside.glb').then(tick),
    ...[...CAST, 'boat'].map(async name => [name, tick(await load('/art/characters/export/glb/', name + '.lod1.glb'))]),
  ]);
  const cast = Object.fromEntries(people);

  // ---- Cả đội ----
  const crew = createCrew(cast);
  const cam = new B.UniversalCamera('main', new Vector3(-8, 4, 0), scene), close = new B.UniversalCamera('close', new Vector3(), scene);
  const trip = createJourney(scene, cam, bypass), kit = trip.kit;
  for (const m of villages.meshes) {
    m.setEnabled(false);
    if (!m.getTotalVertices()) continue;
    m.parent = null; m.isPickable = false;
    kit._protos[m.name] = { mesh: [m], size: m.getBoundingInfo().boundingSphere.radius };
  }
  for (const m of crew.meshes) m.receiveShadows = true;
  trip.cast(crew.meshes);

  // ---- Bọt và giọt nước ----
  function pool(mesh, count, { depth = false } = {}) {
    const at = new Float32Array(count * 16), color = new Float32Array(count * 4);
    mesh.thinInstanceSetBuffer('matrix', at, 16, false); mesh.thinInstanceSetBuffer('color', color, 4, false);
    mesh.alwaysSelectAsActiveMesh = true; mesh.isPickable = false; mesh.hasVertexAlpha = true;
    if (!depth) mesh.material.disableDepthWrite = true;
    return { mesh, at, color, count, flush() { mesh.thinInstanceBufferUpdated('matrix'); mesh.thinInstanceBufferUpdated('color'); } };
  }
  const soft = sketch('soft', 64, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.55, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
  const flat = (name, map) => { const m = B.MeshBuilder.CreateGround(name, { width: 1, height: 1 }, scene); m.material = paint(name, '#ffffff', { emissiveColor: new Color3(.55, .6, .6), opacityTexture: map }); return m; };
  const foam = pool(flat('bọt', soft), 220);
  const bead = B.MeshBuilder.CreateIcoSphere('giọt', { radius: .06, subdivisions: 1 }, scene);
  bead.material = paint('giọt', '#ffffff', { emissiveColor: new Color3(.35, .45, .45) });
  const drops = pool(bead, 260, { depth: true });
  const puffs = Array.from({ length: foam.count }, () => ({ life: 0 })), beads = Array.from({ length: drops.count }, () => ({ life: 0 }));
  let puffAt = 0, beadAt = 0;
  const puff = (x, y, size, life, alpha = .8, tint = null) => { Object.assign(puffs[puffAt = (puffAt + 1) % puffs.length], { x, y, size, life, full: life, alpha, tint }); };
  function splash(x, y, power = 1, tint = null, h = .1) {
    for (let i = 0; i < 14 * power; i++) {
      const a = 2 * PI * Math.random(), v = (.5 + 1.6 * Math.random()) * sqrt(power);
      Object.assign(beads[beadAt = (beadAt + 1) % beads.length], { x, y, h, vx: v * cos(a), vy: v * sin(a), vh: (1.6 + 2.4 * Math.random()) * sqrt(power), life: 1.2, size: .5 + 1.3 * Math.random() * sqrt(power), tint, gravity: 9.8 });
    }
    puff(x, y, 1 + power, .9, .9, tint);
  }
  // Hai chùm pháo giấy hai bên xuồng. Cùng một lưới, xoay và rơi riêng từng mảnh.
  const paper = B.MeshBuilder.CreatePlane('pháo giấy', {width:.105, height:.24, sideOrientation:B.Mesh.DOUBLESIDE}, scene);
  paper.material = paint('pháo giấy', '#ffffff', {emissiveColor:new Color3(.52,.52,.52)});
  const confetti = pool(paper, 320, {depth:true}), strips = [];
  const paperPose = Matrix.Identity(), paperRotation = Quaternion.Identity(), paperSize = Vector3.One(), paperPosition = Vector3.Zero();
  paper.setEnabled(false);
  function cheer(x, y, angle = heading) {
    if (calm) return;
    const colors = [[1,.78,.02], [1,.22,.04], [.04,.84,.81], [1,.16,.38], [1,.98,.79]];
    for (let i=0; i<80; i++) {
      const side = i%2 ? 1 : -1, a = angle + side * (1.52 + 2.3*(Math.random()-.5)), speed = 1 + Math.random()*3.5;
      strips.push({x:x-side*sin(angle),y:y+side*cos(angle),h:.48,vx:speed*cos(a),vy:speed*sin(a),vh:4.7+3.5*Math.random(),
        age:0, angle:a, spin:5+6*Math.random(), tint:colors[i%colors.length]});
    }
    if (strips.length > confetti.count) strips.splice(0,strips.length-confetti.count);
  }
  function drift(dt) {
    if (!strips.length) { if (paper.isEnabled()) paper.setEnabled(false); return; }
    let n = 0;
    for (const d of strips) {
      d.age += dt;
      d.vh = max(-2.3,d.vh-dt*7.8);
      d.h += d.vh*dt;
      if (d.h < 0 || d.age > 3.6) continue;
      const r = d.angle+d.spin*d.age;
      d.x += dt*(d.vx + .33*sin(r)); d.y += dt*(d.vy + .35*cos(r));
      d.vx *= exp(-1.36*dt); d.vy *= exp(-1.36*dt);
      Quaternion.RotationYawPitchRollToRef(r,1.4*sin(r*.7),r*.57,paperRotation);
      Matrix.ComposeToRef(paperSize,paperRotation,paperPosition.set(d.x,d.h,-d.y),paperPose);
      paperPose.copyToArray(confetti.at,16*n);
      confetti.color.set(d.tint,n*4); confetti.color[n*4+3] = min(1,d.h*2);
      strips[n++] = d;
    }
    strips.length = paper.thinInstanceCount = n; paper.setEnabled(n>0); confetti.flush();
  }
  function smoke(x, y, h, dark) { Object.assign(beads[beadAt = (beadAt + 1) % beads.length], { x, y, h, vx: .3 * (Math.random() - .5), vy: .3 * (Math.random() - .5), vh: .7 + .5 * Math.random(), life: 1.1, size: 2.2 + 2 * Math.random(), tint: dark ? [.25, .24, .23] : [.86, .86, .84], gravity: -.4 }); }

  // ---- Con trỏ chỉ vẽ ở HUD. Trên nước giữ hướng mũi, tầm chống và dấu gọi. ----
  const ring = sketch('ring', 128, (g, n) => { g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.arc(n / 2, n / 2, n * .38, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(n / 2, n / 2, n * .07, 0, 7); g.fill(); });
  const arrow = sketch('arrow', 256, (g, n) => { g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.globalAlpha = .35 + .2 * i; const x = n * (.06 + .2 * i); g.beginPath(); g.moveTo(x, n * .3); g.lineTo(x + n * .13, n * .5); g.lineTo(x, n * .7); g.lineTo(x + n * .07, n * .7); g.lineTo(x + n * .2, n * .5); g.lineTo(x + n * .07, n * .3); g.fill(); } });
  const reach = sketch('reach', 256, (g, n) => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 8; g.setLineDash([22, 14]); g.beginPath(); g.arc(n / 2, n / 2, n * .47, 0, 7); g.stroke(); });
  const stop = sketch('stop', 128, (g, n) => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4; g.lineTo(n * (.5 + .46 * cos(a)), n * (.5 + .46 * sin(a))); } g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillRect(n * .22, n * .42, n * .56, n * .16); });
  const decal = (name, map, w, d = w) => { const m = B.MeshBuilder.CreateGround(name, { width: w, height: d }, scene); m.material = paint(name, '#ffffff', { opacityTexture: map, disableLighting: true, emissiveColor: Color3.White(), disableDepthWrite: true, zOffset: -2 }); m.isPickable = false; m.isVisible = false; m.position.y = .12; return m; };
  const way = decal('hướng P1', arrow, 2.6, 1.3);
  way.material.emissiveColor = Color3.FromHexString(TINT.P1);
  const arm = decal('tầm với', reach, 4.4);
  const shouts = Array.from({ length: 3 }, () => ({ ping: decal('gọi', ring, 1.6), halt: decal('chậm', stop, 1.8) }));
  for (const s of shouts) for (const m of [s.ping, s.halt]) { m.billboardMode = B.Mesh.BILLBOARDMODE_NONE; }

  // ---- Dựng một màn ----
  let river = null, level = null;
  function build(next) {
    level = next; river = createRiver(next);
    trip.build(next, river);
    for (const f of [...puffs, ...beads]) f.life = 0;
    strips.length = 0; paper.setEnabled(false);
    focus = null; gaze = null;
    return river;
  }

  /** Dựng sẵn cảnh của lượt kế, xuất phát từ trạm thứ `section`. */
  function prepare(next, section = 0) { const r = createRiver(next); trip.prepare(next, r, (next.sections[section]?.start ?? 0) + 15); }

  // ---- Vịt và trâu: vị trí do mô phỏng quyết định, dáng cử động do gói cảnh lo ----
  const birds = new Map();
  /** Thứ tự của gói: vịt mẹ, bốn vịt con, con cưỡi lưng. */
  function herd(view, t, dt) {
    for (const b of river.buffaloes) { const root = trip.root(b.id); if (root) root.metadata.down = river.held.has(b.id) && !river.buffaloUp(b, t) && river.buffaloPhase(b, t) < 4; }
    const packs = new Map(), here = new Set();
    for (const d of view.ducks) {
      const [flock, i] = d.key.split('-').map(Number), root = trip.root(river.flocks[flock]?.id);
      here.add(d.key);
      if (!root) continue;
      let a = birds.get(d.key); if (!a) birds.set(d.key, a = { x: d.x, y: d.y, face: view.yaw });
      const vx = (d.x - a.x) / max(dt, .001), vy = (d.y - a.y) / max(dt, .001);
      if (dt && hypot(vx, vy) > .05) a.face += wrap(atan2(vy, vx) - a.face) * min(1, 8 * dt);
      a.x = d.x; a.y = d.y;
      const dead = d.state === 'dead', q = river.project(d.x, d.y, root.metadata.s); a.gone = dead ? (a.gone ?? 0) + dt : 0;
      // Vịt bị đụng: bật lên trời vài vòng, rơi tõm rồi nổi ngửa bụng.
      const g = a.gone, up = dead ? max(0, 3.4 * g - 3.2 * g * g) : 0;
      if (dead && g && g - dt < 1.0625 && g >= 1.0625) splash(d.x, d.y, 1.2);
      if (!packs.has(root)) packs.set(root, []);
      packs.get(root)[i] = { ds: q.s - root.metadata.s, y: -q.n, yaw: wrap(a.face - q.a), dead: dead && !up, h: up, spin: up ? 11 * g : 0, free: true };
      if (d.state === 'flee' && Math.random() < 12 * dt) puff(d.x, d.y, .4, .5, .9);
    }
    for (const [root, list] of packs) { for (let i = 0; i < 6; i++) list[i] ??= { ds: 0, y: 0, yaw: 0, dead: true, h: -3, free: true }; root.metadata.drive = list; }
    for (const key of birds.keys()) if (!here.has(key)) birds.delete(key);
  }

  // ---- Bọt trôi theo dòng ----
  function streams(view, dt) {
    drift(dt);
    for (const [i, p] of puffs.entries()) {
      if (p.life > 0) { p.life -= dt; const [cx, cy] = river.current(p.x, p.y, view.s); p.x += cx * dt; p.y += cy * dt; }
      const f = max(0, p.life / (p.full || 1)), size = p.life > 0 ? p.size * (.5 + 1.1 * (1 - f)) : 0, k = p.tint ?? [1, 1, 1];
      foam.at.set([size, 0, 0, 0, 0, 1, 0, 0, 0, 0, size, 0, p.x || 0, .1, -(p.y || 0), 1], i * 16);
      foam.color.set([...k, (p.alpha || 0) * f], i * 4);
    }
    foam.flush();
    for (const [i, d] of beads.entries()) {
      if (d.life > 0) { d.life -= dt; d.vh -= d.gravity * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.h += d.vh * dt; if (d.h < 0) d.life = 0; }
      const size = d.life > 0 ? d.size : 0, k = d.tint ?? [.85, 1, .98];
      drops.at.set([size, 0, 0, 0, 0, size, 0, 0, 0, 0, size, 0, d.x || 0, d.h || 0, -(d.y || 0), 1], i * 16);
      drops.color.set([...k, 1], i * 4);
    }
    drops.flush();
  }
  // Giữ riêng phần lưỡi đến vị trí gãy trên cán. Thả nó vào không gian
  // sông một lần để xuồng có thể chạy qua mảnh gỗ đang rơi.
  const oar = crew.meshes.find(m => m.name === 'Chèo mẫu');
  const shard = oar.clone('lưỡi chèo gãy');
  shard.parent = null;
  shard.makeGeometryUnique();
  const vertices = shard.getVerticesData(B.VertexBuffer.PositionKind);
  for (let i = 0; i < vertices.length; i += 3) {
    if (vertices[i + 2] > -.45) {
      vertices[i] *= .13; vertices[i + 1] *= .13; vertices[i + 2] = -.45;
    }
    vertices[i + 2] += 1.54;
  }
  shard.setVerticesData(B.VertexBuffer.PositionKind, vertices);
  shard.setEnabled(false);
  let fragment = null, snapped = false, churn = 0, wet = false;
  function breakOar(view, dt, cut) {
    const p = view.trio.P1;
    if (cut) { snapped = false; fragment = null; shard.setEnabled(false); wet = false; }
    if (p.clip !== 'P1.break') snapped = false;
    else if (!snapped && p.time >= .1) {
      snapped = true;
      const side = p.side || Math.sign(p.angle) || 1;
      const v = V(cos(view.yaw),sin(view.yaw)), n = V(-side*sin(view.yaw),side*cos(view.yaw));
      const start = V(view.x,view.y,1.12).add(v.scale(2.05)).add(n.scale(.67));
      fragment = { age: 0, start, side, yaw: view.yaw, velocity: V(view.vx*.45,view.vy*.45,1.9).add(n.scale(2.3)) };
      shard.setEnabled(true);
      shard.scaling.setAll(1 / 2.2);
    }
    if (!fragment) return;
    const f = fragment, t = f.age += dt;
    const height = f.start.y + f.velocity.y*t - 4.905*t*t;
    if (height <= .08 && !f.landed) {
      splash(shard.position.x,-shard.position.z,.72);
      trip.impact?.(shard.position.x,-shard.position.z,1.2);
      f.landed = t;
    }
    const drift = f.landed ? t - f.landed : 0;
    shard.position.copyFrom(f.start).addInPlace(f.velocity.scale(t - .7 * drift));
    shard.position.y = f.landed ? .08 + .03*sin(6*t) - .34*smooth(.95,1.55,drift) : height;
    const spin = 8 * min(t, f.landed || t);
    Quaternion.RotationYawPitchRollToRef(f.yaw + f.side*(.39 + .42*spin),
      (.18 + sin(spin))*(1 - smooth(.45,.65,t)), spin, shard.rotationQuaternion);
    if (drift > 1.55) { shard.setEnabled(false); fragment = null; }
  }
  function wake(view, dt, contact) {
    const { x, y, yaw, trio: { P1, P2 } } = view, c = cos(yaw), s = sin(yaw), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    churn += dt * (6 + 26 * P2.throttle * P2.depth + 5 * view.water);
    while (churn > 1) {
      churn--;
      if (P2.throttle * P2.depth > .05) { const [px, py] = at(-3.3 - .3 * Math.random(), .5 * (Math.random() - .5)); puff(px, py, .5 + .7 * P2.throttle, .9 + .7 * P2.throttle, .75); }
      else if (P2.throttle > .2 && P2.depth < .5 && Math.random() < .5) { const [px, py] = at(-3.2, 0); Object.assign(beads[beadAt = (beadAt + 1) % beads.length], { x: px, y: py, h: .3, vx: -c * 2 + 2 * (Math.random() - .5), vy: -s * 2 + 2 * (Math.random() - .5), vh: 3 * Math.random(), life: .8, size: .8, tint: null, gravity: 9.8 }); }
      if (view.water > 1.2) { const side = Math.random() < .5 ? -1 : 1, [px, py] = at(1.9 - 1.6 * Math.random(), side * (.6 + .15 * Math.random())); puff(px, py, .22 + .09 * view.water, .8, .5); }
    }
    if (['hot', 'sputter'].includes(P2.state) && Math.random() < (P2.state === 'sputter' ? 26 : 5) * dt) { const [px, py] = at(-2.6, 0); smoke(px, py, .8, P2.state === 'sputter'); }
    // Dùng chính đầu ngón tay hoặc mép lưỡi vừa giải trên khung xương.
    const p = contact && Vector3.TransformCoordinates(Vector3.FromArray(contact),oar.parent.computeWorldMatrix(true));
    if (p && p.y <= .04) {
      const hand = P1.clip === 'P1.paddle';
      if (!wet) {
        splash(p.x,-p.z,hand ? .43 : .66);
        trip.impact?.(p.x,-p.z,hand ? .65 : 1.1);
      }
      puff(p.x,-p.z,hand ? .26 : .42,.37,.78);
      wet = true;
    } else wet = false;
  }

  // ---- Camera: góc chủ dự án chọn trong vòng 4 ----
  const SHOT = { back: 7.4, up: 4.5, ahead: 2.4, look: 1, fov: .9, turn: -.18 };
  cam.minZ = close.minZ = .1; cam.maxZ = 900; close.maxZ = 60; close.fov = .52;
  for (const m of crew.meshes) if (m.parent?.name === 'NPC') m.layerMask |= FACE;
  close.layerMask = FACE;
  const tile = new B.DynamicTexture('tile', 4, scene, false); tile.getContext().fillStyle = '#bfe9e0'; tile.getContext().fillRect(0, 0, 4, 4); tile.update();
  const backdrop = new B.Layer('backdrop', null, scene, true); backdrop.texture = tile; backdrop.layerMask = FACE;
  const TENSE = /^NPC\.(sway|splash|grip|climb|fall|mood[45]|quit)/;
  let heading = 0, focus = null, gaze = null, size = 0, shake = 0, calm = false, portrait = null, showFace = true;
  function frame(view, dt, cut, shot) {
    const S = shot ? { ...SHOT, ...shot } : SHOT;
    const { x, y, yaw } = view, ease = rate => cut || !dt ? (cut ? 1 : 0) : 1 - exp(-rate * dt);
    focus = cut || !focus ? { x, y } : { x: focus.x + (x - focus.x) * ease(7), y: focus.y + (y - focus.y) * ease(7) };
    heading = cut ? yaw : heading + wrap(yaw - heading) * ease(4);
    const at = (d, h, a = heading) => new Vector3(focus.x + cos(a) * d, h, -(focus.y + sin(a) * d));
    cam.position.copyFrom(at(-S.back, S.up, heading + S.turn));
    shake = max(0, shake - 1.6 * dt);
    if (shake && !calm) { const k = .16 * shake * shake; cam.position.addInPlaceFromFloats(k * sin(71 * clock), k * sin(83 * clock), k * sin(59 * clock)); }
    cam.setTarget(at(S.ahead, S.look).addInPlace(at(S.pan ?? 0, 0, heading + S.turn + PI / 2).subtractInPlace(at(0, 0))));
    const ratio = engine.getAspectRatio(cam); cam.fov = SHOT.fov * (ratio < 1.2 ? 1.25 : 1);

    const under = crew.face('NPC').center[2] < -.24 && !view.trio.NPC.clip.startsWith('NPC.grip');
    const on = showFace && !under && !S.solo;
    scene.activeCameras = on ? [cam, close] : [cam];
    const w = engine.getRenderWidth(), h = engine.getRenderHeight(), px = w / max(1, canvas.clientWidth);
    size = cut || !size ? .25 : size + ((TENSE.test(view.trio.NPC.clip) ? .34 : .25) - size) * (1 - exp(-7 * dt));
    const box = min(max(size * h, 128 * px), .4 * w), gap = 16 * px;
    portrait = on ? { size: box / px, gap: 16 } : null;
    if (!on) return;
    close.viewport = new B.Viewport((w - box - gap) / w, (h - box - gap) / h, box / w, box / h);
    const M = crew.root.computeWorldMatrix(true), world = ([a, b, c]) => Vector3.TransformCoordinates(new Vector3(a, c, -b), M);
    const { center, forward } = crew.face('NPC'), k = gaze && !cut ? ease(9) : 1, mix = forward.map((f, i) => gaze ? gaze[i] + (f - gaze[i]) * k : f), length = hypot(...mix);
    gaze = length > .05 ? mix.map(v => v / length) : forward;
    const across = hypot(gaze[0], gaze[1]) || 1, rise = max(-.7, min(.7, gaze[2])), span = sqrt(1 - rise * rise) / across;
    const from = [gaze[0] * span, gaze[1] * span, rise];
    close.position = world(center.map((c, i) => c + from[i] * 3.5)); close.setTarget(world(center));
  }

  // ---- Một khung hình ----
  let clock = 0, heel = 0, bob = 0, pitch = 0, flung = false;
  const jolt = k => { shake = max(shake, min(1, k)); };
  function show(view, dt, { cut = false, crash = null, me = null, aim = null, delta = null, brace = false, shot = null, fling = null, idle = false } = {}) {
    clock += dt;
    const { x, y, yaw, trio } = view, t = view.tick / 60;
    river.held.clear(); for (const [id, turn] of view.held) river.held.set(id, turn);
    trip.grow(view.s, { all: cut, rest: idle || view.speed < .5, budget: idle ? 9 : 4 });
    const across = river.at(view.s).a + PI / 2, force = view.wind / 267 * 19, wind = [cos(across) * force, sin(across) * force];
    const leeward = (wind[0] * sin(yaw) - wind[1] * cos(yaw)) / 25, load = trio.NPC.state === 'grip' && trio.NPC.anchor?.y ? -Math.sign(trio.NPC.anchor.y) : 0;
    heel += (.035 * load + .035 * leeward + .03 * clamp(view.lateral, -2, 2) - heel) * (cut ? 1 : 1 - exp(-3 * dt));
    const rough = level.features.some(f => (f.type === 'rapid' || f.type === 'waves') && view.s > f.s && view.s < f.end) ? 1 : .35;
    bob = rough * (.035 * sin(2.6 * clock) + .02 * sin(4.3 * clock + 1)); pitch += ((.02 * rough * sin(3.1 * clock)) + .012 * clamp(view.speed, 0, 5) * trio.P2.throttle - pitch) * min(1, 5 * dt);
    crew.root.position.set(x, crash > 0 ? 0 : bob, -y);
    crew.root.rotation.set(-heel, yaw + PI, -pitch);
    if (fling != null) {                     // lõi xoáy hất xuồng: bay lên, lộn hai vòng, rơi tõm
      const f = min(fling, 1.9); crew.root.position.y = max(-.2, 6.2 * f - 3.3 * f * f); crew.root.rotation.x += 4 * PI * smooth(0, 1.7, f); crew.root.rotation.y += 5 * f;
      if (fling > 1.85 && !flung) { flung = true; splash(x, y, 4); jolt(.9); }
    } else flung = false;
    const c = cos(yaw), s = sin(yaw);
    const far = { x: x + 900, y, radius: 1 };   // bộ dựng tự thêm một tảng đá khi vỡ xuồng, cảnh này đã có đá thật
    const contact = crew.pose(trio, clock, cut, crash, { x, y, yaw, vx: view.vx, vy: view.vy, omega: view.omega, u: view.vx * c + view.vy * s, v: view.vy * c - view.vx * s,
      lateral: view.lateral, delta: delta ?? [0, 0], wind, pilot: true, game: true, ...(crash != null && { rock: far }) });
    breakOar(view,dt,cut);
    herd(view, t, dt);
    if (dt) { if (!(crash > 0)) wake(view, dt, contact); streams(view, dt); }
    trip.update(view, dt, clock, shot?.turn ?? 0);
    scene.fogEnd = kit.T.fog.end - 90 * view.rain; scene.fogStart = kit.T.fog.start - 30 * view.rain; kit.sun.intensity = kit.T.sun.intensity * (1 - .35 * view.rain);

    way.isVisible = !!me && crash == null;
    if (way.isVisible) {
      const mine = me === 'P1', angle = mine && aim ? aim.angle : view.aim.P1;
      const a = yaw + angle * PI / 180;
      way.position.copyFrom(V(x + c * 2.2 + cos(a) * 2.4, y + s * 2.2 + sin(a) * 2.4, .115)); way.rotation.y = a;
      way.material.alpha = mine ? .95 : .35; way.scaling.setAll(mine ? 1.45 : .9);
    }
    arm.isVisible = me === 'P1' && brace && crash == null; if (arm.isVisible) { arm.position.copyFrom(V(x + 2.2 * c, y + 2.2 * s, .11)); arm.rotation.y = -.3 * clock; arm.material.emissiveColor = Color3.FromHexString(TINT.P1); }
    for (const [i, q] of shouts.entries()) {
      const call = view.calls[i], age = call ? (view.tick - call.tick) / 60 : 9, on = age < 2;
      q.ping.isVisible = on && call.kind === 1; q.halt.isVisible = on && call.kind === 2;
      if (!on) continue;
      const m = call.kind === 2 ? q.halt : q.ping; m.position.copyFrom(V(call.x, call.y, .13)); m.rotation.y = river.at(view.s).a + PI / 2;
      m.scaling.setAll(1 + .25 * sin(10 * age)); m.material.alpha = 1 - smooth(1.4, 2, age); m.material.emissiveColor = Color3.FromHexString(call.kind === 2 ? '#ff4b2e' : TINT[call.role]);
    }
    frame(view, dt, cut, shot);
  }

  /** Điểm trên màn hình (px CSS) → góc nhắm của vai và điểm trên mặt nước. */
  function aim(cx, cy, role, view) {
    const ray = scene.createPickingRay(cx, cy, Matrix.Identity(), cam), o = ray.origin, d = ray.direction;
    const flatLength = hypot(d.x, d.z) || 1, k = d.y < -1e-4 ? min(-o.y / d.y, 60 / flatLength) : 60 / flatLength;
    const point = { x: o.x + d.x * k, y: -(o.z + d.z * k) }, base = role === 'P1' ? 2.2 : 0;
    const bx = view.x + cos(view.yaw) * base, by = view.y + sin(view.yaw) * base;
    const angle = wrap(atan2(point.y - by, point.x - bx) - view.yaw) * 180 / PI;
    return { point, angle: abs(angle) < 3 ? 0 : angle };   // vùng thẳng rộng 6° để tay run vẫn đi thẳng
  }
  /** Điểm trên sông → vị trí trên màn hình (px CSS), để HUD chỉ mũi tên. */
  function spot(x, y, h = 0) {
    const p = Vector3.Project(V(x, y, h), Matrix.Identity(), cam.getTransformationMatrix(), cam.viewport.toGlobal(canvas.clientWidth, canvas.clientHeight));
    return { x: p.x, y: p.y, ahead: p.z < 1 };
  }

  /** Báo đầu và cuối khung cho engine. Thiếu bước này thì mỗi khung Babylon cấp thêm bộ đệm và không trả lại. */
  function render() { engine.beginFrame(); scene.render(); engine.endFrame(); }

  // ---- Chất lượng tự hạ khi máy yếu ----
  let tier = 0, slow = 0;
  function pace(dt) {
    slow = dt > 1 / 45 ? slow + dt : max(0, slow - 2 * dt);
    if (slow < 4 || tier >= 3) return;
    slow = 0; tier++;
    if (tier === 1) { kit.shadow.getShadowMap().refreshRate = 3; if (kit.mirror.renderList) kit.mirror.refreshRate = 4; }
    if (tier === 2) { scene.shadowsEnabled = false; for (const m of Object.values(kit._mats)) m.unfreeze(); if (kit.mirror.renderList) { kit.mirror.renderList.length = 0; kit.mirror = kit.canvasTex(4, 4, () => {}); kit.T.water.mirror = 0; scene.customRenderTargets.length = 0; } }
    if (tier === 3) engine.setHardwareScalingLevel(1.6);
  }
  engine.setHardwareScalingLevel(max(1 / min(devicePixelRatio || 1, 1.5), .66));
  addEventListener('resize', () => engine.resize());
  await crew.warm();
  return { engine, scene, crew, trip, build, prepare, show, aim, spot, splash, puff, cheer, pace, render,
    /** Vẽ nháp vài khung để mọi shader biên dịch xong trước khi chơi. */
    async warm(view) { for (let i = 0; i < 3; i++) { show(view, 1 / 60, { cut: true, me: 'P1' }); render(); await new Promise(r => setTimeout(r, 40)); } },
    jolt, set calm(v) { calm = v; }, set face(v) { showFace = v; }, get portrait() { return portrait; }, get river() { return river; }, get tier() { return tier; } };
}

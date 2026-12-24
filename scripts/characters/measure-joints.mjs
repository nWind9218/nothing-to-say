// Đo khớp, tiếp xúc và quán tính của ba nhân vật. Chỉ đọc, không sửa dữ liệu.
//   node scripts/characters/measure-joints.mjs            bảng điểm và lỗi nặng nhất
//   node scripts/characters/measure-joints.mjs --json     cùng số liệu, dạng JSON
//   --plain      tắt pilot (góc ngồi của trang play), để so với trang Babylon
//   --only=chữ   chỉ chạy kịch bản có tên chứa chữ này
//   --scene=<đường dẫn> --controls=<đường dẫn>   đo một bản chép khác, để so trước và sau.
//                Import tới src/characters trong bản chép luôn trỏ về repo này.
//   --strict     thoát mã 1 nếu còn tiêu chí chưa đạt
//   --self-test  kiểm chính phép đo trên dữ liệu biết trước đáp án
// Đơn vị: 1 đơn vị model = 1/2,2 m, Z lên, mũi hướng -X. Gia tốc in ra là m/s².
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createTrio } from '../../src/characters/actions.mjs';
import { createBoat } from '../../src/characters/physics.mjs';

const args = process.argv.slice(2), has = x => args.includes(x);
const value = name => args.find(x => x.startsWith(name + '='))?.slice(name.length + 1);
const only = value('--only');
async function load(flag, home) {
  if (!value(flag)) return import(new URL(home, import.meta.url));
  const source = readFileSync(resolve(value(flag)), 'utf8').replace(/(['"])(?:\.\.?\/)+src\/characters\//g, (_, quote) => quote + new URL('../../src/characters/', import.meta.url));
  return import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source));
}
const { parseModel, animator, transform } = await load('--scene', '../../art/characters/play/scene.mjs');
const { director, takes, cases } = await load('--controls', '../../art/characters/play/controls.mjs');
const U = 2.2, DT = 1 / 60, DEG = 180 / Math.PI, ROLES = ['P1', 'NPC', 'P2'];

// ---- toán ----
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const mul = (a, k) => [a[0]*k, a[1]*k, a[2]*k], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]), dist = (a, b) => len(sub(a, b));
const lerp = (a, b, t) => add(a, mul(sub(b, a), t));
const unit = a => mul(a, 1 / Math.max(1e-9, len(a)));
const angle = (a, b) => Math.atan2(len(cross(a, b)), dot(a, b)) * DEG;
const qconj = q => [-q[0], -q[1], -q[2], q[3]];
const qmul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]+a[1]*b[3]+a[2]*b[0]-a[0]*b[2],
  a[3]*b[2]+a[2]*b[3]+a[0]*b[1]-a[1]*b[0], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qrot = (q, v) => { const t = mul(cross(q, v), 2); return add(add(v, mul(t, q[3])), cross(q, t)); };
const qturn = q => 2 * Math.acos(Math.min(1, Math.abs(q[3]))) * DEG;
const between = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b), n = Math.hypot(...c, w) || 1; return [c[0]/n, c[1]/n, c[2]/n, w/n]; };
// Phần xoắn của q quanh trục dọc xương (local Z).
const twistZ = q => { const a = 2 * Math.atan2(q[2], q[3]) * DEG; return a > 180 ? a - 360 : a < -180 ? a + 360 : a; };
const quantile = (v, p) => { if (!v.length) return 0; const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length-1, Math.floor(p * s.length))]; };
const round = (x, n = 2) => typeof x === 'number' ? +x.toFixed(n) : x;

// ---- dữ liệu ----
const raw = gunzipSync(readFileSync(new URL('../../art/characters/play/trio.bin.gz', import.meta.url)));
const model = parseModel(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const PARENT = { 'Spine.1': 'Hips', 'Spine.2': 'Spine.1', 'Spine.3': 'Spine.2', 'Spine.4': 'Spine.3', 'Spine.5': 'Spine.4', Neck: 'Spine.5', Head: 'Neck' };
for (const s of ['L', 'R']) Object.assign(PARENT, { ['Arm.'+s]: 'Spine.5', ['Forearm.'+s]: 'Arm.'+s, ['Hand.'+s]: 'Forearm.'+s,
  ['Thigh.'+s]: 'Hips', ['Shin.'+s]: 'Thigh.'+s, ['Foot.'+s]: 'Shin.'+s });
const body = Object.fromEntries(ROLES.map(role => [role, model.meshes.filter(m => m.role === role)]));
// Điểm ngoài cùng theo 76 hướng, đủ để tìm đế giày và đáy mông mà không quét mọi đỉnh.
const dirs = [[0, 0, -1], [0, 0, 1]];
for (let i = 0; i < 74; i++) { const z = 1 - 2 * (i + .5) / 74, r = Math.sqrt(1 - z*z), a = i * 2.39996; dirs.push([r * Math.cos(a), r * Math.sin(a), z]); }
function shell(m) {
  const v = new Int16Array(model.bytes, m.vertices, m.count * 6), best = dirs.map(() => [-Infinity]);
  for (let i = 0; i < v.length; i += 6) dirs.forEach((d, j) => {
    const k = d[0]*v[i] + d[1]*v[i+1] + d[2]*v[i+2];
    if (k > best[j][0]) best[j] = [k, v[i]/5000, v[i+1]/5000, v[i+2]/5000];
  });
  return [...new Map(best.map(b => [b.slice(1).join(), b.slice(1)])).values()];
}
const shells = Object.fromEntries(ROLES.map(role => [role, body[role].filter(m => /^(Hips|Thigh|Shin|Foot)/.test(m.track)).map(m => ({ m, bone: m.track, pts: shell(m) }))]));

// Bề mặt thân và đầu lấy từ chính lưới: bán kính theo độ cao và phương quanh trục dọc.
// Lấy phân vị 60% trong mỗi ô để dây đeo, túi, khăn và cổ áo không bị tính là da thịt.
function solid(role, track) {
  const cells = new Map(), step = .12;
  for (const m of body[role].filter(m => m.track === track && m.count > 2000)) {
    const v = new Int16Array(model.bytes, m.vertices, m.count * 6);
    for (let i = 0; i < v.length; i += 6) {
      const x = v[i]/5000, y = v[i+1]/5000, z = v[i+2]/5000, k = Math.floor(z/step) + '|' + Math.floor((Math.atan2(y, x)/Math.PI + 1) * 8) % 16;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(Math.hypot(x, y));
    }
  }
  for (const [k, v] of cells) cells.set(k, quantile(v, .6));
  return p => { // độ sâu của điểm, tính trong không gian gốc của xương
    const r = cells.get(Math.floor(p[2]/step) + '|' + Math.floor((Math.atan2(p[1], p[0])/Math.PI + 1) * 8) % 16);
    return r == null ? 0 : r - Math.hypot(p[0], p[1]);
  };
}
const skin = Object.fromEntries(ROLES.map(role => [role, { 'Spine.5': solid(role, 'Spine.5'), Head: solid(role, 'Head') }]));
// Trục a-b đi sâu nhất bao nhiêu vào thân hoặc đầu.
function depth(role, a, b) {
  let best = { d: 0, part: 'thân' };
  for (const bone of ['Spine.5', 'Head']) {
    const v = body[role].find(m => m.track === bone).pose;
    const back = p => { const q = qrot([-v[3], -v[4], -v[5], v[6]], sub(p, v)); return [q[0]/v[7], q[1]/v[8], q[2]/v[9]]; };
    const p = back(a), q = back(b), n = Math.max(2, Math.ceil(dist(p, q) / .06));
    for (let i = 0; i <= n; i++) { const d = skin[role][bone](lerp(p, q, i/n)); if (d > best.d) best = { d, part: bone === 'Head' ? 'đầu' : 'thân' }; }
  }
  return best;
}

// ---- hình xuồng, chép số từ motion/skiff.py ----
const FLOOR = .098;
const profile = x => { const u = Math.abs(x)/6.05; return [1.21*(1-(x < 0 ? .954 : .5)*u**3.6), (x < 0 ? .77 : .34)*u**4]; };
const SEAT = { P1: { x: [-3.36, -2.86], top: .708 }, NPC: { x: [-.034, .534], top: .809 }, P2: { x: [2.917, 3.527], top: 1.181 } };
const BENCH = [[-3.36, -2.86, .514, .708], [.02, .52, .538, .732], [3.04, 3.54, .807, 1.001]];

// ---- kịch bản ----
const pilot = !has('--plain');
function* fromDirector(name, set, seconds, script) {
  const run = director(model.clips);
  run.set(...set);
  const n = Math.round(seconds * 60);
  for (let i = 0; i < n; i++) {
    script?.(run, i);
    yield { name, frame: i, cut: i === 0, state: run.state, boat: run.boat, crash: run.crash, stage: { ...run.stage, pilot }, hit: !!run.boat.hit };
    if (i + 1 < n) run.tick();
  }
}
const press = (...rows) => (run, i) => { for (const [key, a, b = a + 1] of rows) { if (i === a) run.key(key, true); if (i === b) run.key(key, false); } };
// Chạy thẳng máy trạng thái để có đủ kiểu bám rồi leo hoặc rơi, có vật lý xuồng.
function* events(name, seconds, input) {
  const trio = createTrio({ level: 4 }), vessel = createBoat();
  let state = trio.reset(), boat = vessel.reset();
  for (let i = 0; i < seconds * 60; i++) {
    yield { name, frame: i, cut: i === 0, state, boat, crash: null, stage: { ...boat, pilot }, hit: false };
    state = trio.step(DT, input(i));
    boat = vessel.step(DT, state, {});
  }
}
const grips = { grip1: [.3, -1.6], grip2: [2.4, 0], grip3: [1.5, 0], grip4: [-1.6, 0] };
const scenarios = [
  ...takes.map((t, k) => [`mẫu ${k} ${t.name}`, n => fromDirector(n, ['demo', k], t.seconds)]),
  ...cases.map((c, k) => [`trial ${k} ${c.name}`, n => fromDirector(n, ['trial', k], c.seconds)]),
  ['tay lái', n => fromDirector(n, ['manual'], 15, press(['j', 20], ['k', 40, 420], ['arrowleft', 150, 230], ['arrowright', 230, 330], ['arrowleft', 330, 350],
    ['a', 480, 640], ['s', 660, 760], ['q', 780, 860], ['d', 800], ['l', 700], ['i', 800, 812], ['i', 820, 830], ['i', 840, 850], ['i', 860, 870]))],
  ['tay chèo gãy', n => fromDirector(n, ['manual'], 9, press(['a', 20, 200], ['f', 230], ['a', 290, 420], ['b', 60], ['z', 200], ['v', 330], ['v', 390], ['v', 450]))],
  ['tay bám leo', n => fromDirector(n, ['manual'], 12, press(['x', 30], ['x', 130], ['c', 360], ['z', 660]))],
  ['tay rơi', n => fromDirector(n, ['manual'], 4, press(['j', 5], ['k', 20, 200], ['n', 90]))],
  ['né đá', n => fromDirector(n, ['manual', 12.8], 8, press(['j', 5], ['k', 20, 470], ['arrowleft', 80, 130], ['arrowright', 170, 250]))],
  ...Object.entries(grips).flatMap(([g, delta]) => [
    [`${g} leo`, n => events(n, 7, i => ({ passenger: { delta: i === 30 ? delta : undefined }, dock: i > 120 ? 'rest' : undefined }))],
    [`${g} rơi`, n => events(n, 4, i => ({ passenger: { delta: i === 30 ? delta : undefined, peak: i === 120 ? 3.2 : undefined } }))],
  ]),
].filter(([name]) => !only || name.includes(only));

// ---- đọc tư thế một khung ----
const EVENT = /impact|startle|break|panic|splash|sputter|stall|pull|weakPull|restart|fall|quit|climb|grip|tuck|sway/;
const down = [0, 0, -1];
function snapshot(role) {
  const at = {}, poses = {}, fist = {}, anchor = model.anchors[role];
  for (const m of body[role]) {
    const bone = m.track.split('|')[0];
    if (m.track.startsWith('prop|') || !m.pose[7] || poses[bone]) continue;
    poses[bone] = m.pose;
    fist[bone] = m.track.includes('Nắm');
    at[bone] = Array.from(transform(m.pose, anchor[bone]));
  }
  const q = Object.fromEntries(Object.entries(poses).map(([b, p]) => [b, [p[3], p[4], p[5], p[6]]]));
  const r = { at, q, stretch: {}, gap: {}, joint: {}, rel: {} };
  for (const [b, p] of Object.entries(poses)) {
    r.stretch[b] = Math.abs(Math.abs(p[9]) - 1);
    let up = PARENT[b];
    while (up && !poses[up]) up = PARENT[up];
    if (!up) continue;
    r.rel[b] = qmul(qconj(q[up]), q[b]);
    // Mẫu gốc đã hở sẵn 3,5 cm ở gối và 3,1 cm ở cổ tay, giấu trong thịt và ống tay, nên
    // ngưỡng báo lỗi đặt cao hơn mức đó. Ngực và đầu nối qua xương không lưới, nên chỉ kiểm khớp nối trực tiếp.
    if (PARENT[b] === up) r.gap[b] = dist(transform(poses[up], anchor[b]), at[b]);
  }
  for (const s of ['L', 'R']) {
    for (const [name, a, b, c, base, want] of [['Khuỷu', 'Arm.', 'Forearm.', 'Hand.', 'Spine.5', 1], ['Gối', 'Thigh.', 'Shin.', 'Foot.', 'Hips', -1]]) {
      const p0 = at[a+s], p1 = at[b+s], p2 = at[c+s], qb = qconj(q[base]);
      const u = unit(sub(p1, p0)), v = unit(sub(p2, p1)), lu = qrot(qb, u);
      const bend = qrot(qconj(between(down, lu)), qrot(qb, v)), flex = angle(u, v);
      // Phương gập so với chiều tự nhiên (khuỷu ra trước, gối ra sau) khi khớp trên chỉ
      // đưa chi mà không xoay quanh trục. Số này bằng độ xoay trong/ngoài mà vai hoặc hông phải chịu.
      const reach = unit(sub(p2, p0)), pole = sub(sub(p1, p0), mul(reach, dot(sub(p1, p0), reach)));
      r.joint[`${name}.${s}`] = { flex, twist: flex > (want > 0 ? 20 : 35) ? Math.atan2(bend[0], -want * bend[1]) * DEG : null,
        over: want < 0 ? -flex * Math.cos(Math.atan2(bend[0], bend[1])) : 0, pole: len(pole) > .06 ? qrot(qb, unit(pole)) : null };
      r.joint[`${want > 0 ? 'Vai' : 'Hông'}.${s}`] = { raise: angle(down, lu), front: Math.atan2(-lu[1], -lu[2]) * DEG, side: Math.asin(Math.max(-1, Math.min(1, lu[0]))) * DEG * (s === 'L' ? 1 : -1) };
    }
    for (const [name, a, b] of [['Cổ tay', 'Forearm.', 'Hand.'], ['Cổ chân', 'Shin.', 'Foot.']]) {
      const k = qmul(qconj(q[a+s]), q[b+s]);
      // Bàn tay mở có ngón hướng +Z trong tư thế gốc. Nắm đấm tròn, không có hướng ngón để đo.
      if (name === 'Cổ tay') { if (!fist[b+s]) r.joint[name+'.'+s] = { bend: angle(down, qrot(k, [0, 0, 1])), twist: 0 }; }
      else { const by = angle(down, qrot(k, down)); r.joint[name+'.'+s] = { bend: by, twist: by < 60 ? twistZ(k) : 0 }; }
    }
  }
  for (const [name, a, b] of [['Cổ', 'Spine.5', 'Head'], ['Thân', 'Hips', 'Spine.5']]) {
    const k = qmul(qconj(q[a]), q[b]);
    r.joint[name] = { bend: angle(down, qrot(k, down)), twist: twistZ(k) };
  }
  r.lean = lean(at.Hips, at.Head);
  return r;
}
// Độ nghiêng của trục chậu-đầu trong không gian xuồng.
function lean(hips, head) { const up = unit(sub(head, hips)); return { x: Math.asin(up[0]) * DEG, y: Math.asin(up[1]) * DEG }; }

// ---- gom số đo ----
const LIMIT = { // người thật, nới cho hoạt hình
  'Khuỷu': { flex: 150, twist: 115 }, 'Gối': { flex: 155, twist: 70 }, 'Vai': { back: 65, across: 50 },
  'Hông': { front: 135, back: 35, side: 65 }, 'Cổ tay': { bend: 85, twist: 100 }, 'Cổ chân': { bend: 65, twist: 60 },
  'Cổ': { bend: 65, twist: 80 }, 'Thân': { bend: 80, twist: 45 },
};
const ACC = { Hand: 250, Head: 90, Hips: 60 }; // m/s², gấp đôi khi có sự kiện mạnh
const log = {}, accel = {}, seen = {}, peaks = {}, falls = [];
const inertia = Object.fromEntries(ROLES.map(r => [r, []]));
let hullTilt = 0;
function note(role, kind, value, row, where, measured) {
  const group = ((log[role] ??= {})[kind] ??= { over: 0, hits: new Map() });
  group.over++;
  const key = row.clip + ' · ' + where, old = group.hits.get(key);
  const hit = { value, measured, at: `${row.name} @${row.frame}` };
  if (!old) group.hits.set(key, { ...hit, count: 1, where, clip: row.clip });
  else { old.count++; if (value > old.value) Object.assign(old, hit); }
}
const count = (role, kind) => { seen[role + kind] = (seen[role + kind] ?? 0) + 1; };
const cm = x => round(x * 100 / U, 1) + ' cm';

function limits(role, s, row) {
  count(role, 'giới hạn');
  let bad = false;
  const flag = (value, limit, where) => {
    const k = role + ' ' + where;
    if (value > (peaks[k]?.value ?? 0)) peaks[k] = { value, limit, at: `${row.name} @${row.frame}`, clip: row.clip };
    if (value > limit) { bad = true; note(role, 'giới hạn khớp', value - limit, row, where, `${round(value, 1)}° (giới hạn ${limit}°)`); }
  };
  for (const [name, j] of Object.entries(s.joint)) {
    const kind = name.split('.')[0], l = LIMIT[kind];
    if ('flex' in j) { flag(j.flex, l.flex, name + ' gập'); if (j.twist != null) flag(Math.abs(j.twist), l.twist, name + ' lệch chiều gập'); if (j.over) flag(j.over, 15, name + ' gập ngược'); }
    // Đo ra trước/ra sau chỉ có nghĩa khi tay chưa dang ngang hoặc giơ quá đầu.
    else if (kind === 'Vai') { if (j.raise < 120 && Math.abs(j.side) < 60) flag(-j.front, l.back, name + ' ra sau'); flag(-j.side, l.across, name + ' chéo qua ngực'); }
    else if (kind === 'Hông') { if (Math.abs(j.side) < 60) { flag(j.front, l.front, name + ' gập trước'); flag(-j.front, l.back, name + ' ngả sau'); } flag(Math.abs(j.side), l.side, name + ' dạng/khép'); }
    else { flag(j.bend, l.bend, name + ' gập'); flag(Math.abs(j.twist), l.twist, name + ' xoắn'); }
  }
  if (bad) count(role, 'giới hạn xấu');
  bad = false;
  for (const [b, v] of Object.entries(s.stretch)) if (v > .03 && !b.startsWith('Hand')) { bad = true; note(role, 'kéo dài', v, row, b, round(v * 100, 1) + '%'); }
  for (const [b, v] of Object.entries(s.gap)) if (v > (b.startsWith('Hand') ? .125 : .09)) { bad = true; note(role, 'hở khớp', v, row, b, cm(v)); }
  if (bad) count(role, 'cứng xấu');
}

const seated = (role, st) => role === 'NPC' ? st.state === 'sit' && !/splash|quit/.test(st.clip) :
  role === 'P2' ? !/ready|ull|restart|panic|stall/.test(st.clip) : !/impact|startle|break/.test(st.clip);
function contacts(role, s, row, state) {
  count(role, 'tiếp xúc');
  let bad = false, low = Infinity;
  const worst = {}, seat = SEAT[role];
  const hit = (d, k) => { worst[k] = Math.max(worst[k] ?? 0, d); };
  s.sole = { L: Infinity, R: Infinity };
  for (const { m, bone, pts } of shells[role]) for (const p of pts) {
    const [x, y, z] = transform(m.pose, p), [w, rise] = profile(x);
    if (/^(Hips|Thigh)/.test(bone) && x > seat.x[0] - .05 && x < seat.x[1] + .05) low = Math.min(low, z);
    if (bone.startsWith('Foot')) s.sole[bone.at(-1)] = Math.min(s.sole[bone.at(-1)], z);
    if (Math.abs(x) > 6) continue;
    if (Math.abs(y) < .66*w && z < FLOOR && z > -.44) hit(FLOOR - z, bone + ' xuyên sàn');
    if (Math.abs(y) > .86*w && Math.abs(y) < w && z < .55 + rise && z > .1) hit(Math.min(.55 + rise - z, Math.abs(y) - .84*w, w - Math.abs(y)), bone + ' xuyên mạn');
    if (/^(Shin|Foot)/.test(bone)) for (const [a, b, lo, hi] of BENCH)
      if (x > a && x < b && z > lo && z < hi && Math.abs(y) < .88*w) hit(Math.min(x - a, b - x, z - lo, hi - z), bone + ' xuyên ghế');
  }
  for (const [k, d] of Object.entries(worst)) if (d > .045) { bad = true; note(role, 'xuyên xuồng', d, row, k, cm(d)); }
  s.lift = low - seat.top;
  if (seated(role, state[role])) {
    if (s.lift > .06) { bad = true; note(role, 'mông rời ghế', s.lift, row, 'Hips', s.lift > 9 ? 'không ở trên ghế' : cm(s.lift)); }
    if (s.lift < -.24) { bad = true; note(role, 'mông lún ghế', -s.lift, row, 'Hips', cm(-s.lift)); }
  }
  if (bad) count(role, 'tiếp xúc xấu');
}

const LINKS = [['Forearm.L', 'Hand.L'], ['Forearm.R', 'Hand.R'], ['Thigh.L', 'Shin.L'], ['Thigh.R', 'Shin.R'], ['Shin.L', 'Foot.L'], ['Shin.R', 'Foot.R'], ['Hips', 'Spine.5'], ['Head', 'crown']];
const DEEP = .12; // 5,5 cm. Áo và bụng mềm nên chạm nhẹ được bỏ qua.
function crowd(all, row) {
  for (const role of ROLES) { const at = all[role].at; at.crown = add(at.Head, mul(unit(sub(at.Head, at['Spine.5'])), .5)); }
  for (const a of ROLES) {
    const A = all[a].at, mine = { ...row, clip: row.clips[a] };
    for (const b of ROLES) if (a !== b) for (const [p, q] of LINKS) {
      const { d, part } = depth(b, A[p], A[q]);
      // Khoa ôm ống chân phải của P2, hai bên ép vào nhau là chủ đích.
      const hug = a === 'P2' && b === 'NPC' && /Shin.R|Foot.R/.test(q) && row.hug;
      if (d > (hug ? .4 : DEEP)) note(a, 'xuyên người', d, mine, `${q} vào ${part} ${b}`, cm(d));
    }
    // Nửa ngoài cẳng tay và cổ tay chìm vào thân hoặc mặt của chính mình.
    for (const s of ['L', 'R']) {
      const { d, part } = depth(a, lerp(A['Forearm.'+s], A['Hand.'+s], .5), A['Hand.'+s]);
      if (d > DEEP) note(a, 'tay chìm vào người mình', d, mine, `Hand.${s} vào ${part}`, cm(d));
    }
  }
  const lever = prop('P2', 'Tay ga mẫu');
  if (lever[7]) for (const role of ['NPC', 'P2']) {
    const { d, part } = depth(role, transform(lever, [-.35, 0, 0]), transform(lever, [.39, 0, 0]));
    if (d > .06) note(role, 'cần lái xuyên người', d, { ...row, clip: row.clips[role] }, part + ' ' + role, cm(d));
  }
}

const hand = (role, s) => body[role].find(m => m.track.startsWith('Hand.'+s+'|') && m.pose[7]);
const palm = (role, s) => transform(hand(role, s).pose, model.anchors[role]['Hand.'+s]);
const prop = (role, name) => body[role].find(m => m.track === 'prop|' + name).pose;
function holds(all, row, st, prev) {
  const oar = prop('P1', 'Chèo mẫu'), out = {}, mine = { ...row, clip: st.P1.clip };
  if (oar[7] && !(row.crash > .2)) {
    const o = [oar[0], oar[1], oar[2]], axis = unit(sub(transform(oar, [0, 0, 1]), o));
    for (const s of ['L', 'R']) {
      if (!hand('P1', s).track.includes('Nắm')) continue;
      const d = sub(palm('P1', s), o), along = dot(d, axis), off = len(sub(d, mul(axis, along)));
      out[s] = along;
      if (off > .07) note('P1', 'tay rời vật cầm', off, mine, 'Hand.'+s+' khỏi trục chèo', cm(off));
      const v = prev?.[s] == null ? 0 : Math.abs(along - prev[s]) / U / DT;
      if (v > 1.5) note('P1', 'tay trượt trên vật cầm', v, mine, 'Hand.'+s+' dọc cán chèo', round(v, 1) + ' m/s');
    }
    const a = transform(oar, [0, 0, -2.625]), b = transform(oar, [0, 0, 1.2]);
    for (const role of ROLES) {
      const { d, part } = depth(role, a, b);
      if (d > .06) note('P1', 'chèo xuyên người', d, mine, `${part} ${role}`, cm(d));
    }
  }
  const lever = prop('P2', 'Tay ga mẫu');
  if (lever[7] && hand('P2', 'L').track.includes('Nắm') && !(row.crash > .19)) {
    const d = dist(palm('P2', 'L'), lever);
    if (d > .03) note('P2', 'tay rời vật cầm', d, { ...row, clip: st.P2.clip }, 'Hand.L khỏi cần lái', cm(d));
  }
  return out;
}

function motion(role, line) {
  // Clip xuất ở 30 khung/giây nên đo gia tốc trên cửa sổ hai khung. Đo từng khung
  // thì các bậc nội suy tuyến tính hiện thành cú giật giả.
  const H = 2 * DT;
  for (let i = 2; i + 2 < line.length; i++) {
    const [a, b, c] = [line[i-2], line[i], line[i+2]];
    if (c.row.cut || line[i+1].row.cut || b.row.cut || line[i-1].row.cut) continue;
    count(role, 'chuyển động');
    let bad = false;
    const violent = [a, b, c].some(l => EVENT.test(l.row.clip) || l.row.near);
    const from = line.slice(Math.max(0, i - 20), i).map(l => l.row.clip).findLast(x => x !== b.row.clip);
    const where = from ? ` (từ ${from})` : '';
    for (const [bone, limit] of [['Hand.L', ACC.Hand], ['Hand.R', ACC.Hand], ['Head', ACC.Head], ['Hips', ACC.Hips]]) {
      const v = len(add(sub(a.s.at[bone], b.s.at[bone]), sub(c.s.at[bone], b.s.at[bone]))) / U / (H*H);
      (accel[`${role} ${bone.split('.')[0]}${violent ? ' · sự kiện' : ''}`] ??= []).push(v);
      if (v > limit * (violent ? 2 : 1)) { bad = true; note(role, violent ? 'giật khi có sự kiện' : 'giật vô cớ', v / limit, b.row, bone + where, Math.round(v) + ' m/s²'); }
    }
    for (const s of ['L', 'R']) for (const j of ['Khuỷu.', 'Gối.']) {
      const p = line[i-1].s.joint[j+s].pole, q = b.s.joint[j+s].pole, d = p && q ? angle(p, q) : 0;
      if (d > 25) { bad = true; note(role, 'bật khớp', d, b.row, j + s + where, Math.round(d) + '° một khung'); }
    }
    for (const bone of ['Arm.L', 'Arm.R', 'Forearm.L', 'Forearm.R', 'Head', 'Thigh.L', 'Thigh.R', 'Shin.L', 'Shin.R', 'Hand.L', 'Hand.R']) {
      const w = qturn(qmul(qconj(a.s.rel[bone]), b.s.rel[bone])) / H;
      if (w > (violent ? 2300 : 1500)) { bad = true; note(role, 'khớp quay quá nhanh', w, b.row, bone + where, Math.round(w) + ' °/s'); }
    }
    if (bad) count(role, 'chuyển động xấu');
    if (!violent && b.s.sole && a.s.sole) for (const s of ['L', 'R']) if (b.s.sole[s] < FLOOR + .05 && a.s.sole[s] < FLOOR + .05) {
      const d = sub(b.s.at['Foot.'+s], a.s.at['Foot.'+s]), v = Math.hypot(d[0], d[1]) / U / H;
      count(role, 'chân chạm sàn');
      if (v > .35) note(role, 'chân trượt sàn', v, b.row, 'Foot.'+s, round(v, 2) + ' m/s');
    }
  }
}

function gravity(line) {
  const start = line.findIndex(l => /NPC\.(fall|quit)/.test(l.row.clip));
  if (start < 1) return;
  const s = line.slice(start), z = s.map(l => l.s.at.Hips[2] / U), x0 = line[start - 1].s.at.Hips;
  let top = 0;
  while (top + 1 < z.length && z[top + 1] >= z[top] - 1e-4) top++;
  const water = z.findIndex((v, i) => i > top && v < -.1), t = (water - top) * DT, h = z[top] + .1;
  let speed = 0, snap = 0;
  for (let i = 1; i < Math.min(s.length, 60); i++) { const d = sub(s[i].s.at.Hips, s[i-1].s.at.Hips); speed = Math.max(speed, Math.hypot(d[0], d[1]) / U / DT); }
  for (let i = 0; i < Math.min(12, s.length); i++) snap = Math.max(snap, dist(s[i].s.at.Hips, x0) / U);
  falls.push({ name: s[0].row.name, clip: s[0].row.clip, 'chậu trước khi rơi (m)': x0.map(v => round(v / U)).join(' '), 'chậu sau 0,2 s (m)': s[Math.min(12, s.length - 1)].s.at.Hips.map(v => round(v / U)).join(' '),
    'lên trong (s)': round(top * DT), 'bật lên (m)': round(z[top] - z[0]), 'rơi (m)': round(h), 'rơi trong (s)': round(t), 'g tương đương': water > 0 ? round(2 * h / t ** 2, 1) : null, 'ngang nhanh nhất (m/s)': round(speed, 1), 'dời trong 0,2 s (m)': round(snap) });
}

function run(pose, calm) {
  let clock = 0;
  for (const [name, make] of scenarios) {
    const lines = Object.fromEntries(ROLES.map(r => [r, []]));
    let prev, near = 0, grip, hull0, worn;
    for (const f of make(name)) {
      const b = f.boat, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      let ax = 0, ay = 0; // gia tốc xuồng, x về mũi, y sang trái
      if (prev && !f.cut) { const dx = (b.vx - prev.vx) / DT, dy = (b.vy - prev.vy) / DT; ax = dx*c + dy*s; ay = dy*c - dx*s; }
      prev = b;
      if (Math.hypot(ax, ay) > 15 || f.hit) near = 24; else near--;
      // Cùng trạng thái nhưng xuồng đứng yên. Hiệu hai tư thế là phản ứng thật theo vật lý.
      const still = { ...f.stage, vx: 0, vy: 0, u: 0, v: 0, omega: 0, lateral: 0, delta: [0, 0], shock: 0, thrust: 0, torque: 0, speed: 0, gripSpeed: 0 };
      calm({ ...f.state, NPC: { ...f.state.NPC, bend: 0 } }, clock, f.cut, f.crash, still);
      const rest = Object.fromEntries(ROLES.map(role => {
        const at = bone => transform(body[role].find(m => m.track === bone).pose, model.anchors[role][bone]);
        return [role, lean(at('Hips'), at('Head'))];
      }));
      bind(pose);
      pose(f.state, clock, f.cut, f.crash, f.stage);
      const row = { name, frame: f.frame, cut: f.cut, crash: f.crash, near: near > 0, hug: f.state.NPC.anchor?.pose === 3, clips: Object.fromEntries(ROLES.map(r => [r, f.state[r].clip])) };
      const all = {}, whole = !(f.crash > 0), even = f.frame % 2 === 0; // tiếp xúc đo 30 lần/giây cho nhanh
      for (const role of ROLES) {
        const snap = all[role] = snapshot(role), line = { s: snap, row: { ...row, clip: f.state[role].clip } };
        lines[role].push(line);
        if (!whole) continue;
        limits(role, snap, line.row);
        if (even) contacts(role, snap, line.row, f.state);
        if (seated(role, f.state[role]) || role === 'P1') inertia[role].push({ name, ax, ay, dx: snap.lean.x - rest[role].x, dy: snap.lean.y - rest[role].y });
      }
      if (whole && even) crowd(all, row);
      const hat = body.NPC.find(m => m.track === 'Head|Nón & kính').pose[7] !== 0;
      if (!f.cut && hat !== worn) note('NPC', 'đồ đội đầu biến mất', 1, { ...row, clip: f.state.NPC.clip }, hat ? 'nón hiện lại' : 'nón mất', 'đổi trong một khung');
      worn = hat;
      grip = holds(all, row, f.state, f.cut ? null : grip);
      const hull = Array.from(model.meshes.find(m => m.role === 'stage' && m.track === 'stern').pose);
      hull0 ??= hull;
      if (whole) hullTilt = Math.max(hullTilt, qturn(qmul(qconj(hull0.slice(3, 7)), hull.slice(3, 7))));
      bind(calm);
      clock += DT;
    }
    for (const role of ROLES) motion(role, lines[role]);
    gravity(lines.NPC);
  }
}
// Mỗi animator giữ mảng tư thế riêng nhưng cùng ghi m.pose lúc khởi tạo, nên phải
// nhớ mảng nào của ai và trỏ lại trước khi đọc.
const owned = new Map();
function bind(which) { const own = owned.get(which); model.meshes.forEach((m, i) => { m.pose = own[i]; }); }
function makePose() { const p = animator(model); owned.set(p, model.meshes.map(m => m.pose)); return p; }

// ---- chấm điểm ----
function response(rows) {
  // Xuồng tăng tốc về mũi (-X) thì thân phải ngả về lái (+X): hệ số dương là đúng chiều.
  // Rẽ trái có gia tốc sang trái (y vật lý dương, tức -Y của model) thì thân ngả sang phải (+Y model).
  const fit = (a, d) => { let n = 0, m = 0; for (const r of rows) if (Math.abs(r[a]) < 15) { n += r[a] * r[d]; m += r[a] ** 2; } return m ? n / m : 0; };
  // Trễ: dời chuỗi gia tốc cho tới khi khớp nhất với độ nghiêng. Người thật trễ khoảng 0,05-0,35 s.
  let lag = null, best = 1e-6;
  for (let k = 0; k <= 36; k++) { let n = 0; for (let i = k; i < rows.length; i++) if (rows[i].name === rows[i-k].name && Math.abs(rows[i-k].ax) < 15) n += rows[i-k].ax * rows[i].dx; if (n > best) { best = n; lag = k * DT; } }
  return { 'ngả trước sau (° mỗi m/s²)': round(fit('ax', 'dx'), 3), 'ngả ngang (° mỗi m/s²)': round(fit('ay', 'dy'), 3),
    'trễ (s)': lag == null ? 'không có phản ứng' : round(lag), 'nghiêng thêm lớn nhất (°)': round(rows.reduce((n, r) => Math.max(n, Math.hypot(r.dx, r.dy)), 0), 2),
    'gia tốc dọc lớn nhất, không va (m/s²)': round(quantile(rows.map(r => Math.abs(r.ax)).filter(x => x < 15), 1), 1), 'gia tốc ngang lớn nhất, không va (m/s²)': round(quantile(rows.map(r => Math.abs(r.ay)).filter(x => x < 15), 1), 1) };
}
const TARGET = 1.2; // ° nghiêng cho mỗi m/s²
const ramp = (x, good, bad) => Math.max(0, Math.min(1, (bad - x) / (bad - good)));
function grade(role) {
  const share = (bad, all) => 100 * (seen[role + bad] ?? 0) / Math.max(1, seen[role + all]);
  const total = (...kinds) => kinds.reduce((n, k) => n + (log[role]?.[k]?.over ?? 0), 0);
  const r = response(inertia[role]), part = x => Math.min(1, Math.max(0, x) / TARGET) / 2;
  const missing = 100 * (1 - part(r['ngả trước sau (° mỗi m/s²)']) - part(r['ngả ngang (° mỗi m/s²)']));
  const rows = [
    ['Giới hạn khớp', 20, share('giới hạn xấu', 'giới hạn'), 1, 25, '% khung vượt'],
    ['Xương cứng, khớp liền', 10, share('cứng xấu', 'giới hạn'), .2, 5, '% khung hở/kéo dài'],
    ['Không giật, không bật khớp', 20, share('chuyển động xấu', 'chuyển động'), .3, 6, '% khung giật'],
    ['Ngồi và đặt chân', 15, share('tiếp xúc xấu', 'tiếp xúc'), 1, 40, '% khung hở/xuyên'],
    ['Tay, vật cầm, người khác', 15, 100 * total('xuyên người', 'tay chìm vào người mình', 'cần lái xuyên người', 'chân trượt sàn') / Math.max(1, seen[role + 'tiếp xúc']) + 100 * total('đồ đội đầu biến mất', 'tay rời vật cầm', 'tay trượt trên vật cầm', 'chèo xuyên người') / Math.max(1, seen[role + 'giới hạn']), 1, 30, 'lỗi / 100 khung'],
    ['Phản ứng quán tính', 20, missing, 20, 100, `% thiếu so với ${TARGET}° mỗi m/s²`],
  ].map(([name, weight, value, good, bad, unitName]) => ({ 'tiêu chí': name, 'tối đa': weight, 'đo được': round(value), 'ngưỡng đạt': '≤ ' + good, 'đơn vị': unitName, 'điểm': round(weight * ramp(value, good, bad), 1), 'đạt': value <= good }));
  return { 'điểm': Math.round(rows.reduce((n, r) => n + r['điểm'], 0)), rows, 'quán tính': r };
}

function selfTest() {
  const ok = (name, pass) => { console.log((pass ? 'đạt   ' : 'HỎNG  ') + name); if (!pass) process.exitCode = 1; };
  const pose = animator(model), state = director(model.clips);
  const still = () => { pose(state.state, 0, true, null, { ...state.stage, pilot }); return ROLES.map(snapshot); };
  const a = still(), b = still();
  ok('đứng yên: hai lần đo cùng khung trùng nhau', a.every((s, i) => dist(s.at.Head, b[i].at.Head) < 1e-6));
  // Tư thế gốc: mọi ma trận da là đơn vị, chi thẳng, không hở khớp.
  const shown = {};
  for (const m of body.P1) {
    const h = m.track.split('|')[0];
    m.pose.set([0, 0, 0, 0, 0, 0, 1, 1, 1, 1]);
    if (h.startsWith('Hand') && shown[h]) m.pose.fill(0, 7);
    shown[h] = true;
  }
  const rest = snapshot('P1');
  ok('tư thế gốc: gập 0°, không hở, không kéo dài', rest.joint['Khuỷu.L'].flex < .1 && rest.joint['Gối.R'].flex < .1 && Math.max(...Object.values(rest.gap), ...Object.values(rest.stretch)) < 1e-5);
  const mid = [0, 0, 1.6];
  ok('độ xuyên: tâm bụng P1 sâu, cách bụng 1,2 đơn vị thì bằng 0', depth('P1', mid, mid).d > .4 && depth('P1', [0, -1.2, 1.6], [0, -1.2, 1.6]).d === 0);
  const bend = (bone, end, deg) => {
    const k = deg / DEG / 2, q = [Math.sin(k), 0, 0, Math.cos(k)], p = model.anchors.P1[bone];
    for (const m of body.P1) if ((m.track === bone || m.track.startsWith(end)) && m.pose[7]) m.pose.set([...sub(p, qrot(q, p)), ...q, 1, 1, 1]);
    return snapshot('P1');
  };
  // Mặt nhìn về -Y. Quay -90° quanh X đưa cẳng tay đang buông về phía trước mặt.
  const front = bend('Forearm.L', 'Hand.L', -90), back = bend('Forearm.L', 'Hand.L', 90);
  ok('khuỷu gập ra trước 90° là tự nhiên, gập ngược bị bắt', front.at['Hand.L'][1] < -.3 && Math.abs(front.joint['Khuỷu.L'].flex - 90) < .1 && Math.abs(front.joint['Khuỷu.L'].twist) < 1 && Math.abs(back.joint['Khuỷu.L'].twist) > 179);
  const heel = bend('Shin.L', 'Foot.L', 90).joint['Gối.L'], hyper = bend('Shin.L', 'Foot.L', -90).joint['Gối.L'];
  ok('gối gập ra sau 90° là tự nhiên, gập ngược bị bắt', Math.abs(heel.twist) < 1 && Math.abs(hyper.twist) > 179);
  // Rơi tự do chuẩn phải ra đúng 9,8 và không bị báo giật.
  const line = Array.from({ length: 40 }, (_, i) => { const t = Math.max(0, i - 1) * DT; return { row: { name: 'chuẩn', clip: i ? 'NPC.fall' : 'NPC.sit' }, s: { at: { Hips: [0, 0, (1 - 4.9*t*t) * U] } } }; });
  gravity(line);
  ok('rơi tự do chuẩn đo ra 9,8 m/s² (sai số khung)', Math.abs(falls.pop()['g tương đương'] - 9.8) < .6);
}

if (has('--self-test')) selfTest();
else {
  const t0 = Date.now();
  main();
  const top = Object.fromEntries(ROLES.map(role => [role, Object.fromEntries(Object.entries(log[role] ?? {}).map(([kind, g]) =>
    [kind, { 'số khung': g.over, 'nặng nhất': [...g.hits.values()].sort((a, b) => b.value - a.value).slice(0, has('--json') ? 15 : 5) }]))]));
  const grades = Object.fromEntries(ROLES.map(r => [r, grade(r)]));
  const team = Math.round(ROLES.reduce((n, r) => n + grades[r]['điểm'], 0) / 3);
  const speeds = Object.fromEntries(Object.entries(accel).map(([k, v]) => [k, { p50: round(quantile(v, .5), 1), p99: round(quantile(v, .99), 1), max: round(quantile(v, 1), 1) }]));
  const result = { pilot, 'cả đội': team, 'nhân vật': grades, 'lỗi': top, 'gia tốc (m/s²)': speeds,
    'cực trị khớp': Object.fromEntries(Object.entries(peaks).map(([k, v]) => [k, { ...v, value: round(v.value, 1) }])),
    'rơi': falls, 'xuồng nghiêng trong animator (°)': round(hullTilt, 3), 'giây chạy': round((Date.now() - t0) / 1000, 1) };
  if (has('--json')) console.log(JSON.stringify(result, null, 1));
  else {
    for (const r of ROLES) {
      console.log(`\n${r}  ${grades[r]['điểm']}/100`); console.table(grades[r].rows); console.log(grades[r]['quán tính']);
      for (const [kind, g] of Object.entries(top[r])) {
        console.log(` ${kind}: ${g['số khung']} khung`);
        for (const h of g['nặng nhất']) console.log(`   ${h.measured} · ${h.where} · ${h.clip} · ${h.at} · ${h.count} khung`);
      }
    }
    console.log('\nGia tốc (m/s²)'); console.table(speeds);
    console.log('Khoa rơi'); console.table(falls);
    console.log(`Xuồng nghiêng trong animator: ${result['xuồng nghiêng trong animator (°)']}°`);
    console.log(`\nCả đội ${team}/100 (${result['giây chạy']} s)`);
  }
  if (has('--strict') && ROLES.some(r => grades[r].rows.some(x => !x['đạt']))) process.exitCode = 1;
}

function main() {
  run(makePose(), makePose());
}

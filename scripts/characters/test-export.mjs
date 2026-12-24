/**
 * Kiểm GLB xuất cho game với trio.bin.gz, nguồn hình của trang chạy thử.
 * So vị trí từng khớp và công tắc mặt/tay/đạo cụ ở mọi clip, không cần thư viện.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const root = new URL('../../art/characters/', import.meta.url);
const raw = gunzipSync(readFileSync(new URL('play/trio.bin.gz', root)));
const pack = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)));
const STAGE = ['Ghế mẫu', 'Mép mạn mẫu'];
const LIMIT = { '': 50000, '.lod1': 25000 };

function load(name) {
  const b = readFileSync(new URL(`export/glb/${name}.glb`, root));
  const n = b.readUInt32LE(12);
  const doc = JSON.parse(b.subarray(20, 20 + n));
  const bin = b.subarray(28 + n);
  const floats = i => {
    const a = doc.accessors[i], size = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const at = doc.bufferViews[a.bufferView].byteOffset;
    return Array.from({ length: a.count }, (_, k) =>
      Array.from({ length: size }, (_, j) => bin.readFloatLE(at + 4 * (k * size + j))));
  };
  return { doc, floats, bytes: b.length };
}

const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function turn(q, v) {
  const t = cross(q, v).map(x => 2 * x), u = cross(q, t);
  return v.map((x, i) => x + q[3] * t[i] + u[i]);
}
function times(a, b) {
  const c = cross(a, b);
  return [0, 1, 2].map(i => a[3] * b[i] + b[3] * a[i] + c[i])
    .concat(a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]);
}

for (const role of ['P1', 'NPC', 'P2']) {
  for (const lod of Object.keys(LIMIT)) {
    test(`${role}${lod} · đủ clip, đúng thời lượng, đúng ngân sách tam giác`, () => {
      const { doc } = load(role + lod);
      const wanted = Object.keys(pack.clips).filter(k => k.startsWith(role + '.')).sort();
      assert.deepEqual(doc.animations.map(a => a.name).sort(), wanted);
      for (const a of doc.animations) {
        const c = pack.clips[a.name];
        const end = Math.max(...a.samplers.map(s => doc.accessors[s.input].max[0]));
        assert.ok(Math.abs(end - c.duration) < 1e-3, `${a.name} dài ${end}`);
        assert.equal(a.extras.loop, c.loop, a.name);
      }
      const tris = doc.meshes.reduce((n, m) => n + doc.accessors[m.primitives[0].indices].count / 3, 0);
      assert.ok(tris < LIMIT[lod], `${tris} tam giác`);
      assert.equal(doc.skins[0].joints.length, 20);
    });
  }

  test(`${role} · khớp và công tắc trùng trang chạy thử ở mọi khung`, () => {
    const { doc, floats } = load(role);
    const parent = [];
    doc.nodes.forEach((n, i) => n.children?.forEach(c => { parent[c] = i; }));
    const joints = doc.skins[0].joints;
    const cache = {};
    const read = i => cache[i] ??= floats(i);
    let worst = 0, compared = 0, switches = 0;
    for (const a of doc.animations) {
      const c = pack.clips[a.name], count = c.times.length;
      const track = {};
      for (const ch of a.channels) (track[ch.target.node] ??= {})[ch.target.path] = a.samplers[ch.sampler];
      const at = (node, path, t) => {
        const s = track[node]?.[path];
        assert.ok(s, `${a.name} thiếu ${path} của ${doc.nodes[node].name}`);
        const x = read(s.input), y = read(s.output);
        let k = 0;
        while (k + 1 < x.length && x[k + 1][0] <= t + 1e-5) k++;
        return y[k];
      };
      const sample = (key, f) => Array.from({ length: 10 }, (_, j) =>
        raw.readFloatLE(c.tracks[key] + 4 * (f * 10 + j)));
      const known = Object.keys(c.tracks);
      for (let f = 0; f < count; f++) {
        const t = c.times[f], world = {};
        for (const j of joints) {
          const p = at(j, 'translation', t), q = at(j, 'rotation', t), up = world[parent[j]];
          world[j] = up ? { p: turn(up.q, p).map((x, i) => x + up.p[i]), q: times(up.q, q) } : { p, q };
          const name = doc.nodes[j].name;
          if (!known.includes(name)) continue;
          // Track của trio là biến dạng: khớp = q·gốc + vị trí.
          const s = sample(name, f), rest = pack.anchors[role][name];
          const want = turn(s.slice(3, 7), rest).map((x, i) => x + s[i]);
          worst = Math.max(worst, Math.hypot(...want.map((x, i) => x - world[j].p[i])));
          compared++;
        }
        for (const [n, tr] of Object.entries(track)) {
          if (!tr.scale) continue;
          const [label, bone] = doc.nodes[n].name.split(' | ');
          const key = (bone ?? 'prop') + '|' + label;
          assert.ok(known.includes(key), key);
          const want = sample(key, f), got = at(+n, 'scale', t);
          assert.ok(Math.abs(want[7] - got[0]) < 1e-3, `${a.name} ${key} khung ${f}`);
          switches++;
        }
      }
      for (const key of known.filter(k => k.includes('|') && !STAGE.some(s => k.endsWith(s)))) {
        const [bone, label] = key.split('|');
        const name = bone === 'prop' ? label : label + ' | ' + bone;
        assert.ok(doc.nodes.some(n => n.name === name), `GLB thiếu ${name}`);
      }
    }
    assert.ok(compared > 1000 && switches > 1000);
    assert.ok(worst < 2e-3, `Khớp lệch nhất ${worst}`);
  });
}

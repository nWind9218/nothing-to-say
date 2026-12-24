/**
 * Kiểm GLB xuồng: đủ bộ phận cho animator, đúng ngân sách, đúng chỗ khớp nối.
 * Không cần thư viện ngoài.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const root = new URL('../../art/characters/', import.meta.url);
const raw = gunzipSync(readFileSync(new URL('play/trio.bin.gz', root)));
const pack = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)));
const stage = pack.meshes.filter(m => m.role === 'stage');
const LIMIT = { boat: 50000, 'boat.lod1': 32000 };

function load(name) {
  const b = readFileSync(new URL(`export/glb/${name}.glb`, root));
  const n = b.readUInt32LE(12);
  return { doc: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(28 + n) };
}

for (const [name, limit] of Object.entries(LIMIT)) {
  const { doc } = load(name);
  const part = Object.fromEntries(doc.nodes.filter(n => n.mesh !== undefined).map(n => [n.name, doc.meshes[n.mesh].primitives[0]]));

  test(`${name} · đủ bộ phận và đúng ngân sách`, () => {
    assert.deepEqual(Object.keys(part).sort(), [...new Set(stage.map(m => m.track))].sort());
    const tris = Object.values(part).reduce((n, p) => n + doc.accessors[p.indices].count / 3, 0);
    assert.ok(tris < limit, `${tris} tam giác`);
  });

  test(`${name} · kích thước từng bộ phận khớp Bến tập`, () => {
    // Tọa độ của trio.bin là số nguyên 1/5000 đơn vị, 12 byte mỗi đỉnh.
    for (const track of Object.keys(part)) {
      const lo = [9, 9, 9], hi = [-9, -9, -9];
      for (const m of stage.filter(m => m.track === track)) {
        for (let i = 0; i < m.count; i++) for (let k = 0; k < 3; k++) {
          const v = raw.readInt16LE(m.vertices + 12 * i + 2 * k) / 5000;
          lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v);
        }
      }
      const { min, max } = doc.accessors[part[track].attributes.POSITION];
      const off = Math.max(...lo.map((v, k) => Math.abs(v - min[k])), ...hi.map((v, k) => Math.abs(v - max[k])));
      assert.ok(off < .02, `${track} lệch ${off.toFixed(3)}`);
    }
  });
}

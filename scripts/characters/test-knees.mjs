// Kiểm tra clip gốc, trước khi animator đặt nhân vật lên xuồng và ghép tư thế.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parseModel, transform } from '../../art/characters/play/scene.mjs';

const raw = gunzipSync(readFileSync(new URL('../../art/characters/play/trio.bin.gz', import.meta.url)));
const { clips, anchors } = parseModel(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);
const sub = (a, b) => a.map((x, i) => x - b[i]);

// Nội suy như Bến tập. Lấy trung điểm hai khớp và quay đùi theo cung ngắn.
function sample(clip, side, index) {
  const lo = Math.floor(index) * 10, hi = Math.ceil(index) * 10;
  const at = (name, i) => clip.tracks[name + side].subarray(i, i + 10);
  const joint = name => {
    const pivot = anchors.NPC[name + side];
    const a = transform(at(name, lo), pivot), b = transform(at(name, hi), pivot);
    return a.map((x, i) => (x + b[i]) / 2);
  };
  const a = at('Thigh', lo).subarray(3, 7), b = at('Thigh', hi).subarray(3, 7);
  const sign = dot(a, b) < 0 ? -1 : 1;
  const q = a.map((x, i) => x + sign * b[i]);
  const norm = Math.hypot(...q);
  const thigh = new Float32Array([0, 0, 0, ...q.map(x => x / norm), 1, 1, 1]);
  // Trong tư thế nghỉ, +Y hướng về sau. Chiếu cẳng chân lên trục này
  // sau khi xoay theo đùi để vẫn đo đúng khi Khoa nghiêng hoặc lộn người.
  const calf = sub(joint('Foot'), joint('Shin'));
  return dot(calf, transform(thigh, [0, 1, 0])) / Math.hypot(...calf);
}

test('Anh Khoa · gối chỉ gập về sau ở mọi khóa và nửa khung của clip nguồn', () => {
  for (const [name, clip] of Object.entries(clips)) {
    if (!name.startsWith('NPC.')) continue;
    for (const side of ['.L', '.R']) {
      for (let i = 0; i <= clip.times.length - 1; i += 0.5) {
        const bend = sample(clip, side, i);
        assert.ok(bend >= -1e-5, `${name} gối${side} gập ngược ở mẫu ${i}`);
      }
    }
  }
});

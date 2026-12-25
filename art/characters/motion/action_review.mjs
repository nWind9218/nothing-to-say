// Sample the actual character state machine and IK for Blender, no keyframes by hand.
// node art/characters/motion/action_review.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { animator, parseModel } from '../play/scene.mjs';
import { createTrio } from '../../../src/characters/actions.mjs';

const raw = gunzipSync(readFileSync(new URL('../play/trio.bin.gz', import.meta.url)));
const model = parseModel(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const pose = animator(model), trio = createTrio({ level: 3 });
const samples = {}, marks = {
  1: 'Sẵn sàng', 15: 'Chèo trái', 56: 'Chèo phải', 92: 'Chống',
  113: 'Gãy cán', 145: 'Quạt tay trái', 186: 'Quạt tay phải',
  231: 'Nắm dây', 249: 'Hụt lực', 279: 'Nấc 1', 306: 'Nấc 2',
  333: 'Nấc 3', 360: 'Nấc 4', 378: 'Máy nổ'
};
let state = trio.snapshot(), wet = false;
const contacts = [];
const events = [249, 279, 306, 333, 360];
for (let frame = 1; frame <= 396; frame++) {
  const next = events.find(f => frame <= f), peak = next === 249 ? .47 : .92;
  const paddle = {
    left: [15,56,145,186].includes(frame), right: frame >= 92 && frame <= 113,
    angle: frame < 47 || frame >= 92 && frame < 185 ? 38 : -38,
    blockedHit: frame === 113 ? 3 : 0
  };
  const engine = { right: frame >= 231 && frame <= 360,
    pullPower: next ? peak * Math.max(0, 1 - (next - frame) / 8) : 0,
    pull: frame === next ? peak >= .8 : undefined, pullPeak: peak };
  state = trio.step(1/60, {paddle,engine});
  const tip = pose(state,frame/60,frame === 1,null,{pilot:true, game:true});
  if (tip && tip[2] < 0 && !wet) contacts.push([frame,tip[0]/2.2,tip[1]/2.2]);
  wet = !!tip && tip[2] < 0;
  const seen = new Set();
  for (const mesh of model.meshes) {
    const key = mesh.role + '/' + mesh.track;
    if (seen.has(key)) continue;
    seen.add(key);
    (samples[key] ??= []).push([...mesh.pose].map(v => +v.toFixed(6)));
  }
}
if (state.P2.state !== 'running' || state.P1.state !== 'broken') throw Error('Unexpected ending');
writeFileSync(new URL('../../../dist/action-poses.json', import.meta.url), JSON.stringify({samples,marks,contacts}));

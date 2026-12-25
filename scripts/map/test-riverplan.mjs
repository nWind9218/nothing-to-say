import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import BABYLON from 'babylonjs';
import { createRiver, bypass } from '../../src/game/river.mjs';
import { training } from '../../src/game/training.mjs';
import { arrange, riverSamples } from '../../web/riverplan.mjs';

globalThis.window = globalThis;
globalThis.location = {search:''};
globalThis.BABYLON = BABYLON;
await import('../../src/environment/core/kit.js');
await import('../../src/environment/maps/rach-dua-ben-tre/map.js');
const {legs} = NTS.maps['rach-dua-ben-tre'];
const pack = readFileSync(new URL('../../web/riverside.glb',import.meta.url));
const doc = JSON.parse(pack.subarray(20,20+pack.readUInt32LE(12)).toString());
const bounds = new Map();

test('Sáu cụm Blender dùng màu đỉnh và mỗi cụm chỉ có một lưới', () => {
  assert.equal(pack.toString('ascii',0,4),'glTF');
  assert.equal(pack.readUInt32LE(8),pack.length);
  for (const {name,mesh} of doc.nodes) {
    assert.equal(doc.meshes[mesh].primitives.length,1);
    const {attributes} = doc.meshes[mesh].primitives[0];
    assert.ok(attributes.COLOR_0 != null);
    bounds.set(name, doc.accessors[attributes.POSITION]);
  }
  assert.equal(bounds.size,6);
});

for (const seed of [20261223,100001,42,4291057,99999998]) test('Bến, cầu, nhánh vòng và diện tích chân công trình · seed '+seed, () => {
  let total = 0;
  for (const l of [training(), ...MAP_DATA.buildCampaign(seed).levels]) {
    const river = createRiver(l), samples = riverSamples(l,river,bypass);
    const plan = arrange(l,river,samples,legs,NTS.util.rng);
    assert.deepEqual(plan,arrange(l,river,samples,legs,NTS.util.rng));
    if (!l.id) { assert.equal(plan.landmarks.length,0); continue; }
    assert.ok(plan.landmarks.length >= 5);
    total += plan.landmarks.length;
    for (const [name,s,side,r] of plan.landmarks) {
      assert.equal(name,'wharf'+l.id);
      assert.ok(plan.chua.some(q=>q[0]===name && q[1]===s));
      assert.ok(!plan.ben.some(q=>q[2]===side && Math.abs(s-q[1]) < r+q[3]));
      assert.ok(!river.zones.some(z=>s>z.start-15 && s<z.end+15));
      const p = river.place(s,-side*(river.half(s)+6.5)), {min,max} = bounds.get(name);
      const a = p.a + Math.PI*(1+side)/2;
      // Kiểm tra cả mái ở hai đầu và giữa, kể cả bờ nhánh vòng.
      for (const dx of [min[0],0,max[0]]) for (const z of [min[2],0,max[2]]) {
        const x = p.x+dx*Math.cos(a)+z*Math.sin(a), y = p.y+dx*Math.sin(a)-z*Math.cos(a);
        assert.ok(!samples.some(q=>Math.hypot(q[0]-x,q[1]+y)<q[2]+.2),'M'+l.id+' · '+s+' m');
      }
    }
    for (const s of plan.cau) {
      assert.ok(!river.zones.some(z=>s>z.start-5 && s<z.end+5));
      assert.ok(!river.gates.some(g=>s>g.params.branchStart-4 && s<g.params.branchEnd+4));
    }
    if (l.id===3) {
      assert.ok(!plan.landmarks.some(q=>q[1]>=620 && q[1]<=1362));
      if (seed===20261223) {
        assert.deepEqual(plan.cau.filter(s=>s>=620&&s<=1362),[716,853,918,1206]);
        assert.equal(plan.ben.filter(q=>q[1]>=620&&q[1]<=1362).length,28);
      }
    }
  }
  if (seed===20261223) assert.equal(total,59);
});

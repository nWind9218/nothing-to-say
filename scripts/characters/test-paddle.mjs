// The hero camera and the practice room use the same 60 Hz poses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { director } from '../../art/characters/play/controls.mjs';
import { animator, parseModel, transform } from '../../art/characters/play/scene.mjs';
import { PADDLE_FORWARD, PADDLE_REVERSE, PADDLE_SIDE } from '../../src/characters/physics.mjs';

const raw=gunzipSync(readFileSync(new URL('../../art/characters/play/trio.bin.gz',import.meta.url)));
const model=parseModel(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
const actor=model.meshes.filter(m=>m.role==='P1');
const oar=actor.find(m=>m.track==='prop|Chèo mẫu');
const data=new Int16Array(model.bytes,oar.vertices,oar.count*6);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];

function checkGrip(frame) {
  const base=oar.pose, axis=sub(transform(base,[0,0,1]),base);
  assert.ok(base[7]);
  for (const side of ['L','R']) {
    const hand=actor.find(m=>m.track==='Hand.'+side+'|Nắm.'+side);
    assert.ok(hand.pose[7],'Thiếu bàn tay nắm ở bước '+frame);
    const d=sub(transform(hand.pose,model.anchors.P1['Hand.'+side]),base);
    const t=d.reduce((s,x,i)=>s+x*axis[i],0);
    assert.ok(t>-.98 && t<.861);
    assert.ok(Math.hypot(...d.map((x,i)=>x-t*axis[i]))<.0001,'Bàn tay rời cán ở bước '+frame);
  }
}

function lowestPoint() {
  const v=oar.pose;
  const axis=[[1,0,0],[0,1,0],[0,0,1]].map(p=>transform(v,p)[2]-v[2]);
  let bottom=Infinity;
  for (let j=0;j<data.length;j+=6) bottom=Math.min(bottom,
    v[2]+(axis[0]*data[j]+axis[1]*data[j+1]+axis[2]*data[j+2])/5000);
  return bottom;
}

test('Sáu nhịp thử máy · lực 24 bước, quạt ngang, chèo ngược và nhấc khỏi nước khi hồi',()=>{
  const d=director(model.clips), pose=animator(model);
  d.set('trial',0);
  const expected=[64,112,160,416,462,567];
  for (let f=0;f<600;f++,d.tick()) {
    pose(d.state,f/60,!f,d.crash,d.stage);
    const start=expected.find(t=>f>=t && f<t+24);
    if (!start) {
      if (expected.includes(f-28)) assert.ok(lowestPoint()>0);
      continue;
    }
    const reverse=start===567;
    assert.equal(d.boat.paddleX,reverse ? -PADDLE_REVERSE : .5 * PADDLE_FORWARD);
    assert.equal(d.boat.paddleY,reverse ? 0 : PADDLE_SIDE);
    checkGrip(f);
    if (f-start>=3) assert.ok(lowestPoint()<-.075,'Lưỡi ra khỏi nước ở bước '+f);
    const [x,y]=transform(oar.pose,[0,0,-2.625]);
    if (f-start===6) assert.ok(reverse ? x>-4.15 : y<1.58);
    if (f-start===22) assert.ok(reverse ? x<-4.85 : y>1.89);
  }
});

test('Đẩy có điểm tì · giữ cả hai nắm tay khi đẩy và qua khung lực cuối',()=>{
  for (const pilot of [false,true]) {
    const d=director(model.clips), pose=animator(model);
    d.set('demo',1);
    let wet=0,steps=0;
    let last;
    for (let f=0;f<=141;f++,d.tick()) {
      pose(d.state,f/60,!f,d.crash,{...d.stage,pilot});
      if (f>=134) {
        // Watch the tip until the shaft snaps. The return used to jump
        // 45 cm in one step and leave the bottom hand behind.
        const tip=transform(oar.pose,[0,0,-2.625]);
        if (last) assert.ok(Math.hypot(...sub(tip,last))<.34*2.2,'Thu chèo quá nhanh ở bước '+f);
        checkGrip(f);
        last=tip;
      }
      if (!d.boat.paddleX) continue;
      assert.equal(d.boat.paddleX,-900);
      checkGrip(f);
      if (lowestPoint()<-.075) wet++;
      steps++;
    }
    assert.equal(steps,24);
    assert.ok(wet>=19);
  }
});

test('Chống kịp · hai tay bám cán đến va, lưỡi chạm cạnh tảng đá đang hiện',()=>{
  const d=director(model.clips), pose=animator(model);
  d.set('trial',2);
  for (let f=0;f<=142;f++,d.tick()) {
    pose(d.state,f/60,!f,d.crash,d.stage);
    if (f>=103) checkGrip(f);
  }
  assert.equal(d.hit.tick,142);
  assert.ok(d.hit.broken);
  const rock=model.meshes.find(m=>m.role==='stage' && m.track==='rock');
  const tip=transform(oar.pose,[0,0,-2.625]);
  assert.ok(rock.pose[7] && Math.hypot(...sub(tip,rock.pose))<1.26);
});

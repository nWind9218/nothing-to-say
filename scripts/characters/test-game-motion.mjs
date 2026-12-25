// node --test scripts/characters/test-game-motion.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { animator, parseModel, transform } from '../../art/characters/play/scene.mjs';
import { createTrio } from '../../src/characters/actions.mjs';

const raw = gunzipSync(readFileSync(new URL('../../art/characters/play/trio.bin.gz', import.meta.url)));
const model = parseModel(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
const track = (role,name) => model.meshes.find(m => m.role===role && m.track===name).pose;
const joint = (role,name) => transform(track(role,name),model.anchors[role][name.split('|')[0]]);
const distance = (a,b) => Math.hypot(...a.map((x,i)=>x-b[i]));
const game = { pilot:true, game:true };
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const axis=(part,d)=>delta(transform(part,d),part);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b)/(Math.hypot(...a)*Math.hypot(...b)))))*180/Math.PI;
const activeHand=(role,side)=>'Hand.'+side+(track(role,'Hand.'+side+'|Nắm.'+side)[7]?'|Nắm.':'|Xòe.')+side;

// Both variants pivot at the same socket. Check the visible mesh, including
// the free hand while the other arm is crossing over or pushing water.
function checkPaddler(previous) {
  for (const side of ['L','R']) {
    const hand=activeHand('P1',side), wrist=joint('P1',hand), elbow=joint('P1','Forearm.'+side);
    const fingers=axis(track('P1',hand),[0,0,1]);
    assert.ok(angle(fingers,delta(wrist,elbow))<25,hand+' gập cổ tay');
    if (previous[side]) assert.ok(angle(previous[side],fingers)<60,hand+' lật trong một khung');
    previous[side]=fingers;
  }
}

test('Đổi mạn qua mũi, giữ cán, nhúng và thu lưỡi ở cả hai bên', () => {
  const trio=createTrio(), pose=animator(model);
  const hands={};
  let clock=0, previous;
  pose(trio.snapshot(),clock,true,null,game);
  for (const side of [1,-1,1]) {
    let wet=0;
    for (let frame=0;frame<42;frame++) {
      const state=trio.step(1/60,{paddle:{left:frame===0,angle:45*side}});
      const contact=pose(state,clock+=1/60,false,null,game);
      checkPaddler(hands);
      const shaft=track('P1','prop|Chèo mẫu');
      const tip=transform(shaft,[0,0,-2.625]);
      if (previous) assert.ok(distance(previous,tip)<.9,'Lưỡi dịch quá nhanh khi đổi bên');
      previous=tip;
      if (Math.abs(tip[1])<1.21) assert.ok(tip[2]>1.35,'Vướng mạn');
      if (contact?.[2]<0) {
        assert.ok(-side*contact[1]>1.21 && distance(contact,tip)<1e-5);
        wet++;
      }
      let attached=0;
      const axis=transform(shaft,[0,0,1]).map((x,i)=>x-shaft[i]);
      for (const hand of ['L','R']) {
        const name='Hand.'+hand+'|Nắm.'+hand;
        if (!track('P1',name)[7]) continue;
        const wrist=joint('P1',name), z=wrist.reduce((sum,x,i)=>sum+(x-shaft[i])*axis[i],0);
        assert.ok(distance(wrist,transform(shaft,[0,0,z]))<.015,'Cổ tay rời cán');
        attached++;
      }
      assert.ok(attached>0);
      if (frame>=24) assert.ok(tip[2]>.6,'Chèo vẫn ngập lúc hồi');
    }
    assert.ok(wet>=6);
  }
});

test('Gãy sau va chạm, hạ vai và quạt bàn tay thực sự qua mặt nước', () => {
  for (const side of [1,-1]) {
    const trio=createTrio(), pose=animator(model);
    let t=0, wet=0;
    const hands={};
    const step=paddle=>{
      const contact=pose(trio.step(1/60,{paddle}),t+=1/60,false,null,game);
      checkPaddler(hands);
      return contact;
    };
    pose(trio.snapshot(),t,true,null,game);
    for (let i=0;i<20;i++) step({right:true,angle:side*40});
    step({right:true,angle:side*40,blockedHit:3});
    for (let i=0;i<13;i++) step({});
    assert.equal(track('P1','prop|Chèo mẫu')[7],0);
    assert.ok(track('P1','prop|Cán gãy')[7]);
    for (let i=0;i<20;i++) step({});
    const head=joint('P1','Head')[2];
    const hand=side>0?'L':'R', name='Hand.'+hand+'|Xòe.'+hand;
    for (let i=0;i<40;i++) {
      const contact=step({left:i===0,angle:side*45});
      if (contact?.[2]<0) {
        assert.ok(track('P1',name)[7]);
        assert.ok(-side*contact[1]>1.21);
        assert.ok(joint('P1','Head')[2]<head-.5);
        assert.ok(distance(contact,joint('P1',name))<.45);
        wet++;
      }
    }
    assert.ok(wet>8);
    assert.ok(joint('P1','Head')[2]>head-.1);
  }
});

test('Dây luôn nối cổ tay phải với máy, nạp và giật đủ mạnh kéo dài hơn lúc hụt', () => {
  const trio=createTrio({level:3}), pose=animator(model);
  const measure=(clip,time,pullPower)=>{
    const state=trio.snapshot();
    Object.assign(state.P2,{clip,time,pullPower});
    pose(state,time,true,null,game);
    const rope=track('P2','prop|Giật máy mẫu');
    const hand=joint('P2','Hand.R|Nắm.R');
    assert.ok(rope[7] && distance(hand,rope)<1e-5);
    assert.ok(distance(transform(rope,[0,0,-1.89]),[4.48,0,1.29])<1e-5);
    return 1.89*rope[9];
  };
  const ready=measure('P2.ready',.4,0), tension=measure('P2.ready',.4,.8);
  assert.ok(tension>ready+.4);
  for (const clip of ['P2.pull','P2.restart']) {
    const full=measure(clip,.105,.8);
    assert.ok(full>tension+.5 && full>measure('P2.weakPull',.105,.47)+.5);
    assert.ok(Math.abs(ready-measure(clip,.299,.8))<.01);
  }
});

test('P2 quay ra máy, giữ cổ tay thẳng qua cú hụt, nhả dây và bốn nấc rồi quay lại lái', () => {
  const trio=createTrio(), pose=animator(model), rest=model.anchors.P2;
  const clips=['P2.dead','P2.ready','P2.weakPull','P2.pull','P2.restart'];
  const seen=new Set(), previous={};
  let t=0, current;
  pose(trio.snapshot(),t,true,null,game);
  function step(engine={}) {
    const state=trio.step(1/60,{engine});
    pose(state,t+=1/60,false,null,game);
    current=state.P2;
    const rope=track('P2','prop|Giật máy mẫu');
    const aft=clips.includes(current.clip);
    const check=(ok,reason)=>assert.ok(ok,current.clip+' '+current.time.toFixed(3)+' s, '+reason);
    if (aft) seen.add(current.clip);
    for (const name of ['Hips','Spine.5','Head']) {
      const facing=axis(track('P2',name),[0,-1,0]).slice(0,2);
      if (aft) check(angle(facing,[1,0])<=20,name+' chưa quay ra máy');
      if (previous[name]) check(angle(facing,previous[name])<20,name+' bật ngược');
      previous[name]=facing;
    }
    const lever=track('P2','prop|Tay ga mẫu');
    for (const side of ['L','R']) {
      const upper='Arm.'+side, lower='Forearm.'+side, hand='Hand.'+side;
      const name=activeHand('P2',side);
      const shoulder=joint('P2',upper), elbow=joint('P2',lower), wrist=joint('P2',name);
      const forearm=distance(rest[lower],rest[hand]);
      check(Math.abs(distance(shoulder,elbow)/distance(rest[upper],rest[lower])-1)<.01,upper+' co giãn');
      check(Math.abs(distance(elbow,wrist)/forearm-1)<.01,lower+' co giãn');
      check(angle(axis(track('P2',name),[0,0,1]),delta(wrist,elbow))<20,name+' gập cổ tay');
      if (previous[lower]) check(distance(elbow,previous[lower])<.6*forearm,lower+' giật khuỷu');
      previous[lower]=elbow;
      if (aft) check(side==='R'?wrist[1]<0:wrist[1]>0,name+' vắt qua thân');
      if (aft) {
        const foot=joint('P2','Foot.'+side);
        if (previous[side]) check(distance(foot,previous[side])<.01,'Chân trượt lúc giật máy');
        previous[side]=foot;
      }
      // Project the elbow onto the rotating tiller, including both ends.
      const x=dot(delta(elbow,lever),axis(lever,[1,0,0]));
      const nearest=transform(lever,[Math.max(-.39,Math.min(.39,x)),0,0]);
      check(distance(elbow,nearest)>.14,lower+' xuyên cần ga');
    }
    if (aft && current.clip!=='P2.dead') check(rope[7],'mất dây');
    if (rope[7]) {
      const fist=track('P2','Hand.R|Nắm.R');
      check(fist[7] && angle(axis(fist,[1,0,0]),axis(rope,[1,0,0]))<3,'tay nắm lệch cán giật');
    }
  }
  step({sputter:['C2'],right:true});
  for (let i=0;i<59;i++) step({right:true});
  for (let i=0;i<45;i++) step();
  step({right:true});
  step();
  assert.equal(current.clip,'P2.dead');
  for (const peak of [.47,.8,.91,1,.84]) {
    for (let i=0;i<7;i++) step({right:true,pullPower:i*peak/7});
    step({right:false,pull:peak>=.8,pullPeak:peak});
    for (let i=0;i<20;i++) step();
  }
  for (let i=0;i<45;i++) step();
  assert.deepEqual([...seen],clips);
  assert.equal(current.state,'running');
  assert.equal(track('P2','prop|Giật máy mẫu')[7],0);
  for (const name of ['Hips','Spine.5','Head']) assert.ok(previous[name][0]<0,name+' chưa quay về mũi');
});

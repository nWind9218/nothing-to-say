// node --test scripts/characters/test-play.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { director, takes, titles, cast } from '../../art/characters/play/controls.mjs';
import { parseModel, animator, transform, viewWidth, riverView, gripView } from '../../art/characters/play/scene.mjs';
import { motorFoam } from '../../art/characters/play/water.mjs';
import { createTrio } from '../../src/characters/actions.mjs';
import { cases,trial } from '../../src/characters/physics.mjs';

const path = new URL('../../art/characters/play/trio.bin.gz', import.meta.url);
const raw = gunzipSync(readFileSync(path));
const model = parseModel(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const names = Object.keys(model.clips);
const part = (role, key) => model.meshes.find(m => m.role === role && m.track === key).pose;
const joint = (role, key) => transform(part(role,key), model.anchors[role][key.split('|')[0]]);
function near(a,b) {
  assert.ok(Math.hypot(...b.map((x,i) => x-a[i])) < .0001, 'Lệch neo ' + a + ' / ' + b);
}

const distance = (a,b) => Math.hypot(...a.map((v,i)=>v-b[i]));
const along = (m,dir) => transform(m,dir).map((x,i)=>x-m[i]);
const dot = (a,b) => a.reduce((sum,x,i)=>sum+x*b[i],0);
function flex(parent,child,hand=false) {
  const d=dot(along(parent,[0,0,-1]),along(child,[0,0,hand ? 1 : -1]));
  return Math.acos(Math.max(-1,Math.min(1,d)))*180/Math.PI;
}

test('Clip P1 · mở tay khi gãy chèo và co cổ chân lúc va trong giới hạn',()=>{
  for (const name of ['break','broken','paddle','replace','impact']) {
    const clip=model.clips['P1.'+name];
    for (let i=0;i<clip.times.length;i++) {
      const key=bone=>clip.tracks[bone].subarray(10*i,10*i+10);
      const hand=key('Hand.R|Xòe.R');
      if (hand[7]) assert.ok(flex(key('Forearm.R'),hand,true)<=85,name+' cổ tay @ '+i);
      for (const s of ['L','R'])
        assert.ok(flex(key('Shin.'+s),key('Foot.'+s))<=65,name+' cổ chân '+s+' @ '+i);
    }
  }
});

test('Clip Khoa · chao người vẫn đưa hai tay ngoài áo, bám gần mũi bằng hai tay cố định',()=>{
  const at=(k,i)=>k.subarray(10*i,10*i+10);
  const sway=model.clips['NPC.sway'];
  const fixed={};
  for (const side of ['L','R']) {
    const palm='Hand.'+side, pivot=model.anchors.NPC[palm];
    const hands=Object.keys(sway.tracks).filter(k=>k.startsWith(palm+'|'));
    for (let i=0;i<sway.times.length;i++) {
      const key=n=>at(sway.tracks[n],i), chest=key('Spine.5');
      const hand=transform(key(hands.find(n=>key(n)[7])),pivot);
      const elbow=transform(key('Forearm.'+side),model.anchors.NPC['Forearm.'+side]);
      for (const t of [0,.25,.5]) {
        const d=hand.map((v,j)=>v+(elbow[j]-v)*t-chest[j]);
        const x=dot(d,along(chest,[1,0,0])), y=dot(d,along(chest,[0,1,0]));
        assert.ok(Math.hypot((x+.03)/.58,(y+.12)/.54)>=1,'Tay chìm vào áo '+side+' @ '+i);
      }
    }
    for (const name of ['NPC.grip4','NPC.grip5']) {
      const clip=model.clips[name];
      for (let i=0;i<clip.times.length;i++) {
        assert.equal(at(clip.tracks['prop|Dây mẫu'],i)[7],0);
        const fist=at(clip.tracks[palm+'|Nắm.'+side],i);
        assert.ok(fist[7]);
        const p=transform(fist,pivot);
        fixed[side] ??= p;
        near(p,fixed[side]);
      }
    }
  }
});

test('Thư viện 3D · tất cả các clip đều có tiêu đề, mesh hợp lệ và khung cuối', () => {
  const listed = Object.entries(titles).flatMap(([role, labels]) =>
    Object.keys(labels).map(label => role + '.' + label));
  assert.equal(names.length, 49);
  assert.deepEqual(listed.sort(), [...names].sort());
  for (const m of model.meshes) {
    assert.ok(m.count > 0 && m.count < 65536);
    assert.ok(m.vertices + m.count * 12 <= raw.length);
    const indices = new Uint16Array(model.bytes, m.indices, m.indexCount);
    assert.ok(indices.every(i => i < m.count));
    assert.equal(indices.length % 3, 0);
  }
  for (const [name, c] of Object.entries(model.clips)) {
    const role = name.split('.')[0];
    assert.equal(c.times[0], 0);
    assert.equal(c.times.at(-1), c.duration);
    assert.ok(c.times.every((t, i) => i === 0 || c.times[i - 1] < t));
    for (const m of model.meshes.filter(m => m.role === role)) {
      assert.equal(c.tracks[m.track].length, c.times.length * 10);
      assert.ok(c.tracks[m.track].every(Number.isFinite));
    }
  }
});

test('Tám tình huống · đạt đủ 49 clip qua máy trạng thái, mỗi vai có một mặt và hai bàn tay', () => {
  const run = director(model.clips);
  const reached = new Set();
  const pose = animator(model);
  const parts = Object.keys(cast).map(role => {
    const meshes = model.meshes.filter(m => m.role === role);
    return [/^Head\|Nét/, /^Hand\.L\|/, /^Hand\.R\|/].map(re => meshes.filter(m => re.test(m.track)));
  }).flat();
  for (let i = 0; i < takes.length; i++) {
    const scene = takes[i];
    let previousHip;
    assert.equal(run.scene, i);
    for (let f = 0; f < scene.seconds * 60; f++) {
      for (const item of Object.values(run.state)) reached.add(item.clip);
      pose(run.state, f / 60, f === 0, run.crash);
      const hip = joint('NPC','Hips');
      if (previousHip) assert.ok(Math.hypot(...hip.map((x,i) => x-previousHip[i])) < .65,
        'Hông di chuyển đột ngột ở ' + scene.name + ' @ ' + f);
      previousHip = hip;
      for (const group of parts) {
        const visible = group.filter(m => m.pose[7]);
        assert.equal(visible.length, 1, scene.name + ' @ ' + f + ', ' + group[0].track);
        const { role, track } = visible[0];
        if (track.startsWith('Head|')) assert.deepEqual(visible[0].pose,part(role,'Head'),
          'Nét mặt rời đầu '+role+' '+scene.name+' @ '+f);
        if (track.startsWith('Hand.')) {
          const palm = joint(role,track);
          const wrist = transform(part(role,'Forearm.'+track[5]),model.anchors[role][track.split('|')[0]]);
          assert.ok(Math.hypot(...palm.map((x,j) => x-wrist[j])) < .125,
            'Tay rời cổ tay ' + role + ' ' + scene.name + ' @ ' + f);
        }
      }
      for (const m of model.meshes) {
        assert.ok(m.pose.every(Number.isFinite));
        if (m.pose[7]) assert.ok(Math.abs(Math.hypot(...m.pose.subarray(3, 7)) - 1) < 1e-4);
      }
      run.tick();
    }
  }
  assert.deepEqual([...reached].sort(), [...names].sort());
  assert.equal(run.scene, 0);
});

test('Góc máy cao · giữ đầu, tay và chân trong khung khi treo, rơi và bỏ chuyến', () => {
  const run = director(model.clips), pose = animator(model);
  const aspect = 2.38, pitch = .42;
  const parts = model.meshes.filter(m => m.role === 'NPC' && /^(Head$|Hand\.|Foot\.)/.test(m.track));
  for (const [i,frames] of [[3,[152]],[5,[64,366,432]],[6,[420]]]) {
    run.set('demo', i);
    for (const f of frames) {
      while (run.frame < f) run.tick();
      pose(run.state, f/60, true);
      const bow = Number(run.state.NPC.anchor?.pose === 4);
      const fall = Number(['NPC.fall','NPC.quit'].includes(run.state.NPC.clip));
      const views = [0,-.1,Math.PI-.12,Math.PI,Math.PI+.12].map(yaw =>
        [Math.sin(yaw),Math.cos(yaw),viewWidth(aspect,yaw,pitch,bow,fall,null)]);
      for (const m of parts) {
        if (!m.pose[7]) continue;
        const points = new Int16Array(model.bytes,m.vertices,m.count * 6);
        for (let v=0; v<points.length; v+=6) {
          const [x,y,z] = transform(m.pose,[points[v]/5000,points[v+1]/5000,points[v+2]/5000]);
          if (z < -.23) continue;
          for (const [s,c,width] of views) {
            const projected = Math.sin(pitch) * (s*x+c*y) + Math.cos(pitch) * (z - 1.82);
            assert.ok(Math.abs(c*x-s*y) <= width/2 && Math.abs(projected) <= width/aspect/2);
          }
        }
      }
    }
  }
});

test('Va đá · ẩn đá ở các cảnh khác, tách hai nửa, giữ máy trên lái', () => {
  const run = director(model.clips);
  const pose = animator(model);
  const part = track => model.meshes.find(m => m.role === 'stage' && m.track === track).pose;
  pose(run.state, 0, true);
  assert.equal(part('rock')[7], 0);
  const index = takes.findIndex(s => s.hit);
  run.set('demo', index);
  for (let f = 0; f < takes[index].hit; f++) {
    assert.equal(run.boat.hit,null);
    run.tick();
  }
  assert.ok(run.boat.hit.hull);
  assert.ok(Math.abs(run.boat.hit.speed-3.57523)<1e-4);
  pose(run.state, 1.5, true, run.crash,run.boat);
  assert.ok(Math.abs(part('rock')[0] + 2.2*(2.75+run.boat.rock.radius)) < 1e-5);
  assert.deepEqual(part('bow'), part('stern'));
  for (let f = 0; f < 120; f++) run.tick();
  pose(run.state, 3.5, false, run.crash);
  assert.equal(run.state.NPC.clip, 'NPC.fall');
  assert.ok(part('bow')[0] < 0 && part('stern')[0] > 0);
  assert.deepEqual(part('motor'), part('stern'));
  assert.ok(model.meshes.filter(m => m.track === 'prop|Ghế mẫu').every(m => m.pose[7] === 0));
  const visibleProps=new Set(model.meshes.filter(m => m.track.startsWith('prop|') && m.pose[7]).map(m=>m.track));
  assert.deepEqual(visibleProps,new Set(['prop|Tay ga mẫu','prop|Chèo mẫu']));
  near(transform(part('link'),[0,0,1]),transform(part('motor'),[4.85,-.39,1.25]));
});

test('Cụm máy · cố định chốt, giữ tay trên cán và dây, trục đổi góc đúng chiều', () => {
  const run=director(model.clips), pose=animator(model);
  const hinge=[6.181,0,1.2], hub=[6.439,0,-.29];
  const pin=()=>part('stage','joint'), link=()=>part('stage','link');
  let pulls=0, max=0, min=0;
  for (const take of [0,2]) {
    let shown, changed=0;
    run.set('demo',take);
    for(let f=0; f<takes[take].seconds*60; f++) {
      const m=run.state.P2, shaft=part('stage','shaft');
      const key=m.clip+m.overlays.map(o=>o.clip);
      if (key!==shown) { shown=key; changed=f; }
      pose(run.state, f/60,!f,run.crash,run.boat);
      const handle=part('P2','prop|Tay ga mẫu');
      const grip=side=>model.meshes.find(v=>v.role==='P2'&&v.track.startsWith('Hand.'+side+'|')&&v.pose[7]);
      if (handle[7]) {
        near(pin(),[3.26,-.82,1.54+.20*(1-m.depth)]);
        near(transform(handle,[.39,0,0]),Array.from(pin().subarray(0,3)));
        near(link(),Array.from(pin().subarray(0,3)));
        near(transform(link(),[0,0,1]),[4.85,-.39,1.25]);
        const source=model.clips[m.clip].tracks['prop|Tay ga mẫu'];
        // Release poses keep the lever bolted to the motor without pinning a free hand.
        // While a clip or an overlay fades in, the hand is still travelling.
        if (f-changed>18 && source.every((x,j)=>j%10!==7 || x!==0)) near(handle,joint('P2',grip('L').track));
        assert.ok((handle[1]-pin()[1])*m.angle >= -1e-4);
      } else assert.equal(link()[7],0);
      const pull=part('P2','prop|Giật máy mẫu');
      if (pull[7]) {
        near(pull,joint('P2',grip('R').track));
        near(transform(pull,[0,0,-1.89]),[4.48,0,1.29]);
        pulls++;
      }
      near(transform(shaft,hinge),hinge);
      const center=transform(shaft,hub);
      near(transform(part('stage','screw'),hub),center);
      const angle=Math.atan2(center[1],center[0]-hinge[0])*180/Math.PI;
      assert.ok(Math.abs(angle+m.angle/2)<.001);
      if (!m.depth) assert.ok(center[2]>.4);
      if (m.depth===1) assert.ok(Math.abs(center[2]+.29)<.0001);
      min=Math.min(min,m.angle); max=Math.max(max,m.angle);
      run.tick();
    }
  }
  assert.ok(pulls>30 && min===-40 && max===40);
});

test('F-01 · thân lái, tay đổi ga, vai liền thân và lòng bàn tay không rời cần', () => {
  const distance = (a,b) => Math.hypot(...a.map((x,i)=>x-b[i]));
  const hands = model.meshes.filter(m=>m.role==='P2' && m.track.startsWith('Hand.L|'));
  for (const pilot of [false,true]) for (const angle of [-40,40]) {
    const sim = createTrio(), pose = animator(model);
    const seen = new Set(), previous = {}, probes = [];
    for (let f=0; f<470; ++f) {
      const state = sim.step(1/60, {engine:{angle,right:f<156}});
      pose(state,f/60,f===0,null,{pilot});
      const layer = state.P2.overlays[0];
      if (layer) seen.add(layer.clip);
      if (f===75 || f===190) probes.push(state);
      for (const side of ['L','R']) {
        const shoulder = joint('P2','Arm.'+side);
        const socket = transform(part('P2','Spine.5'),model.anchors.P2['Arm.'+side]);
        assert.ok(distance(shoulder,socket)<.001, 'Tuột vai '+side+' ở khung '+f);
        const elbow = joint('P2','Forearm.'+side);
        if (previous[side]) assert.ok(distance(previous[side],elbow)<.15, 'Lật khuỷu '+side+' ở khung '+f);
        previous[side] = elbow;
      }
      const palm = joint('P2',hands.find(m=>m.pose[7]).track);
      near(palm,transform(part('P2','Forearm.L'),model.anchors.P2['Hand.L']));
      near(palm,transform(part('P2','prop|Tay ga mẫu'),[0,0,0]));
      assert.equal(part('P2','prop|Giật máy mẫu')[7],0);
    }
    assert.deepEqual(seen,new Set(['P2.throttle','P2.ease']));
    // With the layer muted, only the arm pose should differ. The exact
    // point of contact is determined separately by the physical lever.
    for (const state of probes) {
      const elbows = () => [...joint('P2','Forearm.L'),...joint('P2','Forearm.R')];
      pose(state,0,true,null,{pilot});
      const bent = elbows(), head = joint('P2','Head'), grip = joint('P2',hands.find(m=>m.pose[7]).track);
      pose({...state,P2:{...state.P2,overlays:[]}},0,true,null,{pilot});
      assert.ok(distance(bent,elbows())>.005,'Lớp tay không làm thay đổi dáng');
      near(head,joint('P2','Head'));
      near(grip,joint('P2',hands.find(m=>m.pose[7]).track));
    }
  }
});

test('Xem riêng · đồng hồ ga khớp 2 giây tăng và 5 giây giảm', () => {
  const run = director(model.clips);
  for (const [clip,ticks,start] of [['P2.throttle',120,0],['P2.ease',300,1]]) {
    run.set('solo',clip);
    for (let f=0;f<=ticks;f++) {
      const expected = start ? 1-f/ticks : f/ticks;
      assert.ok(Math.abs(run.state.P2.throttle-expected)<1e-6);
      run.tick();
    }
  }
});

test('Tự lái · dìm và nhấc trong 0,25 s, bọt theo ga, ngừng quay lúc máy tắt', () => {
  const run=director(model.clips);
  const tick=n=>{for(let i=0;i<n;i++) run.tick();};
  const tap=key=>{run.key(key,true);run.key(key,false);};
  const foam=()=>motorFoam(run.state.P2,run.crash);
  run.key('k',true); tick(60);
  assert.equal(foam(),0);
  assert.equal(run.boat.thrust,0);
  assert.ok(run.boat.phase>0);
  tap('j'); tick(14);
  assert.ok(Math.abs(run.state.P2.depth-14/15)<1e-6);
  tick(1); assert.ok(foam()>.61);
  run.key('arrowleft',true); tick(45);
  assert.ok(run.boat.thrust>2000 && run.boat.u>0 && run.boat.omega>0);
  run.key('arrowleft',false);
  tap('j'); tick(15);
  assert.equal(foam(),0);
  assert.ok(run.boat.thrust<1e-6);
  run.key('k',false); tap('l'); tick(100);
  assert.equal(run.state.P2.state,'dead');
  const phase=run.boat.phase;
  tick(60);
  assert.equal(run.boat.phase,phase);
  tap('n');
  assert.equal(run.state.NPC.terminal,'F1');
});

test('Theo xuồng · nhìn từ đuôi, thấy trọn mũi và cánh vịt trên máy tính và điện thoại', () => {
  for (const aspect of [.72,1,1.7,2.45]) {
    const pitch=.97;
    const {width,rise}=riverView(aspect,-Math.PI/2,pitch,0,0,null);
    const at=(x,z)=>2*(-x*Math.sin(pitch)+(z-1.82)*Math.cos(pitch)+rise)*aspect/width;
    assert.ok(at(-6.05,1.52) > .6 && at(-6.05,1.52)<1);
    assert.ok(at(6.44,-.63) < -.6 && at(6.44,-.63)>-1);
    assert.ok(at(7.5,.4)>-1);
  }
});

// Independently reconstruct the top of the gold trim from skiff.py.
function onTrim(x,sign) {
  const u=Math.abs(x)/6.05;
  const width=1.21*(1-(x<0 ? .954 : .5)*u**3.6);
  return [x,sign*(width-.073),.55+(x<0 ? .77 : .34)*u**4+.077];
}
function checkHands(station,sign) {
  const at=station===1 ? [-.345,.84] : [4.32,5.52];
  if (sign>0) at.reverse();
  for (const [i,side] of ['L','R'].entries()) {
    const key='Hand.'+side, closed=key+'|Nắm.'+side, hand=part('NPC',closed);
    assert.ok(hand[7]);
    const aim=onTrim(at[i],sign);
    near(joint('NPC',closed),aim);
    for (const bone of ['Arm.','Forearm.']) assert.ok(part('NPC',bone+side)[9]<=1.00001);
    // Local +Y points out of the boat, tangent to the curved stern on X.
    const p=model.anchors.NPC[key];
    const outward=transform(hand,[p[0],p[1]+1,p[2]]);
    const slope=(onTrim(at[i]+.001,sign)[1]-onTrim(at[i]-.001,sign)[1])/.002;
    const dy=.11*sign/Math.hypot(1,slope);
    near(transform(part('NPC','Forearm.'+side),p),[aim[0]-slope*dy,aim[1]+dy,aim[2]]);
    assert.ok(Math.abs(outward[2]-aim[2]-Math.sin(Math.PI/10))<.0001);
    assert.ok((outward[1]-aim[1])*sign > .9);
    assert.ok(Math.abs(outward[0]-aim[0]+slope*(outward[1]-aim[1]))<.0001);
  }
  for (const m of model.meshes) {
    if (['supportL','supportR','prop|Mép mạn mẫu','prop|Dây mẫu'].includes(m.track)) assert.equal(m.pose[7],0);
  }
}

// Check the actual packed surfaces, including the toes and fingertips.
function forEachVertex(mesh, visit) {
  const v=new Int16Array(model.bytes,mesh.vertices,mesh.count*6);
  const m=mesh.pose;
  const column=p=>transform(m,p).map((x,i)=>x-m[i]);
  const a=column([1,0,0]), b=column([0,1,0]), c=column([0,0,1]);
  for (let i=0;i<v.length;i+=6) {
    const x=v[i]/5000,y=v[i+1]/5000,z=v[i+2]/5000;
    visit(m[0]+a[0]*x+b[0]*y+c[0]*z,m[1]+a[1]*x+b[1]*y+c[1]*z,m[2]+a[2]*x+b[2]*y+c[2]*z);
  }
}

test('Cận cảnh · thấy cả hai nắm tay, tránh băng ghế, đai và máy', () => {
  const run=director(model.clips), pose=animator(model);
  for (const station of [1,2]) {
    run.set('solo','NPC.grip'+station);
    pose(run.state,0,true);
    const views=[.58,2.36].map(aspect=>({...gripView(aspect,station,-Math.PI/2,.97),aspect}));
    for (const side of ['L','R']) {
      const m=model.meshes.find(m=>m.role==='NPC' && m.track==='Hand.'+side+'|Nắm.'+side);
      forEachVertex(m,(x,y,z)=>{
        if (station===1) assert.ok(x<-.034 || x>.534);
        else assert.ok((x<4.88 || x>5.11) && y<-.543);
        for (const {yaw,pitch,pan,rise,width,aspect} of views) {
          const across=x*Math.cos(yaw)-y*Math.sin(yaw)+pan;
          const up=(x*Math.sin(yaw)+y*Math.cos(yaw))*Math.sin(pitch)+(z-1.82)*Math.cos(pitch)+rise;
          assert.ok(Math.abs(across)<width*.45 && Math.abs(up)<width*.45/aspect);
        }
      });
    }
  }
});

test('Nắm viền gỗ · xem riêng, bay ngang và trở về đều giữ hai tay trên đúng mạn', () => {
  const run=director(model.clips), pose=animator(model);
  for (const station of [1,2]) {
    run.set('solo','NPC.grip'+station);
    pose(run.state,0,true);
    checkHands(station,-1);
    for (const sign of [-1,1]) {
      const anchor={pose:station,y:-sign*.3};
      for (let f=0; f<180; f++) {
        const clip='NPC.grip'+(f>=60 && f<120 ? 5 : station);
        const NPC={...run.state.NPC,state:'grip',anchor,clip,time:f%60/60,blend:.3};
        pose({...run.state,NPC},f/60,!f);
        checkHands(station,sign);
      }
    }
  }
});

test('Chụp mạn, chuyền sáu nhịp từ đuôi và kéo người lên trước khi buông', () => {
  const run=director(model.clips), pose=animator(model);
  const hands=['L','R'].map(side=>model.meshes.filter(m=>m.role==='NPC' && m.track.startsWith('Hand.'+side+'|')));
  const shoes=model.meshes.filter(m=>m.role==='NPC' && m.track.startsWith('Foot.'));
  for (const [scene,station] of [[1,1],[3,2]]) {
    run.set('demo',scene);
    let previous, grips=0, pull=0, release=false;
    const swings=[0,0], raised=[false,false];
    for (let f=0; run.scene===scene; f++,run.tick()) {
      const n=run.state.NPC;
      pose(run.state,f/60,!f);
      if (n.anchor) for (const m of shoes) forEachVertex(m,(x,y,z)=>{
        if (z<.809 && x>-.034 && x<.534 && Math.abs(y)<1.08) assert.fail('Giày xuyên ghế tại '+scene+'/'+f);
        const u=Math.abs(x)/6.05;
        const w=1.21*(1-(x<0 ? .954 : .5)*u**3.6);
        if (Math.abs(y)>=.875*w && Math.abs(y)<=w*1.01 && z<.55+(x<0 ? .77 : .34)*u**4)
          assert.fail('Giày chạm mạn tại '+scene+'/'+f);
      });
      const wrists=hands.map(group=>joint('NPC',group.find(m=>m.pose[7]).track));
      if (previous) for (let i=0;i<2;i++) {
        assert.ok(Math.hypot(...wrists[i].map((v,j)=>v-previous[i][j]))<.28,'Cổ tay nhảy tại '+scene+'/'+f);
      }
      previous=wrists;
      if (n.state==='grip' && n.time>=(station===1 ? .48 : .84)) {
        checkHands(station,-1);
        grips++;
      }
      if (n.state!=='climb') continue;
      for (const group of hands) for (const m of group) {
        if (!m.pose[7] || !m.track.includes('Nắm')) continue;
        forEachVertex(m,(x,y,z)=>{
          const edge=Math.abs(y);
          // Conservative bounds of the two wooden planks and stern wrap.
          if (edge<1.081 && x>.002 && x<.534 && z>.538 && z<.732)
            assert.fail('Tay xuyên băng giữa tại '+scene+'/'+f);
          if (edge<1.028 && x>3.022 && x<3.554 && z>.807 && z<1.001)
            assert.fail('Tay xuyên ghế lái tại '+scene+'/'+f);
          if (edge>.875 && edge<.950 && x>4.88 && x<5.105 && z<.734)
            assert.fail('Tay xuyên đai đuôi tại '+scene+'/'+f);
        });
      }
      if (station===2 && n.time<1.65) {
        let held=0;
        for (const [i,[x,y,z]] of wrists.entries()) {
          const target=onTrim(x,-1);
          // Beside the end of a bench the fist cups the outside of the trim.
          assert.ok(y<=target[1]+.0001 && y>=target[1]-.133 && z>=target[2]-.0001);
          if (Math.abs(z-target[2])<.0001) held++;
          if (!raised[i] && z>target[2]+.08) swings[i]++;
          raised[i]=z>target[2]+.08;
        }
        assert.ok(held>=1);
      } else if (n.time<=(station===1 ? .90 : 2.055)) {
        checkHands(1,-1);
        pull++;
      } else if (n.time>2.6 && wrists.every(p=>p[2]>1)) release=true;
    }
    assert.ok(grips>50 && pull>20 && release);
    if (station===2) assert.deepEqual(swings,[6,6]);
  }
});

test('Rời trạm giữa nhịp · đặt tay xuống ngay vị trí đã chuyền, không trượt lại đuôi', () => {
  const {step}=createTrio(), pose=animator(model);
  const hands=()=>['L','R'].map(side=>joint('NPC','Hand.'+side+'|Nắm.'+side));
  pose(step(0,{passenger:{delta:[2,0]}}),0,true);
  let f=0;
  const run=controls=>{
    const frame=step(1/60,controls);
    pose(frame,++f/60);
    return frame.NPC;
  };
  const rest={dock:'rest'};
  for (let i=0;i<50;i++) run(rest);
  const held=hands().map(([x,y])=>[x,y,onTrim(x,-1)[2]]);
  assert.ok(held[1][0]<3.7);
  for (let i=0;i<90;i++) {
    const n=run({gripSpeed:3.1});
    assert.equal(n.clip,i>=29 ? 'NPC.grip5' : 'NPC.grip2');
    for (const [j,[x,y,z]] of hands().entries()) {
      near([x,y],held[j].slice(0,2));
      if (i>=19) near([x,y,z],held[j]);
    }
  }
  for (let i=0;i<55;i++) run(rest);
  checkHands(1,-1);
});

// Hông Khoa so với tâm hai nắm tay, trục Y dương là mạn phải.
const swung = sign => {
  const [l,r]=['L','R'].map(s=>joint('NPC','Hand.'+s+'|Nắm.'+s)), hip=joint('NPC','Hips');
  return { aft:hip[0]-(l[0]+r[0])/2, out:sign*(hip[1]-(l[1]+r[1])/2), up:hip[2]-(l[2]+r[2])/2 };
};

test('Bay ngang · phải có gió hoặc cua, luôn bám mạn, không còn cột và dây treo', () => {
  const run=director(model.clips), pose=animator(model), seen=new Set();
  let calm=-9, storm=-9;
  run.set('demo',5);
  for (let f=0; run.scene===5; f++,run.tick()) {
    const n=run.state.NPC, wind=Math.hypot(...run.wind);
    pose(run.state,f/60,!f,null,run.stage);
    for (const track of ['mast','boom']) for (const m of model.meshes) if (m.track===track) assert.equal(m.pose[7],0);
    assert.equal(part('NPC','prop|Dây mẫu')[7],0);
    if (n.state!=='grip') continue;
    seen.add(n.clip);
    if (n.time<.6 && n.clip==='NPC.grip1' && f<120) continue;
    checkHands(1,1);
    const s=swung(1);
    assert.ok(s.out>.3,'Người lọt vào trong xuồng @ '+f);
    if (f>205 && f<232) calm=Math.max(calm,s.up);
    if (wind>24) storm=Math.max(storm,s.up);
  }
  assert.deepEqual([...seen],['NPC.grip1','NPC.grip5']);
  assert.ok(storm>calm+.5,'Bão phải nhấc người lên cao hơn lúc lặng gió: '+[storm,calm]);
});

test('Bay ngang · thân văng theo đúng hướng lực, không có lực thì buông thõng', () => {
  const still={vx:0,vy:0,yaw:0,omega:0,u:0,v:0,lateral:0};
  const settle=(sign,{boat=()=>({}),wind=[0,0]}={})=>{
    const run=director(model.clips), pose=animator(model);
    const NPC={...run.state.NPC,state:'grip',clip:'NPC.grip1',anchor:{pose:1,x:0,y:-sign*.55},time:1,blend:0};
    for (let f=0;f<180;f++) pose({...run.state,NPC},f/60,!f,null,{...still,...boat(f/60),wind});
    checkHands(1,sign);
    return swung(sign);
  };
  const [port,starboard]=[-1,1].map(sign=>settle(sign));
  for (const k of ['out','up']) assert.ok(Math.abs(port[k]-starboard[k])<.02,'Hai mạn phải đối xứng');
  assert.ok(starboard.up<-.6 && Math.abs(starboard.aft)<.35);
  // World y points to port, so a wind towards starboard has y < 0.
  const lee=settle(1,{wind:[0,-22]}), weather=settle(1,{wind:[0,22]});
  assert.ok(lee.up>starboard.up+.5 && lee.out>starboard.out+.4,'Gió thổi ra phải hất người ra');
  assert.ok(Math.abs(weather.up-starboard.up)<.1,'Gió thổi vào chỉ ép người sát mạn');
  assert.ok(settle(1,{wind:[-22,0]}).aft>starboard.aft+.5,'Gió ngược phải kéo người về đuôi');
  // Vào cua trái, quán tính ném người sang phải. Cùng tốc độ, chỉ khác chiều cua.
  const turn=w=>({boat:t=>({vx:4*Math.cos(w*t),vy:4*Math.sin(w*t),yaw:w*t,omega:w,u:4})});
  const outer=settle(1,turn(.7)), inner=settle(1,turn(-.7));
  assert.ok(outer.out>inner.out+.25,'Phía ngoài khúc cua phải văng xa hơn: '+[outer.out,inner.out]);
});

test('Tuột tay · rơi từ chỗ đang bám bằng gia tốc trọng trường, không dịch chuyển tức thời', () => {
  for (const [station,sign] of [[1,1],[1,-1],[2,1],[4,1],[3,1]]) {
    const run=director(model.clips), pose=animator(model);
    const NPC={...run.state.NPC,anchor:{pose:station,y:-sign*.3},blend:.3};
    let last, z=[];
    for (let f=0;f<150;f++) {
      const n=f<90 ? {...NPC,state:'grip',clip:'NPC.grip'+station,time:1+f/60}
        : {...NPC,state:'fall',clip:'NPC.fall',anchor:null,time:(f-90)/60};
      pose({...run.state,NPC:n},f/60,!f,null,run.boat);
      const hip=joint('NPC','Hips');
      if (f>=89 && last) {
        assert.ok(Math.hypot(...hip.map((x,i)=>x-last[i]))<.35,'Hông nhảy khi rơi từ '+station+' @ '+f);
        if (station===3 && f>90 && f<105)
          assert.ok(hip[0]<last[0],'Phải rời chân P2 về phía mũi để tránh cần lái @ '+f);
        z.push(hip[2]/2.2);
      }
      last=hip;
    }
    // Free fall until the hips meet the water.
    for (let i=3;i<z.length && z[i]>-.2;i++) {
      const a=(z[i]-2*z[i-1]+z[i-2])*3600;
      assert.ok(Math.abs(a+9.8)<1.5,'Gia tốc rơi '+a.toFixed(1)+' từ '+station);
    }
    assert.ok(Math.abs(last[1])>1.2,'Phải rơi ra ngoài mạn');
  }
});

test('Quán tính · ba người ngả ngược chiều gia tốc rồi ngồi thẳng lại', () => {
  const run=director(model.clips), pose=animator(model);
  const head=role=>joint(role,'Head')[0]-joint(role,'Hips')[0];
  const tilt=[];
  for (let f=0;f<240;f++) {
    const t=f/60, vx=t<1 ? 0 : t<2 ? 2.5*(t-1) : 2.5;
    pose(run.state,t,!f,null,{vx,vy:0,yaw:0,omega:0,u:vx,v:0,lateral:0});
    if ([55,100,239].includes(f)) tilt.push(['P1','NPC','P2'].map(head));
  }
  for (let i=0;i<3;i++) {
    assert.ok(tilt[1][i]>tilt[0][i]+.04,'Tăng tốc phải làm người ngả về đuôi');
    assert.ok(Math.abs(tilt[2][i]-tilt[0][i])<.03,'Chạy đều phải ngồi thẳng lại');
  }
});

test('Tự lái · X bám mạn, G gió giật hất Khoa ra ngoài rồi thả về chỗ cũ', () => {
  const run=director(model.clips), pose=animator(model);
  const tap=key=>{ run.key(key,true); run.key(key,false); };
  const shoes=model.meshes.filter(m=>m.role==='NPC' && m.track.startsWith('Foot.'));
  const height=[];
  for (let f=0;f<420;f++) {
    if (f===0) tap('x');
    if (f===90) tap('g');
    if (f>0) run.tick();
    pose(run.state,f/60,!f,null,run.stage);
    const n=run.state.NPC;
    assert.equal(n.grip,1,'Gió hiển thị làm hao sức bám @ '+f);
    assert.equal(n.anchor.pose,1);
    if (f>40) checkHands(1,1);
    if (f>40 && f%6===0) for (const m of shoes) forEachVertex(m,(x,y,z)=>{
      const u=Math.abs(x)/6.05, w=1.21*(1-(x<0 ? .954 : .5)*u**3.6);
      if (u<1 && z<.5 && z>-.2) assert.ok(Math.abs(y)>.9*w,'Giày xuyên mạn @ '+f);
    });
    if (f===200) { assert.equal(n.clip,'NPC.grip5'); assert.ok(Math.hypot(...run.wind)>15); }
    if ([80,200,415].includes(f)) height.push(swung(1).up);
  }
  assert.equal(run.state.NPC.clip,'NPC.grip1');
  assert.ok(height[1]>height[0]+.5,'Gió phải nhấc người lên: '+height);
  assert.ok(Math.abs(height[2]-height[0])<.25,'Hết gió thì thõng về chỗ cũ: '+height);
});

test('Tự lái · cua gắt hai phía theo vận tốc thật, phím C không cho leo lúc còn nhanh',()=>{
  for (const [dir,sign] of [['arrowleft',-1],['arrowright',1]]) {
    const d=director(model.clips);
    for (const key of ['j','k',dir]) d.key(key,true);
    for (let f=0;f<300;f++) d.tick();
    assert.ok(d.boat.gripSpeed>4 && d.state.NPC.grip<1);
    assert.equal(d.state.NPC.anchor.y,sign*.55);
    assert.equal(d.state.NPC.clip,'NPC.grip5');
    for (const down of [true,false]) {
      d.key('c',down);
      assert.equal(d.state.NPC.state,'grip');
    }
    for (let f=0;f<185;f++) d.tick();
    assert.ok(d.boat.speed>1);
    assert.equal(d.state.NPC.climb,0);
    assert.equal(d.state.NPC.state,'grip');
  }
});

test('Tự lái · gió nổi trước khi văng, rơi giữa nhịp với vẫn qua mạn',()=>{
  for (const key of ['x','g']) for (const delay of [1,5,11,19]) {
    const d=director(model.clips), pose=animator(model);
    d.set('manual');
    const tap=k=>{d.key(k,true);d.key(k,false);};
    pose(d.state,0,true,null,d.stage);
    tap(key);
    if (key==='g') assert.equal(d.state.NPC.state,'sit');
    let slipped=0;
    for(let f=1;f<90;f++){
      d.tick();
      if (!slipped && d.state.NPC.state==='grip') {
        slipped=f;
        if (key==='g') assert.ok(Math.hypot(...d.wind)>10);
      }
      if (slipped && f===slipped+delay) tap('n');
      pose(d.state,f/60,false,null,{...d.stage,pilot:true});
      const [x,y,z]=joint('NPC','Hips');
      if (z<.42) assert.ok(y>onTrim(x,1)[1],key+' hông xuyên xuồng @ '+f);
    }
    assert.equal(d.state.NPC.terminal,'F1');
  }
});

test('Ôm chân trên xuồng · gối vẫn gập về sau khi nâng giày khỏi sàn',()=>{
  const run=director(model.clips), pose=animator(model);
  const shoes=model.meshes.filter(m=>m.role==='NPC' && m.track.startsWith('Foot.'));
  run.set('demo',takes.findIndex(t=>t.name==='Ôm chân'));
  let held=0;
  for (let f=0;f<run.duration;f++) {
    pose(run.state,f/60,!f,null,{...run.stage,pilot:true});
    if (run.state.NPC.clip==='NPC.grip3') {
      held++;
      let gap=Infinity;
      for (const m of shoes) forEachVertex(m,(x,y,z)=>{
        const deck=.098+(x<0 ? .77 : .34)*(x/6.05)**4;
        gap=Math.min(gap,z-deck);
      });
      assert.ok(gap>=0 && gap<Infinity,'Giày lún sàn @ '+f);
      for (const s of ['L','R']) {
        const shin=joint('NPC','Shin.'+s), foot=joint('NPC','Foot.'+s);
        const calf=foot.map((x,i)=>x-shin[i]);
        const back=along(part('NPC','Thigh.'+s),[0,1,0]);
        assert.ok(dot(calf,back)>=-1e-5,'Gối '+s+' gập ngược @ '+f);
        assert.ok(flex(part('NPC','Shin.'+s),part('NPC','Foot.'+s))<=65,'Cổ chân '+s+' @ '+f);
      }
    }
    run.tick();
  }
  assert.ok(held>120);
});

test('Từ chân ra mạn · luôn còn một tay chịu lực và không chui qua ván khi gió tắt',()=>{
  for(const sign of [-1,1]) {
    const crew=createTrio({level:4}), pose=animator(model);
    for(let f=0;f<=270;f++) {
      const gale=f>=91 && f<215;
      const state=crew.step(1/60,{passenger:{delta:f===1 ? [1.6,.1*sign] : undefined},gripSpeed:gale?3.4:.5});
      pose(state,f/60,!f,null,{vx:0,vy:0,v:0,u:0,yaw:0,pilot:true,wind:[0,gale ? -20*sign : 0]});
      if (f<120) continue;
      const shin=joint('P2','Shin.R'), boot=joint('P2','Foot.R');
      let contacts=0;
      for (const [s,t,offset] of [['R',.17,-.125],['L',.44,.055]]) {
        const leg=shin.map((x,i)=>x+(boot[i]-x)*t+[offset,-.17,0][i]);
        const aim=onTrim((s==='R')===(sign>0) ? 1.42 : 2.605,sign);
        const hand=joint('NPC','Hand.'+s+'|Nắm.'+s);
        if (distance(leg,hand)<.001 || distance(aim,hand)<.001) contacts++;
      }
      assert.ok(contacts>=1,'Cả hai tay rời điểm tựa @ '+f);
      if (f>=150) {
        assert.equal(contacts,2);
        assert.ok(joint('NPC','Hips')[1]*sign>1.5);
      }
    }
  }
});

test('Ôm chân · bị gió giật khỏi chân P2 thì chụp mạn xuồng cạnh đó', () => {
  const run=director(model.clips), pose=animator(model);
  for (let f=0;f<120;f++) {
    const clip=f<60 ? 'NPC.grip3' : 'NPC.grip5';
    pose({...run.state,NPC:{...run.state.NPC,state:'grip',clip,anchor:{pose:3,y:-.3},time:(f%60)/60,blend:.3}},
      f/60,!f,null,{...run.boat,wind:f<60 ? [0,0] : [0,-20]});
  }
  for (const side of ['L','R']) {
    const [x,y,z]=joint('NPC','Hand.'+side+'|Nắm.'+side), rim=onTrim(x,1);
    assert.ok(x>1.3 && x<2.75 && Math.abs(y-rim[1])<.14 && Math.abs(z-rim[2])<.001);
  }
});

test('Tự lái Q · chống cắt chèo, đệm đẩy khi đang giơ và thả phải không hủy lực', () => {
  const run = director(model.clips);
  const wait = n => { for (let i=0; i<n; i++) run.tick(); };
  run.key('a',true);
  run.key('q',true);
  assert.equal(run.state.P1.clip,'P1.raise');
  wait(9);
  assert.equal(run.state.P1.clip,'P1.brace');
  run.key('q',false);
  assert.equal(run.state.P1.clip,'P1.lower');
  wait(50);
  assert.equal(run.state.P1.clip,'P1.idle');
  run.key('a',false);
  run.key('q',true);
  run.key('a',true);
  run.key('a',false);
  wait(9);
  assert.equal(run.state.P1.clip,'P1.push');
  run.key('q',false);
  wait(23);
  assert.equal(run.state.P1.clip,'P1.push');
  wait(1);
  assert.equal(run.state.P1.clip,'P1.lower');
});

test('Thử máy · đủ bốn nhật ký, tua đúng mẫu, chỉ tách xuồng khi xác nhận F2', () => {
  const run=director(model.clips), pose=animator(model);
  assert.equal(cases.length,4);
  run.set('trial',0);
  for (const [i,scene] of cases.entries()) {
    const {ticks,hit,result} = trial(scene);
    assert.equal(run.scene,i);
    assert.equal(run.duration,ticks.length);
    for (const [f,row] of ticks.entries()) {
      assert.equal(run.frame,f);
      assert.deepEqual(run.boat,row.boat);
      assert.deepEqual(run.hit,row.hit);
      assert.deepEqual(run.state,{P1:row.P1,P2:row.P2,NPC:row.NPC});
      assert.equal(run.result,row.result);
      assert.equal(run.crash!=null,row.result==='F2');
      pose(run.state,f/60,!f,run.crash,run.stage);
      if (i===1 && run.hit) assert.ok(part('P1','prop|Chèo mẫu')[7], 'Mất chèo khi khách rơi ở '+f);
      if (i===3 && run.result) assert.ok(part('P2','prop|Tay ga mẫu')[7], 'Mất tay ga khi vỡ xuồng');
      const rock=part('stage','rock');
      assert.equal(!!rock[7],!!row.rock);
      if (row.rock) {
        const c=Math.cos(row.boat.yaw), s=Math.sin(row.boat.yaw);
        assert.ok(Math.abs(rock[0]*c-rock[1]*s - (row.boat.x-row.rock.x)*2.2)<1e-4);
      }
      if (row.result!=='F2') assert.deepEqual(part('stage','bow'),part('stage','stern'));
      if (i===3 && f===hit.tick+90) assert.ok(part('stage','bow')[0]<0);
      run.tick();
    }
    assert.equal(run.scene,(i+1)%4);
    run.set('trial',i);
    run.seek(hit?.tick ?? 228);
    assert.deepEqual(run.hit,hit);
    if (scene.brace) {
      assert.ok(hit.blocked && hit.broken && !hit.hull);
      assert.ok(Math.abs(hit.speed-hit.effective-2)<1e-6);
    }
    run.seek(ticks.length-1);
    assert.equal(run.result,result);
    run.reset();
    assert.equal(run.frame,0);
    assert.equal(run.hit,null);
    run.set('trial',(i+1)%4);
  }
});

test('Mái chèo · A, S và D nhúng lưỡi ngoài mạn, không quét ngang đáy', () => {
  const paddle=model.meshes.find(m=>m.role==='P1' && m.track==='prop|Chèo mẫu');
  const data=new Int16Array(model.bytes,paddle.vertices,paddle.count*6), points=[];
  for(let i=0;i<data.length;i+=6) points.push([data[i]/5000,data[i+1]/5000,data[i+2]/5000]);
  for (const code of ['a','s','d']) {
    const run=director(model.clips), pose=animator(model);
    run.key(code,true); run.key(code,false);
    let wet=0;
    for (let f=0;f<48;f++) {
      pose(run.state,f/60,!f);
      let min=Infinity;
      for (const p of points) {
        const [x,y,z]=transform(paddle.pose,p);
        min=Math.min(min,z);
        const u=Math.abs(x)/6.05;
        if(u<1 && z-.77*u**4 < .55)
          assert.ok(Math.abs(y)>1.21*(1-.954*u**3.6),'Lưỡi xuyên mạn '+code+' @ '+f);
      }
      if (min<-.075) wet++;
      run.tick();
    }
    assert.ok(wet>=8);
  }
});

test('Tự lái có đá · tái hiện va thật, chống bằng Q, khởi động lại và né đá xa', () => {
  const run=director(model.clips);
  function launch(distance,brace=false,dodge=false) {
    run.set('manual',distance);
    assert.equal(run.course,distance);
    assert.equal(run.stage.rock.x,distance);
    for (let f=0;f<440;f++) {
      if (f===8) { run.key('j',true); run.key('j',false); }
      if (f===12) run.key('k',true);
      if (brace && f===103) run.key('q',true);
      if (dodge && [12,80].includes(f)) run.key('arrowleft',f===12);
      run.tick();
      if (run.hit || run.passed) return;
    }
    assert.fail('Chưa tới chướng ngại');
  }
  for (const scene of cases.slice(1)) {
    launch(scene.rock,scene.brace);
    const shot=trial(scene);
    assert.deepEqual(run.hit,shot.hit);
    assert.equal(run.result,shot.result);
    assert.equal(run.crash===0,shot.hit.hull);
    assert.equal(run.state.P1.clip==='P1.break',!!scene.brace);
    run.reset();
    assert.equal(run.course,scene.rock);
    assert.equal(run.frame,0);
    assert.equal(run.boat.x,0);
    assert.equal(run.held.size,0);
    assert.equal(run.hit,null);
    assert.equal(run.result,null);
  }
  launch(12.8,false,true);
  assert.ok(run.passed && !run.hit && !run.result);
  run.set('manual');
  assert.equal(run.course,0);
  assert.ok(!run.stage.rock);
});

test('Tự lái · bấm ngắn, giữ, gãy, trạm, hỏng máy và bốn nấc giật', () => {
  const run = director(model.clips);
  const wait = n => { for (let i = 0; i < n; i++) run.tick(); };
  const tap = key => { run.key(key, true); run.key(key, false); };
  tap('s');
  assert.equal(run.state.P1.clip, 'P1.reverse');
  tap('d');
  wait(12);
  assert.equal(run.state.P1.clip, 'P1.push');
  wait(30);
  tap('f');
  wait(16);
  assert.equal(run.state.P1.clip, 'P1.break');
  tap('x');
  assert.equal(run.state.NPC.clip, 'NPC.grip1');
  tap('x');
  wait(31);
  assert.equal(run.state.NPC.clip, 'NPC.grip5');
  tap('c');
  wait(124);
  assert.equal(run.state.P1.clip, 'P1.replace');
  assert.equal(run.state.NPC.clip, 'NPC.climb');
  wait(63);
  assert.equal(run.state.NPC.state, 'sit');
  tap('l');
  wait(92);
  assert.equal(run.state.P2.state, 'dead');
  for (let i = 0; i < 4; i++) { tap('i'); wait(19); }
  assert.equal(run.state.P2.state, 'running');
  run.key('k', true);
  wait(120);
  assert.ok(run.state.P2.throttle > 0.99);
  run.key('k', false);
  assert.equal(run.state.P2.clip, 'P2.ease');
});

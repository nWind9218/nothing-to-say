import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTrio } from '../../src/characters/actions.mjs';
import { createBoat, drive, stroke, heating, DT, cases, trial,
  PADDLE_ARM, PADDLE_FORWARD, PADDLE_REVERSE, PADDLE_SIDE } from '../../src/characters/physics.mjs';

const close = (actual,expected,tolerance=1e-8) =>
  assert.ok(Math.abs(actual-expected) < tolerance, actual+' thay vì '+expected);
const engine = { state:'running', depth:1, throttle:1, angle:0 };
const crew = { P1:{}, P2:engine, NPC:{} };
const idle = { ...crew, P2:{...engine,throttle:0} };
const shots = cases.map(trial);

test('Lực đẩy theo bình phương ga, độ dìm, vận tốc dọc so với nước và trạng thái máy', () => {
  for (const g of [0,.5,1]) for (const depth of [0,.5,1]) {
    const e={ ...engine, throttle:g, depth };
    close(drive(e,0).thrust,2500 * depth * g ** 2);
    close(drive(e,6).thrust,1250 * depth * g ** 2);
    close(drive(e,13).thrust,0);
  }
  for (const state of ['dead','pulling','restart']) {
    const m=drive({...engine,state},0);
    assert.equal(m.thrust,0);
    assert.equal(m.spin,0);
  }
  assert.ok(drive({...engine,depth:0},0).spin>0);
  close(heating(1,0),25);
  close(heating(1,1),9);
  close(heating(0,0),-12);
});

test('Bẻ cần 40° cho trục đẩy 20°, phản lực ở đuôi và mô men quay ngược dấu', () => {
  for (const direction of [-1,1]) {
    const m=drive({...engine,angle:40*direction},0);
    close(Math.atan2(-m.fy,m.fx)*180/Math.PI,20*direction);
    close(m.moment,-2.4*m.fy);
    assert.ok(direction*m.moment>0);
  }
  assert.deepEqual(stroke({clip:'P1.row',angle:0}),{x:PADDLE_FORWARD,y:0,moment:0});
  const side=stroke({clip:'P1.row',angle:45});
  assert.deepEqual(side,{x:.5*PADDLE_FORWARD,y:PADDLE_SIDE,moment:PADDLE_ARM*PADDLE_SIDE});
  assert.ok(drive(engine,0).thrust >= 3 * Math.hypot(side.x,side.y));
  assert.deepEqual(stroke({clip:'P1.reverse',angle:150}),{x:-PADDLE_REVERSE,y:0,moment:0});
  assert.equal(stroke({clip:'P1.push'}).x,0);
  assert.equal(stroke({clip:'P1.push'},[-1,0]).x,-900);
  assert.equal(stroke({clip:'P1.paddle',angle:-45}).y,-.25*PADDLE_SIDE);
});

test('Chân vịt nhấc · chèo thẳng 5 giây đạt 0,8 m/s so với nước, chèo ngược hãm xuồng', () => {
  const boat=createBoat(), trio=createTrio();
  for (let i=0;i<300;i++) boat.step(DT,trio.step(DT,{paddle:{left:true,angle:0}}));
  const speed=boat.state.u;
  assert.ok(speed>=.8);
  for (let i=0;i<60;i++) boat.step(DT,trio.step(DT,{paddle:{left:true,angle:170}}));
  assert.ok(boat.state.u<speed);
});

test('Trôi cùng dòng thì lực cản bằng 0, hết ga ổn định ở nghiệm cân bằng', () => {
  const b=createBoat({current:[2,.7]});
  b.reset({vx:2,vy:.7,yaw:1.2});
  for (let i=0;i<60;i++) b.step(DT,idle);
  close(b.state.x,2);
  close(b.state.y,.7);
  close(b.state.gripSpeed,0);
  const straight=createBoat();
  assert.throws(()=>straight.step(1/30,crew),RangeError);
  for (let i=0;i<2400;i++) straight.step(DT,crew);
  const {speed,thrust}=straight.state;
  close(speed,5.48992241);
  close(thrust,45*speed**2,1e-6);
});

test('Bám sát mũi · chọn mạn cho hai tay không làm đổi quỹ đạo xuồng khi bay và hạ xuống', () => {
  for (const dy of [-0.2, 0.2]) {
    const trio=createTrio(), boat=createBoat(), centered=createBoat();
    boat.reset({vx:3.5});
    centered.reset({vx:3.5});
    trio.step(0,{passenger:{delta:[-1.6,dy]}});
    for (let i=0;i<90;i++) {
      const state=trio.step(DT,{gripSpeed:i<45 ? 3.2 : 2.5});
      const g=state.NPC;
      assert.equal(g.anchor.pose,4);
      assert.equal(g.anchor.y,dy<0 ? .55 : -.55);
      const old={...state,NPC:{...g,anchor:{...g.anchor,y:0}}};
      assert.deepEqual(boat.step(DT,state),centered.step(DT,old));
    }
  }
  // Bám mạn giữa xuồng và ôm chân vẫn làm lệch hướng theo bên bám.
  for (const dy of [-1,1]) {
    for (const delta of [[0,dy*1.6],[1.5,dy*.2]]) {
      const state=createTrio().step(0,{passenger:{delta}});
      close(createBoat().step(DT,state).torque,-dy*150);
    }
  }
});

test('Sốc dùng cửa sổ trượt 15 bước, tính cả vận tốc ghế lệch tâm', () => {
  const b=createBoat({seat:[1,0]});
  const samples=[[0,0]];
  for (let i=1;i<=95;i++) {
    const s=b.step(DT,{...crew,P2:{...engine,angle:40}});
    const vx=s.vx-s.omega*Math.sin(s.yaw), vy=s.vy+s.omega*Math.cos(s.yaw);
    samples.push([vx,vy]);
    const [x,y]=samples[Math.max(0,i-15)];
    close(s.shock,Math.hypot(vx-x,vy-y));
  }
});

test('Giơ chèo 9 bước rồi chống đủ 6 bước, nhả nút là mất hiệu lực', () => {
  for (const [n,release,expected] of [[9,false,false],[14,false,false],[15,false,true],[16,true,false]]) {
    const c=createTrio();
    let state;
    for (let i=1;i<=n;i++) state=c.step(DT,{paddle:{right:!(release && i===n)}});
    const b=createBoat();
    b.reset({vx:2.8});
    const s=b.step(DT,state,{rocks:[{x:3.32,y:0,radius:.55}]});
    assert.equal(s.hit.blocked,expected);
    assert.equal(s.hit.broken,expected);
    close(s.hit.effective,s.hit.speed-(expected?2:0));
    close(s.vx,-.2*s.hit.speed);
  }
});

test('Dìm trong 0,25 giây, lên ga trong 2 giây, chạy khô mất lực, nhả ga 5 giây còn trôi', () => {
  const t=shots[0].ticks;
  close(t[35].P2.depth,0);
  close(t[50].P2.depth,1);
  close(t[119].P2.throttle,.5);
  close(t[179].P2.throttle,1);
  assert.ok(t[239].boat.thrust>1500);
  for(let i=254;i<337;i++) {
    close(t[i].boat.thrust,0);
    close(t[i].P2.throttle,1);
    assert.ok(t[i].boat.speed>0 && t[i].boat.speed<t[i-1].boat.speed);
  }
  close(t[351].P2.depth,1);
  assert.ok(t[351].boat.thrust>1800);
  close(t[674].P2.throttle,0);
  assert.ok(t[674].boat.speed>2.5);
});

test('Mỗi nhịp chèo có đúng 24 bước lực và nhịp giữ 0,625 giây không mất nửa bước', () => {
  const {ticks}=shots[0];
  for(const start of [64,112,160,416,462,567]) {
    const key=start===567?'paddleX':'paddleY';
    const value=start===567?-PADDLE_REVERSE:PADDLE_SIDE;
    for(let k=-1;k<=24;k++) close(ticks[start+k].boat[key],k>=0&&k<24?value:0);
  }
  const trio=createTrio();
  let impulse=0;
  for(let i=0;i<300;i++) {
    const {P1}=trio.step(DT,{paddle:{left:true,angle:45}});
    impulse+=stroke(P1).y*DT;
  }
  close(impulse,8*PADDLE_SIDE*.4);
});

test('Cùng cú va ở bước 142, chỉ nhánh chống kịp giữ khách. F2 ưu tiên khi vỡ', () => {
  const [,unprotected,braced,high]=shots;
  for(const shot of [unprotected,braced]) {
    assert.equal(shot.hit.tick,142);
    close(shot.hit.speed,2.78633548);
    assert.equal(shot.ticks[141].hit,null);
  }
  assert.equal(unprotected.result,'F1');
  close(unprotected.hit.shock,3.34360258);
  assert.ok(unprotected.hit.stall);
  assert.equal(braced.result,null);
  assert.ok(braced.hit.broken && !braced.hit.stall);
  close(braced.hit.shock,.94360258);
  close(unprotected.ticks[142].boat.vx,braced.ticks[142].boat.vx);
  assert.equal(high.hit.tick,252);
  close(high.hit.speed,5.08408355);
  assert.ok(high.hit.hull);
  assert.equal(high.result,'F2');
  assert.equal(high.ticks[252].result,'F2');
});

test('Đối chiếu CSV bàn giao với tất cả 2.010 mẫu nguồn của hai máy quay', () => {
  // Phim đã bàn giao ghi lực cũ, cần lái chỉ tác động qua lực đẩy. Giữ nguyên mẫu nguồn.
  function filmDrive(e,u) {
    const {thrust,spin}=drive(e,u);
    const delta=e.angle*Math.PI/360, fy=-thrust*Math.sin(delta);
    return {thrust,spin,fx:thrust*Math.cos(delta),fy,moment:-2.4*fy};
  }
  function filmStroke(p) {
    let x=0, y=0;
    if (p.strokeWindow) {
      for (const slice of p.strokeWindow) {
        const part=filmStroke(slice);
        x+=part.x*slice.weight;
        y+=part.y*slice.weight;
      }
    } else if (['P1.row','P1.paddle','P1.reverse'].includes(p.clip)) {
      const scale=p.clip==='P1.paddle' ? .25 : 1;
      if (Math.abs(p.angle)>120) x=-200*scale;
      else y=250*scale*Math.max(-1,Math.min(1,p.angle/20));
    }
    return {x,y,moment:2.2*y};
  }
  const lines=readFileSync(new URL('../../art/characters/review/thu-may.csv',import.meta.url),'utf8')
    .trim().split(/\r?\n/).slice(1);
  assert.equal(lines.length,2010);
  let n=0;
  for(const [i,scene] of cases.entries()) {
    for (const {tick,P2:e,NPC,boat:b,result} of trial(scene,{paddleForce:filmStroke, engineForce:filmDrive}).ticks) {
      const vals=lines[n++].split(',');
      const expected=[i+1,tick,(tick+1)*DT,e.throttle,e.depth,e.angle,e.angle/2,b.thrust,b.u,b.v,b.x,b.y,
        b.yaw,b.omega,b.paddleY,b.shock,b.hit?.speed,b.hit?.effective,b.hit?.blocked,NPC.clip,result,b.paddleX];
      assert.equal(vals.length,expected.length);
      for (const [j,v] of expected.entries()) {
        if(typeof v==='number') { assert.notEqual(vals[j],''); close(Number(vals[j]),v); }
        else assert.equal(vals[j],String(v??''));
      }
    }
  }
  assert.equal(n,lines.length);
});

// node --test scripts/characters/test-actions.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrio } from '../../src/characters/actions.mjs';
import { stroke, PADDLE_SIDE } from '../../src/characters/physics.mjs';

const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);

test('Điều hướng · xung, nhắm ngược, giữ 1,6 nhịp/s và đệm 0,15 s', () => {
  const { step, reset } = createTrio();
  const row = (t, angle = 120) => step(t, { paddle: { left: true, angle } }).P1;
  assert.equal(row(0).clip, 'P1.row');
  assert.equal(step(0.4).P1.state, 'idle');
  step(0.075);
  row(0, -121);
  assert.equal(step(0.15, { paddle: { angle: -121 } }).P1.clip, 'P1.reverse');
  reset();
  row(0.4);
  step(0.05);
  row(0);
  assert.equal(step(0.175).P1.state, 'idle');
  reset();
  for (let n = 0; n < 16; n++) {
    assert.equal(row(0).state, 'row');
    assert.equal(row(0.4).state, 'idle');
    close(row(0.225).time, 0);
  }
});

test('Điều hướng · chống cắt nhịp, nhả phải không lặp, đẩy hoàn tất rồi hồi', () => {
  const { step, reset } = createTrio();
  const both = { paddle: { left: true, right: true, support: true } };
  step(0.1, { paddle: { left: true } });
  assert.equal(step(0, both).P1.clip, 'P1.raise');
  assert.equal(step(0.15, both).P1.clip, 'P1.brace');
  assert.equal(step(1, { paddle: { left: true } }).P1.clip, 'P1.idle');
  reset();
  assert.equal(step(0.15, both).P1.clip, 'P1.push');
  assert.equal(step(0.3).P1.state, 'push');
  const end = step(0.1).P1;
  assert.equal(end.clip, 'P1.lower');
  close(end.pushCooldown, 0.8);
  step(0.65, { paddle: { right: true } });
  step(0, both);
  assert.equal(step(0.15, { paddle: { right: true } }).P1.clip, 'P1.miss');
  assert.equal(step(1.5, both).P1.clip, 'P1.brace');
});

test('Điều hướng · gãy khi đẩy, quạt tay, đủ 2 s liên tục mới nhận chèo', () => {
  const { step } = createTrio();
  step(0.15, { paddle: { left: true, right: true, support: true } });
  assert.equal(step(0, { paddle: { blockedHit: 2.49 } }).P1.state, 'push');
  assert.equal(step(0, { paddle: { blockedHit: 2.5 } }).P1.clip, 'P1.break');
  assert.equal(step(0.5, { paddle: { right: true } }).P1.clip, 'P1.broken');
  assert.equal(step(0, { paddle: { left: true } }).P1.clip, 'P1.paddle');
  step(1, { dock: 'rest' });
  step(0.1, { dock: 'rest', speed: 1.1 });
  assert.equal(step(1, { dock: 'rest' }).P1.state, 'broken');
  assert.equal(step(1, { dock: 'rest', speed: 1 }).P1.clip, 'P1.replace');
  assert.equal(step(1.5).P1.clip, 'P1.idle');
});

function repairAtDock() {
  const {step}=createTrio();
  step(.15,{paddle:{right:true}});
  assert.equal(step(0,{paddle:{blockedHit:2.5}}).P1.state,'broken');
  return (dt,paddle={})=>step(dt,{dock:'rest',speed:1,paddle}).P1;
}

test('F-03 · sau 2 s nhận chèo, đứng yên thấy trọn 1,5 s phản hồi', () => {
  const at=repairAtDock();
  assert.equal(at(2-1/120).state,'broken');
  const receipt=at(1/120);
  assert.equal(receipt.state,'idle');
  assert.equal(receipt.clip,'P1.replace');
  close(receipt.time,0);
  assert.equal(at(1.5-1/120).clip,'P1.replace');
  assert.equal(at(1/120).clip,'P1.idle');
  assert.equal(at(2).clip,'P1.idle');
});

test('F-03 · có lực ngay khi nhận chèo, chống khẩn cấp cắt phản hồi và không phát lại', () => {
  for (const delay of [0,.25,1.49]) {
    const row=repairAtDock();
    assert.equal(row(2+delay).clip,'P1.replace');
    const start=row(0,{left:true,angle:45});
    assert.equal(start.clip,'P1.row');
    close(stroke(start).y,PADDLE_SIDE);
    close(stroke(row(1/60)).y,PADDLE_SIDE);
    assert.equal(row(.4).clip,'P1.idle');
    assert.equal(row(1).clip,'P1.idle');

    const brace=repairAtDock();
    assert.equal(brace(2+delay).clip,'P1.replace');
    assert.equal(brace(0,{right:true}).clip,'P1.raise');
    assert.equal(brace(.15,{right:true}).clip,'P1.brace');
    assert.equal(brace(0).clip,'P1.lower');
    assert.equal(brace(.15).clip,'P1.idle');
  }
});

test('F-03 · nhận chèo không xóa hồi 0,625 s của nhịp quạt, vẫn đệm đúng 0,15 s', () => {
  for (const lead of [.151,.15]) {
    const at=repairAtDock();
    at(1.8);
    const wave=at(0,{left:true,angle:45});
    assert.equal(wave.clip,'P1.paddle');
    close(stroke(wave).y,.25 * PADDLE_SIDE);
    const receipt=at(.2);
    assert.equal(receipt.clip,'P1.replace');
    close(receipt.rowCooldown,.425);
    at(.425-lead);
    const tap=at(0,{left:true,angle:45});
    assert.equal(tap.clip,'P1.replace');
    close(stroke(tap).y,0);
    const ready=at(lead,{angle:45});
    assert.equal(ready.clip,lead>.15 ? 'P1.replace' : 'P1.row');
    close(stroke(at(1/60)).y,lead>.15 ? 0 : PADDLE_SIDE);
  }
});

test('Điều tốc · độ dìm, tốc độ xoay cần, ga và hai ngưỡng nóng', () => {
  const { step } = createTrio();
  const drive = (t, engine) => step(t, { engine }).P2;
  assert.equal(drive(0, { toggle: true }).clip, 'P2.dip');
  close(drive(0.25, { angle: 90 }).angle, 22.5);
  const left = drive(0.25, { angle: 90 });
  assert.equal(left.clip, 'P2.steerL');
  close(left.angle, 40);
  close(left.depth, 1);
  assert.equal(drive(1, { angle: -90 }).clip, 'P2.steerR');
  assert.equal(drive(0.5).clip, 'P2.drive');
  assert.equal(drive(0.1, { toggle: true }).clip, 'P2.lift');
  close(drive(0.15).depth, 0);
  assert.equal(drive(1, { right: true }).clip, 'P2.throttle');
  close(drive(1, { right: true }).throttle, 1);
  assert.equal(drive(1).clip, 'P2.ease');
  close(drive(4).throttle, 0);
  assert.equal(drive(0, { heat: 75 }).clip, 'P2.hot');
  assert.equal(drive(0, { heat: 65 }).state, 'hot');
  assert.equal(drive(0, { heat: 64.9 }).state, 'running');
});

test('Điều tốc · SPUTTER chồng nguyên nhân, cứu C1, máy yếu và trần ga riêng', () => {
  const { step, reset } = createTrio({ level: 4 });
  const run = (t, ...sputter) => step(t, { engine: { right: true, sputter } }).P2;
  assert.equal(run(0.7, 'C2').clip, 'P2.sputter');
  assert.deepEqual(run(0.2, 'C3').causes, ['C2', 'C3']);
  assert.equal(step(0.1).P2.clip, 'P2.stall');
  assert.equal(step(0.5).P2.clip, 'P2.dead');
  reset();
  run(0.1, 'C1');
  const saved = step(0).P2;
  assert.equal(saved.heat, 85);
  assert.equal(saved.weak, true);
  assert.equal(saved.capped, false);
  run(0.1, 'C1');
  assert.equal(step(0.9).P2.state, 'dead');
  for (let i = 0; i < 4; i++) step(0.3, { engine: { right: true, pull: true } });
  assert.equal(step(0).P2.weak, false);
  assert.equal(step(0).P2.capped, true);
  close(run(2).throttle, 0.5);
  close(step(1, { engine: { right: true, inVortex: true } }).P2.throttle, 1);
  close(run(1).throttle, 0.8);
  close(run(19).throttle, 1);
  assert.equal(createTrio({ level: 2 }).step(1, { engine: { sputter: ['C3'] } }).P2.state, 'running');
});

test('Điều tốc · giữ nấc qua nhả nút, giật hụt, cú thứ tư có đủ hiệu ứng', () => {
  const { step, snapshot } = createTrio({ level: 3 });
  const pull = (t, accepted) => step(t, { engine: { right: true, pull: accepted } }).P2;
  assert.equal(snapshot().P2.state, 'dead');
  assert.equal(pull(0).clip, 'P2.ready');
  assert.equal(pull(0, false).clip, 'P2.weakPull');
  assert.equal(pull(0.1, true).pulls, 1);
  assert.equal(pull(0, true).pulls, 1);
  assert.equal(step(0.2).P2.state, 'dead');
  assert.equal(pull(0.3, true).pulls, 2);
  assert.equal(pull(0.3, true).pulls, 3);
  const last = pull(0.25, true);
  assert.equal(last.clip, 'P2.restart');
  assert.equal(last.state, 'restart');
  assert.equal(last.overlays[0].clip, 'P2.pull');
  close(last.overlays[0].time, 0.25);
  assert.equal(step(0.05).P2.state, 'running');
  assert.equal(snapshot().P2.clip, 'P2.idle');
  assert.equal(snapshot().P2.capped, false);
});

test('Anh Khoa · chọn neo theo hướng, P3 co chân, P5 trả đúng dáng sau giảm tốc', () => {
  const { step, reset } = createTrio();
  for (const [dx, dy, pose, side] of [[0, -1.2, 1, 0.55], [0, 1.2, 1, -0.55],
    [2, 0, 2, 0], [1.5, 0, 3, -0.3], [-2, 0, 4, -0.55]]) {
    reset();
    const frame = step(0, { passenger: { delta: [dx, dy] } });
    const { anchor, clip } = frame.NPC;
    assert.equal(anchor.pose, pose);
    assert.equal(anchor.y, side);
    if (pose === 3) assert.equal(frame.P2.clip, 'P2.tuck');
    assert.equal(step(0.49, { gripSpeed: 3.1 }).NPC.clip, clip);
    step(0.1, { gripSpeed: 3 });
    const flag = step(0.5, { gripSpeed: 3.2 }).NPC;
    assert.equal(flag.clip, 'NPC.grip5');
    assert.equal(flag.blend, 0.3);
    assert.deepEqual(flag.anchor, anchor);
    assert.equal(step(0.5, { gripSpeed: 2.5 }).NPC.clip, clip);
  }
});

test('Anh Khoa · bám gần mũi chọn đúng mạn và giữ nguyên bên khi bay rồi hạ xuống', () => {
  for (const [dy, y] of [[-0.2, 0.55], [0.2, -0.55], [0, -0.55]]) {
    const { step } = createTrio();
    const anchor = { pose: 4, x: 2.5, y };
    const grip = step(0, { passenger: { delta: [-1.6, dy] } }).NPC;
    assert.equal(grip.clip, 'NPC.grip4');
    assert.deepEqual(grip.anchor, anchor);
    const flying = step(0.5, { gripSpeed: 3.2, passenger: { delta: [0, -dy] } }).NPC;
    assert.equal(flying.clip, 'NPC.grip5');
    assert.deepEqual(flying.anchor, anchor);
    const back = step(0.5, { gripSpeed: 2.5 }).NPC;
    assert.equal(back.clip, 'NPC.grip4');
    assert.deepEqual(back.anchor, anchor);
  }
});

test('Anh Khoa · Chao chỉ hết khi đủ 1 s êm, sốc 3 m/s khóa F1 đến reset', () => {
  const { step, reset } = createTrio();
  const shock = { passenger: { delta: [0.6, 0] } };
  assert.equal(step(0, shock).NPC.clip, 'NPC.sway');
  step(0.75);
  step(0, shock);
  assert.equal(step(0.9).NPC.state, 'sway');
  assert.equal(step(0.1).NPC.state, 'sit');
  assert.equal(step(0, { passenger: { peak: 3 } }).NPC.terminal, 'F1');
  assert.equal(step(4, { dock: 'rest' }).NPC.clip, 'NPC.fall');
  assert.equal(reset().NPC.clip, 'NPC.sit');
});

test('Anh Khoa · đỉnh gây Bám không trừ, khóa 0,25 s và ví dụ sức bám tab 4.3', () => {
  const { step } = createTrio();
  const hit = (peak, dt) => step(dt, { gripSpeed: 1.5, passenger: { peak } }).NPC;
  close(hit(1.6, 0.1).grip, 1);
  close(hit(1.7, 0.15).grip, 1);
  close(hit(2.2, 0).grip, 0.2);
  close(step(4, { gripSpeed: 2.5 }).NPC.grip, 0.08);
  close(step(3, { gripSpeed: 0.8 }).NPC.grip, 0.38);
  close(hit(1, 0.25).grip, 0.18);
  assert.equal(hit(1.5, 0).terminal, 'F1');
});

test('Anh Khoa · leo tạm dừng, rời trạm và bị xóc vẫn giữ tiến độ đến đủ 3 s', () => {
  const { step } = createTrio();
  const rest = { dock: 'rest', speed: 1 };
  step(0, { passenger: { delta: [1.5, 0] } });
  close(step(1, rest).NPC.time, 1);
  close(step(1, { dock: 'rest', speed: 1.1 }).NPC.time, 1);
  assert.equal(step(0.1).NPC.state, 'grip');
  close(step(1, rest).NPC.climb, 2);
  assert.equal(step(0, { ...rest, passenger: { delta: [0, 1.2] } }).NPC.clip, 'NPC.grip3');
  assert.equal(step(1, { dock: 'finish' }).NPC.state, 'sit');
});

test('Anh Khoa · 5 mức giận, quá giờ riêng, dính bùn và F8', () => {
  const { step } = createTrio();
  for (const [i, anger] of [10, 25, 50, 70, 90].entries()) {
    assert.equal(step(0, { passenger: { anger } }).NPC.clip, 'NPC.mood' + (i + 1));
  }
  assert.equal(step(0, { passenger: { anger: 90, overdueOnly: true } }).NPC.clip, 'NPC.mood4');
  assert.equal(step(0, { passenger: { dirty: true } }).NPC.clip, 'NPC.splash');
  assert.equal(step(1).NPC.stain, true);
  assert.equal(step(0, { passenger: { anger: 100 } }).NPC.clip, 'NPC.quit');
  assert.equal(step(0, { passenger: { anger: 10 } }).NPC.terminal, 'F8');
});

test('Trùng sự kiện · không nuốt gãy chèo, không đảo hướng cần trước, co chân khi máy ho', () => {
  const { step } = createTrio({ level: 4 });
  step(0.5, { paddle: { right: true }, engine: { angle: 40 } });
  const conflict = step(0, {
    paddle: { left: true, right: true, blockedHit: 2.5 }, engine: { angle: -40 },
  });
  assert.equal(conflict.P1.clip, 'P1.break');
  close(conflict.P1.rowCooldown, 0);
  assert.equal(conflict.P2.clip, 'P2.steerL');
  const neutral = step(0.45, { engine: { angle: -40 } }).P2;
  close(neutral.angle, -.5);
  assert.equal(neutral.clip, 'P2.idle');
  assert.equal(step(1/15, { engine: { angle: -40 } }).P2.clip, 'P2.steerR');
  const combo = step(0.75, { engine: { sputter: ['C3'] }, passenger: { delta: [1.6, 0] } });
  assert.equal(combo.P2.clip, 'P2.sputter');
  assert.equal(combo.P2.overlays[0].clip, 'P2.tuck');
  close(combo.P2.overlays[0].time, 0.75);
  assert.equal(step(0.25).P2.overlays.length, 0);
});

test('F-01 · dáng lái vào ở 6°, ra ở 3° theo góc thật, không đón trước đầu vào', () => {
  for (const side of [1,-1]) {
    const trio = createTrio();
    const steer = side>0 ? 'P2.steerL' : 'P2.steerR';
    const other = side>0 ? 'P2.steerR' : 'P2.steerL';
    const at = (angle,t=.1) => trio.step(t,{engine:{angle:side*angle}}).P2;
    assert.equal(at(40,0).clip,'P2.idle');
    assert.equal(at(5.999).clip,'P2.idle');
    assert.equal(at(6).clip,steer);
    for (const angle of [6.1,5.9,6.2,5.8,3.001]) assert.equal(at(angle).clip,steer);
    assert.equal(at(3).clip,'P2.idle');
    for (const angle of [2.9,3.1,2.8,3.2,5.999]) assert.equal(at(angle).clip,'P2.idle');
    assert.equal(at(9).clip,steer);
    assert.equal(at(-40,0).clip,steer);
    assert.equal(at(-40,1/15).clip,'P2.idle');
    close(trio.snapshot().P2.angle,side*3);
    assert.equal(at(-40,.1).clip,other);
    close(trio.snapshot().P2.angle,-side*6);
    trio.reset();
    assert.equal(at(-4.5).clip,'P2.idle');
  }
});

test('F-01 · rung quanh 0° và từng ngưỡng ở 30/60/120 Hz không làm đổi dáng', () => {
  for (const rate of [30,60,120]) {
    const { step } = createTrio();
    const at = (angle,dt=1/rate) => step(dt,{engine:{angle}}).P2;
    for (let i=0;i<10*rate;i++) {
      const requested = .3*Math.sin(2*Math.PI*6*i/rate);
      const frame = at(requested);
      close(frame.angle,requested);
      assert.equal(frame.clip,'P2.idle');
    }
    for (const side of [-1,1]) {
      const steer=side>0 ? 'P2.steerL' : 'P2.steerR';
      at(6.1*side,.15);
      for (let i=0;i<rate;i++) assert.equal(at(side*(i%2 ? 6.2 : 5.8)).clip,steer);
      at(2.9*side,.15);
      for (let i=0;i<rate;i++) assert.equal(at(side*(i%2 ? 3.2 : 2.8)).clip,'P2.idle');
    }
  }
});

test('F-01 · đổi trái sang phải và đổi ga giữ cùng pha tay ở 30/60/120 Hz', () => {
  let baseline;
  for (const rate of [30,60,120]) {
    const { step } = createTrio();
    const log=[];
    for (let i=0;i<2*rate;i++) {
      const t=i/rate, right=t<1;
      const angle=t<.2 ? 0 : t<.6 ? 30 : t<1.6 ? -30 : 0;
      const frame=step(1/rate,{engine:{right,angle}}).P2;
      const steer=['P2.steerL','P2.steerR'].includes(frame.clip);
      assert.equal(frame.overlays.length,Number(steer));
      const hand=steer ? frame.overlays[0] : frame;
      if (steer) assert.equal(hand.mask,'arms');
      assert.equal(hand.clip,right ? 'P2.throttle' : 'P2.ease');
      close(hand.time,(i+1)/rate - (right ? 0 : 1));
      if ((i+1)%(rate/30)===0) log.push([frame.clip,hand.clip,
        ...[frame.angle,frame.throttle,frame.time,hand.time].map(x=>Math.round(x*1e6))]);
    }
    assert.ok(log.some(([clip])=>clip==='P2.steerL'));
    assert.ok(log.some(([clip])=>clip==='P2.steerR'));
    if (baseline) assert.deepEqual(log,baseline);
    baseline=log;
  }
});

test('F-01 · tay đổi ga chỉ ghép lúc cần, nhường co chân, hoảng, lọc xọc và giật máy', () => {
  const { step,reset }=createTrio({level:4});
  const steer=(dt,extra={},passenger)=>step(dt,{engine:{angle:40,right:true,...extra},passenger}).P2;
  assert.equal(steer(.25).overlays[0].clip,'P2.throttle');
  const hold=steer(1.75);
  assert.equal(hold.clip,'P2.steerL');
  close(hold.throttle,1);
  assert.deepEqual(hold.overlays,[]);
  const ease=steer(0,{right:false});
  close(ease.time,hold.time);
  assert.deepEqual(ease.overlays,[{clip:'P2.ease',time:0,mask:'arms'}]);
  assert.deepEqual(steer(5,{right:false}).overlays,[]);
  reset();
  steer(.15);
  const tuck=steer(0,{}, {delta:[1.6,0]});
  assert.equal(tuck.clip,'P2.tuck');
  assert.deepEqual(tuck.overlays,[]);
  const panic=steer(.1,{panic:true});
  assert.equal(panic.clip,'P2.panic');
  assert.deepEqual(panic.overlays.map(x=>x.mask),['legs']);
  const rattle=steer(.1,{sputter:['C3']});
  assert.equal(rattle.clip,'P2.sputter');
  assert.deepEqual(rattle.overlays.map(x=>x.mask),['legs']);
  assert.equal(steer(.9).state,'dead');
  for(let n=0;n<3;n++) steer(.3,{pull:true});
  const restart=steer(0,{pull:true},{peak:0});
  assert.equal(restart.clip,'P2.restart');
  assert.deepEqual(restart.overlays,[{clip:'P2.pull',mask:'arms',time:0}]);
  assert.deepEqual(steer(.3).overlays,[]);
  assert.equal(steer(.05).clip,'P2.throttle');
});

test('F-02 · lọc xọc hủy phản ứng hoảng còn hạn, cả khi cứu ngay trong cùng bước', () => {
  for (const [code,immediate] of [['C2',false],['C1',true]]) {
    const {step}=createTrio({level:4});
    assert.equal(step(.05,{engine:{panic:true}}).P2.clip,'P2.panic');
    const first=step(immediate ? 0 : .1,{engine:{right:!immediate,sputter:[code]}}).P2;
    assert.equal(first.clip,immediate ? 'P2.hot' : 'P2.sputter');
    const saved=step(0).P2;
    assert.equal(saved.clip,immediate ? 'P2.hot' : 'P2.ease');
    assert.deepEqual(saved.causes,[]);
    for (let i=0;i<36;i++) assert.notEqual(step(1/60).P2.clip,'P2.panic');
    assert.equal(step(0,{engine:{panic:true}}).P2.clip,'P2.panic');
  }
});

test('Phản ứng phụ, lò xo giảm rung và giới hạn bước thời gian', () => {
  const { step } = createTrio();
  assert.equal(step(0, { paddle: { startle: true } }).P1.clip, 'P1.startle');
  assert.equal(step(0, { paddle: { impact: true } }).P1.clip, 'P1.impact');
  assert.equal(step(0.6, { paddle: { stranded: true } }).P1.clip, 'P1.stranded');
  assert.equal(step(0, { engine: { panic: true } }).P2.clip, 'P2.panic');
  const sample = { passenger: { acceleration: 2 } };
  const full = step(0.1, sample).NPC.bend;
  assert.ok(full < 0);
  close(createTrio({ reducedMotion: true }).step(0.1, sample).NPC.bend, 0.4 * full);
  assert.throws(() => step(-1), RangeError);
  assert.throws(() => step(Infinity), RangeError);
});

test('Co chân liên tục · đổi từ lớp chân sang toàn thân không tua từ đầu', () => {
  const { step } = createTrio({ level: 4 });
  const dip = step(0.24999, { engine: { toggle: true }, passenger: { delta: [1.6, 0] } });
  assert.equal(dip.P2.clip, 'P2.dip');
  close(dip.P2.overlays[0].time, 0.24999);
  const tuck = step(0.00001).P2;
  assert.equal(tuck.clip, 'P2.tuck');
  close(tuck.time, 0.25);
  assert.deepEqual(tuck.overlays, []);
  assert.equal(step(0.75).P2.clip, 'P2.drive');
});

test('Nhấc cứu C2, phải thả mới cứu C1+C2, không đặt lại mốc nếu đã có C3', () => {
  const { step, reset } = createTrio({ level: 4 });
  const hold = (t, extra) => step(t, { engine: { right: true, ...extra } }).P2;
  hold(0.25, { toggle: true });
  hold(0.5, { sputter: ['C2'] });
  assert.equal(hold(0, { toggle: true }).clip, 'P2.lift');
  assert.equal(hold(0.25).state, 'running');
  hold(0.25, { toggle: true });
  hold(0.2, { sputter: ['C1', 'C2'] });
  assert.equal(hold(0.1, { toggle: true }).clip, 'P2.sputter');
  assert.equal(step(0).P2.state, 'hot');
  reset();
  hold(0.25, { toggle: true });
  hold(0.75, { sputter: ['C3'] });
  close(hold(0, { toggle: true }).time, 0.75);
  assert.equal(hold(0.25).state, 'dead');
});

test('Mất điều kiện trạm · sốc trong khi leo giữ đúng điểm bám và tiến độ', () => {
  const { step } = createTrio();
  step(0.1, { passenger: { delta: [0, -1.5] } });
  step(1.25, { dock: 'rest' });
  const slip = step(1 / 30, { dock: 'rest', passenger: { peak: 1.2 } }).NPC;
  assert.equal(slip.clip, 'NPC.grip1');
  close(slip.climb, 1.25);
  assert.equal(step(0.1, { dock: 'rest', passenger: { peak: 3 } }).NPC.terminal, 'F1');
});

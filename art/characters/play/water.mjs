// Paint the river in the same boat coordinates as the WebGL orthographic
// camera. X points aft and one metre spans 2.2 units of the artwork.
const turn = Math.PI*2;
const wrap = (x,n) => ((x%n)+n)%n;
const seed = i => wrap(Math.sin(982.21*i)*7459.413,1);
const green = ['#54bd91','#278973','#359e82','#98d57f','#69c989'];
const wave = ['#d5fcdf94','#c3f7e697','#209c9e33','#40a99a36'];

export function motorFoam(motor,crash) {
  return crash > 0 || motor.depth < 1e-6 || ['dead','pulling','restart'].includes(motor.state) ? 0 :
    motor.depth * motor.throttle;
}

export function paintRiver(canvas) {
  const ctx = canvas.getContext('2d',{alpha:false});
  let time = 0, travel = 0;
  function oval(x,y,a,b,r,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x,y,a,b,r,0,turn);
    ctx.fill();
  }
  function bank(side, breadth, offset) {
    ctx.save();
    ctx.scale(1,side);
    ctx.translate(0,breadth);
    ctx.fillStyle = '#64c6ab';
    ctx.fillRect(-30,0,60,30);
    for (let i=0;i<19;i++) {
      const x = wrap(offset+i*1.57,29.83)-14.915;
      const y = .64-.68*seed(i+side*4);
      oval(x,y,1.37,1.21,.17,'#4cb29860');
      oval(x,y+.09,1.13,1.07,.17,'#c2efd0');
      oval(x,y+.18,1.07,1.04,.17,'#ead79c');
      oval(x,y+.4,1.03,1.01,.17,'#81c18b');
    }
    for (let i=0;i<40;i++) {
      const x = wrap(offset+i*.78,31.2)-15.6;
      const y = seed(i+side*.654)*2+.16;
      const r = .42+.45*seed(i+.65*side);
      oval(x+.2,y-.16,r+.12,r*.93,0,'#165b5659');
      oval(x,y,r,r,0,green[(i+2)%5]);
      oval(x-.18,y+.15,r*.76,r*.72,0,green[i%5]);
      if (i%4 === 2) {
        for (let j=0;j<8;j++) {
          const a = j*turn/8+i;
          oval(x+r*.68*Math.cos(a),y+r*.68*Math.sin(a),r*.84,.136,a,
            j%2 ? '#b6df78' : '#87ce71');
        }
        oval(x,y,.13,.13,0,'#f0d670');
      }
      if (i%7 === 1) {
        oval(x+.07,-1.48,.34,.31,0,'#378876');
        oval(x,-1.43,.34,.31,0,'#86cd84');
        oval(x-.22,-1.14,.24,.21,0,'#59bb7b');
        for (let j=0;j<6;j++) oval(x+Math.cos(j)*.09,-1.46+Math.sin(j)*.09,.082,.051,j,'#ffe0de');
        oval(x,-1.46,.063,.063,0,'#ffc345');
      }
    }
    ctx.restore();
  }

  return (w,h,camera,yaw,pitch,clock,state,boat,crash) => {
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    const dt = Math.max(0,Math.min(.14,clock-time));
    time=clock;
    const u=boat.u ?? 0, v=boat.v ?? 0;
    if (boat.x != null) travel = boat.x*2.2;
    else if (!(crash>0)) travel += dt*u*2.2;
    const zoom = w/camera.width, tilt=Math.max(.21,Math.sin(pitch));
    const middle = h*.5 + zoom*((1.82+.075)*Math.cos(pitch)-camera.rise);
    const c=Math.cos(yaw), s=Math.sin(yaw);
    ctx.setTransform(1,0,0,1,0,0);
    const water = ctx.createLinearGradient(0,0,w,h);
    water.addColorStop(0,'#55c9bb');
    water.addColorStop(.45,'#86ddca');
    water.addColorStop(1,'#4cbec6');
    ctx.fillStyle=water;
    ctx.fillRect(0,0,w,h);
    ctx.setTransform(zoom*c,-zoom*tilt*s,-zoom*s,-zoom*tilt*c,w/2+zoom*(camera.pan ?? 0),middle);
    const breadth = Math.max(5.28,Math.min(10.2,camera.width*.428));
    const flow = travel + clock*.17;
    // The chase camera stays aligned with the hull. Shift the scenery
    // opposite the turn, softening large excursions in the training loop.
    ctx.save();
    ctx.rotate(-.24*Math.tanh((boat.yaw ?? 0)/.24));
    ctx.translate(0,1.1*Math.tanh((boat.y ?? 0)*2));
    for (let i=0;i<164;i++) {
      const x = wrap(seed(i)*28+flow,28)-14;
      const y = (seed(i+.5)*2-1)*breadth+.06*Math.sin(clock*1.8+i);
      const size = .12+.54*seed(i+.2);
      oval(x,y,size,.023+size*.041,.032*Math.sin(clock+i),wave[i%4]);
      if (!(i%6)) oval(x-.38,y-.11,size*.57,.028,.035,wave[i%4]);
    }
    for (const side of [-1,1]) bank(side,breadth,flow);
    ctx.restore();

    // Hull shadow, bow waves and stern wake are separate. Coasting with the
    // drive out of the water retains the hull wake but stops propeller foam.
    if (!(crash>0)) {
      oval(.29,-.09,6.3,1.19,0,'#12646f44');
      const speed = Math.min(1,Math.abs(u)/3.25);
      if (speed>.018) {
        for (const sign of [-1,1]) for (let i=0;i<60;i++) {
          const q = wrap(seed(i)+travel/13,1);
          const x = q*13-5.65;
          const y = sign*(.42+.91*Math.min(1,q*4)+q*q*(.12+1.25*speed)+seed(i+sign)*.31);
          ctx.globalAlpha = speed*(1.0-q)*.92;
          oval(x,y,.053+seed(3.8+i)*.31,.026+.083*(1-q),sign*.19,'#f7fff1');
        }
      }
      const drive=state.P2;
      const power=motorFoam(drive,crash);
      const steer = -.5 * drive.angle * Math.PI/180;
      for (let i=0;i<90*power;i++) {
        const t=wrap(clock*(.8+power)+seed(i+.3),1);
        const spread=(seed(i+.735)-.5)*(.58+2*t);
        const wake=t*(.7+2.5*power);
        ctx.globalAlpha=(1-t)*.92;
        oval(6.39+Math.cos(steer)*wake,spread+Math.sin(steer)*wake+v*t*.19,
          .088+seed(i)*.16,.046+.12*t,steer,i%3?'#f1ffef':'#38a5ac');
      }
      ctx.globalAlpha=1;
    }
  };
}

// A fixed input log, no authored speeds or guest events. Replay at 60 Hz.
import { cases, trial, DT } from '../../../src/characters/physics.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const folder=process.argv[2];
  mkdirSync(folder,{recursive:true});
  const shots=cases.map(trial);
  const log=['case,tick,t,g,d,lambda,delta,T,u,v,x,y,yaw,r,strokeY,S,hit,effective,braced,passenger,result,strokeX'];
  for (let [i,scene] of shots.entries()) {
    console.log(i,scene.name,scene.hit,scene.result);
    for (const {tick,P2:e,NPC,boat:b,result} of scene.ticks) {
      const values=[i+1,tick,(tick+1)*DT,e.throttle,e.depth,e.angle,e.angle/2,b.thrust,b.u,b.v,b.x,b.y,
        b.yaw,b.omega,b.paddleY,b.shock,b.hit?.speed,b.hit?.effective,b.hit?.blocked,NPC.clip,result,b.paddleX];
      log.push(values.map(v=>typeof v==='number'? +v.toFixed(8):v).join(','));
      if (i===0 && tick%60===59) console.log(tick,...[b.u,b.y,b.yaw,b.shock,e.throttle,b.heat].map(v=>+v.toFixed(3)),NPC.clip);
    }
    delete scene.ticks;
  }
  writeFileSync(folder+'/takes.json',JSON.stringify({shots}));
  writeFileSync(new URL('../review/thu-may.csv',import.meta.url),log.join('\n')+'\n');
}

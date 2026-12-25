// Lấy đúng seed, trục nước, hai bờ, nhánh và bến của web/journey.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRiver, bypass } from '../../src/game/river.mjs';
import { arrange, riverSamples } from '../../web/riverplan.mjs';
import BABYLON from 'babylonjs';
globalThis.window = globalThis;
globalThis.location = { search: '' };
globalThis.BABYLON = BABYLON;
await import('../../src/environment/core/kit.js');
await import('../../src/environment/maps/rach-dua-ben-tre/map.js');
const def = NTS.maps['rach-dua-ben-tre'];
const seed = Number(process.argv[2] ?? 20261223);
const { levels } = MAP_DATA.buildCampaign(seed);
const scenes = levels.map(l => {
  const river = createRiver(l), samples = riverSamples(l, river, bypass);
  const { ben, cau, chua, landmarks } = arrange(l, river, samples, def.legs, NTS.util.rng);
  const anchor = (s, side = 0, out = 0) => {
    const p = river.place(s, -side * (river.half(s) + out));
    return [p.x, p.y, p.a + (1 + side) * Math.PI / 2, river.half(s)];
  };
  const path = Array.from({length:l.length + 1}, (_, s) => anchor(s));
  const sites = landmarks.map(([name,s,side]) => [name, s, ...anchor(s,side,6.5)]);
  const huts = ben.map(([kind,s,side]) => [kind,s,...anchor(s,side,6.5)]);
  const bridges = cau.map(s => [s, ...anchor(s)]);
  const zones = river.zones.map(z => [z.kind,z.start,...anchor(z.start)]);
  const obstacles = l.features.map(({id,type,s,end,y,params,side,mirror,name}) => ({
    id,type,s,end,y,params,side,mirror,name,at:anchor(s)
  }));
  console.log(l.name, l.length, 'm ·', sites.length, 'mốc ·', huts.length, 'bến ·', bridges.length, 'cầu');
  return { id:l.id, name:l.name, length:l.length, seed, samples, path, sites, huts, bridges, zones, obstacles, gaps:[...ben,...chua] };
});
mkdirSync('.motion-work', {recursive:true});
writeFileSync('.motion-work/campaign.json', JSON.stringify(scenes,
  (_, v) => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));

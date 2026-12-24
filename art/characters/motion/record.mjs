// The film and the interactive player use identical inputs and the same clock.
import { writeFileSync } from 'node:fs';
import { director, takes, titles } from '../play/controls.mjs';
const run = director({});
const shots = [];
const used = new Set();
for (const [i, scene] of takes.entries()) {
  const frames = [];
  let contact;
  for (let f=0; f<scene.seconds*60; ++f) {
    if (run.scene !== i) throw Error('Sai mốc chuyển cảnh ' + i);
    const s = run.state;
    if (run.hit && !contact) contact = { ...run.hit, tick: f };
    if (f%2===0) {
      frames.push(s);
      for (const role of Object.keys(titles)) used.add(s[role].clip);
    }
    run.tick();
  }
  if (scene.rock && !contact?.hull) throw Error('Cảnh vỡ cần có va chạm làm vỡ xuồng');
  shots.push({ name: scene.name, seconds: scene.seconds, frames, contact });
}
console.log(shots.map(s => s.name + ' ' + s.frames.length).join(' | '));
if (used.size !== 49) throw Error('Thiếu clip ' + used.size);
writeFileSync(process.argv[2], JSON.stringify({ titles, shots }));

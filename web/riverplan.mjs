// Dùng chung cho các ô Babylon và bộ sưu tập cảnh Blender.
// Nhìn về đích, +1 là bờ phải của Kit (n âm trong mô phỏng).
const { abs, hypot } = Math;
const ROOM = { nha: 7, lokeo: 9, be: 6, xo: 9, quan: 8, nuidua: 9 };

export function riverSamples(level, game, bypass) {
  const samples = [];
  for (let s = -75; s <= level.length + 150; s += 1.5) {
    const p = game.at(s);
    samples.push([p.x, -p.y, game.half(s), s, p.a + Math.PI / 2]);
  }
  for (const g of level.features) if (g.type === 'gate' && g.params.branchStart != null) {
    for (let s = g.params.branchStart; s <= g.params.branchEnd; s += .75) {
      const q = game.place(s, bypass(g, s).n);
      samples.push([q.x, -q.y, (g.params.branchWidth || 6) / 2, s, q.a + Math.PI / 2, 1]);
    }
  }
  return samples;
}

export function arrange(level, game, samples, legs, rng) {
  const rnd = rng(level.id * 7919 + (level.seed | 0) + 17);
  const chua = [], ben = [], cau = [], shut = [], low = [], landmarks = [], culao = [];
  for (const z of game.zones) {
    chua.push(['', z.start + 15, 1, 18]);
    low.push([z.start - 5, z.end + 5]);
  }
  for (const f of level.features) {
    if (f.type === 'pipe') chua.push(['', f.s, f.side === 'left' ? -1 : 1, 9]);
    if (f.type === 'gate') {
      const { branchStart: a, branchEnd: b } = f.params, side = f.mirror === 'left-right' ? -1 : 1;
      shut.push([a - 6, b + 6, side]);
      low.push([a - 4, b + 4]);
      culao.push({ side, from: a + 4, to: b - 4 });
    }
    if (f.type === 'rapid') low.push([f.s - 8, f.end + 8]);
  }
  function dry(s, side, out) {
    const p = game.place(s, -side * (game.half(s) + out));
    return !samples.some(q => abs(q[3] - s) < 60 && hypot(p.x - q[0], p.y + q[1]) - q[2] <= out - 1.6);
  }
  function fits(s, side, r, pad = 2) {
    if (s < 40 || s > level.length - 40) return false;
    const busy = q => q[2] === side && abs(q[1] - s) < q[3] + r + pad;
    if (ben.some(busy) || chua.some(busy)) return false;
    if (shut.some(q => q[2] === side && s + r > q[0] && s - r < q[1])) return false;
    return [-r, 0, r].every(d => dry(s + d, side, 3) && dry(s + d, side, 10));
  }
  // M3 giữ nhịp bến dựng tay, bỏ bản sao ở chỗ hai chặng gối nhau.
  // Khi đổi seed, nhường chỗ cho nhánh vòng, ống xả và trạm.
  const template = level.id === 3 ? Object.values(legs) : [];
  const inside = (s, margin = 0) => template.some(l => s >= l.from - margin && s <= l.to + margin);
  const bridge = s => !low.some(q => s > q[0] && s < q[1]);
  for (const l of template) {
    for (const [kind, s, side, r] of l.ben) {
      if (s >= l.from && s < l.to && fits(s, -side, r, 0)) ben.push([kind, s, -side, r]);
    }
    for (const s of l.cau) if (bridge(s)) cau.push(s);
  }
  // Một mốc kiến trúc cho mỗi khu dân cư, chừa cả hai lối nhìn lúc cập bến.
  if (level.id >= 1 && level.id <= 6) {
    for (let start = 52, i = 0; start < level.length - 45; start += 197, i++) {
      const sd = i % 2 ? -1 : 1;
      for (let s = start; s < start + 86 && s < level.length - 40; s += 5) {
        if (inside(s, 12) || !bridge(s) || game.zones.some(z => s > z.start - 15 && s < z.end + 15)) continue;
        const side = [sd, -sd].find(t => fits(s, t, 8));
        if (!side) continue;
        const site = ['wharf' + level.id, s, side, 8];
        landmarks.push(site); chua.push(site); low.push([s - 12, s + 12]); break;
      }
    }
  }
  let bag = [], side = rnd() < .5 ? 1 : -1;
  for (let s = 44; s < level.length - 40;) {
    if (inside(s, 6)) { s += 4; continue; }
    if (!bag.length) bag = ['nha', 'lokeo', 'be', 'xo', 'nha', 'quan', 'nuidua'].map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const kind = bag[0], r = ROOM[kind], sd = fits(s, side, r) ? side : fits(s, -side, r) ? -side : 0;
    if (!sd) { s += 4; continue; }
    bag.shift(); ben.push([kind, s, sd, r]); side = rnd() < .75 ? -sd : sd; s += 12 + 20 * rnd();
  }
  for (let s = 80 + 60 * rnd(); s < level.length - 40;) {
    if (inside(s, 54) || !bridge(s)) { s += 6; continue; }
    cau.push(s); s += 90 + 130 * rnd();
  }
  return { ben, cau, chua, culao, landmarks };
}

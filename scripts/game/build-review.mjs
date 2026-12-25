// Tạo dữ liệu phát lại từ đúng phiên bản vật lý đang chạy. Không điều khiển giao diện.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRun, DT } from '../../src/game/run.mjs';
import { TIERS, STAGES, VORTEX, rhythmRows } from '../../src/game/encounters.mjs';
import { createBot } from '../../src/game/bot.mjs';
import { startWhirlTrial } from './whirl-trial.mjs';
import { measureOpening } from './probe-opening.mjs';

const path = name => new URL('../../' + name, import.meta.url);
const read = name => readFile(path(name), 'utf8');
const bench = async name => JSON.parse((await read('docs/bench/' + name + '.json')).trim());
const seed = 20261223;
const round = n => Math.round(n * 1000) / 1000;
const runs = STAGES.slice(1).map((_, i) => createRun({ level: i+1, seed }));
const campaign = runs.map(({level,river}) => ({
  id: level.id, name: level.name, length: level.length,
  legs: level.sections.filter(z => z.kind === 'segment').map(({start,end},i) => {
    const [tier,speed,inflow,limit,grace] = STAGES[level.id][i];
    const whirls = river.whirls.filter(w => w.s >= start && w.s < end);
    if (!whirls.length || whirls.some(w => w.tier !== tier)) throw Error('Cấp xoáy không khớp');
    return {start,end,tier,speed,inflow,limit,grace,sites:whirls.map(w => w.s)};
  }),
}));

// Dùng hệ trục cục bộ, giữ nguyên đường cong hai bờ và bán kính vật lý.
function record(id, which) {
  const { level, river } = runs[id-1];
  const w = river.whirls[which];
  const section = level.sections.findIndex(z => z.kind === 'segment' && z.start <= w.s && z.end > w.s) - 1;
  const a = river.at(w.s).a, sn = Math.sin(a), cs = Math.cos(a);
  const point = p => [round(cs*(p.x-w.x)+sn*(p.y-w.y)),round(sn*(p.x-w.x)-cs*(p.y-w.y))];
  const banks = [1,-1].map(dir => Array.from({ length: 57 }, (_, i) => {
    const s = w.s - 29 + i;
    return point(river.place(s, dir * river.half(s)));
  }));
  function track(distance, paired) {
    const run = startWhirlTrial(level, w, section, distance);
    const bot = paired && createBot(run);
    const frames = [];
    let q = run.state, phase = '', closest = Infinity;
    while (!q.result && q.tick*DT < 15 && q.s < w.s+10) {
      q = run.step(bot ? bot.act() : {});
      const { trap, core, boost } = q.vortex;
      const d = Math.hypot(q.x-w.x,q.y-w.y);
      closest = Math.min(closest, d);
      // Lưu mỗi 0,1 giây cùng mọi lần chuyển pha và bước cuối.
      if (q.vortex.phase !== phase || !(q.tick % 6) || q.result || q.tick*DT >= 15 || q.s >= w.s+10) {
        phase = q.vortex.phase;
        frames.push([round(q.tick*DT),...point(q),round((a-q.yaw)*180/Math.PI),round(q.speed),
          phase,round(d),round(trap),round(core),round(boost),round(q.helm),round(q.trio.P2.throttle)]);
      }
    }
    return { frames, closest: round(closest), result: q.result ?? (q.s >= w.s+10 ? 'passed' : 'timeout') };
  }
  const { s, tier, limit, grace, speed, inflow } = w;
  const trials = [16,11].map(d => [track(d,true),track(d,false)]);
  return { id, s, tier, limit, grace, speed, inflow, banks, trials };
}

const cases = [[1,0],[1,1],[3,1],[6,0]].map(args => record(...args));
const samples = [];
for (const version of ['before','after']) {
  const role = await bench('roles-' + version), course = await bench('course-' + version);
  const get = name => role.find(r => r.name === name);
  const opening = course.runs.filter(r => r.level === 1);
  samples.push({
    row: get('row').advance, cold: get('rowColdEngine').advance,
    yawP2: get('gasAndP2Turn').yawDeg, yawP1: get('gasAndP1Aim').yawDeg,
    alone: role.filter(r => r.name === 'follow-P2' && r.result === 'checkpoint').length,
    seeds:course.seeds, results: course.summary,
    hits: opening.reduce((n,r) => n + (r.center.rhythmHits || 0),0),
    both: opening.reduce((n,r) => n + (r.bot.rhythmHits || 0),0),
    rests:course.runs.reduce((n,r) => n + (r.bot.events.stationRest || 0),0),
  });
}
const data = { seed, cases, campaign, names:TIERS, rules:VORTEX, buoys:rhythmRows(runs[0].level), samples };
const source = 'window.COOP_REVIEW=' + JSON.stringify(data) + ';\n';
await writeFile(path('web/review/data.js'), source);
// Đối chứng lấy trực tiếp bằng createBot trước khi thêm cặp phao khởi động.
const oldSeconds = { 100001: 55.02, 777123: 57.2, 20261223: 57.28 };
const opening = measureOpening().map(sample => ({ ...sample, before: oldSeconds[sample.seed] }));
const fieldData = 'window.COOP_OPENING=' + JSON.stringify({ opening, yaw:samples[1].yawP1 }) + ';\n';
await writeFile(path('web/review/opening.js'), fieldData);
for (const c of cases) console.log(c.id, c.s, c.trials.map(pair => pair.map(x => x.result).join('/')).join(' · '));

if (process.argv.includes('--standalone')) {
  // Phiếu duyệt có thể gửi riêng, mở trực tiếp không cần máy chủ hay mạng.
  let html = await read('web/update.html');
  for (const file of ['review/data.js','update.js']) {
    const tag = '<script defer src="' + file + '"></script>';
    const js = file === 'review/data.js' ? source : await read('web/' + file);
    if (!html.includes(tag)) throw Error('Thiếu ' + tag);
    html = html.replace(tag,'').replace('</body>', () => '<script>\n' + js + '\n</script>\n</body>');
  }
  const css = await read('web/update.css');
  html = html.replace('<link rel="stylesheet" href="update.css">', () => '<style>\n' + css + '\n</style>');
  const assets = {};
  for (const name of ['cover','chill','medium','large','death','buoys']) {
    const src = 'review/' + name + '.jpg';
    assets[name] = 'data:image/jpeg;base64,' + (await readFile(path('web/'+src))).toString('base64');
    // Một bản cho mỗi hình dù vừa làm ảnh mở đầu vừa dùng trong thư viện.
    html = html.replaceAll('src="' + src + '"', 'data-shot="' + name + '"');
  }
  html = html.replace('<body>', () => '<body>\n<script>window.COOP_IMAGES=' + JSON.stringify(assets) + ';</script>');
  await mkdir(path('dist/'), { recursive: true });
  await writeFile(path('dist/Nothing-to-Say-Coop.html'),html.replace('href="field-guide.html"', 'href="Nothing-to-Say-Playtest.html"'));
  let guide = (await read('web/field-guide.html')).replace('href="update.html"', 'href="Nothing-to-Say-Coop.html"');
  const styles = await read('web/field-guide.css'), app = await read('web/field-guide.js');
  guide = guide.replace('<link rel="stylesheet" href="field-guide.css">', () => '<style>' + styles + '</style>')
    .replace('<script defer src="review/opening.js"></script>', '')
    .replace('<script defer src="field-guide.js"></script>', '')
    .replace('</body>', () => '<script>\n' + fieldData + app + '\n</script>\n</body>');
  for (const [,file] of guide.matchAll(/src="(review\/[\w-]+\.(?:png|jpg))"/g)) {
    if (assets[file]) continue;
    const type = file.endsWith('.png') ? 'png' : 'jpeg';
    assets[file] = 'data:image/' + type + ';base64,' + (await readFile(path('web/' + file))).toString('base64');
    guide = guide.replaceAll('src="' + file + '"', 'data-src="' + file + '"');
  }
  const shots = Object.fromEntries(Object.entries(assets).filter(([key]) => key.startsWith('review/')));
  guide = guide.replace('</body>', () => '<script>const shots=' + JSON.stringify(shots) +
    ';for(const img of document.querySelectorAll("img[data-src]")) img.src=shots[img.dataset.src]</script></body>');
  await writeFile(path('dist/Nothing-to-Say-Playtest.html'),guide);
}

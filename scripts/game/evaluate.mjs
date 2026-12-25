// Một vòng từ mã nguồn hiện tại. Chỉ cập nhật số đo sau khi mọi phép thử đạt.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../../', import.meta.url));
const env = { ...process.env, BOT_MODE: 'checkpoint', BOT_GATE: 'bypass', NTS_CHECK_3D: '1' };
const run = (args, options = {}) => execFileSync(process.execPath, args,
  { cwd, env, windowsHide: true, stdio: 'inherit', ...options });
const npm = name => run([process.env.npm_execpath, 'run', name]);

npm('map:validate');
npm('game:test');
npm('game:test:pointer');
npm('game:test:cord');
npm('game:test:vortex');
npm('game:test:balance');
npm('game:test:drills');
npm('game:test:bots');
run(['--test', 'scripts/game/test-spec-bots.mjs'], { env: { ...env, BOT_GATE: 'main' } });

const capture = (...args) => JSON.parse(run(args, { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' }));
const roles = capture('scripts/game/probe-roles.mjs', '--json');
const course = capture('scripts/game/probe-course.mjs');
for (const [name, data] of Object.entries({ roles, course })) {
  writeFileSync(new URL('../../docs/bench/' + name + '-after.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
}
npm('game:review');

// Tạo ZIP chạy ngoại tuyến từ bản Node.js Windows đang dùng và các gói đã cài.
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'win32') throw new Error('Đóng gói trên Windows để lấy đúng node.exe.');

const root = fileURLToPath(new URL('../../', import.meta.url));
const coop = process.argv.includes('--coop');
const name = coop ? 'Nothing-to-Say-Coop-Windows' : 'Nothing-to-Say-Windows';
if (coop) execFileSync(process.execPath, [join(root, 'scripts/game/build-review.mjs'), '--standalone'], { windowsHide: true });
await mkdir(join(root, 'dist'), { recursive: true });
const dist = await realpath(join(root, 'dist'));
const stage = await mkdtemp(join(dist, 'nts-'));
const app = join(stage, name);
const archive = join(dist, name + '.zip');
const runtime = dirname(process.execPath);

const launcher = [
  '@echo off',
  'setlocal',
  '"%~dp0runtime\\node.exe" --max-old-space-size=1024 "%~dp0scripts\\game\\launch-windows.mjs" %*',
  'if errorlevel 1 pause',
  '',
].join('\r\n');

const instructions = [
  'NOTHING TO SAY · HAI NGƯỜI MỘT XUỒNG',
  '',
  'Giải nén cả thư mục. Nhấp đúp Choi.cmd để mở game trong trình duyệt.',
  'Dùng chuột hai nút. Chọn Cầm chèo hoặc Cầm máy để tập cùng Bạn Máy.',
  'Chọn Khám phá 12 km để xem sáu màn, mưa, xoáy và hiệu ứng khi vào trạm.',
  'Để thử giật máy, chọn Màn 3, Giật máy và Cầm máy. Giữ phải, kéo tới vạch xanh.',
  'Dừng chuột để thu dây rồi kéo tiếp. Đủ 4 nấc thì máy nổ.',
  'Gần xoáy hay cặp phao, chọn một ghế để lái thử. Esc để đổi vai hoặc thử lại.',
  'Mở Bản cập nhật co-op từ màn hình chính để xem số đo và tải phiếu thử.',
  ...(coop ? [
    'Tệp Nothing-to-Say-Coop.html có thể mở riêng để xem lại khi máy chủ tắt.',
    'Mở Nothing-to-Say-Playtest.html để xem cách gỡ đuôi, so hai ghế và ghi nhận mỗi lượt chơi.',
    'Thư mục docs chứa GDD, nghiên cứu, hướng dẫn và số liệu của bản thử.',
    'Các lệnh phát triển trong tài liệu dùng với kho mã nguồn đầy đủ.',
  ] : []),
  'Giữ cửa sổ máy chủ trong lúc chơi. Nhấn Enter trong cửa sổ đó để dừng.',
  '',
  'CHƠI HAI MÁY TRÊN CÙNG WI-FI HOẶC LAN',
  'Chỉ máy chủ cần giải nén game. Mở PowerShell trong thư mục có Choi.cmd và chạy',
  '.\\Choi.cmd --lan',
  'Chọn địa chỉ cùng mạng với máy kia. Trong game, tạo phòng và gửi link mời.',
  'Người kia mở link trong trình duyệt, bấm Vào phòng. Cả hai chọn Sẵn sàng.',
  '',
  'Giấy phép đi kèm trong runtime và các thư mục gói ở node_modules.',
  '',
].join('\r\n');

try {
  const files = [
    'web', 'scripts/game/launch-windows.mjs', 'src/map/levels.js',
    'src/environment/core', 'src/environment/shared', 'src/environment/obstacles', 'src/environment/maps',
    'art/characters/export/crew-babylon.mjs', 'art/characters/export/trio-babylon.mjs',
    'art/characters/play/scene.mjs', 'art/characters/play/tether.mjs',
    'node_modules/ws', 'node_modules/babylonjs/babylon.js', 'node_modules/babylonjs/license.md',
    'node_modules/babylonjs-loaders/babylonjs.loaders.min.js', 'node_modules/babylonjs-loaders/license.md',
  ];
  if (coop) files.push('docs/coop-gdd.md', 'docs/coop-research.md', 'docs/huong-dan-choi.md', 'docs/game.md',
    'docs/bench', 'docs/map/mechanics-and-parameters.md', 'docs/map/seed-checkpoint-respawn.md',
    'scripts/game/probe-course.mjs', 'scripts/game/probe-roles.mjs', 'scripts/game/whirl-trial.mjs');
  for (const dir of ['src/server', 'src/net', 'src/game', 'src/characters']) {
    for (const file of await readdir(join(root, dir))) {
      if (file.endsWith('.mjs')) files.push(join(dir, file));
    }
  }
  for (const model of ['P1', 'P2', 'NPC', 'boat']) {
    files.push(`art/characters/export/glb/${model}.lod1.glb`);
  }
  for (const file of files) await cp(join(root, file), join(app, file), { recursive: true });
  if (coop) await cp(join(dist, 'Nothing-to-Say-Coop.html'), join(app, 'Nothing-to-Say-Coop.html'));
  if (coop) await cp(join(dist, 'Nothing-to-Say-Playtest.html'), join(app, 'Nothing-to-Say-Playtest.html'));
  await cp(process.execPath, join(app, 'runtime/node.exe'));
  await cp(join(runtime, 'LICENSE'), join(app, 'runtime/LICENSE'));
  await writeFile(join(app, 'Choi.cmd'), launcher);
  await writeFile(join(app, 'Huong-dan.txt'), '\uFEFF' + instructions);
  await stat(join(app, 'web/riverside.glb'));

  // Chỉ thay bản trước khi tar đã ghi xong toàn bộ tệp.
  const zip = join(stage, name + '.zip');
  execFileSync(join(process.env.SystemRoot, 'System32/tar.exe'), ['-a', '-cf', zip, '-C', stage, name], { windowsHide: true });
  await rename(zip, archive);
  console.log(`${archive} (${((await stat(archive)).size / 1024 ** 2).toFixed(1)} MiB)`);
} finally {
  if (dirname(await realpath(stage)) !== dist) throw new Error('Thư mục tạm nằm ngoài dist.');
  await rm(stage, { recursive: true, force: true, maxRetries: 3 });
}

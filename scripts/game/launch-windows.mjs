import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { start } from '../../src/server/index.mjs';

const lan = process.argv.includes('--lan');
const host = lan ? '0.0.0.0' : '127.0.0.1';

// Giữ cùng địa chỉ để trình duyệt tìm lại cài đặt và sao đã lưu.
let server;
try {
  server = await start({ host, port: 4200, quiet: true });
} catch (error) {
  if (error.code !== 'EADDRINUSE') throw error;
  server = await start({ host, port: 0, quiet: true });
}

const urls = [];
if (lan) {
  console.log('Mở địa chỉ cùng mạng với bạn chơi rồi tạo phòng và sao chép link mời.');
  for (const [name, addresses] of Object.entries(networkInterfaces())) {
    for (const { family, internal, address } of addresses) {
      if (internal || (family !== 'IPv4' && family !== 4)) continue;
      const url = `http://${address}:${server.port}/`;
      urls.push(url);
      console.log(`${name}  ${url}`);
    }
  }
  if (!urls.length) console.log('Chưa có địa chỉ IPv4 trong mạng LAN. Đang mở trên máy này.');
}

const url = urls[0] ?? `http://127.0.0.1:${server.port}/`;
console.log(`Nothing to Say  ${url}`);
console.log('Giữ cửa sổ này trong lúc chơi. Nhấn Enter để dừng máy chủ.');
if (!process.argv.includes('--no-open')) {
  const opener = join(process.env.SystemRoot, 'System32/rundll32.exe');
  const browser = spawn(opener, ['url.dll,FileProtocolHandler', url], { stdio: 'ignore', windowsHide: true });
  browser.on('error', () => console.log('Hãy mở địa chỉ trên bằng trình duyệt.'));
  browser.unref();
}
function stop() {
  process.stdin.pause();
  void server.close();
}
process.once('SIGINT', stop);
process.stdin.once('data', stop);

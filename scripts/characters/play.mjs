// A tiny loopback-only viewer for the Blender action library. Node 18+, no packages.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';

const play = new URL('../../art/characters/play/', import.meta.url);
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.mjs', ['app.mjs', 'text/javascript; charset=utf-8']],
  ['/water.mjs', ['water.mjs', 'text/javascript; charset=utf-8']],
  ['/scene.mjs', ['scene.mjs', 'text/javascript; charset=utf-8']],
  ['/tether.mjs', ['tether.mjs', 'text/javascript; charset=utf-8']],
  ['/controls.mjs', ['controls.mjs', 'text/javascript; charset=utf-8']],
  ['/trio.bin.gz', ['trio.bin.gz', 'application/gzip']],
  ['/src/characters/physics.mjs', ['../../../src/characters/physics.mjs', 'text/javascript; charset=utf-8']],
  ['/src/characters/actions.mjs', ['../../../src/characters/actions.mjs', 'text/javascript; charset=utf-8']],
]);

const server = createServer(async (req, res) => {
  const file = files.get(req.url.split('?')[0]);
  if (!file || !['GET', 'HEAD'].includes(req.method)) return res.writeHead(404).end();
  const [name, contentType] = file;
  const path = new URL(name, play);
  const info = await stat(path).catch(() => null);
  if (!info) return res.writeHead(404).end();
  res.writeHead(200, {
    'Content-Type': contentType, 'Content-Length': info.size,
    'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'",
  });
  if (req.method === 'HEAD') return res.end();
  const source = createReadStream(path);
  source.on('error', () => res.destroy());
  res.on('close', () => source.destroy());
  source.pipe(res);
});

server.listen(Number(process.argv[2] ?? 4180), '127.0.0.1', () => {
  console.log('Mở bản thử 3D tại http://127.0.0.1:' + server.address().port + '/');
});

/** Mở trang xem GLB: node art/characters/export/serve.mjs, rồi vào http://127.0.0.1:4190/ */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const open = ['art/characters/export', 'art/characters/play', 'src/characters'].map(p => resolve(root, p) + sep);
const types = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.glb': 'model/gltf-binary' };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/') return res.writeHead(302, { location: '/art/characters/export/preview.html' }).end();
  const file = resolve(root, '.' + path);
  if (!open.some(p => file.startsWith(p)) || !types[extname(file)]) return res.writeHead(404).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)], 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(4190, '127.0.0.1', () => console.log('http://127.0.0.1:4190/'));

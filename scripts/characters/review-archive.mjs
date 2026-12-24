import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, linkSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../../art/characters/review/', import.meta.url));
const zip = join(root, 'Vo-xuong.zip');
const dir = join(root, 'Vo-xuong.parts');
const manifest = join(dir, 'manifest.json');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const part = i => join(dir, String(i + 1).padStart(3, '0') + '.part');

if (process.argv.includes('--split')) {
  const bytes = readFileSync(zip);
  const size = 48 * 1024 * 1024;
  const count = Math.ceil(bytes.length / size);
  mkdirSync(dir, {recursive:true});
  for (let i = 0; i < count; i++) {
    writeFileSync(part(i), bytes.subarray(i * size, (i + 1) * size));
  }
  writeFileSync(manifest, JSON.stringify({count, sha256:digest(bytes)}, null, 2) + '\n');
} else if (existsSync(manifest)) {
  const {count, sha256} = JSON.parse(readFileSync(manifest, 'utf8'));
  if (existsSync(zip)) {
    if (digest(readFileSync(zip)) !== sha256) console.warn('Giữ nguyên Vo-xuong.zip cục bộ. Đổi tên tệp rồi chạy npm run art:restore để lấy bản mới.');
  } else {
    const tmp = zip + '.' + process.pid + '.tmp';
    const hash = createHash('sha256');
    writeFileSync(tmp, '', {flag:'wx'});
    try {
      for (let i = 0; i < count; i++) {
        const bytes = readFileSync(part(i));
        hash.update(bytes);
        writeFileSync(tmp, bytes, {flag:'a'});
      }
      if (hash.digest('hex') !== sha256) throw new Error('Vo-xuong.zip sai SHA-256');
      linkSync(tmp, zip);
      console.log('Đã ghép và xác minh Vo-xuong.zip');
    } finally {
      unlinkSync(tmp);
    }
  }
}

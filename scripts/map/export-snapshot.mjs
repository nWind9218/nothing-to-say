import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const levelsPath = path.join(repoRoot, 'src/map/levels.js');
const snapshotPath = path.join(repoRoot, 'src/map/data/map-config-snapshot.json');

const ctx = { globalThis: {}, window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(levelsPath, 'utf8'), ctx, { filename: levelsPath });

const mapData = ctx.globalThis.MAP_DATA || ctx.window.MAP_DATA;
if (!mapData) {
  throw new Error('Failed to load MAP_DATA from src/map/levels.js');
}

const json = JSON.stringify(mapData, null, 2) + '\n';
fs.writeFileSync(snapshotPath, json, 'utf8');
console.log(`Wrote ${path.relative(repoRoot, snapshotPath)} (${json.length} bytes, seed #${mapData.seed})`);

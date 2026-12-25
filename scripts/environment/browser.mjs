// Mở Chrome/Edge headless (có GPU) qua CDP, không cần cài thêm gói npm.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); export const PKG = path.join(ROOT, 'src/environment');
const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function openBrowser([w, h] = [1280, 720]) {
  const exe = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p)); if (!exe) throw new Error('Không tìm thấy Chrome/Edge, đặt CHROME_PATH');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nts-env-')), p = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--allow-file-access-from-files', '--ignore-gpu-blocklist', '--no-first-run', '--hide-scrollbars', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  const pf = path.join(dir, 'DevToolsActivePort'); for (let i = 0; i < 100 && !fs.existsSync(pf); i++) await sleep(100); await sleep(150);
  const tab = (await (await fetch(`http://127.0.0.1:${fs.readFileSync(pf, 'utf8').split('\n')[0]}/json`)).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map(), errors = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { wait.get(d.id)?.(d.result || d); wait.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map(x => x.value || x.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'lỗi trang'); return r.result?.value; };
  await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  return {
    send,
    evaluate, async open(rel) { errors.length = 0; const [f, q] = rel.split('?'); await send('Page.navigate', { url: pathToFileURL(path.join(PKG, f)).href + (q ? '?' + q : '') }); await sleep(300); for (let i = 0; i < 160; i++) { if (await evaluate('window.NTS_READY===true')) return { ok: !errors.length, errors: [...errors] }; if (await evaluate('!!window.NTS_ERROR')) break; await sleep(200); } return { ok: false, errors: [...errors, await evaluate('window.NTS_ERROR') || 'quá thời gian'] }; },
    async raw(quality = 90) { return Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality, optimizeForSpeed: true })).data, 'base64'); },
    async shot(file, quality = 88) { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); },
    async close() { ws.close(); p.kill(); await sleep(500); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { } }
  };
}

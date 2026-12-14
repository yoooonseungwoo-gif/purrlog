// 데모 가구 그림을 PNG로 만든다 (실제 그림이 오면 필요 없다).
// 사용: node scripts/demo-furniture/render.mjs <임시 폴더> assets/furniture   (Microsoft Edge 필요)
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { SVGS } from './svgs.mjs';
const OUT = process.argv[2];
const DEST = process.argv[3];
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9410;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
rmSync(`${OUT}/profile`, { recursive: true, force: true });
spawn(EDGE, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/profile`, 'about:blank']);
let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(300); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await send('Page.enable');
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
const SCALE = 2;
for (const [name, svg] of Object.entries(SVGS)) {
  const w = +svg.match(/width="(\d+)"/)[1], h = +svg.match(/height="(\d+)"/)[1];
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: SCALE, mobile: false });
  const html = `<html><body style="margin:0;background:transparent">${svg}</body></html>`;
  await send('Page.navigate', { url: 'data:text/html;base64,' + Buffer.from(html).toString('base64') });
  await sleep(400);
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  writeFileSync(`${DEST}/furniture_${name}.png`, Buffer.from(r.result.data, 'base64'));
  console.log(name, w * SCALE, 'x', h * SCALE);
}
ws.close(); process.exit(0);

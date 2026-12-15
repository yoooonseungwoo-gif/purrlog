/**
 * 창문 가구 그림 (벽에 거는 가구). 유리에는 하늘과 구름을 그려 넣는다.
 * 실행: node scripts/draw-windows.mjs  (Chrome 필요, 경로는 CHROME 환경 변수로 바꿀 수 있다)
 * 손으로 그린 그림이 생기면 assets/furniture/full/furniture_<id>.png를 덮어쓰고 node scripts/trim-art.mjs 를 실행한다.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const OUT = path.resolve(import.meta.dirname, '../assets/furniture/full');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'windows-'));
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const L = '#3B2A22';
const sw = (w) => `stroke="${L}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

/** 유리: 하늘 그라데이션 + 구름 + 빛 반사 */
const glass = (x, y, w, h) => `
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#9CCBEB"/><stop offset="1" stop-color="#D9EEF8"/>
  </linearGradient></defs>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#sky)"/>
  <path d="M${x + w * 0.12} ${y + h * 0.62} q${w * 0.06} ${-h * 0.12} ${w * 0.16} ${-h * 0.06} q${w * 0.08} ${-h * 0.12} ${w * 0.2} ${-h * 0.02} q${w * 0.1} 0 ${w * 0.08} ${h * 0.08} Z" fill="#FFFFFF" opacity="0.95"/>
  <line x1="${x + w * 0.66}" y1="${y + h * 0.14}" x2="${x + w * 0.52}" y2="${y + h * 0.36}" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" opacity="0.6"/>`;

const ART = {
  // 기본 창문: 나무 틀, 십자 창살, 창턱
  window: [600, 640, `
    ${glass(70, 60, 460, 470)}
    <rect x="70" y="60" width="460" height="470" fill="none" ${sw(18)}/>
    <rect x="50" y="40" width="500" height="510" rx="18" fill="none" stroke="#FFFDF6" stroke-width="22"/>
    <rect x="40" y="30" width="520" height="530" rx="22" fill="none" ${sw(14)}/>
    <line x1="300" y1="60" x2="300" y2="530" stroke="#FFFDF6" stroke-width="22"/>
    <line x1="70" y1="295" x2="530" y2="295" stroke="#FFFDF6" stroke-width="22"/>
    <line x1="300" y1="60" x2="300" y2="530" ${sw(6)} opacity="0.35"/>
    <rect x="20" y="545" width="560" height="60" rx="14" fill="#FFFDF6" ${sw(14)}/>`],
  // 커튼 창문: 위 막대에 분홍 커튼
  curtain_window: [800, 680, `
    ${glass(200, 90, 400, 460)}
    <rect x="200" y="90" width="400" height="460" fill="none" ${sw(16)}/>
    <line x1="400" y1="90" x2="400" y2="550" stroke="#FFFDF6" stroke-width="18"/>
    <path d="M150 70 C170 250 170 450 140 620 L240 620 C270 450 260 250 250 70 Z" fill="#E9B7C9" ${sw(14)}/>
    <path d="M650 70 C630 250 630 450 660 620 L560 620 C530 450 540 250 550 70 Z" fill="#E9B7C9" ${sw(14)}/>
    <path d="M190 120 C200 280 200 430 185 580" fill="none" stroke="#F6D7E2" stroke-width="12" stroke-linecap="round"/>
    <path d="M610 120 C600 280 600 430 615 580" fill="none" stroke="#F6D7E2" stroke-width="12" stroke-linecap="round"/>
    <rect x="110" y="48" width="580" height="30" rx="15" fill="#B9845A" ${sw(12)}/>
    <rect x="235" y="545" width="330" height="44" rx="12" fill="#FFFDF6" ${sw(12)}/>`],
};

for (const [id, [w, h, body]] of Object.entries(ART)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const html = path.join(TMP, `${id}.html`);
  fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const out = path.join(OUT, `furniture_${id}.png`);
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--default-background-color=00000000',
      `--window-size=${w},${h}`,
      `--screenshot=${out}`,
      `file:///${html.replace(/\\/g, '/')}`,
    ],
    { stdio: 'ignore' },
  );
  console.log(id, fs.statSync(out).size);
}

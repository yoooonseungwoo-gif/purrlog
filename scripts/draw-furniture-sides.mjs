/**
 * 바닥 가구 옆모습(90도 돌렸을 때) 그림을 SVG로 그려 PNG로 뽑는다.
 * 앞모습 PNG와 같은 캔버스 크기에 가운데 맞춰 그린다 (방에서 같은 상자에 넣어 그리므로).
 * 실행: node scripts/draw-furniture-sides.mjs  (Chrome 필요, 경로는 CHROME 환경 변수로 바꿀 수 있다)
 * 손으로 그린 그림이 생기면 assets/furniture/full/furniture_<id>_side.png를 덮어쓰고 node scripts/trim-art.mjs 를 실행한다.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const OUT = process.argv[2] ?? path.resolve(import.meta.dirname, '../assets/furniture/full');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'furniture-sides-'));
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const L = '#3B2A22';
const sw = (w) => `stroke="${L}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

const rope = (x1, x2, y1, y2, step, w = 12) => {
  let s = '';
  for (let y = y1 + step; y < y2 - 10; y += step) s += `<line x1="${x1}" y1="${y + 12}" x2="${x2}" y2="${y - 12}" ${sw(w)}/>`;
  return s;
};

const ART = {
  bed: [1200, 800, `
    <rect x="330" y="120" width="540" height="560" rx="40" fill="#B9845A" ${sw(16)}/>
    <rect x="420" y="330" width="360" height="130" rx="55" fill="#FFFFFF" ${sw(16)}/>
    <rect x="345" y="680" width="50" height="85" rx="12" fill="#6E4628" ${sw(14)}/>
    <rect x="805" y="680" width="50" height="85" rx="12" fill="#6E4628" ${sw(14)}/>
    <rect x="320" y="620" width="560" height="80" rx="18" fill="#8B5A33" ${sw(16)}/>
    <path d="M345 410 Q600 380 855 410 L855 600 Q600 625 345 600 Z" fill="#9DB3D3" ${sw(16)}/>
    <path d="M395 470 Q600 452 805 470" fill="none" stroke="#6F7585" stroke-width="10" stroke-linecap="round"/>`],
  sofa: [1080, 600, `
    <rect x="340" y="80" width="170" height="440" rx="70" fill="#7FA79F" ${sw(16)}/>
    <rect x="470" y="180" width="110" height="120" rx="26" fill="#F6C94B" ${sw(16)}/>
    <rect x="375" y="490" width="50" height="80" rx="12" fill="#6E4628" ${sw(14)}/>
    <rect x="690" y="490" width="50" height="80" rx="12" fill="#6E4628" ${sw(14)}/>
    <rect x="350" y="245" width="400" height="275" rx="80" fill="#6F978F" ${sw(16)}/>
    <path d="M430 330 Q560 310 690 330" fill="none" stroke="#5E8079" stroke-width="10" stroke-linecap="round"/>`],
  dining_table: [840, 600, `
    <rect x="355" y="70" width="130" height="250" rx="44" fill="#C08A5B" ${sw(16)}/>
    <rect x="290" y="295" width="40" height="265" rx="8" fill="#A06E45" ${sw(14)}/>
    <rect x="510" y="295" width="40" height="265" rx="8" fill="#A06E45" ${sw(14)}/>
    <rect x="265" y="235" width="310" height="70" rx="16" fill="#B9845A" ${sw(16)}/>
    <path d="M273 252 Q420 222 567 252 L567 262 L273 262 Z" fill="#FFFBF2"/>
    <path d="M385 238 Q420 175 455 238" fill="#F2A7B5" ${sw(12)}/>`],
  tv: [800, 800, `
    <rect x="250" y="555" width="300" height="205" rx="24" fill="#B9845A" ${sw(16)}/>
    <line x1="280" y1="600" x2="520" y2="600" stroke="#9C6A3F" stroke-width="10" stroke-linecap="round"/>
    <rect x="370" y="470" width="60" height="90" fill="#3B3F4A" ${sw(14)}/>
    <rect x="365" y="55" width="70" height="430" rx="24" fill="#3B3F4A" ${sw(16)}/>
    <rect x="410" y="90" width="12" height="360" rx="6" fill="#5A6070"/>`],
  bookshelf: [600, 960, `
    <rect x="185" y="35" width="230" height="885" rx="30" fill="#B9845A" ${sw(16)}/>
    <line x1="235" y1="90" x2="235" y2="860" stroke="#A5744C" stroke-width="10" stroke-linecap="round"/>
    <line x1="300" y1="150" x2="300" y2="780" stroke="#A5744C" stroke-width="10" stroke-linecap="round"/>
    <line x1="365" y1="90" x2="365" y2="860" stroke="#A5744C" stroke-width="10" stroke-linecap="round"/>`],
  fridge: [520, 988, `
    <rect x="395" y="135" width="28" height="150" rx="14" fill="#A9AEB8" ${sw(12)}/>
    <rect x="395" y="435" width="28" height="230" rx="14" fill="#A9AEB8" ${sw(12)}/>
    <rect x="110" y="35" width="290" height="915" rx="60" fill="#E6ECF0" ${sw(16)}/>
    <line x1="110" y1="360" x2="400" y2="360" ${sw(14)}/>
    <line x1="365" y1="60" x2="365" y2="925" stroke="#C9D2D9" stroke-width="10" stroke-linecap="round"/>`],
  cat_cave: [896, 800, `
    <path d="M370 170 L450 50 L520 175 Z" fill="#A88BC7" ${sw(16)}/>
    <path d="M140 720 C140 360 250 150 448 140 C646 150 756 360 756 720 Z" fill="#A88BC7" ${sw(16)}/>
    <path d="M200 500 C210 380 250 300 320 255" fill="none" stroke="#D7C8E6" stroke-width="22" stroke-linecap="round"/>
    <rect x="110" y="715" width="676" height="55" rx="24" fill="#9375B3" ${sw(16)}/>`],
  scratcher: [520, 1072, `
    <rect x="40" y="940" width="440" height="100" rx="26" fill="#B9845A" ${sw(16)}/>
    <rect x="160" y="190" width="200" height="760" fill="#E2C590" ${sw(16)}/>
    ${rope(160, 360, 190, 950, 66)}
    <rect x="80" y="120" width="360" height="80" rx="26" fill="#D9B572" ${sw(16)}/>
    <line x1="260" y1="200" x2="260" y2="380" ${sw(12)}/>
    <circle cx="260" cy="415" r="40" fill="#E6687E" ${sw(14)}/>`],
  small_cat_tower: [680, 1074, `
    <rect x="40" y="960" width="600" height="88" rx="30" fill="#8B5A33" ${sw(16)}/>
    <rect x="260" y="170" width="160" height="810" fill="#E2C590" ${sw(16)}/>
    ${rope(260, 420, 170, 980, 64)}
    <rect x="80" y="85" width="520" height="85" rx="28" fill="#B9845A" ${sw(16)}/>
    <path d="M120 92 Q340 52 560 92" fill="#F2A7B5" ${sw(12)}/>
    <rect x="285" y="530" width="110" height="70" rx="22" fill="#C69468" ${sw(14)}/>`],
  big_cat_tower: [600, 1194, `
    <rect x="20" y="1080" width="560" height="90" rx="30" fill="#6E4628" ${sw(16)}/>
    <rect x="255" y="140" width="90" height="960" fill="#E2C590" ${sw(14)}/>
    ${rope(255, 345, 140, 1100, 64, 10)}
    <rect x="140" y="70" width="320" height="80" rx="26" fill="#8B5A33" ${sw(16)}/>
    <path d="M170 76 Q300 44 430 76" fill="#F2A7B5" ${sw(12)}/>
    <rect x="235" y="630" width="130" height="470" fill="#E2C590" ${sw(16)}/>
    ${rope(235, 365, 630, 1100, 64)}
    <rect x="150" y="380" width="300" height="260" rx="30" fill="#8B5A33" ${sw(16)}/>
    <line x1="190" y1="430" x2="190" y2="590" stroke="#7A4E2C" stroke-width="10" stroke-linecap="round"/>
    <rect x="180" y="835" width="240" height="65" rx="24" fill="#8B5A33" ${sw(16)}/>`],
  cushion: [1032, 480, `
    <path d="M300 270 C290 130 420 105 516 105 C612 105 742 130 732 270 C742 410 612 435 516 435 C420 435 290 410 300 270 Z" fill="#F2A7B5" ${sw(16)}/>
    <path d="M360 230 Q420 160 520 150" fill="none" stroke="#FBE3E8" stroke-width="22" stroke-linecap="round"/>
    <circle cx="516" cy="300" r="18" fill="${L}"/>`],
  desk: [672, 1000, `
    <rect x="175" y="850" width="320" height="150" fill="#9C6A3F" ${sw(8)}/>
    <line x1="215" y1="880" x2="215" y2="985" stroke="#86592F" stroke-width="8" stroke-linecap="round"/>
    <rect x="140" y="798" width="390" height="54" fill="#B98252" ${sw(8)}/>`],
};

for (const [id, [w, h, body]] of Object.entries(ART)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const html = path.join(TMP, `${id}.html`);
  fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const out = path.join(OUT, `furniture_${id}_side.png`);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--default-background-color=00000000', `--window-size=${w},${h}`, `--screenshot=${out}`, `file:///${html.replace(/\\/g, '/')}`,
  ], { stdio: 'ignore' });
  console.log(id, fs.statSync(out).size);
}

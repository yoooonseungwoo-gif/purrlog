/**
 * 벽 그림(assets/room/full/room_<방>_wall.png)에 그려진 창문을 벽지로 덮는다. 창문은 이제 가구다.
 * 같은 벽의 창문 없는 부분을 무늬가 맞게 복사해 덮는다 (줄무늬·패널·타일의 반복 간격에 맞춘 위치에서).
 * 실행: node scripts/erase-wall-windows.mjs  (Chrome 필요, 경로는 CHROME 환경 변수로 바꿀 수 있다)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// 원본(캔버스 그대로)을 고친다. 고친 뒤 node scripts/trim-art.mjs 로 다시 잘라 낸다
const ROOM_DIR = path.resolve(import.meta.dirname, '../assets/room/full');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wall-windows-'));

/** 방마다 덮을 조각: [원본 x, 원본 y, 너비, 높이, 놓을 x, 놓을 y] (캔버스 1000×2400) */
const PATCHES = {
  // 별 무늬 벽지: 창문(커튼 포함) 자리를 같은 x의 위쪽 벽지로
  bedroom: [[170, 640, 480, 420, 170, 1215]],
  living: [
    // 위: 세로 줄무늬 (같은 x면 무늬가 맞는다)
    [560, 800, 380, 304, 560, 1210],
    // 아래: 벽 패널 (250px마다 반복 → 500px 왼쪽에서)
    [60, 1514, 380, 130, 560, 1514],
  ],
  kitchen: [
    // 위: 민무늬 벽
    [500, 1228, 330, 256, 82, 1228],
    // 아래: 타일 (70px마다 반복 → 490px 오른쪽에서)
    [572, 1484, 330, 110, 82, 1484],
  ],
};

for (const [room, patches] of Object.entries(PATCHES)) {
  const file = path.join(ROOM_DIR, `room_${room}_wall.png`);
  const src = `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;
  const html = path.join(TMP, `${room}.html`);
  fs.writeFileSync(
    html,
    `<!doctype html><html><body style="margin:0;background:transparent">
<canvas id="c" width="1000" height="2400"></canvas>
<script>
const img = new Image();
img.onload = () => {
  const c = document.getElementById('c').getContext('2d');
  c.drawImage(img, 0, 0);
  const copy = document.createElement('canvas');
  copy.width = 1000; copy.height = 2400;
  copy.getContext('2d').drawImage(img, 0, 0);
  for (const [sx, sy, w, h, dx, dy] of ${JSON.stringify(patches)}) {
    c.clearRect(dx, dy, w, h);
    c.drawImage(copy, sx, sy, w, h, dx, dy, w, h);
  }
  document.title = 'done';
};
img.src = '${src}';
</script></body></html>`,
  );
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--default-background-color=00000000',
      '--virtual-time-budget=3000',
      '--window-size=1000,2400',
      `--screenshot=${file}`,
      `file:///${html.replace(/\\/g, '/')}`,
    ],
    { stdio: 'ignore' },
  );
  console.log(room, fs.statSync(file).size);
}

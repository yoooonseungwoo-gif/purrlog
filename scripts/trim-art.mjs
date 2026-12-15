// 그림의 투명한 빈 곳을 잘라 내서, 화면이 그릴 양(오버드로)과 메모리를 줄인다.
//
// 원본(캔버스 그대로)은 각 폴더의 full/ 에 두고, 이 스크립트가 잘라 낸 그림을 한 단계 위 폴더에 쓴다.
// 잘라 낸 자리(원래 캔버스에서 몇 % 위치였는지)는 src/features/art-trim.ts 에 적는다.
// 앱은 그 자리에 잘라 낸 그림을 놓으므로 보이는 모습은 원본과 똑같다.
//
// 새 그림을 넣을 때: 원본을 full/ 에 넣고 `node scripts/trim-art.mjs` 를 다시 실행한다.
import { mkdirSync, readdirSync, renameSync, existsSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { readPng, writePng } from './png-lite.mjs';

const DIRS = ['assets/cat/slimbody', 'assets/cat/fatbody', 'assets/room', 'assets/furniture'];
/** 가장자리 번짐이 잘리지 않게 남기는 여백(px) */
const PAD = 2;

function bounds({ w, h, px }) {
  let l = w, t = h, r = -1, b = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3] > 0) {
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < t) t = y;
        if (y > b) b = y;
      }
  if (r < 0) return { l: 0, t: 0, r: 0, b: 0 };
  return { l: Math.max(0, l - PAD), t: Math.max(0, t - PAD), r: Math.min(w - 1, r + PAD), b: Math.min(h - 1, b + PAD) };
}

function cut({ w, px }, l, t, cw, ch) {
  const out = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) px.copy(out, y * cw * 4, ((t + y) * w + l) * 4, ((t + y) * w + l + cw) * 4);
  return { w: cw, h: ch, px: out };
}

const pct = (v) => Math.round(v * 10000) / 100;
const entries = [];
for (const dir of DIRS) {
  const full = join(dir, 'full');
  // 처음 한 번: 지금 그림들을 원본으로 full/ 에 옮긴다
  if (!existsSync(full)) {
    mkdirSync(full);
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.png'))) renameSync(join(dir, f), join(full, f));
  }
  for (const f of readdirSync(full).filter((f) => f.endsWith('.png')).sort()) {
    const img = readPng(join(full, f));
    const { l, t, r, b } = bounds(img);
    const cw = r - l + 1;
    const ch = b - t + 1;
    writePng(join(dir, f), cut(img, l, t, cw, ch));
    const key = `${dir.replace(/^assets\//, '')}/${basename(f, '.png')}`;
    entries.push(`  '${key}': { x: ${pct(l / img.w)}, y: ${pct(t / img.h)}, w: ${pct(cw / img.w)}, h: ${pct(ch / img.h)}, cw: ${img.w}, ch: ${img.h} },`);
    console.log(key, `${img.w}x${img.h} → ${cw}x${ch}`, `(${pct((cw * ch) / (img.w * img.h))}%)`);
  }
}

writeFileSync(
  'src/features/art-trim.ts',
  `// scripts/trim-art.mjs 가 만든 파일. 손으로 고치지 않는다.
/** 잘라 낸 그림이 원래 캔버스에서 차지하던 자리 (캔버스 대비 %), cw·ch: 원래 캔버스 크기(px) */
export type TrimBox = { x: number; y: number; w: number; h: number; cw: number; ch: number };

export const ART_TRIM: Record<string, TrimBox> = {
${entries.join('\n')}
};
`,
);

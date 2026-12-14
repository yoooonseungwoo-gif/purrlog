// 고양이 레이어 PNG를 모두 같은 자리에서 정사각형으로 잘라낸다 (앱이 쓰는 캔버스).
// 사용: node scripts/crop-cat-layers.mjs assets/cat/slimbody
// 원본 캔버스(SOURCE_SIZE)와 크기가 같은 PNG만 자르고, 이미 잘린 파일은 건너뛴다.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { crop, readPng, writePng } from './png-lite.mjs';

/** 그리는 캔버스 크기 */
const SOURCE_SIZE = 1000;
/**
 * 잘라낼 정사각형 (원본 캔버스 px). 발끝이 아래에서 8% 위(앱의 CAT_FEET_Y 0.92)에 오고,
 * 귀 끝과 꼬리가 잘리지 않게 고른 값.
 */
const CROP = { x: 170, y: 182, size: 600 };

const dir = process.argv[2];
if (!dir) throw new Error('폴더를 알려 주세요: node scripts/crop-cat-layers.mjs assets/cat/slimbody');
for (const name of readdirSync(dir).filter((f) => f.endsWith('.png'))) {
  const file = join(dir, name);
  const img = readPng(file);
  if (img.w !== SOURCE_SIZE || img.h !== SOURCE_SIZE) {
    console.log(`skip ${name} (${img.w}x${img.h})`);
    continue;
  }
  writePng(file, crop(img, CROP.x, CROP.y, CROP.size));
  console.log(`cropped ${name}`);
}

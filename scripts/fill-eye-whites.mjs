// 얼굴 그림에서 눈 테두리 안쪽을 흰색으로 채운다 (털색이 비쳐 보이지 않게).
// 사용: node scripts/fill-eye-whites.mjs assets/cat/slimbody/full/cat_face_neutral.png (그 뒤 trim-art.mjs) [...]
// 한 번만 실행한다 (원본은 따로 보관해 두기).
import { readPng, writePng } from './png-lite.mjs';

/** 선으로 보는 불투명도 (0~255) */
const LINE_ALPHA = 40;
/** 크레용 선의 틈을 메우는 굵기(px). 이 두 배 너비까지의 틈이 막힌다 */
const CLOSE_GAP_PX = 3;
/** 눈이 있는 높이 (잘린 600px 캔버스 기준). 수염·코·입은 건드리지 않는다 */
const EYE_ZONE = { top: 95, bottom: 152 };

/** 눈동자로 보는 진한 덩어리의 최소 크기(px) */
const PUPIL_MIN_PX = 120;

/** 붙어 있는 덩어리들 (상하좌우) */
function components(mask, w, h) {
  const seen = new Uint8Array(w * h);
  const out = [];
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || seen[s]) continue;
    const comp = [];
    const q = [s];
    seen[s] = 1;
    while (q.length) {
      const i = q.pop();
      comp.push(i);
      const x = i % w;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (n < 0 || n >= w * h || seen[n] || !mask[n]) continue;
        seen[n] = 1;
        q.push(n);
      }
    }
    out.push(comp);
  }
  return out;
}

function dilate(mask, w, h, r) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && dx * dx + dy * dy <= r * r) out[ny * w + nx] = 1;
        }
    }
  return out;
}

for (const file of process.argv.slice(2)) {
  const { w, h, px } = readPng(file);
  const line = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) line[i] = px[i * 4 + 3] > LINE_ALPHA ? 1 : 0;
  // 선을 두껍게 해서 틈을 막은 뒤, 바깥에서 들어갈 수 있는 곳을 찾는다
  const wall = dilate(line, w, h, CLOSE_GAP_PX);
  const outside = new Uint8Array(w * h);
  const queue = [];
  for (let x = 0; x < w; x++) queue.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) queue.push(y * w, y * w + w - 1);
  while (queue.length) {
    const i = queue.pop();
    if (outside[i] || wall[i]) continue;
    outside[i] = 1;
    const x = i % w;
    if (x > 0) queue.push(i - 1);
    if (x < w - 1) queue.push(i + 1);
    if (i >= w) queue.push(i - w);
    if (i < w * (h - 1)) queue.push(i + w);
  }
  // 두껍게 한 만큼 바깥을 다시 넓혀서, 흰색이 테두리 밖으로 나가지 않게 한다
  const outer = dilate(outside, w, h, CLOSE_GAP_PX);

  // 눈동자: 눈 높이에 있는 크고 진한 덩어리
  const inZone = (i) => {
    const y = (i / w) | 0;
    return y >= EYE_ZONE.top && y < EYE_ZONE.bottom;
  };
  const dark = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const lum = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3;
    dark[i] = inZone(i) && px[i * 4 + 3] > 200 && lum < 70 ? 1 : 0;
  }
  const pupils = new Uint8Array(w * h);
  for (const comp of components(dark, w, h)) if (comp.length >= PUPIL_MIN_PX) for (const i of comp) pupils[i] = 1;
  const nearPupil = dilate(pupils, w, h, 4);

  // 흰자 후보: 테두리 안쪽의 빈 곳. 눈동자에 닿은 덩어리만 흰자로 본다
  const cand = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) cand[i] = inZone(i) && !outer[i] && !line[i] ? 1 : 0;
  const white = new Uint8Array(w * h);
  let areas = 0;
  for (const comp of components(cand, w, h)) {
    if (!comp.some((i) => nearPupil[i])) continue;
    areas++;
    for (const i of comp) white[i] = 1;
  }
  // 선 안쪽 가장자리 한 줄(반투명)도 흰 바탕 위로 합친다
  const edge = dilate(white, w, h, 1);
  let changed = 0;
  for (let i = 0; i < w * h; i++) {
    const a = px[i * 4 + 3];
    if (!(white[i] || (edge[i] && line[i] && a < 230))) continue;
    const k = a / 255;
    for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.round(px[i * 4 + c] * k + 255 * (1 - k));
    px[i * 4 + 3] = 255;
    changed++;
  }
  writePng(file, { w, h, px });
  console.log(`${file}: ${areas} white area(s), ${changed}px filled`);
}

// 무늬 그림(완성 캔버스 1000×1000, 무늬만 그린 것)을 고양이 레이어(600×600)에 맞춰 몸·머리·꼬리 무늬 레이어로 나눈다.
// 머리·꼬리는 따로 움직이므로 무늬도 그 부위 레이어로 나눈다. 각 무늬는 그 부위 털 모양 안으로 자른다.
// 색은 앱에서 칠하므로(tintColor) 흰색 + 진하기(알파)로 쓴다.
//
// 원본: assets/cat/<몸>/reference/stripes_only.png (배경이 칠해져 있으면 그 색을 빼고 무늬만 남긴다)
// 결과: assets/cat/<몸>/full/cat_{body,head,tail}_pattern_<무늬>.png → 그 뒤 node scripts/trim-art.mjs
//
// 위치 맞춤(scale, dx, dy): 무늬 그림과 같은 캔버스의 무늬 없는 완성 그림(stripes_base.png)을
// 지금 레이어(몸·머리·귀·꼬리)를 합친 모양과 겹쳐 가장 잘 맞는 값을 찾았다 (겹침 96~97%)
import path from 'node:path';
import { readPng, writePng } from './png-lite.mjs';

const CAT = path.resolve(import.meta.dirname, '../assets/cat');
const PATTERN = 'stripes';
const BODIES = {
  slimbody: { scale: 0.995, dx: 169, dy: 180, tail: [0, 0] },
  // 통통한 몸은 꼬리를 (23, -11)px 옮겨 그린다 (cat-layers.ts BODY_TAIL_OFFSET)
  fatbody: { scale: 0.99, dx: 167, dy: 179, tail: [23, -11] },
};
const S = 600;
const load = (dir, name) => readPng(path.join(CAT, dir, name));

for (const [dir, fit] of Object.entries(BODIES)) {
  const src = load(dir, 'reference/stripes_only.png');
  const p = src.px;
  // 배경: 모서리가 불투명이면 그 색이 배경. 무늬 진하기 = 배경에서 무늬 색 쪽으로 간 정도
  const opaqueBg = p[3] === 255;
  const bg = [p[0], p[1], p[2]];
  let ink = bg;
  if (opaqueBg) {
    let far = 0;
    for (let i = 0; i < p.length; i += 4) {
      const d = Math.hypot(p[i] - bg[0], p[i + 1] - bg[1], p[i + 2] - bg[2]);
      if (d > far) { far = d; ink = [p[i], p[i + 1], p[i + 2]]; }
    }
  }
  const sd = [ink[0] - bg[0], ink[1] - bg[1], ink[2] - bg[2]];
  const sd2 = sd[0] ** 2 + sd[1] ** 2 + sd[2] ** 2;
  const alphaAt = (x, y) => {
    if (x < 0 || y < 0 || x >= src.w || y >= src.h) return 0;
    const i = (y * src.w + x) * 4;
    if (!opaqueBg) return p[i + 3] / 255;
    const t = ((p[i] - bg[0]) * sd[0] + (p[i + 1] - bg[1]) * sd[1] + (p[i + 2] - bg[2]) * sd[2]) / sd2;
    return Math.max(0, Math.min(1, t));
  };
  // 600 캔버스 (x, y) → 원본 좌표, 이웃 네 점 보간
  const sample = (x, y) => {
    const X = x / fit.scale + fit.dx;
    const Y = y / fit.scale + fit.dy;
    const x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0;
    return (
      alphaAt(x0, y0) * (1 - fx) * (1 - fy) + alphaAt(x0 + 1, y0) * fx * (1 - fy) +
      alphaAt(x0, y0 + 1) * (1 - fx) * fy + alphaAt(x0 + 1, y0 + 1) * fx * fy
    );
  };

  const body = load(dir, 'full/cat_body.png');
  const head = load('slimbody', 'full/cat_head.png');
  const tail = load('slimbody', 'full/cat_tail.png');
  const a = (im, x, y) => (x < 0 || y < 0 || x >= S || y >= S ? 0 : im.px[(y * S + x) * 4 + 3] / 255);
  const [tx, ty] = fit.tail;
  const out = { body: Buffer.alloc(S * S * 4), head: Buffer.alloc(S * S * 4), tail: Buffer.alloc(S * S * 4) };
  const put = (buf, x, y, v) => {
    const i = (y * S + x) * 4;
    buf[i] = buf[i + 1] = buf[i + 2] = 255;
    buf[i + 3] = Math.round(v * 255);
  };
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const v = sample(x, y);
      // 꼬리 레이어 좌표 (꼬리는 옮겨 그리므로 그만큼 거꾸로)
      if (v > 0) {
        const onTail = a(tail, x - tx, y - ty);
        const onHead = a(head, x, y);
        // 위에 그려지는 부위가 먼저: 꼬리 > 머리 > 몸
        if (onTail > 0.5) put(out.tail, x - tx, y - ty, v * onTail);
        else if (onHead > 0.5) put(out.head, x, y, v * onHead);
        else put(out.body, x, y, v * a(body, x, y));
      }
    }
  }
  for (const part of ['body', 'head', 'tail']) {
    const f = path.join(CAT, dir, `full/cat_${part}_pattern_${PATTERN}.png`);
    writePng(f, { w: S, h: S, px: out[part] });
    console.log(f);
  }
}

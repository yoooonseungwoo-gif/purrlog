import type { ImageSource } from 'expo-image';

import type { PatternId } from './appearance';
export type Mood = 'neutral' | 'happy' | 'sleepy' | 'sad';

/** 얼굴 그림: 표정 4가지 + 눈 깜빡임 */
export type FaceState = Mood | 'blink';

type Img = ImageSource | number | null;

/**
 * 레이어별 그림 (assets/cat/slimbody, 보통 몸집).
 * 모든 PNG는 같은 크기의 정사각형 캔버스여서 그대로 겹쳐진다.
 * 새 그림은 1000×1000 캔버스로 그린 뒤 `node scripts/crop-cat-layers.mjs <폴더>`로 같은 자리를 잘라 넣는다.
 * 아직 그림이 없는 레이어(null)는 그리지 않는다. 완성 비교용 그림은 reference 폴더에 있다.
 *
 * 꼬리·귀는 따로 움직이므로 그 부분의 털·선은 꼬리·귀 레이어에만 그린다.
 */
export const CAT_IMAGES: {
  body: Img;
  bodyLine: Img;
  tail: Img;
  tailPattern: Record<PatternId, Img>;
  tailLine: Img;
  head: Img;
  /** 머리·몸 무늬 (꼬리 무늬는 tailPattern) */
  pattern: Record<PatternId, Img>;
  headLine: Img;
  ears: Img;
  earsInner: Img;
  earsLine: Img;
  /** 혀 (분홍, 얼굴 선 아래). 혀가 있는 표정만 */
  tongue: Record<FaceState, Img>;
  /** 얼굴 전체: 눈·코·수염·입 */
  face: Record<FaceState, Img>;
} = {
  body: require('@/assets/cat/slimbody/cat_body.png'),
  bodyLine: require('@/assets/cat/slimbody/cat_body_line.png'),
  tail: require('@/assets/cat/slimbody/cat_tail.png'),
  tailPattern: { tabby: null, solid: null },
  tailLine: require('@/assets/cat/slimbody/cat_tail_line.png'),
  head: require('@/assets/cat/slimbody/cat_head.png'),
  pattern: { tabby: null, solid: null },
  headLine: require('@/assets/cat/slimbody/cat_head_line.png'),
  ears: require('@/assets/cat/slimbody/cat_ears.png'),
  earsInner: require('@/assets/cat/slimbody/cat_ears_inner.png'),
  earsLine: require('@/assets/cat/slimbody/cat_ears_line.png'),
  tongue: {
    neutral: null,
    blink: null,
    happy: require('@/assets/cat/slimbody/cat_face_happy_tongue.png'),
    sad: null,
    sleepy: require('@/assets/cat/slimbody/cat_face_sleepy_tongue.png'),
  },
  face: {
    neutral: require('@/assets/cat/slimbody/cat_face_neutral.png'),
    blink: require('@/assets/cat/slimbody/cat_face_blink.png'),
    happy: require('@/assets/cat/slimbody/cat_face_happy.png'),
    sad: require('@/assets/cat/slimbody/cat_face_sad.png'),
    sleepy: require('@/assets/cat/slimbody/cat_face_sleepy.png'),
  },
};

/** 꼬리 뿌리 위치 (캔버스 왼쪽 위 기준 %, 0~100). 꼬리는 이 점을 축으로 흔들린다 */
export const TAIL_PIVOT = { x: 63, y: 52 };

export type PetZone = 'head' | 'chin' | 'back';

/**
 * 쓰다듬기 영역 (캔버스 기준 %, 0~100). 타원으로 정하고, 위에서부터 먼저 맞는 영역을 쓴다.
 * 고양이 PNG를 넣으면 그림에 맞게 바꾼다.
 */
export const PET_ZONES: readonly { zone: PetZone; cx: number; cy: number; rx: number; ry: number }[] = [
  { zone: 'chin', cx: 51, cy: 34, rx: 9, ry: 4 },
  { zone: 'head', cx: 51, cy: 23, rx: 16, ry: 12 },
  { zone: 'head', cx: 51, cy: 9, rx: 16, ry: 8 }, // 귀
  { zone: 'back', cx: 73, cy: 37, rx: 8, ry: 16 }, // 꼬리
  { zone: 'back', cx: 49, cy: 63, rx: 22, ry: 28 },
];

/** 캔버스 안의 위치(%)가 어느 영역인지. 고양이 밖이면 null */
export function petZoneAt(xPercent: number, yPercent: number): PetZone | null {
  for (const z of PET_ZONES) {
    const dx = (xPercent - z.cx) / z.rx;
    const dy = (yPercent - z.cy) / z.ry;
    if (dx * dx + dy * dy <= 1) return z.zone;
  }
  return null;
}

/**
 * 색 입히기:
 * - 'fur'     → 털색 (tintColor)
 * - 'pattern' → 털색에 맞는 무늬색 (tintColor)
 * - 'none'    → 원래 색 그대로 (선·귀 안쪽·얼굴·혀)
 */
export type LayerPaint = 'fur' | 'pattern' | 'none';

/** 어떤 애니메이션을 받는지 */
export type LayerMotion = 'tail' | 'ears';

export type CatLayerId = keyof typeof CAT_IMAGES;

export type CatLayer = {
  id: CatLayerId;
  paint: LayerPaint;
  /** 그림이 무늬별/얼굴별로 다르면 그 기준 */
  variantBy?: 'pattern' | 'face';
  motion?: LayerMotion;
  /** 머리에 붙은 레이어 (밥 먹을 때 고개를 숙이면 같이 움직인다) */
  onHead?: boolean;
};

/**
 * 아래에서 위로 그리는 순서: 몸 → 꼬리 → 머리 → 무늬 → 귀 → 혀 → 얼굴.
 * (완성 그림 cat_complete.png와 겹쳐 비교해서 정한 순서)
 */
export const CAT_LAYERS: readonly CatLayer[] = [
  { id: 'body', paint: 'fur' },
  { id: 'bodyLine', paint: 'none' },
  { id: 'tail', paint: 'fur', motion: 'tail' },
  { id: 'tailPattern', paint: 'pattern', variantBy: 'pattern', motion: 'tail' },
  { id: 'tailLine', paint: 'none', motion: 'tail' },
  { id: 'head', paint: 'fur', onHead: true },
  { id: 'pattern', paint: 'pattern', variantBy: 'pattern' },
  { id: 'headLine', paint: 'none', onHead: true },
  { id: 'ears', paint: 'fur', motion: 'ears', onHead: true },
  { id: 'earsInner', paint: 'none', motion: 'ears', onHead: true },
  { id: 'earsLine', paint: 'none', motion: 'ears', onHead: true },
  { id: 'tongue', paint: 'none', variantBy: 'face', onHead: true },
  { id: 'face', paint: 'none', variantBy: 'face', onHead: true },
];

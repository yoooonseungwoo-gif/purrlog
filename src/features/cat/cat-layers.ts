import { art, type TrimmedArt } from '@/features/trimmed-art';

import type { BodyTypeId, PatternId } from './appearance';
export type Mood = 'neutral' | 'happy' | 'sleepy' | 'sad';

/** 얼굴 그림: 표정 4가지 + 눈 깜빡임 */
export type FaceState = Mood | 'blink';

/** 잘라 낸 그림과 원래 캔버스에서의 자리 (scripts/trim-art.mjs). null이면 아직 그림 없음 */
export type Img = TrimmedArt | null;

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
  tailLine: Img;
  head: Img;
  headLine: Img;
  ears: Img;
  earsInner: Img;
  earsLine: Img;
  /** 혀 (분홍, 얼굴 선 아래). 혀가 있는 표정만 */
  tongue: Record<FaceState, Img>;
  /** 얼굴 전체: 눈·코·수염·입 */
  face: Record<FaceState, Img>;
} = {
  body: art('cat/slimbody/cat_body', require('@/assets/cat/slimbody/cat_body.png')),
  bodyLine: art('cat/slimbody/cat_body_line', require('@/assets/cat/slimbody/cat_body_line.png')),
  tail: art('cat/slimbody/cat_tail', require('@/assets/cat/slimbody/cat_tail.png')),
  tailLine: art('cat/slimbody/cat_tail_line', require('@/assets/cat/slimbody/cat_tail_line.png')),
  head: art('cat/slimbody/cat_head', require('@/assets/cat/slimbody/cat_head.png')),
  headLine: art('cat/slimbody/cat_head_line', require('@/assets/cat/slimbody/cat_head_line.png')),
  ears: art('cat/slimbody/cat_ears', require('@/assets/cat/slimbody/cat_ears.png')),
  earsInner: art('cat/slimbody/cat_ears_inner', require('@/assets/cat/slimbody/cat_ears_inner.png')),
  earsLine: art('cat/slimbody/cat_ears_line', require('@/assets/cat/slimbody/cat_ears_line.png')),
  tongue: {
    neutral: null,
    blink: null,
    happy: art('cat/slimbody/cat_face_happy_tongue', require('@/assets/cat/slimbody/cat_face_happy_tongue.png')),
    sad: null,
    sleepy: art('cat/slimbody/cat_face_sleepy_tongue', require('@/assets/cat/slimbody/cat_face_sleepy_tongue.png')),
  },
  face: {
    neutral: art('cat/slimbody/cat_face_neutral', require('@/assets/cat/slimbody/cat_face_neutral.png')),
    blink: art('cat/slimbody/cat_face_blink', require('@/assets/cat/slimbody/cat_face_blink.png')),
    happy: art('cat/slimbody/cat_face_happy', require('@/assets/cat/slimbody/cat_face_happy.png')),
    sad: art('cat/slimbody/cat_face_sad', require('@/assets/cat/slimbody/cat_face_sad.png')),
    sleepy: art('cat/slimbody/cat_face_sleepy', require('@/assets/cat/slimbody/cat_face_sleepy.png')),
  },
};

/**
 * 무늬 그림 (몸집별). 머리·꼬리는 따로 움직이므로 무늬도 몸·머리·꼬리 레이어로 나뉜다.
 * 흰색 + 진하기로 그려져 있고 앱에서 무늬 색으로 칠한다. null이면 무늬 없음.
 * scripts/make-pattern-layers.mjs가 reference/stripes_only.png에서 만든다
 */
export type PatternParts = { body: Img; head: Img; tail: Img };
export const PATTERN_IMAGES: Record<BodyTypeId, Record<PatternId, PatternParts | null>> = {
  slim: {
    solid: null,
    stripes: {
      body: art('cat/slimbody/cat_body_pattern_stripes', require('@/assets/cat/slimbody/cat_body_pattern_stripes.png')),
      head: art('cat/slimbody/cat_head_pattern_stripes', require('@/assets/cat/slimbody/cat_head_pattern_stripes.png')),
      tail: art('cat/slimbody/cat_tail_pattern_stripes', require('@/assets/cat/slimbody/cat_tail_pattern_stripes.png')),
    },
  },
  chubby: {
    solid: null,
    stripes: {
      body: art('cat/fatbody/cat_body_pattern_stripes', require('@/assets/cat/fatbody/cat_body_pattern_stripes.png')),
      head: art('cat/fatbody/cat_head_pattern_stripes', require('@/assets/cat/fatbody/cat_head_pattern_stripes.png')),
      tail: art('cat/fatbody/cat_tail_pattern_stripes', require('@/assets/cat/fatbody/cat_tail_pattern_stripes.png')),
    },
  },
};

/**
 * 몸집별 몸 그림. 몸(body)과 몸 선(bodyLine)만 몸집마다 다르고 나머지 레이어는 CAT_IMAGES를 같이 쓴다.
 * 통통한 몸: assets/cat/fatbody (완성 비교 그림은 fatbody/reference)
 */
export const BODY_IMAGES: Record<BodyTypeId, { body: Img; bodyLine: Img }> = {
  slim: { body: CAT_IMAGES.body, bodyLine: CAT_IMAGES.bodyLine },
  chubby: {
    body: art('cat/fatbody/cat_body', require('@/assets/cat/fatbody/cat_body.png')),
    bodyLine: art('cat/fatbody/cat_body_line', require('@/assets/cat/fatbody/cat_body_line.png')),
  },
};

/**
 * 몸집별 꼬리 위치 (캔버스 %, 슬림 기준에서 옮기는 양). 통통한 몸은 몸이 넓어 꼬리가 오른쪽 위로 나온다.
 * 꼬리 그림은 같고 자리만 옮긴다 (fatbody/reference/cat_complete.png와 겹쳐 맞춘 값)
 */
export const BODY_TAIL_OFFSET: Record<BodyTypeId, { x: number; y: number }> = {
  slim: { x: 0, y: 0 },
  chubby: { x: 3.83, y: -1.83 },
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

/** 무늬 레이어 (PATTERN_IMAGES의 몸·머리·꼬리 부분) */
export type PatternLayerId = 'bodyPattern' | 'headPattern' | 'tailPattern';
export type CatLayerId = keyof typeof CAT_IMAGES | PatternLayerId;

export type CatLayer = {
  id: CatLayerId;
  paint: LayerPaint;
  /** 그림이 얼굴별로 다르면 */
  variantBy?: 'face';
  /** 무늬 레이어면 PATTERN_IMAGES의 어느 부분인지 */
  patternPart?: keyof PatternParts;
  motion?: LayerMotion;
  /** 머리에 붙은 레이어 (밥 먹을 때 고개를 숙이면 같이 움직인다) */
  onHead?: boolean;
};

/**
 * 아래에서 위로 그리는 순서: 몸 → 꼬리 → 머리 → 귀 → 혀 → 얼굴. 무늬는 각 부위의 털 바로 위, 선 아래.
 * (완성 그림 cat_complete.png와 겹쳐 비교해서 정한 순서)
 */
export const CAT_LAYERS: readonly CatLayer[] = [
  { id: 'body', paint: 'fur' },
  { id: 'bodyPattern', paint: 'pattern', patternPart: 'body' },
  { id: 'bodyLine', paint: 'none' },
  { id: 'tail', paint: 'fur', motion: 'tail' },
  { id: 'tailPattern', paint: 'pattern', patternPart: 'tail', motion: 'tail' },
  { id: 'tailLine', paint: 'none', motion: 'tail' },
  { id: 'head', paint: 'fur', onHead: true },
  { id: 'headPattern', paint: 'pattern', patternPart: 'head', onHead: true },
  { id: 'headLine', paint: 'none', onHead: true },
  { id: 'ears', paint: 'fur', motion: 'ears', onHead: true },
  { id: 'earsInner', paint: 'none', motion: 'ears', onHead: true },
  { id: 'earsLine', paint: 'none', motion: 'ears', onHead: true },
  { id: 'tongue', paint: 'none', variantBy: 'face', onHead: true },
  { id: 'face', paint: 'none', variantBy: 'face', onHead: true },
];

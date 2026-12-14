import type { ImageSource } from 'expo-image';

import type { PatternId } from './appearance';
import {
  BodyPlaceholder,
  EarsPlaceholder,
  EyesClosedPlaceholder,
  EyesPlaceholder,
  HappyFacePlaceholder,
  HeadPlaceholder,
  LineArtPlaceholder,
  NeutralFacePlaceholder,
  type PlaceholderLayer,
  SadFacePlaceholder,
  SleepyFacePlaceholder,
  TabbyPlaceholder,
  TailLinePlaceholder,
  TailPlaceholder,
  TailTabbyPlaceholder,
} from './placeholders';

export type Mood = 'neutral' | 'happy' | 'sleepy' | 'sad';

type Img = ImageSource | number | null;

/**
 * 레이어별 그림. assets/cat에 PNG를 넣으면 null을 require(...)로 바꾼다.
 * 모든 PNG는 같은 크기의 정사각형 캔버스에 그려서 그대로 겹쳐지게 한다.
 *
 * 예) body: require('@/assets/cat/cat_body.png'),
 *
 * 꼬리는 따로 흔들리므로 꼬리의 털·무늬·선화를 꼬리 레이어들에만 그린다
 * (몸 무늬·선화 그림에는 꼬리를 넣지 않는다).
 */
export const CAT_IMAGES: {
  tail: Img;
  tailPattern: Record<PatternId, Img>;
  tailLine: Img;
  body: Img;
  pattern: Record<PatternId, Img>;
  head: Img;
  ears: Img;
  eyes: Img;
  eyesClosed: Img;
  lineArt: Img;
  expression: Record<Mood, Img>;
} = {
  tail: null,
  tailPattern: { tabby: null, solid: null },
  tailLine: null,
  body: null,
  pattern: { tabby: null, solid: null },
  head: null,
  ears: null,
  eyes: null,
  eyesClosed: null,
  lineArt: null,
  expression: { neutral: null, happy: null, sleepy: null, sad: null },
};

/**
 * 꼬리 뿌리 위치 (캔버스 왼쪽 위 기준 %, 0~100). 꼬리는 이 점을 축으로 흔들린다.
 * 꼬리 PNG를 넣으면 그림에 맞게 바꾼다.
 */
export const TAIL_PIVOT = { x: 67, y: 80 };

export type PetZone = 'head' | 'chin' | 'back';

/**
 * 쓰다듬기 영역 (캔버스 기준 %, 0~100). 타원으로 정하고, 위에서부터 먼저 맞는 영역을 쓴다.
 * 고양이 PNG를 넣으면 그림에 맞게 바꾼다.
 */
export const PET_ZONES: readonly { zone: PetZone; cx: number; cy: number; rx: number; ry: number }[] = [
  { zone: 'chin', cx: 50, cy: 52, rx: 14, ry: 8 },
  { zone: 'head', cx: 50, cy: 39, rx: 22, ry: 21 },
  { zone: 'head', cx: 50, cy: 18, rx: 22, ry: 10 }, // 귀
  { zone: 'back', cx: 50, cy: 72, rx: 28, ry: 20 },
  { zone: 'back', cx: 76, cy: 64, rx: 10, ry: 21 }, // 꼬리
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
 * - 'none'    → 원래 색 그대로 (선화·눈·표정)
 */
export type LayerPaint = 'fur' | 'pattern' | 'none';

/** 어떤 애니메이션을 받는지 */
export type LayerMotion = 'tail' | 'ears' | 'eyesOpen' | 'eyesClosed';

export type CatLayerId = keyof typeof CAT_IMAGES;

type Placeholder = PlaceholderLayer | Partial<Record<string, PlaceholderLayer>>;

export type CatLayer = {
  id: CatLayerId;
  paint: LayerPaint;
  /** 그림이 무늬별/표정별로 다르면 그 기준 */
  variantBy?: 'pattern' | 'mood';
  motion?: LayerMotion;
  /** 그림이 없을 때 그리는 임시 도형 */
  placeholder: Placeholder;
};

/** 아래에서 위로 그리는 순서: 꼬리 → 몸 → 무늬 → 머리 → 귀 → 눈 → 선화 → 표정 */
export const CAT_LAYERS: readonly CatLayer[] = [
  { id: 'tail', paint: 'fur', motion: 'tail', placeholder: TailPlaceholder },
  {
    id: 'tailPattern',
    paint: 'pattern',
    variantBy: 'pattern',
    motion: 'tail',
    placeholder: { tabby: TailTabbyPlaceholder },
  },
  { id: 'tailLine', paint: 'none', motion: 'tail', placeholder: TailLinePlaceholder },
  { id: 'body', paint: 'fur', placeholder: BodyPlaceholder },
  { id: 'pattern', paint: 'pattern', variantBy: 'pattern', placeholder: { tabby: TabbyPlaceholder } },
  { id: 'head', paint: 'fur', placeholder: HeadPlaceholder },
  { id: 'ears', paint: 'fur', motion: 'ears', placeholder: EarsPlaceholder },
  { id: 'eyes', paint: 'none', motion: 'eyesOpen', placeholder: EyesPlaceholder },
  { id: 'eyesClosed', paint: 'none', motion: 'eyesClosed', placeholder: EyesClosedPlaceholder },
  { id: 'lineArt', paint: 'none', placeholder: LineArtPlaceholder },
  {
    id: 'expression',
    paint: 'none',
    variantBy: 'mood',
    placeholder: {
      neutral: NeutralFacePlaceholder,
      happy: HappyFacePlaceholder,
      sleepy: SleepyFacePlaceholder,
      sad: SadFacePlaceholder,
    },
  },
];

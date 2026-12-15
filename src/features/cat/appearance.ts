/** 털색과 무늬 정의 */

export const FUR_COLORS = {
  ginger: { label: 'Ginger', color: '#E8964A' },
  gray: { label: 'Gray', color: '#9A9DA3' },
  black: { label: 'Black', color: '#2E2B2B' },
  white: { label: 'White', color: '#F7F4EE' },
} as const;

/** 무늬. solid는 무늬 없음. 그림은 cat-layers.ts PATTERN_IMAGES */
export const PATTERNS = {
  solid: { label: 'Solid' },
  stripes: { label: 'Stripes' },
} as const;

/** 무늬 색 (무늬 그림을 이 색으로 칠한다) */
export const PATTERN_COLORS = {
  gray: { label: 'Gray', color: '#8A8F98' },
  brown: { label: 'Brown', color: '#7B5235' },
  ginger: { label: 'Ginger', color: '#D07A35' },
  charcoal: { label: 'Charcoal', color: '#3A3636' },
  cream: { label: 'Cream', color: '#E3C9A0' },
} as const;

/** 몸집: 몸 그림(몸·몸 선)만 다르고 머리·꼬리·귀·얼굴은 같다 */
export const BODY_TYPES = {
  slim: { label: 'Slim' },
  chubby: { label: 'Chubby' },
} as const;

export type FurColorId = keyof typeof FUR_COLORS;
export type PatternId = keyof typeof PATTERNS;
export type PatternColorId = keyof typeof PATTERN_COLORS;
export type BodyTypeId = keyof typeof BODY_TYPES;

export const DEFAULT_FUR_COLOR: FurColorId = 'white';
export const DEFAULT_PATTERN: PatternId = 'solid';
export const DEFAULT_PATTERN_COLOR: PatternColorId = 'gray';
export const DEFAULT_BODY_TYPE: BodyTypeId = 'slim';

export const isFurColorId = (v: unknown): v is FurColorId =>
  typeof v === 'string' && v in FUR_COLORS;
export const isPatternId = (v: unknown): v is PatternId => typeof v === 'string' && v in PATTERNS;
export const isPatternColorId = (v: unknown): v is PatternColorId => typeof v === 'string' && v in PATTERN_COLORS;
export const isBodyTypeId = (v: unknown): v is BodyTypeId => typeof v === 'string' && v in BODY_TYPES;

/** 고양이 이름 글자 수 */
export const CAT_NAME_MAX_LENGTH = 12;

/** 앞뒤 공백을 뺀 이름이 1~CAT_NAME_MAX_LENGTH 글자인지 */
export function isValidCatName(name: string): boolean {
  const length = Array.from(name.trim()).length;
  return length >= 1 && length <= CAT_NAME_MAX_LENGTH;
}

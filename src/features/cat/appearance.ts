/** 털색과 무늬 정의 */

export const FUR_COLORS = {
  ginger: { label: 'Ginger', color: '#E8964A', patternColor: '#B4612A' },
  gray: { label: 'Gray', color: '#9A9DA3', patternColor: '#63666C' },
  black: { label: 'Black', color: '#2E2B2B', patternColor: '#121010' },
  white: { label: 'White', color: '#F7F4EE', patternColor: '#D2CCC2' },
} as const;

export const PATTERNS = {
  tabby: { label: 'Tabby' },
  solid: { label: 'Solid' },
} as const;

export type FurColorId = keyof typeof FUR_COLORS;
export type PatternId = keyof typeof PATTERNS;

export const DEFAULT_FUR_COLOR: FurColorId = 'ginger';
export const DEFAULT_PATTERN: PatternId = 'tabby';

export const isFurColorId = (v: unknown): v is FurColorId =>
  typeof v === 'string' && v in FUR_COLORS;
export const isPatternId = (v: unknown): v is PatternId => typeof v === 'string' && v in PATTERNS;

import { en } from '@/i18n/en';
import { todayKey } from '@/utils/date';

// ───────────────────────────────────────────────
// 행동 사실(잠깐 뜨는 카드)과 하루 쪽지 수치
// ───────────────────────────────────────────────
export const FACT_TOAST = {
  /** 떠 있는 시간(ms) */
  showMs: 4500,
  /** 한 번 뜬 뒤 이 시간(ms) 동안은 행동 사실을 다시 띄우지 않는다 (가구 구매는 예외) */
  cooldownMs: 45_000,
  /** 행동마다 사실이 뜰 확률 (0~1) */
  chance: {
    purr: 0.5,
    perch: 0.7,
    eat: 0.5,
    hop: 0.35,
    run: 0.35,
    meow: 0.25,
  } satisfies Record<Behavior, number>,
} as const;
// ───────────────────────────────────────────────

export type Behavior = Exclude<keyof typeof en.behaviorFacts, 'furniture'>;

let lastFact = '';

/** 목록에서 하나 (바로 전과 같은 문장은 피한다) */
export function pickFrom(list: readonly string[]): string | null {
  if (list.length === 0) return null;
  const pool = list.length > 1 ? list.filter((f) => f !== lastFact) : list;
  const fact = pool[Math.floor(Math.random() * pool.length)];
  lastFact = fact;
  return fact;
}

/** 오늘의 쪽지 사실: 날짜로 정해져서 하루 동안 같은 사실이 나온다 */
export function dailyFact(date: Date = new Date()): string {
  const key = todayKey(date);
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return en.catFacts[hash % en.catFacts.length];
}

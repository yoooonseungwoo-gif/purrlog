import { useEffect, useState } from 'react';

import type { FoodKind } from './fullness';

// ───────────────────────────────────────────────
// 밥 주기 연출 시간 (ms)
// ───────────────────────────────────────────────
export const FEED_TIMING = {
  /** 사료가 그릇으로 떨어지는 시간 */
  drop: 700,
  /** 고양이가 그릇으로 걸어가는 시간 */
  walk: 700,
  /** 먹는 시간 */
  eat: 1800,
  /** 원래 자리로 돌아가는 시간 */
  back: 700,
} as const;
// ───────────────────────────────────────────────

export type FeedPhase = 'drop' | 'walk' | 'eat' | 'back';
export type Feeding = { id: number; kind: FoodKind; phase: FeedPhase };

const NEXT: Record<FeedPhase, FeedPhase | null> = { drop: 'walk', walk: 'eat', eat: 'back', back: null };

/** 사료 떨어짐 → 걸어감 → 먹기 → 돌아감. feeding이 null이면 연출 없음 */
export function useFeeding() {
  const [feeding, setFeeding] = useState<Feeding | null>(null);

  useEffect(() => {
    if (!feeding) return;
    const t = setTimeout(() => {
      const next = NEXT[feeding.phase];
      setFeeding(next ? { ...feeding, phase: next } : null);
    }, FEED_TIMING[feeding.phase]);
    return () => clearTimeout(t);
  }, [feeding]);

  const start = (kind: FoodKind) => setFeeding({ id: Date.now(), kind, phase: 'drop' });

  return { feeding, start };
}

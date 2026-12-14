import { useEffect, useState } from 'react';

import type { SlotId } from './room-layout';

// ───────────────────────────────────────────────
// 고양이가 캣타워로 옮겨 앉는 수치
// ───────────────────────────────────────────────
export const CAT_PERCH = {
  /** 방을 열고 이만큼 뒤에 한 번 정한다: 이미 타워 위에 있었던 것처럼 */
  firstCheckMs: 800,
  firstChance: 0.35,
  /** 바닥에 있다가 타워로 올라가기까지 (무작위 범위, ms) */
  everyMinMs: 45_000,
  everyMaxMs: 150_000,
  /** 타워 위에 머무는 시간 (무작위 범위, ms) */
  stayMinMs: 20_000,
  stayMaxMs: 45_000,
  /** 옮겨 가는 애니메이션 시간(ms) */
  moveMs: 700,
} as const;
// ───────────────────────────────────────────────

const between = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * 캣타워가 놓인 슬롯들 중 하나로 가끔 올라갔다가 내려온다.
 * 돌려주는 값: 지금 고양이가 앉아 있는 타워 슬롯 (바닥이면 null)
 */
export function useCatPerch(towerSlots: readonly SlotId[]) {
  const [perch, setPerch] = useState<SlotId | null>(null);
  const key = towerSlots.join(',');

  useEffect(() => {
    if (!key) return;
    const slots = key.split(',') as SlotId[];
    const { firstCheckMs, firstChance, everyMinMs, everyMaxMs, stayMinMs, stayMaxMs } = CAT_PERCH;
    let timer: ReturnType<typeof setTimeout>;
    const goUp = () => {
      setPerch(slots[Math.floor(Math.random() * slots.length)]);
      timer = setTimeout(goDown, between(stayMinMs, stayMaxMs));
    };
    const goDown = () => {
      setPerch(null);
      timer = setTimeout(goUp, between(everyMinMs, everyMaxMs));
    };
    timer = setTimeout(() => (Math.random() < firstChance ? goUp() : goDown()), firstCheckMs);
    return () => clearTimeout(timer);
  }, [key]);

  const current = perch && towerSlots.includes(perch) ? perch : null;

  /** 개발용: 바로 타워로 올리거나 내린다 */
  const togglePerch = () => setPerch(current ? null : (towerSlots[0] ?? null));

  return { perch: current, togglePerch };
}

import { useEffect, useRef, useState } from 'react';

import type { Point } from './cat-wander';
import type { SlotId } from './room-layout';

// ───────────────────────────────────────────────
// 고양이가 캣타워·선반으로 올라가 앉는 수치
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
  /** 옮겨 가는 애니메이션 시간(ms): 발판 하나를 뛰어오르는 시간 */
  moveMs: 700,
  /** 발판에 내려앉은 뒤 다음 발판으로 뛰기 전 잠깐 멈추는 시간(ms) */
  stepPauseMs: 250,
  /** 가장 높은 곳을 고를 확률 (나머지는 오를 수 있는 곳 중 아무 데나) */
  highestChance: 0.5,
} as const;
// ───────────────────────────────────────────────

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** 오를 수 있는 곳 중 하나: 가끔은 가장 높은 곳 (y가 작을수록 높다) */
function pickPerch(routes: Map<SlotId, Point[]>): SlotId | null {
  const slots = [...routes.keys()];
  if (!slots.length) return null;
  if (Math.random() < CAT_PERCH.highestChance) {
    const top = (slot: SlotId) => routes.get(slot)?.at(-1)?.y ?? 1;
    return slots.reduce((best, s) => (top(s) < top(best) ? s : best));
  }
  return slots[Math.floor(Math.random() * slots.length)];
}

/**
 * 캣타워·선반 중 하나로 가끔 올라갔다가 내려온다. routes: 오를 수 있는 곳과 밟고 가는 발판 (perchRoutes)
 * 돌려주는 값: 지금 올라가 있는 자리와 그 길 (바닥이면 null)
 */
export function useCatPerch(routes: Map<SlotId, Point[]>) {
  const [perch, setPerch] = useState<SlotId | null>(null);
  // 가구가 바뀌어 길이 달라질 때만 다시 정한다
  const key = [...routes.entries()].map(([s, r]) => `${s}:${r.length}`).join(',');
  const routesRef = useRef(routes);
  useEffect(() => {
    routesRef.current = routes;
  });

  useEffect(() => {
    if (!key) return;
    const { firstCheckMs, firstChance, everyMinMs, everyMaxMs, stayMinMs, stayMaxMs } = CAT_PERCH;
    let timer: ReturnType<typeof setTimeout>;
    const goUp = () => {
      setPerch(pickPerch(routesRef.current));
      timer = setTimeout(goDown, between(stayMinMs, stayMaxMs));
    };
    const goDown = () => {
      setPerch(null);
      timer = setTimeout(goUp, between(everyMinMs, everyMaxMs));
    };
    timer = setTimeout(() => (Math.random() < firstChance ? goUp() : goDown()), firstCheckMs);
    return () => clearTimeout(timer);
  }, [key]);

  const current = perch && routes.has(perch) ? perch : null;

  /** 개발용: 바로 가장 높은 곳으로 올리거나 내린다 */
  const togglePerch = () => {
    if (current) return setPerch(null);
    const slots = [...routes.keys()];
    const top = (slot: SlotId) => routes.get(slot)?.at(-1)?.y ?? 1;
    setPerch(slots.length ? slots.reduce((best, s) => (top(s) < top(best) ? s : best)) : null);
  };

  return { perch: current, route: current ? (routes.get(current) ?? null) : null, togglePerch };
}

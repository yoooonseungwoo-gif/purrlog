import { useCallback, useEffect, useRef, useState } from 'react';

import { en } from '@/i18n/en';

import { type Behavior, FACT_TOAST, pickFrom } from './fact-config';

export type FactToastState = { id: number; text: string } | null;

/**
 * 잠깐 떴다 사라지는 사실 카드.
 * - onBehavior: 고양이 행동 때. 확률과 쉬는 시간이 있다.
 * - showFact: 가구를 샀을 때처럼 꼭 보여 줄 때.
 */
export function useFactToast() {
  const [toast, setToast] = useState<FactToastState>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastShownAt = useRef(0);

  const showFact = useCallback((text: string | null) => {
    if (!text) return;
    if (hideTimer.current) clearTimeout(hideTimer.current);
    lastShownAt.current = Date.now();
    setToast({ id: Date.now(), text });
    hideTimer.current = setTimeout(() => setToast(null), FACT_TOAST.showMs);
  }, []);

  const onBehavior = useCallback(
    (behavior: Behavior) => {
      if (Date.now() - lastShownAt.current < FACT_TOAST.cooldownMs) return;
      if (Math.random() >= FACT_TOAST.chance[behavior]) return;
      showFact(pickFrom(en.behaviorFacts[behavior]));
    },
    [showFact],
  );

  const dismiss = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setToast(null);
  }, []);

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  return { toast, onBehavior, showFact, dismiss };
}

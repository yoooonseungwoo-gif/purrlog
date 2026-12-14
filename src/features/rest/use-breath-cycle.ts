import { useEffect, useState } from 'react';
import { cancelAnimation, Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { haptic } from '@/features/feedback/feedback';

export type BreathPhase = 'in' | 'out';

/**
 * 들숨 동안 이어지는 약한 진동: 아주 약한 진동을 이 간격(ms)으로 계속 울려 하나로 이어진 느낌을 낸다.
 * 짧을수록 더 매끄럽게 이어지고, 길수록 톡톡 끊어진다. 날숨 동안은 진동하지 않는다.
 */
export const INHALE_BUZZ_MS = 90;

/**
 * 들숨 → 날숨을 반복한다. 문구와 애니메이션이 같은 타이머로 움직여 어긋나지 않는다.
 * level: 0(다 내쉼) ~ 1(다 들이쉼). 들숨 동안만 약한 진동이 이어진다 (진동 = 들이쉬기, 멈춤 = 내쉬기).
 */
export function useBreathCycle(running: boolean, inhaleMs: number, exhaleMs: number) {
  const level = useSharedValue(0);
  const [phase, setPhase] = useState<BreathPhase>('in');

  useEffect(() => {
    if (!running) return;
    let timer: ReturnType<typeof setTimeout>;
    let buzz: ReturnType<typeof setInterval> | undefined;
    const stopBuzz = () => {
      if (buzz) clearInterval(buzz);
      buzz = undefined;
    };
    const ease = Easing.inOut(Easing.sin);
    const breatheIn = () => {
      setPhase('in');
      haptic.soft();
      buzz = setInterval(haptic.soft, INHALE_BUZZ_MS);
      level.value = withTiming(1, { duration: inhaleMs, easing: ease });
      timer = setTimeout(breatheOut, inhaleMs);
    };
    const breatheOut = () => {
      setPhase('out');
      stopBuzz();
      level.value = withTiming(0, { duration: exhaleMs, easing: ease });
      timer = setTimeout(breatheIn, exhaleMs);
    };
    breatheIn();
    return () => {
      clearTimeout(timer);
      stopBuzz();
      cancelAnimation(level);
      level.value = withTiming(0, { duration: 600 });
    };
  }, [running, inhaleMs, exhaleMs, level]);

  return { phase, level };
}

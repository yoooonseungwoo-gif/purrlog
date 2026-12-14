import { useEffect, useState } from 'react';

// ───────────────────────────────────────────────
// 공부 중 고양이 연출 수치
// ───────────────────────────────────────────────
export const STUDY_CAT = {
  /** 이만큼 진행된 뒤부터 가끔 졸기 시작 (0.5 = 절반) */
  dozeFromProgress: 0.5,
  /** 조는 간격 (실제 시간, ms) */
  dozeEveryMinMs: 8000,
  dozeEveryMaxMs: 15000,
  /** 한 번 조는 시간(ms) */
  dozeMs: 2500,
} as const;
// ───────────────────────────────────────────────

/** enabled인 동안 무작위 간격으로 잠깐 true가 된다 (공부하다 꾸벅) */
export function useDozing(enabled: boolean) {
  const [dozing, setDozing] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const { dozeEveryMinMs, dozeEveryMaxMs, dozeMs } = STUDY_CAT;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const wait = dozeEveryMinMs + Math.random() * (dozeEveryMaxMs - dozeEveryMinMs);
      timer = setTimeout(() => {
        setDozing(true);
        timer = setTimeout(() => {
          setDozing(false);
          schedule();
        }, dozeMs);
      }, wait);
    };
    schedule();
    return () => {
      clearTimeout(timer);
      setDozing(false);
    };
  }, [enabled]);
  return enabled && dozing;
}

import { useEffect, useState } from 'react';

const nowMs = () => Date.now();

/** intervalMs마다 바뀌는 현재 시각 (포만감처럼 천천히 변하는 값 표시용) */
export function useNow(intervalMs: number) {
  const [now, setNow] = useState(nowMs);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

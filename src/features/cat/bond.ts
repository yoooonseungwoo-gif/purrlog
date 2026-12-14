import { ECONOMY } from '@/config/economy';

export type Bond = {
  /** 1부터 */
  level: number;
  /** 이번 레벨에서 모은 하트 */
  into: number;
  /** 이번 레벨에서 다음 레벨까지 필요한 하트 */
  need: number;
  /** 0~1 */
  progress: number;
};

/** 모은 하트(affection)로 친밀도 레벨과 다음 레벨까지의 진행 */
export function bondOf(hearts: number): Bond {
  const { levelHearts, afterLast } = ECONOMY.bond;
  let left = Math.max(0, Math.floor(hearts));
  let level = 1;
  for (;;) {
    const need = levelHearts[level - 1] ?? afterLast;
    if (left < need) return { level, into: left, need, progress: left / need };
    left -= need;
    level += 1;
  }
}

import { ECONOMY } from '@/config/economy';

export type FoodKind = keyof typeof ECONOMY.food;

const HOUR_MS = 60 * 60 * 1000;

/** 저장된 포만감과 그 시각으로 지금 포만감을 계산 (앱이 꺼져 있던 시간 포함) */
export function currentFullness(stored: number, storedAt: number, now: number): number {
  const hours = Math.max(0, now - storedAt) / HOUR_MS;
  const value = stored - hours * ECONOMY.fullness.decayPerHour;
  return Math.min(ECONOMY.fullness.max, Math.max(0, value));
}

export const isHungry = (fullness: number) => fullness < ECONOMY.fullness.hungryBelow;
export const isFull = (fullness: number) => fullness >= ECONOMY.fullness.fullAt;

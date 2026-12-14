import { en } from '@/i18n/en';

// ───────────────────────────────────────────────
// 고양이 말풍선 수치
// ───────────────────────────────────────────────
export const CAT_TALK = {
  /** 말풍선이 떠 있는 시간(ms) */
  showMs: 1000,
  /** 고양이를 탭했을 때 말풍선이 나올 확률 (0.3 = 서너 번에 한 번) */
  tapBubbleChance: 0.3,
  /** 이만큼(시간) 넘게 안 들어왔으면 '오랜만' 인사 */
  welcomeBackHours: 12,
  /** Treats를 받은 뒤 이 시간(ms) 안에 Room을 보면 축하 */
  treatsFreshMs: 10 * 60_000,
  /** 아침·밤 시간대 (시) */
  morningFromHour: 5,
  morningToHour: 11,
  nightFromHour: 20,
  nightToHour: 5,
  /** 저절로 말하는 간격 (무작위 범위, ms) */
  idleMinMs: 45_000,
  idleMaxMs: 120_000,
  /** 말할 때 meow 소리를 낼 확률 (0~1). 반가운 순간은 꼭, 평소엔 가끔 */
  meowChance: {
    welcomeBack: 1,
    treats: 1,
    hungry: 0.6,
    morning: 0.4,
    night: 0.25,
    anytime: 0.3,
  } satisfies Record<keyof typeof en.catLines, number>,
  /** 저절로 말할 때는 이 배율만큼 덜 운다 (조용히 혼잣말) */
  meowIdleFactor: 0.5,
  /** 연달아 탭해도 이 시간(ms) 안에는 다시 울지 않는다 */
  meowCooldownMs: 2500,
} as const;
// ───────────────────────────────────────────────

export type Situation = keyof typeof en.catLines;

/** 시간대 인사. 낮이면 null */
export function timeGreeting(hour: number): Situation | null {
  const t = CAT_TALK;
  if (hour >= t.morningFromHour && hour < t.morningToHour) return 'morning';
  if (hour >= t.nightFromHour || hour < t.nightToHour) return 'night';
  return null;
}

let lastLine = '';

/** 상황에 맞는 대사 하나. 바로 전에 나온 대사는 다시 고르지 않는다 */
export function pickLine(situation: Situation): string {
  const pool = en.catLines[situation].filter((l) => l !== lastLine);
  const line = pool[Math.floor(Math.random() * pool.length)];
  lastLine = line;
  return line;
}

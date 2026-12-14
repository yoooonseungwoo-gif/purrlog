/**
 * 집중 타이머 계산. 남은 시간은 저장된 시작 시각으로 계산한다
 * (setInterval 횟수로 세면 폰이 잠기거나 앱이 멈출 때 틀어진다).
 */
import { ECONOMY } from '@/config/economy';

export type FocusSession = {
  /** 목표 시간 (분) */
  minutes: number;
  /** 시작 시각 (Date.now()) */
  startedAt: number;
  /** 시간 배율. 1 = 실제 시간, 60 = 개발용 60배속 */
  speed: number;
  /** 앱이 백그라운드로 간 시각. 앱 안에 있으면 null */
  backgroundAt: number | null;
};

export type FocusVerdict = 'running' | 'done' | 'failed';

/** 타이머가 끝나는 실제 시각 */
export function focusEndsAt(s: FocusSession): number {
  return s.startedAt + (s.minutes * 60_000) / s.speed;
}

/** 화면에 보여줄 남은 시간(ms, 배율 적용) */
export function focusRemainingMs(s: FocusSession, now: number): number {
  return Math.max(0, focusEndsAt(s) - now) * s.speed;
}

/**
 * 지금 상태 판정.
 * 백그라운드에 있던 시간이 허용 시간을 넘었으면 실패. 단, 백그라운드에 있는 동안
 * 타이머가 끝났다면 끝나기 전까지만 센다.
 */
export function judgeFocus(s: FocusSession, now: number): FocusVerdict {
  const endsAt = focusEndsAt(s);
  if (s.backgroundAt !== null && s.backgroundAt < endsAt) {
    const away = Math.min(now, endsAt) - s.backgroundAt;
    if (away > ECONOMY.focusBackgroundGraceSeconds * 1000) return 'failed';
  }
  return now >= endsAt ? 'done' : 'running';
}

/**
 * 실제로 집중한 분 (배율 적용, 내림). 앱을 나가 있었다면 나간 순간까지만 센다.
 * 목표 시간을 넘지 않는다.
 */
export function focusedMinutes(s: FocusSession, now: number): number {
  const until = Math.min(s.backgroundAt ?? now, now, focusEndsAt(s));
  const minutes = Math.floor(((until - s.startedAt) * s.speed) / 60_000);
  return Math.max(0, Math.min(s.minutes, minutes));
}

/** 1:05:09 / 24:59 */
export function formatRemaining(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`;
}

export function clampFocusMinutes(minutes: number): number {
  const { min, max } = ECONOMY.focusTime;
  return Math.min(max, Math.max(min, Math.round(minutes)));
}

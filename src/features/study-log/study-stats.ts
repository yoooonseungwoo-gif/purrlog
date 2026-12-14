import type { StudySession } from '@/store/game-store';
import { todayKey } from '@/utils/date';

/** 주의 시작 요일: 1 = 월요일 (0이면 일요일) */
export const WEEK_STARTS_ON = 1;
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** 날짜('YYYY-MM-DD')별 공부한 분 */
export function minutesByDate(sessions: readonly StudySession[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of sessions) map.set(s.date, (map.get(s.date) ?? 0) + s.minutes);
  return map;
}

export type WeekDay = { key: string; label: string; minutes: number; isToday: boolean; isFuture: boolean };

/** 이번 주 7일 (월~일) */
export function thisWeek(byDate: Map<string, number>, now: Date): WeekDay[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const offset = (today.getDay() - WEEK_STARTS_ON + 7) % 7;
  const start = addDays(today, -offset);
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    const key = todayKey(d);
    return {
      key,
      label: DAY_LABELS[d.getDay()],
      minutes: byDate.get(key) ?? 0,
      isToday: i === offset,
      isFuture: i > offset,
    };
  });
}

/**
 * 연속 공부 일수. 오늘 아직 안 했으면 어제까지 이어진 날을 센다 (오늘은 아직 기회가 있으니까).
 * studiedToday: 오늘 했는지
 */
export function currentStreak(byDate: Map<string, number>, now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const studiedToday = (byDate.get(todayKey(today)) ?? 0) > 0;
  let day = studiedToday ? today : addDays(today, -1);
  let days = 0;
  while ((byDate.get(todayKey(day)) ?? 0) > 0) {
    days++;
    day = addDays(day, -1);
  }
  return { days, studiedToday };
}

/** 25 → "25m", 85 → "1h 25m", 120 → "2h" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

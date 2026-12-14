import type { StudySession } from '@/store/game-store';
import { todayKey } from '@/utils/date';

/** 주의 시작 요일: 1 = 월요일 (0이면 일요일) */
export const WEEK_STARTS_ON = 1;
export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export type Period = 'day' | 'week' | 'month' | 'year';

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() - WEEK_STARTS_ON + 7) % 7));

/** 날짜('YYYY-MM-DD')별 분 */
export function minutesByDate(sessions: readonly StudySession[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of sessions) map.set(s.date, (map.get(s.date) ?? 0) + s.minutes);
  return map;
}

/** 지금 기준으로 offset만큼 앞(음수)·뒤로 옮긴 기간의 기준 날짜 */
export function periodAnchor(period: Period, offset: number, now: Date): Date {
  const today = startOfDay(now);
  switch (period) {
    case 'day':
      return addDays(today, offset);
    case 'week':
      return addDays(startOfWeek(today), offset * 7);
    case 'month':
      return new Date(today.getFullYear(), today.getMonth() + offset, 1);
    case 'year':
      return new Date(today.getFullYear() + offset, 0, 1);
  }
}

/** 기간 이름: "Today", "Mon, Dec 8", "This week", "Dec 1 – 7", "December 2026", "2026" */
export function periodLabel(period: Period, offset: number, anchor: Date): string {
  const md = (d: Date) => `${MONTH_LABELS[d.getMonth()]} ${d.getDate()}`;
  switch (period) {
    case 'day':
      if (offset === 0) return 'Today';
      if (offset === -1) return 'Yesterday';
      return `${DAY_LABELS[anchor.getDay()]}, ${md(anchor)}`;
    case 'week': {
      if (offset === 0) return 'This week';
      if (offset === -1) return 'Last week';
      const end = addDays(anchor, 6);
      const tail = end.getMonth() === anchor.getMonth() ? String(end.getDate()) : md(end);
      return `${md(anchor)} – ${tail}`;
    }
    case 'month':
      return `${MONTH_NAMES[anchor.getMonth()]} ${anchor.getFullYear()}`;
    case 'year':
      return String(anchor.getFullYear());
  }
}

/** 기간에 들어가는 날짜인지 */
export function inPeriod(period: Period, anchor: Date, dateKey: string): boolean {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  switch (period) {
    case 'day':
      return dateKey === todayKey(anchor);
    case 'week':
      return date >= anchor && date < addDays(anchor, 7);
    case 'month':
      return y === anchor.getFullYear() && m - 1 === anchor.getMonth();
    case 'year':
      return y === anchor.getFullYear();
  }
}

export type DayCell = { key: string; label: string; focus: number; rest: number; isToday: boolean; isFuture: boolean };

/** 한 주 7일 */
export function weekDays(
  focus: Map<string, number>,
  rest: Map<string, number>,
  start: Date,
  now: Date,
): DayCell[] {
  const todayKeyNow = todayKey(now);
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    const key = todayKey(d);
    return {
      key,
      label: DAY_LABELS[d.getDay()],
      focus: focus.get(key) ?? 0,
      rest: rest.get(key) ?? 0,
      isToday: key === todayKeyNow,
      isFuture: d > now,
    };
  });
}

export type MonthCell = DayCell & { day: number };

/** 한 달 달력: 주 단위 줄로 (앞뒤 빈 칸은 null) */
export function monthGrid(
  focus: Map<string, number>,
  rest: Map<string, number>,
  first: Date,
  now: Date,
): (MonthCell | null)[][] {
  const todayKeyNow = todayKey(now);
  const lead = (first.getDay() - WEEK_STARTS_ON + 7) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (MonthCell | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= days; day++) {
    const d = new Date(first.getFullYear(), first.getMonth(), day);
    const key = todayKey(d);
    cells.push({
      key,
      day,
      label: String(day),
      focus: focus.get(key) ?? 0,
      rest: rest.get(key) ?? 0,
      isToday: key === todayKeyNow,
      isFuture: d > now,
    });
  }
  while (cells.length % 7) cells.push(null);
  const rows: (MonthCell | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

/** 한 해 12달 */
export function yearMonths(
  sessionsFocus: readonly StudySession[],
  sessionsRest: readonly StudySession[],
  year: number,
  now: Date,
): DayCell[] {
  const sum = (list: readonly StudySession[], month: number) => {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    return list.reduce((t, s) => (s.date.startsWith(prefix) ? t + s.minutes : t), 0);
  };
  return MONTH_LABELS.map((label, m) => ({
    key: `${year}-${m}`,
    label: label.slice(0, 1),
    focus: sum(sessionsFocus, m),
    rest: sum(sessionsRest, m),
    isToday: year === now.getFullYear() && m === now.getMonth(),
    isFuture: new Date(year, m, 1) > now,
  }));
}

/**
 * 연속 공부 일수. 오늘 아직 안 했으면 어제까지 이어진 날을 센다 (오늘은 아직 기회가 있으니까).
 * studiedToday: 오늘 했는지
 */
export function currentStreak(byDate: Map<string, number>, now: Date) {
  const today = startOfDay(now);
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

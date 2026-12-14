import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { en } from '@/i18n/en';
import { type StudySession, useGameStore } from '@/store/game-store';
import { todayKey } from '@/utils/date';

import {
  currentStreak,
  type DayCell,
  formatMinutes,
  inPeriod,
  minutesByDate,
  monthGrid,
  type Period,
  periodAnchor,
  periodLabel,
  DAY_LABELS,
  WEEK_STARTS_ON,
  weekDays,
  yearMonths,
} from './activity-stats';

/** 막대 그래프 높이(px)와, 기록이 적을 때 막대가 너무 커 보이지 않게 하는 최소 눈금(분) */
const CHART_HEIGHT = 160;
const CHART_MIN_SCALE_MINUTES = { week: 60, year: 600 };
/** 달력에서 가장 진하게 칠하는 하루 시간(분). 이보다 많아도 같은 색 */
const CALENDAR_FULL_MINUTES = 120;

/** 색: 공부(Focus)와 명상(Meditation) */
const COLORS = {
  focus: '#F2C79D',
  focusNow: '#E8964A',
  rest: '#C9BEF0',
  restNow: '#8E7CD6',
};

const PERIODS: { id: Period; label: string }[] = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
];

const nowDate = () => new Date();

export function ActivityLogScreen() {
  const sessions = useGameStore((s) => s.studySessions);
  const restSessions = useGameStore((s) => s.restSessions);
  // 화면을 연 시점 기준 (자정을 넘겨 켜 두면 다시 열 때 바뀐다)
  const [now] = useState(nowDate);
  const [period, setPeriod] = useState<Period>('week');
  /** 0 = 지금 기간, -1 = 바로 전 기간 … */
  const [offset, setOffset] = useState(0);

  const focusByDate = minutesByDate(sessions);
  const restByDate = minutesByDate(restSessions);
  const today = focusByDate.get(todayKey(now)) ?? 0;
  const restToday = restByDate.get(todayKey(now)) ?? 0;
  const total = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const restTotal = restSessions.reduce((sum, s) => sum + s.minutes, 0);
  const streak = currentStreak(focusByDate, now);

  const anchor = periodAnchor(period, offset, now);
  const sumIn = (list: readonly StudySession[]) =>
    list.reduce((t, s) => (inPeriod(period, anchor, s.date) ? t + s.minutes : t), 0);
  const focusSum = sumIn(sessions);
  const restSum = sumIn(restSessions);

  const message =
    streak.days > 0
      ? streak.studiedToday
        ? en.streak.today(streak.days)
        : en.streak.notYetToday(streak.days)
      : sessions.length > 0
        ? en.streak.welcomeBack
        : en.streak.none;

  const choosePeriod = (p: Period) => {
    setPeriod(p);
    setOffset(0);
  };
  /** 달력에서 날짜를 누르면 그날 보기로 */
  const openDay = (dateKey: string) => {
    const [y, m, d] = dateKey.split('-').map(Number);
    const today0 = periodAnchor('day', 0, now).getTime();
    const diff = Math.round((new Date(y, m - 1, d).getTime() - today0) / 86_400_000);
    setPeriod('day');
    setOffset(diff);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BackHeader title="Activity log" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statsRow}>
          <Stat label="Focus today" value={formatMinutes(today)} />
          <Stat label="Focus total" value={formatMinutes(total)} />
          <Stat label="Streak" value={`${streak.days} ${streak.days === 1 ? 'day' : 'days'}`} />
        </View>

        <View
          style={styles.restRow}
          accessible
          accessibilityLabel={`Meditation today ${formatMinutes(restToday)}, total ${formatMinutes(restTotal)}`}>
          <View style={[styles.dot, { backgroundColor: COLORS.restNow }]} />
          <Text style={styles.restLabel}>Meditation</Text>
          <Text style={styles.restValue}>Today {formatMinutes(restToday)}</Text>
          <Text style={styles.restValue}>Total {formatMinutes(restTotal)}</Text>
        </View>

        <Text style={styles.message}>{message}</Text>

        <View style={styles.segment} accessibilityRole="tablist">
          {PERIODS.map((p) => {
            const on = period === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => choosePeriod(p.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.segmentItem, on && styles.segmentOn]}>
                <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.card}>
          <View style={styles.navRow}>
            <NavButton label="‹" hint="Previous" onPress={() => setOffset((o) => o - 1)} />
            <Text style={styles.cardTitle}>{periodLabel(period, offset, anchor)}</Text>
            <NavButton label="›" hint="Next" disabled={offset >= 0} onPress={() => setOffset((o) => o + 1)} />
          </View>

          <View style={styles.legend}>
            <View style={[styles.dot, { backgroundColor: COLORS.focusNow }]} />
            <Text style={styles.legendText}>Focus {formatMinutes(focusSum)}</Text>
            <View style={[styles.dot, styles.legendGap, { backgroundColor: COLORS.restNow }]} />
            <Text style={styles.legendText}>Meditation {formatMinutes(restSum)}</Text>
            <Text style={styles.legendTotal}>{formatMinutes(focusSum + restSum)}</Text>
          </View>

          {period === 'day' && (
            <DayList
              focus={sessions.filter((s) => s.date === todayKey(anchor))}
              rest={restSessions.filter((s) => s.date === todayKey(anchor))}
            />
          )}
          {period === 'week' && (
            <BarChart
              bars={weekDays(focusByDate, restByDate, anchor, now)}
              minScale={CHART_MIN_SCALE_MINUTES.week}
            />
          )}
          {period === 'month' && (
            <Calendar rows={monthGrid(focusByDate, restByDate, anchor, now)} onPick={openDay} />
          )}
          {period === 'year' && (
            <BarChart
              bars={yearMonths(sessions, restSessions, anchor.getFullYear(), now)}
              minScale={CHART_MIN_SCALE_MINUTES.year}
              compactValues
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function NavButton({
  label,
  hint,
  disabled = false,
  onPress,
}: {
  label: string;
  hint: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={hint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
      <Text style={[styles.navText, disabled && styles.navTextOff]}>{label}</Text>
    </Pressable>
  );
}

/** 하루: 그날 한 활동 목록 */
function DayList({ focus, rest }: { focus: readonly StudySession[]; rest: readonly StudySession[] }) {
  const items = [
    ...focus.map((s) => ({ kind: 'Focus' as const, ...s })),
    ...rest.map((s) => ({ kind: 'Meditation' as const, ...s })),
  ];
  if (items.length === 0) return <Text style={styles.empty}>Nothing logged this day.</Text>;
  return (
    <View style={styles.dayList}>
      {items.map((s, i) => (
        <View key={i} style={styles.dayItem}>
          <View
            style={[styles.dot, { backgroundColor: s.kind === 'Focus' ? COLORS.focusNow : COLORS.restNow }]}
          />
          <Text style={styles.dayKind}>{s.kind}</Text>
          {s.pomodoro && <Text style={styles.dayNote}>pomodoro</Text>}
          {s.completed === false && <Text style={styles.dayNote}>ended early</Text>}
          <Text style={styles.dayMinutes}>{formatMinutes(s.minutes)}</Text>
        </View>
      ))}
    </View>
  );
}

/** 주·해 막대: 아래가 공부, 위가 명상 */
function BarChart({
  bars,
  minScale,
  compactValues = false,
}: {
  bars: DayCell[];
  minScale: number;
  /** 막대 위 숫자를 시간 단위로 짧게 (해 보기) */
  compactValues?: boolean;
}) {
  const scale = Math.max(minScale, ...bars.map((d) => d.focus + d.rest));
  const height = (m: number) => (m > 0 ? Math.max(4, (m / scale) * CHART_HEIGHT) : 0);
  const valueText = (m: number) =>
    m <= 0 ? '' : compactValues ? `${Math.round(m / 6) / 10}h`.replace('.0h', 'h') : formatMinutes(m);
  return (
    <View
      style={styles.chart}
      accessible
      accessibilityLabel={bars
        .map((d) => `${d.label} focus ${formatMinutes(d.focus)}, meditation ${formatMinutes(d.rest)}`)
        .join(', ')}>
      {bars.map((d) => {
        const sum = d.focus + d.rest;
        return (
          <View key={d.key} style={styles.column}>
            <Text style={[styles.barValue, d.isToday && styles.barValueNow]} numberOfLines={1}>
              {valueText(sum)}
            </Text>
            <View style={styles.track}>
              <View
                style={{ height: height(d.rest), backgroundColor: d.isToday ? COLORS.restNow : COLORS.rest }}
              />
              <View
                style={{ height: height(d.focus), backgroundColor: d.isToday ? COLORS.focusNow : COLORS.focus }}
              />
            </View>
            <Text style={[styles.barLabel, d.isToday && styles.barLabelNow, d.isFuture && styles.barLabelFuture]}>
              {d.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const WEEKDAY_HEADER = Array.from({ length: 7 }, (_, i) => DAY_LABELS[(i + WEEK_STARTS_ON) % 7].slice(0, 2));

/** 달: 날짜 칸을 한 시간만큼 진하게 칠한다. 누르면 그날 보기 */
function Calendar({
  rows,
  onPick,
}: {
  rows: ReturnType<typeof monthGrid>;
  onPick: (dateKey: string) => void;
}) {
  return (
    <View style={styles.calendar}>
      <View style={styles.calRow}>
        {WEEKDAY_HEADER.map((d) => (
          <Text key={d} style={styles.calHead}>
            {d}
          </Text>
        ))}
      </View>
      {rows.map((row, r) => (
        <View key={r} style={styles.calRow}>
          {row.map((c, i) => {
            if (!c) return <View key={i} style={styles.calCell} />;
            const sum = c.focus + c.rest;
            const level = Math.min(1, sum / CALENDAR_FULL_MINUTES);
            // 명상이 더 많은 날은 보라, 아니면 주황
            const restMore = c.rest > c.focus;
            const bg =
              sum === 0
                ? '#F6F0E9'
                : restMore
                  ? `rgba(142,124,214,${0.2 + level * 0.8})`
                  : `rgba(232,150,74,${0.2 + level * 0.8})`;
            return (
              <Pressable
                key={c.key}
                onPress={() => onPick(c.key)}
                disabled={c.isFuture}
                accessibilityRole="button"
                accessibilityLabel={`${c.day}, focus ${formatMinutes(c.focus)}, meditation ${formatMinutes(c.rest)}`}
                style={[styles.calCell, styles.calDay, { backgroundColor: bg }, c.isToday && styles.calToday]}>
                <Text style={[styles.calText, level > 0.55 && styles.calTextOnDark, c.isFuture && styles.calFuture]}>
                  {c.day}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 14 },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EFE6DB',
  },
  statValue: { fontSize: 20, fontWeight: '800', color: '#3B2A22', fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 12, fontWeight: '600', color: '#8A7A6C' },
  message: { textAlign: 'center', fontSize: 14, fontWeight: '600', color: '#B4612A' },
  restRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#F4F1FC',
    borderWidth: 1,
    borderColor: '#E2DCF6',
  },
  restLabel: { flex: 1, fontSize: 14, fontWeight: '700', color: '#5B4BA8' },
  restValue: { fontSize: 13, fontWeight: '700', color: '#5B4BA8', fontVariant: ['tabular-nums'] },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 12, backgroundColor: '#EFE6DB' },
  segmentItem: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segmentOn: { backgroundColor: '#fff' },
  segmentText: { fontSize: 14, fontWeight: '700', color: '#8A7A6C' },
  segmentTextOn: { color: '#3B2A22' },
  card: {
    padding: 16,
    gap: 12,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EFE6DB',
  },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navButton: { width: 36, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  navText: { fontSize: 24, fontWeight: '700', color: '#3B2A22', lineHeight: 28 },
  navTextOff: { color: '#D6CEC5' },
  pressed: { opacity: 0.6 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#3B2A22' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendGap: { marginLeft: 10 },
  legendText: { fontSize: 12, fontWeight: '600', color: '#8A7A6C' },
  legendTotal: { marginLeft: 'auto', fontSize: 13, fontWeight: '800', color: '#3B2A22' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  empty: { textAlign: 'center', paddingVertical: 24, fontSize: 14, color: '#A89A8C' },
  dayList: { gap: 8 },
  dayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FBF7F2',
  },
  dayKind: { fontSize: 14, fontWeight: '700', color: '#3B2A22' },
  dayNote: { fontSize: 12, color: '#A89A8C' },
  dayMinutes: {
    marginLeft: 'auto',
    fontSize: 14,
    fontWeight: '800',
    color: '#3B2A22',
    fontVariant: ['tabular-nums'],
  },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  column: { flex: 1, alignItems: 'center', gap: 6 },
  barValue: { fontSize: 10, fontWeight: '700', color: '#8A7A6C', height: 14 },
  barValueNow: { color: '#B4612A' },
  track: {
    width: '70%',
    height: CHART_HEIGHT,
    justifyContent: 'flex-end',
    borderRadius: 6,
    backgroundColor: '#F6F0E9',
    overflow: 'hidden',
  },
  barLabel: { fontSize: 12, fontWeight: '600', color: '#8A7A6C' },
  barLabelNow: { color: '#B4612A', fontWeight: '800' },
  barLabelFuture: { color: '#C9BFB4' },
  calendar: { gap: 6 },
  calRow: { flexDirection: 'row', gap: 6 },
  calHead: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#A89A8C' },
  calCell: { flex: 1, aspectRatio: 1 },
  calDay: { borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  calToday: { borderWidth: 2, borderColor: '#3B2A22' },
  calText: { fontSize: 13, fontWeight: '700', color: '#5A4636' },
  calTextOnDark: { color: '#fff' },
  calFuture: { color: '#D6CEC5' },
});

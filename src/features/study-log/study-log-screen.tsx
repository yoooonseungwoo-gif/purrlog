import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/back-header';
import { en } from '@/i18n/en';
import { useGameStore } from '@/store/game-store';

import { currentStreak, formatMinutes, minutesByDate, thisWeek } from './study-stats';

/** 막대 그래프 높이(px)와, 공부가 적은 주에도 막대가 너무 커 보이지 않게 하는 최소 눈금(분) */
const CHART_HEIGHT = 160;
const CHART_MIN_SCALE_MINUTES = 60;

const nowDate = () => new Date();

export function StudyLogScreen() {
  const sessions = useGameStore((s) => s.studySessions);
  // 화면을 연 시점 기준 (자정을 넘겨 켜 두면 다시 열 때 바뀐다)
  const [now] = useState(nowDate);

  const byDate = minutesByDate(sessions);
  const week = thisWeek(byDate, now);
  const today = week.find((d) => d.isToday)?.minutes ?? 0;
  const total = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const weekTotal = week.reduce((sum, d) => sum + d.minutes, 0);
  const streak = currentStreak(byDate, now);
  const scale = Math.max(CHART_MIN_SCALE_MINUTES, ...week.map((d) => d.minutes));

  const message =
    streak.days > 0
      ? streak.studiedToday
        ? en.streak.today(streak.days)
        : en.streak.notYetToday(streak.days)
      : sessions.length > 0
        ? en.streak.welcomeBack
        : en.streak.none;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BackHeader title="Study log" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statsRow}>
          <Stat label="Today" value={formatMinutes(today)} />
          <Stat label="Total" value={formatMinutes(total)} />
          <Stat label="Streak" value={`${streak.days} ${streak.days === 1 ? 'day' : 'days'}`} />
        </View>

        <Text style={styles.message}>{message}</Text>

        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>This week</Text>
            <Text style={styles.cardSub}>{formatMinutes(weekTotal)}</Text>
          </View>
          <View
            style={styles.chart}
            accessible
            accessibilityLabel={week.map((d) => `${d.label} ${formatMinutes(d.minutes)}`).join(', ')}>
            {week.map((d) => {
              const h = d.minutes > 0 ? Math.max(4, (d.minutes / scale) * CHART_HEIGHT) : 0;
              return (
                <View key={d.key} style={styles.column}>
                  <Text style={[styles.barValue, d.isToday && styles.barValueToday]}>
                    {d.minutes > 0 ? formatMinutes(d.minutes) : ''}
                  </Text>
                  <View style={styles.track}>
                    <View style={[styles.bar, { height: h }, d.isToday && styles.barToday]} />
                  </View>
                  <Text style={[styles.dayLabel, d.isToday && styles.dayToday, d.isFuture && styles.dayFuture]}>
                    {d.label}
                  </Text>
                </View>
              );
            })}
          </View>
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
  card: {
    padding: 16,
    gap: 12,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EFE6DB',
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#3B2A22' },
  cardSub: { fontSize: 13, fontWeight: '700', color: '#8A7A6C' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  column: { flex: 1, alignItems: 'center', gap: 6 },
  barValue: { fontSize: 10, fontWeight: '700', color: '#8A7A6C', height: 14 },
  barValueToday: { color: '#B4612A' },
  track: {
    width: '70%',
    height: CHART_HEIGHT,
    justifyContent: 'flex-end',
    borderRadius: 6,
    backgroundColor: '#F6F0E9',
    overflow: 'hidden',
  },
  bar: { width: '100%', borderRadius: 6, backgroundColor: '#F2C79D' },
  barToday: { backgroundColor: '#E8964A' },
  dayLabel: { fontSize: 12, fontWeight: '600', color: '#8A7A6C' },
  dayToday: { color: '#B4612A', fontWeight: '800' },
  dayFuture: { color: '#C9BFB4' },
});

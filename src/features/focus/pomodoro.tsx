/**
 * 포모도로: 집중과 휴식을 번갈아 정해진 회차만큼.
 * 집중 회차는 보통 집중 타이머(focusSession)를 그대로 쓰고, 여기서는 세트 고르기와 회차 점을 그린다.
 * 쉬는 시간·회차 사이·결과는 방 화면(room-activity.tsx)에서 보여 준다. 수치는 economy.ts의 ECONOMY.pomodoro.
 */
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ECONOMY, studyReward } from '@/config/economy';
import { formatMinutes } from '@/features/activity-log/activity-stats';
import type { PomodoroPlan, PomodoroRun } from '@/store/game-store';


const DAILY_LIMIT_MESSAGE = 'Daily treat limit reached';
const ACCENT = '#E8964A';

export type PomodoroPresetId = keyof typeof ECONOMY.pomodoro.presets | 'custom';

export const POMODORO_PRESETS: { id: PomodoroPresetId; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'deep', label: 'Deep' },
  { id: 'custom', label: 'Custom' },
];

/** 세트 전체 시간(분): 집중 × 회차 + 회차 사이 휴식 + 마지막 긴 휴식 */
export function pomodoroTotalMinutes(p: PomodoroPlan) {
  return p.focusMinutes * p.rounds + p.breakMinutes * (p.rounds - 1) + p.longBreakMinutes;
}

/** 모든 회차를 끝냈을 때 받는 Treats (하루 상한 적용) */
export function pomodoroRewardPreview(p: PomodoroPlan, capLeft: number) {
  const full = studyReward(p.focusMinutes) * p.rounds + ECONOMY.pomodoro.setBonusTreats;
  return Math.min(full, capLeft);
}

export function defaultCustomPlan(): PomodoroPlan {
  const { focusMinutes, breakMinutes, rounds } = ECONOMY.pomodoro.presets.classic;
  return { focusMinutes, breakMinutes, rounds, longBreakMinutes: ECONOMY.pomodoro.custom.longBreakMinutes };
}

export function planFor(id: PomodoroPresetId, custom: PomodoroPlan): PomodoroPlan {
  return id === 'custom' ? custom : { ...ECONOMY.pomodoro.presets[id] };
}

// ── 세트 고르기 (Study 탭 준비 화면) ──

export function PomodoroSetup({
  presetId,
  onPreset,
  custom,
  onCustom,
  capLeft,
}: {
  presetId: PomodoroPresetId;
  onPreset: (id: PomodoroPresetId) => void;
  custom: PomodoroPlan;
  onCustom: (p: PomodoroPlan) => void;
  capLeft: number;
}) {
  const plan = planFor(presetId, custom);
  const reward = pomodoroRewardPreview(plan, capLeft);
  const range = ECONOMY.pomodoro.custom;
  return (
    <View style={styles.setup}>
      <View style={styles.row}>
        {POMODORO_PRESETS.map((p) => {
          const on = presetId === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => onPreset(p.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{p.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {presetId === 'custom' && (
        <View style={styles.customBox}>
          <MiniStepper
            label="Focus"
            value={custom.focusMinutes}
            unit="min"
            {...range.focusMinutes}
            onChange={(v) => onCustom({ ...custom, focusMinutes: v })}
          />
          <MiniStepper
            label="Break"
            value={custom.breakMinutes}
            unit="min"
            {...range.breakMinutes}
            onChange={(v) => onCustom({ ...custom, breakMinutes: v })}
          />
          <MiniStepper
            label="Rounds"
            value={custom.rounds}
            unit=""
            {...range.rounds}
            onChange={(v) => onCustom({ ...custom, rounds: v })}
          />
        </View>
      )}

      <Text style={styles.planText}>
        {plan.focusMinutes} + {plan.breakMinutes} × {plan.rounds} · about{' '}
        {formatMinutes(pomodoroTotalMinutes(plan))}
      </Text>
      <Text style={styles.sub}>
        {reward > 0
          ? `Up to +${reward} Treats (incl. +${ECONOMY.pomodoro.setBonusTreats} set bonus)`
          : DAILY_LIMIT_MESSAGE}
      </Text>
    </View>
  );
}

function MiniStepper({
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <View style={styles.miniRow}>
      <Text style={styles.miniLabel}>{label}</Text>
      <Pressable
        onPress={() => set(value - step)}
        disabled={value <= min}
        accessibilityLabel={`${label} less`}
        style={[styles.miniButton, value <= min && styles.disabled]}>
        <Text style={styles.miniButtonText}>−</Text>
      </Pressable>
      <Text style={styles.miniValue}>
        {value}
        {unit ? ` ${unit}` : ''}
      </Text>
      <Pressable
        onPress={() => set(value + step)}
        disabled={value >= max}
        accessibilityLabel={`${label} more`}
        style={[styles.miniButton, value >= max && styles.disabled]}>
        <Text style={styles.miniButtonText}>+</Text>
      </Pressable>
    </View>
  );
}

// ── 회차 점 ●●○○ ──

export function RoundDots({ run, active }: { run: PomodoroRun; active: boolean }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (!active) return;
    pulse.set(withRepeat(withSequence(withTiming(0.3, { duration: 700 }), withTiming(1, { duration: 700 })), -1));
    return () => {
      cancelAnimation(pulse);
      pulse.set(1);
    };
  }, [active, pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.get() }));
  const done = run.results.filter((r) => r === 'done').length;
  return (
    <View
      style={styles.dots}
      accessible
      accessibilityLabel={`Round ${run.round} of ${run.plan.rounds}, ${done} done`}>
      {Array.from({ length: run.plan.rounds }, (_, i) => {
        const result = run.results[i];
        const current = !result && i === run.round - 1;
        const dotStyle = [
          styles.dot,
          result === 'done' ? styles.dotDone : null,
          result === 'failed' ? styles.dotMissed : null,
          current ? styles.dotCurrent : null,
        ];
        return current && active ? (
          <Animated.View key={i} style={[dotStyle, pulseStyle]} />
        ) : (
          <View key={i} style={dotStyle} />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  setup: { gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  chip: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20, backgroundColor: '#ececec' },
  chipOn: { backgroundColor: '#333' },
  chipText: { fontSize: 15, color: '#333' },
  chipTextOn: { color: '#fff', fontWeight: '700' },
  customBox: { gap: 6, paddingVertical: 4 },
  miniRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  miniLabel: { width: 64, fontSize: 14, fontWeight: '600', color: '#555' },
  miniButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#ececec',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniButtonText: { fontSize: 20, fontWeight: '600', color: '#333' },
  miniValue: { width: 70, textAlign: 'center', fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  disabled: { opacity: 0.35 },
  planText: { fontSize: 16, fontWeight: '800', color: '#3B2A22', textAlign: 'center' },
  sub: { fontSize: 14, color: '#777', textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#D8CFC5' },
  dotDone: { backgroundColor: ACCENT, borderColor: ACCENT },
  dotMissed: { backgroundColor: '#E4DDD5', borderColor: '#E4DDD5' },
  dotCurrent: { borderColor: ACCENT, backgroundColor: '#FBE3CC' },
});

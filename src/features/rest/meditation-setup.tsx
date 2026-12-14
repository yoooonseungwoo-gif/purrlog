/**
 * 함께 쉬기(명상) 시작 전 고르기: 시간, 들숨·날숨 길이. 방의 시트와 Meditation 탭이 같이 쓴다.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { ECONOMY, meditationReward } from '@/config/economy';
import { useGameStore } from '@/store/game-store';
import { todayKey } from '@/utils/date';

import { useMeditation } from './meditation-run';

/** 개발용 빠르기 배율 (시간만 빨라지고 숨 쉬는 속도는 그대로) */
export const MEDITATION_DEV_SPEED = 10;
const DAILY_LIMIT_MESSAGE = 'Daily treat limit reached';
const CALM = '#6F5FB8';

export function MeditationSetup({ onStarted }: { onStarted?: () => void }) {
  const m = ECONOMY.meditation;
  const start = useMeditation((s) => s.start);
  const earnedToday = useGameStore((s) => (s.earnedDate === todayKey() ? s.earnedToday : 0));
  const [minutes, setMinutes] = useState<number>(m.defaultMinutes);
  const [inhale, setInhale] = useState<number>(m.inhaleSeconds.default);
  const [exhale, setExhale] = useState<number>(m.exhaleSeconds.default);
  const [devFast, setDevFast] = useState(false);

  const reward = Math.min(meditationReward(minutes), Math.max(0, ECONOMY.studyDailyCap - earnedToday));

  const begin = () => {
    start({
      minutes,
      speed: __DEV__ && devFast ? MEDITATION_DEV_SPEED : 1,
      inhaleSec: inhale,
      exhaleSec: exhale,
      fromBreak: false,
    });
    onStarted?.();
  };

  return (
    <View style={styles.box}>
      <View style={styles.presets}>
        {m.presets.map((p) => (
          <Pressable
            key={p}
            onPress={() => setMinutes(p)}
            accessibilityRole="button"
            accessibilityState={{ selected: minutes === p }}
            style={[styles.chip, minutes === p && styles.chipOn]}>
            <Text style={[styles.chipText, minutes === p && styles.chipTextOn]}>{p} min</Text>
          </Pressable>
        ))}
      </View>

      <Stepper label="Time" value={minutes} unit="min" min={m.minMinutes} max={m.maxMinutes} onChange={setMinutes} />
      <Stepper
        label="Breathe in"
        value={inhale}
        unit="sec"
        min={m.inhaleSeconds.min}
        max={m.inhaleSeconds.max}
        onChange={setInhale}
      />
      <Stepper
        label="Breathe out"
        value={exhale}
        unit="sec"
        min={m.exhaleSeconds.min}
        max={m.exhaleSeconds.max}
        onChange={setExhale}
      />

      <Text style={styles.sub}>{reward > 0 ? `+${reward} Treats when you finish` : DAILY_LIMIT_MESSAGE}</Text>

      {__DEV__ && (
        <View style={styles.devRow}>
          <Text style={styles.devText}>{MEDITATION_DEV_SPEED}× time (dev)</Text>
          <Switch value={devFast} onValueChange={setDevFast} />
        </View>
      )}

      <Pressable
        onPress={begin}
        accessibilityRole="button"
        style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
        <Text style={styles.primaryText}>Start</Text>
      </Pressable>
    </View>
  );
}

type StepperProps = {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  onChange: (v: number) => void;
};

function Stepper({ label, value, unit, min, max, onChange }: StepperProps) {
  const step = (d: number) => onChange(Math.min(max, Math.max(min, value + d)));
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepLabel}>{label}</Text>
      <View style={styles.stepControls}>
        <Pressable
          onPress={() => step(-1)}
          disabled={value <= min}
          accessibilityRole="button"
          accessibilityLabel={`${label} minus`}
          hitSlop={8}
          style={[styles.stepButton, value <= min && styles.stepDisabled]}>
          <Text style={styles.stepSign}>−</Text>
        </Pressable>
        <Text style={styles.stepValue}>
          {value} {unit}
        </Text>
        <Pressable
          onPress={() => step(1)}
          disabled={value >= max}
          accessibilityRole="button"
          accessibilityLabel={`${label} plus`}
          hitSlop={8}
          style={[styles.stepButton, value >= max && styles.stepDisabled]}>
          <Text style={styles.stepSign}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const INK = '#3B2F5C';
const DIM = '#7C74A0';

const styles = StyleSheet.create({
  box: { gap: 10 },
  presets: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 16, borderRadius: 18, backgroundColor: '#ECE8F8' },
  chipOn: { backgroundColor: CALM },
  chipText: { color: DIM, fontWeight: '700' },
  chipTextOn: { color: '#fff' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 2 },
  stepLabel: { fontSize: 15, color: INK, fontWeight: '600' },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#ECE8F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: { opacity: 0.35 },
  stepSign: { color: INK, fontSize: 18, fontWeight: '700' },
  stepValue: { minWidth: 64, textAlign: 'center', color: INK, fontSize: 16, fontWeight: '700' },
  sub: { fontSize: 14, color: DIM, textAlign: 'center' },
  devRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  devText: { color: DIM, fontSize: 13 },
  primaryButton: { marginTop: 4, paddingVertical: 16, borderRadius: 14, backgroundColor: CALM, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});

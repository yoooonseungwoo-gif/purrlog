/**
 * 공부 시작 전 고르기: Single(시간 하나) / Pomodoro(세트). 방의 시트와 Study 탭이 같이 쓴다.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { ECONOMY, studyReward } from '@/config/economy';
import { useGameStore } from '@/store/game-store';
import { todayKey } from '@/utils/date';

import { clampFocusMinutes } from './focus-timer';
import { defaultCustomPlan, planFor, type PomodoroPresetId, PomodoroSetup } from './pomodoro';

/** 개발용 시간 배율 (출시 빌드에서는 스위치가 보이지 않는다) */
export const DEV_SPEED = 60;
/** 개발용: 스위치를 켤 때마다 바로 들어오는 Treats (하루 상한과 무관) */
const DEV_BONUS_TREATS = 10_000;
const DAILY_LIMIT_MESSAGE = 'Daily treat limit reached';
const ACCENT = '#E8964A';

type Mode = 'single' | 'pomodoro';
const MODES: { id: Mode; label: string }[] = [
  { id: 'single', label: 'Single' },
  { id: 'pomodoro', label: 'Pomodoro' },
];

export function FocusSetup({ onStarted }: { onStarted?: () => void }) {
  const startFocus = useGameStore((s) => s.startFocus);
  const startPomodoro = useGameStore((s) => s.startPomodoro);
  const addTreats = useGameStore((s) => s.addTreats);
  const earnedToday = useGameStore((s) => (s.earnedDate === todayKey() ? s.earnedToday : 0));

  const [mode, setMode] = useState<Mode>('single');
  const [minutes, setMinutes] = useState<number>(ECONOMY.focusTime.defaultMinutes);
  const [presetId, setPresetId] = useState<PomodoroPresetId>('classic');
  const [customPlan, setCustomPlan] = useState(defaultCustomPlan);
  const [devFast, setDevFast] = useState(false);

  const toggleDev = (on: boolean) => {
    setDevFast(on);
    if (on) addTreats(DEV_BONUS_TREATS);
  };

  const { presets, min, max, step } = ECONOMY.focusTime;
  const capLeft = Math.max(0, ECONOMY.studyDailyCap - earnedToday);
  const reward = Math.min(studyReward(minutes), capLeft);

  const start = () => {
    const speed = __DEV__ && devFast ? DEV_SPEED : 1;
    if (mode === 'pomodoro') startPomodoro(planFor(presetId, customPlan), speed);
    else startFocus(minutes, speed);
    onStarted?.();
  };

  return (
    <View style={styles.box}>
      <View style={styles.segment} accessibilityRole="tablist">
        {MODES.map((m) => {
          const on = mode === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => setMode(m.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[styles.segmentItem, on && styles.segmentOn]}>
              <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {mode === 'pomodoro' ? (
        <PomodoroSetup
          presetId={presetId}
          onPreset={setPresetId}
          custom={customPlan}
          onCustom={setCustomPlan}
          capLeft={capLeft}
        />
      ) : (
        <>
          <View style={styles.row}>
            {presets.map((m) => (
              <Pressable
                key={m}
                onPress={() => setMinutes(m)}
                accessibilityRole="button"
                accessibilityState={{ selected: minutes === m }}
                style={[styles.chip, minutes === m && styles.chipOn]}>
                <Text style={[styles.chipText, minutes === m && styles.chipTextOn]}>{m} min</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.stepper}>
            <Pressable
              onPress={() => setMinutes((m) => clampFocusMinutes(m - step))}
              disabled={minutes <= min}
              accessibilityLabel={`${step} minutes less`}
              style={[styles.stepButton, minutes <= min && styles.disabled]}>
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <Text style={styles.minutes}>{minutes} min</Text>
            <Pressable
              onPress={() => setMinutes((m) => clampFocusMinutes(m + step))}
              disabled={minutes >= max}
              accessibilityLabel={`${step} minutes more`}
              style={[styles.stepButton, minutes >= max && styles.disabled]}>
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
          <Text style={styles.sub}>
            {reward > 0 ? `+${reward} Treats when you finish` : DAILY_LIMIT_MESSAGE}
          </Text>
        </>
      )}

      {__DEV__ && (
        <View style={styles.devRow}>
          <Text style={styles.devText}>
            {DEV_SPEED}× speed · +{DEV_BONUS_TREATS} Treats (dev)
          </Text>
          <Switch value={devFast} onValueChange={toggleDev} />
        </View>
      )}

      <Pressable
        onPress={start}
        accessibilityRole="button"
        style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
        <Text style={styles.primaryText}>Start</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 14 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 12, backgroundColor: '#EFE6DB' },
  segmentItem: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segmentOn: { backgroundColor: '#fff' },
  segmentText: { fontSize: 14, fontWeight: '700', color: '#8A7A6C' },
  segmentTextOn: { color: '#3B2A22' },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  chip: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20, backgroundColor: '#ececec' },
  chipOn: { backgroundColor: '#333' },
  chipText: { fontSize: 15, color: '#333' },
  chipTextOn: { color: '#fff', fontWeight: '700' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  stepButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ececec',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontSize: 26, fontWeight: '600', color: '#333' },
  minutes: { fontSize: 32, fontWeight: '800', minWidth: 120, textAlign: 'center' },
  disabled: { opacity: 0.35 },
  sub: { fontSize: 14, color: '#777', textAlign: 'center' },
  devRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  devText: { fontSize: 13, color: '#888' },
  primaryButton: { paddingVertical: 16, borderRadius: 12, alignItems: 'center', backgroundColor: ACCENT },
  primaryText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  pressed: { opacity: 0.7 },
});

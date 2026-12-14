import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { ECONOMY, studyReward } from '@/config/economy';
import { useGameStore } from '@/store/game-store';
import { todayKey } from '@/utils/date';

import { clampFocusMinutes, focusRemainingMs, formatRemaining } from './focus-timer';
import { RewardCount } from './reward-count';
import { StudyScene } from './study-scene';

// ───────────────────────────────────────────────
// 공부 중 고양이 연출 수치
// ───────────────────────────────────────────────
export const STUDY_CAT = {
  /** 이만큼 진행된 뒤부터 가끔 졸기 시작 (0.5 = 절반) */
  dozeFromProgress: 0.5,
  /** 조는 간격 (실제 시간, ms) */
  dozeEveryMinMs: 8000,
  dozeEveryMaxMs: 15000,
  /** 한 번 조는 시간(ms) */
  dozeMs: 2500,
} as const;
// ───────────────────────────────────────────────

const DAILY_LIMIT_MESSAGE = 'Daily treat limit reached';

/** enabled인 동안 무작위 간격으로 잠깐 true가 된다 (공부하다 꾸벅) */
function useDozing(enabled: boolean) {
  const [dozing, setDozing] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const { dozeEveryMinMs, dozeEveryMaxMs, dozeMs } = STUDY_CAT;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const wait = dozeEveryMinMs + Math.random() * (dozeEveryMaxMs - dozeEveryMinMs);
      timer = setTimeout(() => {
        setDozing(true);
        timer = setTimeout(() => {
          setDozing(false);
          schedule();
        }, dozeMs);
      }, wait);
    };
    schedule();
    return () => {
      clearTimeout(timer);
      setDozing(false);
    };
  }, [enabled]);
  return enabled && dozing;
}

/** 개발용 시간 배율 (출시 빌드에서는 스위치가 보이지 않는다) */
const DEV_SPEED = 60;
/** 개발용: 스위치를 켤 때마다 바로 들어오는 Treats (하루 상한과 무관) */
const DEV_BONUS_TREATS = 10_000;
/** 남은 시간 표시를 새로 그리는 간격(ms). 시간 계산과는 관계없다 */
const DISPLAY_REFRESH_MS = 250;

const nowMs = () => Date.now();

const GIVE_UP_MESSAGE = 'Give up? Your cat will be a little sad.';

function confirmGiveUp(onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(GIVE_UP_MESSAGE)) onConfirm();
    return;
  }
  Alert.alert(GIVE_UP_MESSAGE, undefined, [
    { text: 'Keep going', style: 'cancel' },
    { text: 'Give up', style: 'destructive', onPress: onConfirm },
  ]);
}

export function FocusScreen() {
  const cat = useGameStore((s) => s.cat);
  const session = useGameStore((s) => s.focusSession);
  const result = useGameStore((s) => s.focusResult);
  const startFocus = useGameStore((s) => s.startFocus);
  const endFocus = useGameStore((s) => s.endFocus);
  const clearFocusResult = useGameStore((s) => s.clearFocusResult);
  const earnedToday = useGameStore((s) => (s.earnedDate === todayKey() ? s.earnedToday : 0));

  const [minutes, setMinutes] = useState<number>(ECONOMY.focusTime.defaultMinutes);
  const [devFast, setDevFast] = useState(false);
  const addTreats = useGameStore((s) => s.addTreats);
  const toggleDev = (on: boolean) => {
    setDevFast(on);
    if (on) addTreats(DEV_BONUS_TREATS);
  };
  const [now, setNow] = useState(nowMs);

  // 진행 중일 때만 표시 갱신
  useEffect(() => {
    if (!session) return;
    const t = setInterval(() => setNow(Date.now()), DISPLAY_REFRESH_MS);
    return () => clearInterval(t);
  }, [session]);

  // 남은 시간이 절반 아래로 내려가면 가끔 존다
  const progress = session ? 1 - focusRemainingMs(session, now) / (session.minutes * 60_000) : 0;
  const dozing = useDozing(session !== null && progress >= STUDY_CAT.dozeFromProgress);

  const scene = (mood: 'neutral' | 'happy' | 'sad' | 'sleepy') => (
    <StudyScene furColor={cat.furColor} pattern={cat.pattern} mood={mood} size={260} />
  );

  // ── 진행 중 ──
  if (session) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <Text style={styles.timer}>{formatRemaining(focusRemainingMs(session, now))}</Text>
          <Text style={styles.sub}>
            {session.minutes} min focus{session.speed !== 1 ? `  ·  ${session.speed}× (dev)` : ''}
          </Text>
          {scene(dozing ? 'sleepy' : 'neutral')}
          <Text style={styles.hint}>Keep the app open while focusing.</Text>
        </View>
        <View style={styles.bottom}>
          <Pressable
            onPress={() => confirmGiveUp(() => endFocus('gaveUp'))}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.secondaryText}>Give up</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── 결과 ──
  if (result) {
    const done = result.kind === 'done';
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          {scene(done ? 'happy' : 'sad')}
          {done ? (
            <>
              <Text style={styles.resultTitle}>Great job!</Text>
              <Text style={styles.resultText}>{result.minutes} min focused</Text>
              {result.treats > 0 && <RewardCount amount={result.treats} />}
              {result.capped && <Text style={styles.limitText}>{DAILY_LIMIT_MESSAGE}</Text>}
            </>
          ) : (
            <>
              <Text style={styles.resultText}>Let&apos;s finish together next time.</Text>
              {result.loggedMinutes > 0 && (
                <Text style={styles.loggedText}>{result.loggedMinutes} min added to your study log</Text>
              )}
            </>
          )}
        </View>
        <View style={styles.bottom}>
          <Pressable
            onPress={clearFocusResult}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
            <Text style={styles.primaryText}>OK</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── 준비 ──
  const { presets, min, max, step } = ECONOMY.focusTime;
  const capLeft = Math.max(0, ECONOMY.studyDailyCap - earnedToday);
  const reward = Math.min(studyReward(minutes), capLeft);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Study" />
      <View style={styles.center}>{scene('neutral')}</View>

      <View style={styles.bottom}>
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

        {__DEV__ && (
          <View style={styles.devRow}>
            <Text style={styles.devText}>{DEV_SPEED}× speed · +{DEV_BONUS_TREATS} Treats (dev)</Text>
            <Switch value={devFast} onValueChange={toggleDev} />
          </View>
        )}

        <Pressable
          onPress={() => startFocus(minutes, __DEV__ && devFast ? DEV_SPEED : 1)}
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
          <Text style={styles.primaryText}>Start</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const ACCENT = '#E8964A';

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  bottom: { paddingHorizontal: 24, paddingBottom: 24, gap: 14 },
  timer: { fontSize: 72, fontWeight: '800', fontVariant: ['tabular-nums'] },
  sub: { fontSize: 14, color: '#777', textAlign: 'center' },
  hint: { fontSize: 13, color: '#999' },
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
  devRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  devText: { fontSize: 13, color: '#888' },
  primaryButton: { paddingVertical: 16, borderRadius: 12, alignItems: 'center', backgroundColor: ACCENT },
  primaryText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  secondaryButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#ececec',
  },
  secondaryText: { fontSize: 16, fontWeight: '600', color: '#555' },
  resultTitle: { fontSize: 24, fontWeight: '800' },
  loggedText: { fontSize: 14, color: '#888' },
  limitText: { fontSize: 14, fontWeight: '600', color: '#B4612A' },
  resultText: { fontSize: 16, color: '#555', textAlign: 'center', paddingHorizontal: 24 },
  pressed: { opacity: 0.7 },
});

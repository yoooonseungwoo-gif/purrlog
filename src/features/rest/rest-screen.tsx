import { type AudioPlayer, useAudioPlayer } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { ECONOMY, meditationReward } from '@/config/economy';
import type { Mood } from '@/features/cat/cat-layers';
import { CatView } from '@/features/cat/cat-view';
import { FactCard } from '@/features/facts/fact-card';
import { feedbackOn } from '@/features/feedback/feedback';
import { formatRemaining } from '@/features/focus/focus-timer';
import { RewardCount } from '@/features/focus/reward-count';
import { useGameStore } from '@/store/game-store';
import { todayKey } from '@/utils/date';

import { useBreathCycle } from './use-breath-cycle';

// ───────────────────────────────────────────────
// 함께 쉬기 화면 수치 (시간·보상은 economy.ts)
// ───────────────────────────────────────────────
export const REST_FEEL = {
  /** 골골송 음량 (0~1) */
  purrVolume: 0.25,
  /** 원 크기: 다 내쉬었을 때 / 다 들이쉬었을 때 (화면 너비 대비 원 지름 배율) */
  circleMin: 0.72,
  circleMax: 1,
  /** 개발용 빠르기 배율 (시간만 빨라지고 숨 쉬는 속도는 그대로) */
  devSpeed: 10,
} as const;
// ───────────────────────────────────────────────

const KEEP_AWAKE_TAG = 'rest-together';
const DAILY_LIMIT_MESSAGE = 'Daily treat limit reached';
const PURR = require('@/assets/sound/purr.mp3');
const CAT_SIZE = 200;
const CIRCLE = 300;

const nowMs = () => Date.now();

/** 골골송을 작게 반복 재생. player는 React 상태가 아니라 네이티브 오디오 객체다 (expo-audio에 loop 옵션이 없음) */
function startPurr(player: AudioPlayer) {
  player.loop = true;
  player.volume = REST_FEEL.purrVolume;
  player.seekTo(0);
  player.play();
}

type Run = { minutes: number; startedAt: number; endsAt: number; speed: number };

/** 시작부터 지금까지 명상한 분 (끝난 분만, 개발용 빠르게 포함) */
const meditatedMinutes = (r: Run, now: number) =>
  Math.min(r.minutes, Math.max(0, Math.floor(((Math.min(now, r.endsAt) - r.startedAt) * r.speed) / 60_000)));
type Result = { minutes: number; treats: number; capped: boolean; factIndex: number };

export function RestScreen() {
  const cat = useGameStore((s) => s.cat);
  const completeRest = useGameStore((s) => s.completeRest);
  const logRest = useGameStore((s) => s.logRest);
  const drawFact = useGameStore((s) => s.drawFact);
  const earnedToday = useGameStore((s) => (s.earnedDate === todayKey() ? s.earnedToday : 0));
  const m = ECONOMY.meditation;

  const [minutes, setMinutes] = useState<number>(m.defaultMinutes);
  const [inhale, setInhale] = useState<number>(m.inhaleSeconds.default);
  const [exhale, setExhale] = useState<number>(m.exhaleSeconds.default);
  const [devFast, setDevFast] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  /** End로 중간에 끝냈을 때 기록된 분 (시무룩한 고양이 화면) */
  const [stopped, setStopped] = useState<number | null>(null);
  const [now, setNow] = useState(nowMs);

  /** 그만둘 때 기록할 진행 중 세션 (끝나면 비운다) */
  const runRef = useRef<Run | null>(null);
  useEffect(() => {
    runRef.current = run;
  }, [run]);
  const player = useAudioPlayer(PURR);
  const { phase, level } = useBreathCycle(run !== null, inhale * 1000, exhale * 1000);

  const stopExtras = () => {
    try {
      player.pause();
    } catch {
      // 화면을 닫는 중이면 플레이어가 이미 정리되었을 수 있다
    }
    deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
  };

  // 진행 중: 남은 시간 표시 + 끝나면 보상
  useEffect(() => {
    if (!run) return;
    const tick = setInterval(() => setNow(Date.now()), 500);
    const done = setTimeout(() => {
      runRef.current = null;
      const treats = completeRest(run.minutes);
      setResult({
        minutes: run.minutes,
        treats,
        capped: treats < meditationReward(run.minutes),
        factIndex: drawFact(),
      });
      setRun(null);
    }, Math.max(0, run.endsAt - Date.now()));
    return () => {
      clearInterval(tick);
      clearTimeout(done);
    };
  }, [run, completeRest, drawFact]);

  // 끝나거나 화면을 나가면 소리·화면 켜짐 유지 정리
  useEffect(() => {
    if (!run) return;
    return stopExtras;
    // stopExtras는 player만 쓰고, run이 바뀔 때만 정리하면 된다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  const start = () => {
    const speed = __DEV__ && devFast ? REST_FEEL.devSpeed : 1;
    const startedAt = Date.now();
    setNow(startedAt);
    setRun({ minutes, startedAt, endsAt: startedAt + (minutes * 60_000) / speed, speed });
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    if (feedbackOn()) startPurr(player);
  };

  // 중간에 그만두면 준비 화면으로 (벌 없음, 보상 없음). 그때까지 한 시간은 기록에 남는다
  const stop = useCallback(() => {
    const r = runRef.current;
    if (!r) return;
    runRef.current = null;
    logRest(meditatedMinutes(r, Date.now()));
    setRun(null);
  }, [logRest]);
  const finish = () => setResult(null);
  /** End 버튼: 그만두고, 고양이가 잠깐 시무룩해한다 (벌은 없다) */
  const end = () => {
    const r = runRef.current;
    if (!r) return;
    const logged = meditatedMinutes(r, Date.now());
    stop();
    setStopped(logged);
  };

  // 다른 탭으로 가면 그만둔 것으로 본다 (골골송이 다른 화면에서 계속 나지 않게)
  useFocusEffect(useCallback(() => stop, [stop]));

  const circleStyle = useAnimatedStyle(() => {
    const { circleMin, circleMax } = REST_FEEL;
    return { transform: [{ scale: circleMin + (circleMax - circleMin) * level.value }] };
  });

  const scene = (mood: Mood = 'sleepy') => (
    <View style={styles.scene}>
      <Animated.View style={[styles.circle, circleStyle]} />
      <CatView
        furColor={cat.furColor}
        pattern={cat.pattern}
        mood={mood}
        size={CAT_SIZE}
        breathDrive={level}
      />
    </View>
  );

  // ── 진행 중 ──
  if (run) {
    const remaining = Math.max(0, run.endsAt - now);
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <StatusBar style="light" />
        <View style={styles.center}>
          <Text style={styles.phase} accessibilityLiveRegion="polite">
            {phase === 'in' ? 'Breathe in' : 'Breathe out'}
          </Text>
          {scene()}
          <Text style={styles.remaining}>{formatRemaining(remaining)}</Text>
        </View>
        <View style={styles.bottom}>
          <Pressable
            onPress={end}
            accessibilityRole="button"
            style={({ pressed }) => [styles.ghostButton, pressed && styles.pressed]}>
            <Text style={styles.ghostText}>End</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── 중간에 끝냄 ──
  if (stopped !== null) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <StatusBar style="light" />
        <View style={styles.center}>
          {scene('sad')}
          <Text style={styles.title}>Let&apos;s rest together next time</Text>
          {stopped > 0 && <Text style={styles.sub}>{stopped} min added to your log</Text>}
        </View>
        <View style={styles.bottom}>
          <Pressable
            onPress={() => setStopped(null)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
            <Text style={styles.primaryText}>OK</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── 끝 ──
  if (result) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <StatusBar style="light" />
        <View style={styles.center}>
          {scene('happy')}
          <Text style={styles.title}>Well rested</Text>
          <Text style={styles.sub}>{result.minutes} min together</Text>
          {result.treats > 0 && <RewardCount amount={result.treats} />}
          {result.capped && <Text style={styles.limit}>{DAILY_LIMIT_MESSAGE}</Text>}
          <FactCard index={result.factIndex} dark />
        </View>
        <View style={styles.bottom}>
          <Pressable
            onPress={finish}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
            <Text style={styles.primaryText}>OK</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── 준비 ──
  const reward = Math.min(meditationReward(minutes), Math.max(0, ECONOMY.studyDailyCap - earnedToday));
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="light" />
      <ScreenHeader title="Meditation" dark />
      <View style={styles.center}>
        <Text style={styles.title}>Rest together</Text>
        {scene()}

        <View style={styles.presets}>
          {m.presets.map((p) => (
            <Pressable
              key={p}
              onPress={() => setMinutes(p)}
              accessibilityRole="button"
              style={[styles.chip, minutes === p && styles.chipOn]}>
              <Text style={[styles.chipText, minutes === p && styles.chipTextOn]}>{p} min</Text>
            </Pressable>
          ))}
        </View>

        <Stepper
          label="Time"
          value={minutes}
          unit="min"
          min={m.minMinutes}
          max={m.maxMinutes}
          onChange={setMinutes}
        />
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
            <Text style={styles.devText}>{REST_FEEL.devSpeed}× time (dev)</Text>
            <Switch value={devFast} onValueChange={setDevFast} />
          </View>
        )}
      </View>
      <View style={styles.bottom}>
        <Pressable
          onPress={start}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
          <Text style={styles.primaryText}>Start</Text>
        </Pressable>
      </View>
    </SafeAreaView>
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

const INK = '#EDE7F6';
const DIM = '#9A93B5';

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#16141F' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
  title: { fontSize: 24, fontWeight: '700', color: INK },
  sub: { fontSize: 14, color: DIM },
  limit: { fontSize: 14, fontWeight: '600', color: '#E8A86A' },
  phase: { fontSize: 28, fontWeight: '600', color: INK, letterSpacing: 0.5 },
  remaining: { fontSize: 16, color: DIM, fontVariant: ['tabular-nums'] },
  scene: { width: CIRCLE, height: CIRCLE * 0.82, alignItems: 'center', justifyContent: 'center' },
  circle: {
    position: 'absolute',
    width: CIRCLE * 0.8,
    height: CIRCLE * 0.8,
    borderRadius: CIRCLE,
    backgroundColor: 'rgba(150,130,220,0.22)',
    borderWidth: 2,
    borderColor: 'rgba(180,165,240,0.45)',
  },
  presets: { flexDirection: 'row', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#25222F' },
  chipOn: { backgroundColor: '#6F5FB8' },
  chipText: { color: DIM, fontWeight: '600' },
  chipTextOn: { color: '#fff' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    paddingVertical: 6,
  },
  stepLabel: { fontSize: 15, color: INK },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#25222F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: { opacity: 0.35 },
  stepSign: { color: INK, fontSize: 18, fontWeight: '700' },
  stepValue: { minWidth: 64, textAlign: 'center', color: INK, fontSize: 16, fontWeight: '700' },
  devRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  devText: { color: DIM, fontSize: 13 },
  bottom: { paddingHorizontal: 24, paddingBottom: 24 },
  primaryButton: { paddingVertical: 16, borderRadius: 14, backgroundColor: '#6F5FB8', alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  ghostButton: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#3A3550' },
  ghostText: { color: DIM, fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.7 },
});

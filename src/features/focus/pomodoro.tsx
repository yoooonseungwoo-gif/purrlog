/**
 * 포모도로: 집중과 휴식을 번갈아 정해진 회차만큼.
 * 집중 회차는 보통 집중 타이머(focusSession)를 그대로 쓰고, 여기서는 세트 고르기와
 * 쉬는 시간·회차 사이·결과 화면을 그린다. 수치는 economy.ts의 ECONOMY.pomodoro.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ECONOMY, studyReward } from '@/config/economy';
import { formatMinutes } from '@/features/activity-log/activity-stats';
import { CatView } from '@/features/cat/cat-view';
import { FactCard } from '@/features/facts/fact-card';
import { haptic } from '@/features/feedback/feedback';
import { useBreathCycle } from '@/features/rest/use-breath-cycle';
import { type PomodoroPlan, type PomodoroRun, useGameStore } from '@/store/game-store';

import { formatRemaining } from './focus-timer';
import { RewardCount } from './reward-count';
import { StudyScene } from './study-scene';

// ───────────────────────────────────────────────
// 포모도로 화면 연출 수치 (시간·보상은 economy.ts)
// ───────────────────────────────────────────────
export const POMODORO_FEEL = {
  /** 쉬는 시간에 권하는 호흡 길이(초)와 들숨·날숨(ms) */
  breathSeconds: 60,
  inhaleMs: 4000,
  exhaleMs: 6000,
  /** 기지개: 가로로 늘고 세로로 줄어드는 정도, 한 번 켜는 시간과 쉬는 간격(ms) */
  stretchX: 0.1,
  stretchY: 0.08,
  stretchMs: 900,
  stretchHoldMs: 1400,
  stretchEveryMs: 2200,
} as const;
// ───────────────────────────────────────────────

const DAILY_LIMIT_MESSAGE = 'Daily treat limit reached';
const ACCENT = '#E8964A';
const CALM = '#8E7CD6';
const DISPLAY_REFRESH_MS = 250;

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

// ── 쉬는 시간·회차 사이·결과 ──

const nowMs = () => Date.now();
const breakEndsAt = (run: PomodoroRun) => run.breakStartedAt + (run.breakMinutes * 60_000) / run.speed;

export function PomodoroRunView({ run }: { run: PomodoroRun }) {
  const cat = useGameStore((s) => s.cat);
  const nextRound = useGameStore((s) => s.nextPomodoroRound);
  const finish = useGameStore((s) => s.finishPomodoro);
  const clear = useGameStore((s) => s.clearPomodoro);
  const [now, setNow] = useState(nowMs);
  const [breathing, setBreathing] = useState(false);
  /** 쉬는 동안 호흡을 끝냈을 때 받은 Treats (-1 = 아직 안 함) */
  const [breathTreats, setBreathTreats] = useState(-1);

  /** BreakBreath가 화면을 떠날 때도 부르므로 바뀌지 않는 함수로 둔다 */
  const endBreath = useCallback((treats: number | null) => {
    setBreathing(false);
    if (treats !== null) setBreathTreats(treats);
  }, []);

  const inBreak = run.phase === 'break';
  const breakOver = inBreak && now >= breakEndsAt(run);
  const isLastRound = run.round >= run.plan.rounds;

  // 쉬는 동안만 시계 갱신
  useEffect(() => {
    if (!inBreak) return;
    const t = setInterval(() => setNow(Date.now()), DISPLAY_REFRESH_MS);
    return () => clearInterval(t);
  }, [inBreak]);

  // 회차를 끝내고 쉬기 시작할 때, 그리고 쉬는 시간이 끝날 때 진동
  const { breakStartedAt } = run;
  useEffect(() => {
    if (!inBreak) return;
    if (Date.now() - breakStartedAt < 2000) haptic.success();
    const wait = breakEndsAt(run) - Date.now();
    if (wait <= 0) return;
    const t = setTimeout(haptic.success, wait);
    return () => clearTimeout(t);
    // 쉬기 하나에 한 번만 (run의 다른 값이 바뀌어도 다시 울리지 않게)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inBreak, breakStartedAt]);

  const catName = cat.name || 'your cat';

  // ── 1분 호흡 ──
  if (breathing) {
    return (
      <BreakBreath
        furColor={cat.furColor}
        pattern={cat.pattern}
        onEnd={endBreath}
      />
    );
  }

  // ── 결과 ──
  if (run.phase === 'finished') {
    const done = run.results.filter((r) => r === 'done').length;
    const allDone = done === run.plan.rounds;
    const total = run.treats + run.bonus;
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <StudyScene
            furColor={cat.furColor}
            pattern={cat.pattern}
            mood={done > 0 ? 'happy' : 'sad'}
            size={220}
          />
          <Text style={styles.title}>
            {allDone ? 'Set complete!' : done > 0 ? 'Nice work!' : 'Let’s try again next time.'}
          </Text>
          <RoundDots run={run} active={false} />
          <Text style={styles.body}>
            {done} of {run.plan.rounds} rounds · {formatMinutes(run.focusedMinutes)} focused
          </Text>
          {total > 0 && <RewardCount amount={total} />}
          {run.bonus > 0 && <Text style={styles.bonus}>incl. +{run.bonus} set bonus</Text>}
          {run.capped && <Text style={styles.limit}>{DAILY_LIMIT_MESSAGE}</Text>}
          {run.factIndex >= 0 && (
            <View style={styles.factSpot}>
              <FactCard index={run.factIndex} />
            </View>
          )}
        </View>
        <View style={styles.bottom}>
          <Button label="OK" onPress={clear} />
        </View>
      </SafeAreaView>
    );
  }

  // ── 회차를 놓친 뒤 (또는 집중 타이머가 없어진 드문 경우) ──
  if (run.phase !== 'break') {
    const missed = run.last?.kind === 'failed' ? run.last : null;
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <StudyScene furColor={cat.furColor} pattern={cat.pattern} mood="sad" size={240} />
          <Text style={styles.body}>Let&apos;s try the next round.</Text>
          {missed && missed.loggedMinutes > 0 && (
            <Text style={styles.sub}>{missed.loggedMinutes} min added to your log</Text>
          )}
          <RoundDots run={run} active={false} />
        </View>
        <View style={styles.bottom}>
          <Button label={`Start round ${run.round}`} onPress={nextRound} />
          <Button label="Finish set" kind="secondary" onPress={finish} />
        </View>
      </SafeAreaView>
    );
  }

  // ── 쉬는 시간 ──
  const remaining = Math.max(0, breakEndsAt(run) - now) * run.speed;
  const justDone = run.last?.kind === 'done' ? run.last : null;
  const nextLabel = isLastRound ? 'See results' : `Start round ${run.round + 1}`;
  return (
    <SafeAreaView style={[styles.safe, styles.calmBg]} edges={['top']}>
      <View style={styles.center}>
        <Text style={styles.phaseLabel}>
          {breakOver ? 'Break’s over' : isLastRound ? 'Long break' : 'Break'}
        </Text>
        <Text style={[styles.timer, breakOver && styles.timerOver]}>{formatRemaining(remaining)}</Text>
        <RoundDots run={run} active={!breakOver && !isLastRound} />
        <StretchingCat furColor={cat.furColor} pattern={cat.pattern} size={200} still={breakOver} />
        {justDone && (
          <View style={styles.roundDone}>
            <Text style={styles.body}>
              Round {run.round} done{justDone.treats > 0 ? ` · +${justDone.treats} Treats` : ''}
            </Text>
            {isLastRound && run.bonus > 0 && <Text style={styles.bonus}>Set complete! +{run.bonus} bonus</Text>}
          </View>
        )}
        {breathTreats >= 0 && (
          <Text style={styles.sub}>
            1 min breathing logged{breathTreats > 0 ? ` · +${breathTreats} Treats` : ''}
          </Text>
        )}
        <Text style={styles.hint}>
          {breakOver
            ? isLastRound
              ? 'Great set. Take your time.'
              : `Ready for round ${run.round + 1}?`
            : 'It’s okay to leave the app during a break.'}
        </Text>
      </View>
      <View style={styles.bottom}>
        {breakOver ? (
          <>
            <Button label={nextLabel} onPress={nextRound} />
            {!isLastRound && <Button label="Finish set" kind="secondary" onPress={finish} />}
          </>
        ) : (
          <>
            {breathTreats < 0 && (
              <Button label={`Breathe with ${catName} (1 min)`} kind="calm" onPress={() => setBreathing(true)} />
            )}
            <Button label={isLastRound ? 'See results' : 'Skip break'} kind="secondary" onPress={nextRound} />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

/** 쉬는 시간의 1분 호흡 (명상 기능 재사용). 끝까지 하면 명상 기록과 보상이 남는다 */
function BreakBreath({
  furColor,
  pattern,
  onEnd,
}: {
  furColor: string;
  pattern: string;
  /** 끝까지 했으면 받은 Treats, 그만뒀으면 null */
  onEnd: (treats: number | null) => void;
}) {
  const completeRest = useGameStore((s) => s.completeRest);
  const [startedAt] = useState(nowMs);
  const [now, setNow] = useState(nowMs);
  const { phase, level } = useBreathCycle(true, POMODORO_FEEL.inhaleMs, POMODORO_FEEL.exhaleMs);
  const endsAt = startedAt + POMODORO_FEEL.breathSeconds * 1000;

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 500);
    const done = setTimeout(() => onEnd(completeRest(1)), Math.max(0, endsAt - Date.now()));
    return () => {
      clearInterval(tick);
      clearTimeout(done);
    };
  }, [endsAt, completeRest, onEnd]);

  // 다른 탭으로 가면 그만둔 것으로 본다 (1분이 안 되니 기록은 없다)
  useFocusEffect(useCallback(() => () => onEnd(null), [onEnd]));

  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.72 + 0.28 * level.value }] }));

  return (
    <SafeAreaView style={[styles.safe, styles.calmBg]} edges={['top']}>
      <View style={styles.center}>
        <Text style={styles.phaseLabel} accessibilityLiveRegion="polite">
          {phase === 'in' ? 'Breathe in' : 'Breathe out'}
        </Text>
        <View style={styles.breathScene}>
          <Animated.View style={[styles.breathCircle, circleStyle]} />
          <CatView furColor={furColor} pattern={pattern} mood="sleepy" size={190} breathDrive={level} />
        </View>
        <Text style={styles.timerSmall}>{formatRemaining(Math.max(0, endsAt - now))}</Text>
      </View>
      <View style={styles.bottom}>
        <Button label="Back to break" kind="secondary" onPress={() => onEnd(null)} />
      </View>
    </SafeAreaView>
  );
}

/** 쉬는 시간의 고양이: 책상에서 내려와 가끔 기지개를 켠다 */
function StretchingCat({
  furColor,
  pattern,
  size,
  still,
}: {
  furColor: string;
  pattern: string;
  size: number;
  still: boolean;
}) {
  const v = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    const { stretchMs, stretchHoldMs, stretchEveryMs } = POMODORO_FEEL;
    const ease = Easing.inOut(Easing.quad);
    v.set(
      withRepeat(
        withSequence(
          withDelay(stretchEveryMs, withTiming(1, { duration: stretchMs, easing: ease })),
          withDelay(stretchHoldMs, withTiming(0, { duration: stretchMs, easing: ease })),
        ),
        -1,
      ),
    );
    return () => {
      cancelAnimation(v);
      v.set(withTiming(0, { duration: 300 }));
    };
  }, [still, v]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { scaleX: 1 + POMODORO_FEEL.stretchX * v.get() },
      { scaleY: 1 - POMODORO_FEEL.stretchY * v.get() },
    ],
  }));
  return (
    <Animated.View style={[styles.stretchOrigin, style]}>
      <CatView furColor={furColor} pattern={pattern} mood={still ? 'neutral' : 'happy'} size={size} />
    </Animated.View>
  );
}

function Button({
  label,
  onPress,
  kind = 'primary',
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'calm';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' && styles.buttonPrimary,
        kind === 'secondary' && styles.buttonSecondary,
        kind === 'calm' && styles.buttonCalm,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.buttonText, kind === 'secondary' && styles.buttonTextSecondary]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  calmBg: { backgroundColor: '#F4F1FC' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24 },
  bottom: { paddingHorizontal: 24, paddingBottom: 24, gap: 10 },
  factSpot: { alignSelf: 'stretch' },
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
  hint: { fontSize: 13, color: '#999', textAlign: 'center' },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  body: { fontSize: 16, color: '#555', textAlign: 'center' },
  bonus: { fontSize: 14, fontWeight: '700', color: '#B4612A' },
  limit: { fontSize: 14, fontWeight: '600', color: '#B4612A' },
  phaseLabel: { fontSize: 18, fontWeight: '700', color: CALM },
  timer: { fontSize: 60, fontWeight: '800', fontVariant: ['tabular-nums'], color: '#3B2A22' },
  timerOver: { color: '#B8AED9' },
  timerSmall: { fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'], color: '#5B4BA8' },
  roundDone: { alignItems: 'center', gap: 4 },
  dots: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#D8CFC5' },
  dotDone: { backgroundColor: ACCENT, borderColor: ACCENT },
  dotMissed: { backgroundColor: '#E4DDD5', borderColor: '#E4DDD5' },
  dotCurrent: { borderColor: ACCENT, backgroundColor: '#FBE3CC' },
  stretchOrigin: { transformOrigin: '50% 92%' },
  breathScene: { width: 280, height: 240, alignItems: 'center', justifyContent: 'center' },
  breathCircle: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#E2DCF6',
  },
  button: { paddingVertical: 15, borderRadius: 12, alignItems: 'center' },
  buttonPrimary: { backgroundColor: ACCENT },
  buttonSecondary: { backgroundColor: '#ececec' },
  buttonCalm: { backgroundColor: CALM },
  buttonText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  buttonTextSecondary: { color: '#555', fontWeight: '600' },
  pressed: { opacity: 0.7 },
});

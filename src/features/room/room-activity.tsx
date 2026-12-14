/**
 * 방 안에서 하는 공부·명상의 화면 위 표시들: 타이머, 쉬는 시간, 결과 카드, 시작 시트.
 * 고양이와 방은 room-view.tsx가 그리고, 여기서는 그 위에 겹치는 글자·버튼만 그린다.
 */
import { type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatMinutes } from '@/features/activity-log/activity-stats';
import { FactCard } from '@/features/facts/fact-card';
import { FocusSetup } from '@/features/focus/focus-setup';
import { type FocusSession, focusRemainingMs, formatRemaining } from '@/features/focus/focus-timer';
import { RoundDots } from '@/features/focus/pomodoro';
import { RewardCount } from '@/features/focus/reward-count';
import type { MeditationResult } from '@/features/rest/meditation-run';
import { MeditationSetup } from '@/features/rest/meditation-setup';
import type { FocusResult, PomodoroRun } from '@/store/game-store';

const DAILY_LIMIT_MESSAGE = 'Daily treat limit reached';
const ACCENT = '#E8964A';
const CALM = '#6F5FB8';

export const breakEndsAt = (run: PomodoroRun) => run.breakStartedAt + (run.breakMinutes * 60_000) / run.speed;

// ── 공통 ──

function Button({
  label,
  onPress,
  kind = 'primary',
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'calm' | 'ghost';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, styles[kind], pressed && styles.pressed]}>
      <Text style={[styles.buttonText, kind === 'secondary' && styles.buttonTextDark]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** 위쪽 정보 + 아래쪽 버튼으로 방 위에 겹치는 틀 */
function Overlay({ top, bottom, topInset }: { top: ReactNode; bottom: ReactNode; topInset: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={[styles.top, { paddingTop: topInset + 12 }]} pointerEvents="box-none">
        {top}
      </View>
      <View style={styles.bottom} pointerEvents="box-none">
        {bottom}
      </View>
    </View>
  );
}

/** 방 위쪽(벽)에 뜨는 결과 카드 (고양이는 아래 바닥에 보인다) */
function Card({
  children,
  onClose,
  topInset,
  closeLabel = 'OK',
}: {
  children: ReactNode;
  onClose: () => void;
  topInset: number;
  closeLabel?: string;
}) {
  return (
    <View style={[styles.cardWrap, { paddingTop: topInset + 8 }]} pointerEvents="box-none">
      <View style={styles.card}>
        <ScrollView contentContainerStyle={styles.cardBody} bounces={false}>
          {children}
        </ScrollView>
        <Button label={closeLabel} onPress={onClose} />
      </View>
    </View>
  );
}

// ── 공부 중 ──

export function FocusOverlay({
  session,
  pomodoro,
  now,
  topInset,
  onGiveUp,
}: {
  session: FocusSession;
  pomodoro: PomodoroRun | null;
  now: number;
  topInset: number;
  onGiveUp: () => void;
}) {
  const dev = session.speed !== 1 ? `  ·  ${session.speed}× (dev)` : '';
  return (
    <Overlay
      topInset={topInset}
      top={
        <View style={styles.panel}>
          <Text style={styles.timer}>{formatRemaining(focusRemainingMs(session, now))}</Text>
          {pomodoro ? (
            <>
              <Text style={styles.sub}>
                Focus · Round {pomodoro.round} of {pomodoro.plan.rounds}
                {dev}
              </Text>
              <RoundDots run={pomodoro} active />
            </>
          ) : (
            <Text style={styles.sub}>
              {session.minutes} min focus{dev}
            </Text>
          )}
          <Text style={styles.hint}>Keep the app open while focusing.</Text>
        </View>
      }
      bottom={<Button label="Give up" kind="secondary" onPress={onGiveUp} />}
    />
  );
}

export function FocusResultCard({
  result,
  onClose,
  topInset,
}: {
  result: FocusResult;
  onClose: () => void;
  topInset: number;
}) {
  return (
    <Card onClose={onClose} topInset={topInset}>
      {result.kind === 'done' ? (
        <>
          <Text style={styles.title}>Great job!</Text>
          <Text style={styles.body}>{result.minutes} min focused</Text>
          {result.treats > 0 && <RewardCount amount={result.treats} />}
          {result.capped && <Text style={styles.limit}>{DAILY_LIMIT_MESSAGE}</Text>}
          <View style={styles.fact}>
            <FactCard index={result.factIndex} />
          </View>
        </>
      ) : (
        <>
          <Text style={styles.body}>Let&apos;s finish together next time.</Text>
          {result.loggedMinutes > 0 && (
            <Text style={styles.sub}>{result.loggedMinutes} min added to your log</Text>
          )}
        </>
      )}
    </Card>
  );
}

// ── 포모도로: 쉬는 시간·회차 사이·결과 ──

export function BreakOverlay({
  run,
  now,
  topInset,
  catName,
  breathTreats,
  onBreathe,
  onNext,
  onFinish,
}: {
  run: PomodoroRun;
  now: number;
  topInset: number;
  catName: string;
  /** 쉬는 동안 1분 호흡을 끝냈으면 받은 Treats */
  breathTreats: number | null;
  onBreathe: () => void;
  onNext: () => void;
  onFinish: () => void;
}) {
  const over = now >= breakEndsAt(run);
  const isLast = run.round >= run.plan.rounds;
  const remaining = Math.max(0, breakEndsAt(run) - now) * run.speed;
  const justDone = run.last?.kind === 'done' ? run.last : null;
  return (
    <Overlay
      topInset={topInset}
      top={
        <View style={[styles.panel, styles.panelCalm]}>
          <Text style={styles.phase}>{over ? 'Break’s over' : isLast ? 'Long break' : 'Break'}</Text>
          <Text style={[styles.timer, over && styles.timerOver]}>{formatRemaining(remaining)}</Text>
          <RoundDots run={run} active={!over && !isLast} />
          {justDone && (
            <Text style={styles.body}>
              Round {run.round} done{justDone.treats > 0 ? ` · +${justDone.treats} Treats` : ''}
            </Text>
          )}
          {isLast && run.bonus > 0 && <Text style={styles.bonus}>Set complete! +{run.bonus} bonus</Text>}
          {breathTreats !== null && (
            <Text style={styles.sub}>
              1 min breathing logged{breathTreats > 0 ? ` · +${breathTreats} Treats` : ''}
            </Text>
          )}
          <Text style={styles.hint}>
            {over
              ? isLast
                ? 'Great set. Take your time.'
                : `Ready for round ${run.round + 1}?`
              : `Pet ${catName} or step away for a bit.`}
          </Text>
        </View>
      }
      bottom={
        over ? (
          <>
            <Button label={isLast ? 'See results' : `Start round ${run.round + 1}`} onPress={onNext} />
            {!isLast && <Button label="Finish set" kind="secondary" onPress={onFinish} />}
          </>
        ) : (
          <>
            {breathTreats === null && <Button label={`Breathe with ${catName} (1 min)`} kind="calm" onPress={onBreathe} />}
            <Button label={isLast ? 'See results' : 'Skip break'} kind="secondary" onPress={onNext} />
          </>
        )
      }
    />
  );
}

/** 회차를 놓친 뒤: 다음 회차로 이어 가기 */
export function NextRoundCard({
  run,
  onNext,
  onFinish,
  topInset,
}: {
  run: PomodoroRun;
  onNext: () => void;
  onFinish: () => void;
  topInset: number;
}) {
  const missed = run.last?.kind === 'failed' ? run.last : null;
  return (
    <View style={[styles.cardWrap, { paddingTop: topInset + 8 }]} pointerEvents="box-none">
      <View style={styles.card}>
        <View style={styles.cardBody}>
          <Text style={styles.body}>Let&apos;s try the next round.</Text>
          {missed && missed.loggedMinutes > 0 && (
            <Text style={styles.sub}>{missed.loggedMinutes} min added to your log</Text>
          )}
          <RoundDots run={run} active={false} />
        </View>
        <Button label={`Start round ${run.round}`} onPress={onNext} />
        <Button label="Finish set" kind="secondary" onPress={onFinish} />
      </View>
    </View>
  );
}

export function PomodoroResultCard({
  run,
  onClose,
  topInset,
}: {
  run: PomodoroRun;
  onClose: () => void;
  topInset: number;
}) {
  const done = run.results.filter((r) => r === 'done').length;
  const allDone = done === run.plan.rounds;
  const total = run.treats + run.bonus;
  return (
    <Card onClose={onClose} topInset={topInset}>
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
        <View style={styles.fact}>
          <FactCard index={run.factIndex} />
        </View>
      )}
    </Card>
  );
}

// ── 명상 ──

export function MeditationOverlay({
  phase,
  remainingMs,
  topInset,
  onEnd,
}: {
  phase: 'in' | 'out';
  remainingMs: number;
  topInset: number;
  onEnd: () => void;
}) {
  return (
    <Overlay
      topInset={topInset}
      top={
        <View style={styles.nightTop}>
          <Text style={styles.nightPhase} accessibilityLiveRegion="polite">
            {phase === 'in' ? 'Breathe in' : 'Breathe out'}
          </Text>
          <Text style={styles.nightTime}>{formatRemaining(remainingMs)}</Text>
        </View>
      }
      bottom={<Button label="End" kind="ghost" onPress={onEnd} />}
    />
  );
}

export function MeditationResultCard({
  result,
  onClose,
  topInset,
}: {
  result: MeditationResult;
  onClose: () => void;
  topInset: number;
}) {
  return (
    <Card onClose={onClose} topInset={topInset}>
      {result.kind === 'done' ? (
        <>
          <Text style={styles.title}>Well rested</Text>
          <Text style={styles.body}>{result.minutes} min together</Text>
          {result.treats > 0 && <RewardCount amount={result.treats} />}
          {result.capped && <Text style={styles.limit}>{DAILY_LIMIT_MESSAGE}</Text>}
          <View style={styles.fact}>
            <FactCard index={result.factIndex} />
          </View>
        </>
      ) : (
        <>
          <Text style={styles.body}>Let&apos;s rest together next time</Text>
          {result.loggedMinutes > 0 && (
            <Text style={styles.sub}>{result.loggedMinutes} min added to your log</Text>
          )}
        </>
      )}
    </Card>
  );
}

// ── 시작 시트 ──

export function SetupSheet({ kind, onClose }: { kind: 'focus' | 'meditate' | null; onClose: () => void }) {
  return (
    <Modal visible={kind !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetRoot}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, kind === 'meditate' && styles.sheetCalm]}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{kind === 'meditate' ? 'Rest together' : 'Study together'}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10}>
              <Text style={styles.sheetClose}>✕</Text>
            </Pressable>
          </View>
          {kind === 'focus' && <FocusSetup onStarted={onClose} />}
          {kind === 'meditate' && <MeditationSetup onStarted={onClose} />}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center', paddingHorizontal: 16 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, gap: 10 },
  panel: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  panelCalm: { backgroundColor: 'rgba(246,243,253,0.94)' },
  timer: { fontSize: 52, fontWeight: '800', fontVariant: ['tabular-nums'], color: '#3B2A22' },
  timerOver: { color: '#B8AED9' },
  phase: { fontSize: 16, fontWeight: '700', color: '#8E7CD6' },
  sub: { fontSize: 14, color: '#777', textAlign: 'center' },
  hint: { fontSize: 12, color: '#999', textAlign: 'center' },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center', color: '#3B2A22' },
  body: { fontSize: 16, color: '#555', textAlign: 'center' },
  bonus: { fontSize: 14, fontWeight: '700', color: '#B4612A' },
  limit: { fontSize: 14, fontWeight: '600', color: '#B4612A' },
  fact: { alignSelf: 'stretch' },
  nightTop: { alignItems: 'center', gap: 6, marginTop: 24 },
  nightPhase: { fontSize: 28, fontWeight: '600', color: '#EDE7F6', letterSpacing: 0.5 },
  nightTime: { fontSize: 16, color: '#B9B1D8', fontVariant: ['tabular-nums'] },
  cardWrap: { position: 'absolute', left: 0, right: 0, top: 0, padding: 12 },
  card: {
    maxHeight: 420,
    padding: 16,
    gap: 10,
    borderRadius: 20,
    backgroundColor: '#FFFDF8',
    borderWidth: 1,
    borderColor: '#EFE6DB',
  },
  cardBody: { alignItems: 'center', gap: 8 },
  button: { paddingVertical: 15, borderRadius: 12, alignItems: 'center' },
  primary: { backgroundColor: ACCENT },
  secondary: { backgroundColor: 'rgba(236,236,236,0.95)' },
  calm: { backgroundColor: CALM },
  ghost: { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  buttonText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  buttonTextDark: { color: '#555', fontWeight: '600' },
  pressed: { opacity: 0.7 },
  sheetRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.3)' },
  sheet: {
    padding: 20,
    paddingBottom: 32,
    gap: 14,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#FFFDF8',
  },
  sheetCalm: { backgroundColor: '#FBF9FF' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#3B2A22' },
  sheetClose: { fontSize: 18, color: '#999', paddingHorizontal: 4 },
});

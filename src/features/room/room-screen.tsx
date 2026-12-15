import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TreatsBadge } from '@/components/treats-badge';
import { ECONOMY } from '@/config/economy';
import { currentFullness, type FoodKind, isFull, isHungry } from '@/features/food/fullness';
import { FullnessGauge } from '@/features/food/fullness-gauge';
import { useFeeding } from '@/features/food/use-feeding';
import { useNow } from '@/features/food/use-now';
import { haptic, useSound } from '@/features/feedback/feedback';
import { dailyFact } from '@/features/facts/fact-config';
import { FactToast } from '@/features/facts/fact-toast';
import { NoteSheet } from '@/features/facts/note-sheet';
import { useFactToast } from '@/features/facts/use-fact-toast';
import { focusRemainingMs } from '@/features/focus/focus-timer';
import { STUDY_CAT, useDozing } from '@/features/focus/use-dozing';
import { useMeditation, useMeditationRunner } from '@/features/rest/meditation-run';
import { MEDITATION_DEV_SPEED } from '@/features/rest/meditation-setup';
import { useCatTalk } from '@/features/talk/use-cat-talk';
import { todayKey } from '@/utils/date';
import type { Mood } from '@/features/cat/cat-layers';
import { furnitureById, type FurnitureId, ownedCount, placedCount } from '@/features/furniture/catalog';
import { useGameStore } from '@/store/game-store';

import { CatMenu } from './cat-menu';
import { FurniturePicker } from './furniture-picker';
import { PERF_FLAGS, type PerfFlag, usePerfFlags } from './perf-flags';
import { ImmersiveEdges, SystemBars, useEdgeSwipe, useImmersive } from './immersive';
import { useRoomSheet } from './room-sheet';
import {
  BreakOverlay,
  breakEndsAt,
  FocusOverlay,
  FocusResultCard,
  MeditationOverlay,
  MeditationResultCard,
  NextRoundCard,
  PomodoroResultCard,
  SetupSheet,
} from './room-activity';
import { foodBowlSpot, occupancy, type SlotId } from './room-layout';
import { type DecorLayer, RoomView } from './room-view';
import { perchRoutes } from './perch-graph';
import { useCatPerch } from './use-cat-perch';

// 개발용: 표정 확인 버튼
const MOODS: { id: Mood; label: string }[] = [
  { id: 'neutral', label: '기본' },
  { id: 'happy', label: '기쁨' },
  { id: 'sleepy', label: '졸림' },
];

/** 포만감 표시를 새로 계산하는 간격(ms) */
const FULLNESS_REFRESH_MS = 30_000;

const FOODS: { kind: FoodKind; label: string }[] = [
  { kind: 'meal', label: 'Meal' },
  { kind: 'snack', label: 'Snack' },
];

const tap = haptic.select;

/** 남은 시간 표시를 새로 그리는 간격(ms). 시간 계산과는 관계없다 */
const TIMER_REFRESH_MS = 250;
/** 쉬는 시간 1분 호흡의 들숨·날숨(초) */
const BREAK_BREATH = { minutes: 1, inhaleSec: 4, exhaleSec: 6 };

const GIVE_UP_MESSAGE = 'Give up? Your cat will be a little sad.';
const GIVE_UP_ROUND_MESSAGE = 'Give up this round? Rounds you finished stay yours.';

function confirmGiveUp(message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert(message, undefined, [
    { text: 'Keep going', style: 'cancel' },
    { text: 'Give up', style: 'destructive', onPress: onConfirm },
  ]);
}

export function RoomScreen() {
  const insets = useSafeAreaInsets();
  const immersive = useImmersive((s) => s.immersive);
  // 위 상태바를 위로 밀면 숨긴다 (누르기는 그대로 된다)
  const hudSwipe = useEdgeSwipe('up');
  const cat = useGameStore((s) => s.cat);
  const owned = useGameStore((s) => s.ownedFurniture);
  const placed = useGameStore((s) => s.placedFurniture);
  const placeFurniture = useGameStore((s) => s.placeFurniture);
  const removeFurniture = useGameStore((s) => s.removeFurniture);
  const rotateFurniture = useGameStore((s) => s.rotateFurniture);
  const moveFurniture = useGameStore((s) => s.moveFurniture);
  const rotations = useGameStore((s) => s.furnitureRotation);
  const treats = useGameStore((s) => s.treats);
  const fullnessAt = useGameStore((s) => s.fullnessAt);
  const feedCat = useGameStore((s) => s.feedCat);
  const now = useNow(FULLNESS_REFRESH_MS);
  const noteDate = useGameStore((s) => s.noteDate);
  const openNote = useGameStore((s) => s.openNote);
  const [noteFact, setNoteFact] = useState<string | null>(null);
  const noteWaiting = noteDate !== todayKey(new Date(now)) && noteFact === null;
  const { toast, onBehavior, dismiss } = useFactToast();
  // 밥을 주면 fullnessAt이 바뀌므로 그때 바로 다시 계산된다
  const fullness = currentFullness(cat.fullness, fullnessAt, Math.max(now, fullnessAt));
  const { feeding, start: startFeeding } = useFeeding();
  const playEat = useSound('eat');
  const eatingNow = feeding?.phase === 'eat';
  useEffect(() => {
    if (eatingNow) {
      playEat();
      onBehavior('eat');
    }
  }, [eatingNow, playEat, onBehavior]);

  const [mood, setMood] = useState<Mood>('neutral');
  // 밥그릇을 누르면 뜨는 밥 주기 메뉴, 포만감을 누를 때마다 카메라를 밥그릇으로
  const [bowlMenu, setBowlMenu] = useState(false);
  const [bowlFocus, setBowlFocus] = useState(0);
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const [decorating, setDecorating] = useState(false);
  /** 꾸미기: 바닥 칸과 벽 칸 중 어느 쪽을 보여 줄지 */
  const [decorLayer, setDecorLayer] = useState<DecorLayer>('floor');
  /** Decorate를 누르면 바닥·벽 고르기 창 */
  const [layerChooser, setLayerChooser] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<SlotId | null>(null);
  /** 옮기려고 고른 가구의 자리 (Move를 누른 뒤 놓을 칸을 고르는 중) */
  const [moving, setMoving] = useState<SlotId | null>(null);
  const [pickerSlot, setPickerSlot] = useState<SlotId | null>(null);

  // 가게의 'Place in room'으로 왔을 때: 그 가구를 놓을 자리를 고르는 중
  const { place } = useLocalSearchParams<{ place?: string }>();
  const pendingItem = furnitureById(place ?? '');
  const movingItem = moving ? (furnitureById(placed[moving] ?? '') ?? null) : null;
  // 남는 게 있을 때만 (다 놓였으면 가게에서 버튼이 막혀 있다)
  const pending =
    pendingItem && ownedCount(owned, pendingItem.id) > placedCount(placed, pendingItem.id) ? pendingItem : null;
  const clearPending = () => router.setParams({ place: undefined });

  // 캣타워·선반: 바닥에서 이어진 곳만 오른다
  const perchRouteMap = perchRoutes(placed, rotations);
  const { perch, route: perchRoute, togglePerch } = useCatPerch(perchRouteMap);
  useEffect(() => {
    if (perch) onBehavior('perch');
  }, [perch, onBehavior]);

  const showDecorate = decorating || pending !== null;
  /** 꾸미기에서 보이는 칸. 가게에서 고른 가구·옮기는 가구는 그 가구가 들어가는 쪽 */
  const placingItem = movingItem ?? pending;
  const shownLayer: DecorLayer = placingItem ? (placingItem.slot === 'floor' ? 'floor' : 'wall') : decorLayer;

  const place_ = (slot: SlotId, id: FurnitureId) => {
    placeFurniture(slot, id);
    tap();
  };

  const onSlotPress = (slot: SlotId) => {
    // 옮기는 중: 누른 칸으로 옮긴다 (같은 가구를 누르면 그만둔다)
    if (moving) {
      const owner = occupancy(placed, rotations).get(slot);
      const to = owner === moving ? null : moveFurniture(moving, slot);
      setMoving(null);
      setSelectedSlot(to);
      if (to) tap();
      return;
    }
    if (pending) {
      place_(slot, pending.id);
      setDecorating(true);
      clearPending();
      return;
    }
    if (placed[slot]) setSelectedSlot((s) => (s === slot ? null : slot));
    else {
      setSelectedSlot(null);
      setPickerSlot(slot);
    }
  };

  const toggleDecorate = () => {
    if (showDecorate) {
      setDecorating(false);
      setSelectedSlot(null);
      setMoving(null);
      if (pending) clearPending();
    } else {
      // 바닥과 벽 중 어디를 꾸밀지 먼저 고른다
      setBowlMenu(false);
      setLayerChooser(true);
    }
  };
  const startDecorate = (layer: DecorLayer) => {
    setLayerChooser(false);
    setDecorLayer(layer);
    setSelectedSlot(null);
    setDecorating(true);
    tap();
  };

  // 밥그릇은 처음엔 없다: 가게에서 사서 방에 놓아야 밥을 줄 수 있다
  const hasBowl = foodBowlSpot(placed) !== null;
  /** 밥그릇이 없을 때 포만감을 누르면: 샀으면 놓을 자리 고르기, 안 샀으면 가게로 */
  const getBowl = () => {
    if (ownedCount(owned, 'food_bowl') > placedCount(placed, 'food_bowl')) router.setParams({ place: 'food_bowl' });
    else router.navigate('/shop');
  };

  const feed = (kind: FoodKind) => {
    if (!hasBowl || feeding || !feedCat(kind)) return;
    setBowlMenu(false);
    haptic.light();
    startFeeding(kind);
  };

  // ── 방 안에서 공부·명상 ──
  const focusSession = useGameStore((s) => s.focusSession);
  const pomodoro = useGameStore((s) => s.pomodoro);
  const focusResult = useGameStore((s) => s.focusResult);
  const endFocus = useGameStore((s) => s.endFocus);
  const clearFocusResult = useGameStore((s) => s.clearFocusResult);
  const nextRound = useGameStore((s) => s.nextPomodoroRound);
  const finishPomodoro = useGameStore((s) => s.finishPomodoro);
  const clearPomodoro = useGameStore((s) => s.clearPomodoro);
  const meditation = useMeditationRunner();
  const medResult = useMeditation((s) => s.result);
  const breakBreath = useMeditation((s) => s.breakBreath);
  // 아래 탭(Study·Meditation)을 누르면 열리는 시작 시트. 이미 하는 중이면 열지 않는다
  const requested = useRoomSheet((s) => s.sheet);
  const closeSheet = useRoomSheet((s) => s.close);

  // 타이머 표시 갱신 (공부 중이거나 쉬는 중일 때만)
  const [clock, setClock] = useState(() => Date.now());
  const ticking = focusSession !== null || pomodoro?.phase === 'break';
  useEffect(() => {
    if (!ticking) return;
    const t = setInterval(() => setClock(Date.now()), TIMER_REFRESH_MS);
    return () => clearInterval(t);
  }, [ticking]);

  // 남은 시간이 절반 아래로 내려가면 공부하다 가끔 존다
  const progress = focusSession ? 1 - focusRemainingMs(focusSession, clock) / (focusSession.minutes * 60_000) : 0;
  const dozing = useDozing(focusSession !== null && progress >= STUDY_CAT.dozeFromProgress);

  // 고양이가 책상에 앉아 있을 때의 표정 (공부 중·결과 확인 중). 책상에 없으면 null
  const pomodoroDone = pomodoro ? pomodoro.results.filter((r) => r === 'done').length : 0;
  const atDesk: Mood | null = focusSession
    ? dozing
      ? 'sleepy'
      : 'neutral'
    : pomodoro?.phase === 'next'
      ? 'sad'
      : pomodoro?.phase === 'finished'
        ? pomodoroDone > 0
          ? 'happy'
          : 'sad'
        : focusResult
          ? focusResult.kind === 'done'
            ? 'happy'
            : 'sad'
          : null;
  const meditating = meditation.run !== null;
  /** 방 위에 공부·명상 표시가 떠 있는지 (이때는 위쪽 줄과 아래 버튼을 숨긴다) */
  const inActivity = focusSession !== null || pomodoro !== null || focusResult !== null || meditating || medResult !== null;

  // 시작하면 꾸미기는 끈다 (시작한 그 렌더에서 바로)
  const [wasActive, setWasActive] = useState(inActivity);
  if (wasActive !== inActivity) {
    setWasActive(inActivity);
    if (inActivity) {
      setDecorating(false);
      setSelectedSlot(null);
      setMoving(null);
      setBowlMenu(false);
    }
  }

  // 하는 중에 탭을 눌렀으면 시트 요청은 버린다 (끝난 뒤 갑자기 열리지 않게)
  useEffect(() => {
    if (inActivity && requested) closeSheet();
  }, [inActivity, requested, closeSheet]);

  // 방을 떠나면 명상은 그만둔 것으로 본다 (골골송이 다른 화면에서 계속 나지 않게)
  useFocusEffect(
    useCallback(
      () => () => {
        if (useMeditation.getState().run) useMeditation.getState().stop('leave');
        // 다른 화면(가게 등)에서는 메뉴가 보여야 돌아올 수 있다
        useImmersive.getState().setImmersive(false);
      },
      [],
    ),
  );

  // 쉬는 시간: 시작할 때와 끝날 때 진동, 새 쉬는 시간이면 지난 호흡 기록을 지운다
  const breakStartedAt = pomodoro?.phase === 'break' ? pomodoro.breakStartedAt : null;
  useEffect(() => {
    if (breakStartedAt === null || !pomodoro) return;
    useMeditation.getState().clearBreakBreath();
    if (Date.now() - breakStartedAt < 2000) haptic.success();
    const wait = breakEndsAt(pomodoro) - Date.now();
    if (wait <= 0) return;
    const t = setTimeout(haptic.success, wait);
    return () => clearTimeout(t);
    // 쉬는 시간 하나에 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breakStartedAt]);

  const breatheInBreak = () => {
    if (!pomodoro) return;
    useMeditation.getState().start({
      ...BREAK_BREATH,
      speed: pomodoro.speed !== 1 ? MEDITATION_DEV_SPEED : 1,
      fromBreak: true,
    });
  };

  // 표정: 명상 > 밥 먹는 중 > 개발용 버튼 > 배고픔
  const eatingMood: Mood | null =
    feeding && (feeding.phase === 'eat' || feeding.phase === 'back')
      ? feeding.kind === 'snack'
        ? 'happy'
        : 'neutral'
      : null;
  const shownMood: Mood = meditating
    ? 'sleepy'
    : (eatingMood ?? (mood !== 'neutral' ? mood : isHungry(fullness) ? 'sad' : 'neutral'));

  const { bubble, tap: tapCat } = useCatTalk({
    hungry: isHungry(fullness),
    idleEnabled: !showDecorate && feeding === null && !inActivity,
    onMeow: () => onBehavior('meow'),
  });

  // 위에 겹쳐 띄운 이름·포만감 줄의 높이 (방 이름 버튼·말풍선·알림이 그 아래에 온다)
  const [hudHeight, setHudHeight] = useState(0);
  const [devOpen, setDevOpen] = useState(false);
  const perfOff = usePerfFlags((s) => s.off);
  const togglePerf = usePerfFlags((s) => s.toggle);

  return (
    <View style={styles.screen}>
      <View
        style={styles.area}
        onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {area && hudHeight > 0 && (
          <RoomView
            viewWidth={area.w}
            viewHeight={area.h}
            insetTop={hudHeight}
            placed={placed}
            cat={cat}
            mood={shownMood}
            perch={perchRoute}
            feeding={feeding}
            bubble={bubble}
            onCatTap={tapCat}
            onCatBehavior={onBehavior}
            onNoteOpen={
              noteWaiting
                ? () => {
                    haptic.light();
                    setNoteFact(dailyFact());
                    openNote();
                  }
                : null
            }
            onBowlPress={() => {
              tap();
              setBowlMenu((o) => !o);
            }}
            bowlMenu={
              bowlMenu ? (
                <FeedMenu
                  fullness={fullness}
                  treats={treats}
                  busy={feeding !== null}
                  onFeed={feed}
                  onClose={() => setBowlMenu(false)}
                />
              ) : null
            }
            bowlFocus={bowlFocus}
            decorating={showDecorate}
            pending={pending ?? movingItem}
            selectedSlot={moving ?? selectedSlot}
            onSlotPress={onSlotPress}
            onRemove={(slot) => {
              removeFurniture(slot);
              setSelectedSlot(null);
              tap();
            }}
            rotations={rotations}
            decorLayer={shownLayer}
            onSelectedAction={(slot, action) => {
              if (action === 'rotate') {
                const anchor = rotateFurniture(slot);
                if (anchor) setSelectedSlot(anchor);
              } else if (action === 'move') {
                setMoving(slot);
              } else {
                removeFurniture(slot);
                setSelectedSlot(null);
              }
              tap();
            }}
            atDesk={atDesk}
            breakTime={
              pomodoro?.phase === 'break' && !meditating ? (clock >= breakEndsAt(pomodoro) ? 'still' : 'stretch') : null
            }
            meditating={meditating}
            breathLevel={meditation.level}
          />
        )}

        {/* 위: 한 줄 상태바 (이름·포만감 | Treats). 방 위에 겹쳐 띄운다. 위로 밀면 전체 화면 */}
        <GestureDetector gesture={hudSwipe}>
        <View
          style={[styles.hud, { paddingTop: (immersive ? 0 : insets.top) + 8 }, inActivity && styles.hidden]}
          pointerEvents={inActivity ? 'none' : 'box-none'}
          onLayout={(e) => setHudHeight(e.nativeEvent.layout.height)}>
          {!immersive && (
          <View style={styles.hudRow} pointerEvents="box-none">
            <Pressable
              style={styles.statusPill}
              onPress={() => {
                tap();
                if (!hasBowl) {
                  getBowl();
                  return;
                }
                setBowlFocus((n) => n + 1);
                setBowlMenu(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Feed"
              accessibilityHint={hasBowl ? 'Goes to the food bowl' : 'Get a food bowl first'}>
              <Text style={styles.name} numberOfLines={1}>
                {cat.name}
              </Text>
              <View style={styles.gauge}>
                <FullnessGauge value={fullness} wide icon />
              </View>
            </Pressable>
            <TreatsBadge />
          </View>
          )}
          {showDecorate && !placingItem && (
            // 꾸미는 중에 바닥 ↔ 벽 바꾸기
            <View style={styles.layerSwitch}>
              {(['floor', 'wall'] as const).map((l) => (
                <Pressable
                  key={l}
                  onPress={() => {
                    setDecorLayer(l);
                    setSelectedSlot(null);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: decorLayer === l }}
                  style={[styles.layerTab, decorLayer === l && styles.layerTabOn]}>
                  <Text style={[styles.layerTabText, decorLayer === l && styles.layerTabTextOn]}>
                    {l === 'floor' ? 'Floor' : 'Wall'}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          {showDecorate && (
            <Text style={styles.hint}>
              {movingItem
                ? `Tap a spot to move ${movingItem.name} · tap it again to cancel`
                : pending
                  ? `Pick a spot for ${pending.name}`
                  : 'Tap + to add, tap furniture to edit'}
            </Text>
          )}
        </View>
        </GestureDetector>

        <View style={[styles.toastSpot, { top: hudHeight + 36 }]} pointerEvents="box-none">
          <FactToast toast={toast} onDismiss={dismiss} />
        </View>

        {/* 공부·명상 표시 (방 위에 겹친다) */}
        {meditation.run ? (
          <MeditationOverlay
            phase={meditation.phase}
            remainingMs={meditation.remainingMs}
            topInset={insets.top}
            onEnd={() => useMeditation.getState().stop('end')}
          />
        ) : medResult ? (
          <MeditationResultCard
            result={medResult}
            topInset={insets.top}
            onClose={() => useMeditation.getState().clearResult()}
          />
        ) : focusSession ? (
          <FocusOverlay
            session={focusSession}
            pomodoro={pomodoro}
            now={clock}
            topInset={insets.top}
            onGiveUp={() =>
              confirmGiveUp(pomodoro ? GIVE_UP_ROUND_MESSAGE : GIVE_UP_MESSAGE, () => endFocus('gaveUp'))
            }
          />
        ) : pomodoro?.phase === 'break' ? (
          <BreakOverlay
            run={pomodoro}
            now={clock}
            topInset={insets.top}
            catName={cat.name || 'your cat'}
            breathTreats={breakBreath}
            onBreathe={breatheInBreak}
            onNext={nextRound}
            onFinish={finishPomodoro}
          />
        ) : pomodoro?.phase === 'finished' ? (
          <PomodoroResultCard run={pomodoro} topInset={insets.top} onClose={clearPomodoro} />
        ) : pomodoro ? (
          <NextRoundCard run={pomodoro} topInset={insets.top} onNext={nextRound} onFinish={finishPomodoro} />
        ) : focusResult ? (
          <FocusResultCard result={focusResult} topInset={insets.top} onClose={clearFocusResult} />
        ) : null}

        {__DEV__ && devOpen && !inActivity && (
          <View style={styles.devRow}>
            {MOODS.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => setMood(m.id)}
                style={[styles.devButton, mood === m.id && styles.devButtonOn]}>
                <Text style={[styles.devText, mood === m.id && styles.devTextOn]}>{m.label}</Text>
              </Pressable>
            ))}
            {(Object.keys(PERF_FLAGS) as PerfFlag[]).map((f) => (
              // 끄면 검은 버튼: 그 부분을 그리지 않는다 (UI fps 비교용)
              <Pressable key={f} onPress={() => togglePerf(f)} style={[styles.devButton, perfOff[f] && styles.devButtonOn]}>
                <Text style={[styles.devText, perfOff[f] && styles.devTextOn]}>
                  {perfOff[f] ? `${PERF_FLAGS[f]} 끔` : PERF_FLAGS[f]}
                </Text>
              </Pressable>
            ))}
            {perchRouteMap.size > 0 && (
              <Pressable onPress={togglePerch} style={[styles.devButton, perch && styles.devButtonOn]}>
                <Text style={[styles.devText, perch && styles.devTextOn]}>타워</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      <SystemBars />
      {/* 아래 끝 손잡이: 밀어서 메뉴 숨기기 / 끌어올려 다시 보기 */}
      {!inActivity && <ImmersiveEdges />}

      {/* 오른쪽 아래: 고양이 얼굴 버튼 (친밀도 링, 누르면 메뉴) */}
      {!inActivity && (
        <CatMenu
          hungry={isHungry(fullness)}
          decorating={showDecorate}
          onDecorate={toggleDecorate}
          devOpen={devOpen}
          onDev={() => setDevOpen((o) => !o)}
        />
      )}

      {/* Decorate를 누르면: 바닥 또는 벽 고르기 */}
      {layerChooser && (
        <Pressable style={styles.chooserBackdrop} onPress={() => setLayerChooser(false)}>
          <View style={styles.chooser}>
            <Text style={styles.chooserTitle}>What do you want to decorate?</Text>
            <View style={styles.chooserRow}>
              <Pressable
                onPress={() => startDecorate('floor')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.chooserButton, pressed && styles.chooserPressed]}>
                <Text style={styles.chooserIcon}>🛋️</Text>
                <Text style={styles.chooserLabel}>Floor</Text>
              </Pressable>
              <Pressable
                onPress={() => startDecorate('wall')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.chooserButton, pressed && styles.chooserPressed]}>
                <Text style={styles.chooserIcon}>🖼️</Text>
                <Text style={styles.chooserLabel}>Wall</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      )}

      <SetupSheet kind={inActivity ? null : requested} onClose={closeSheet} />

      <NoteSheet fact={noteFact} onClose={() => setNoteFact(null)} />

      <FurniturePicker
        slot={pickerSlot}
        owned={owned}
        placed={placed}
        onClose={() => setPickerSlot(null)}
        onPick={(id) => {
          if (pickerSlot) place_(pickerSlot, id);
          setPickerSlot(null);
        }}
      />
    </View>
  );
}

/** 밥그릇 위에 뜨는 밥 주기 메뉴 */
function FeedMenu({
  fullness,
  treats,
  busy,
  onFeed,
  onClose,
}: {
  fullness: number;
  treats: number;
  busy: boolean;
  onFeed: (kind: FoodKind) => void;
  onClose: () => void;
}) {
  return (
    <View style={styles.feedMenu}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8} style={styles.feedClose}>
        <Text style={styles.feedCloseText}>✕</Text>
      </Pressable>
      {FOODS.map(({ kind, label }) => {
        const price = ECONOMY.foodPrice[kind];
        const full = ECONOMY.food[kind].fullness > 0 && isFull(fullness);
        const disabled = busy || treats < price || full;
        return (
          <Pressable
            key={kind}
            onPress={() => onFeed(kind)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            accessibilityLabel={`${label}, ${price} Treats`}
            style={({ pressed }) => [styles.foodButton, disabled && styles.foodDisabled, pressed && styles.pressed]}>
            <Text style={[styles.foodText, disabled && styles.foodTextDisabled]}>{full ? 'Full' : label}</Text>
            <View style={styles.coin} />
            <Text style={[styles.foodPrice, disabled && styles.foodTextDisabled]}>{price}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  feedMenu: {
    flexDirection: 'column',
    alignItems: 'stretch',
    minWidth: 120,
    gap: 6,
    padding: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  feedClose: { alignSelf: 'flex-end', paddingHorizontal: 4 },
  feedCloseText: { fontSize: 14, color: '#999' },
  area: { flex: 1 },
  hud: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 12, gap: 6 },
  hudRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.88)',
  },
  hint: {
    alignSelf: 'center',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    overflow: 'hidden',
    fontSize: 13,
    color: '#B4612A',
    fontWeight: '700',
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  toastSpot: { position: 'absolute', left: 0, right: 0 },
  layerSwitch: {
    alignSelf: 'center',
    flexDirection: 'row',
    padding: 3,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  layerTab: { paddingVertical: 5, paddingHorizontal: 16, borderRadius: 13 },
  layerTabOn: { backgroundColor: '#E8964A' },
  layerTabText: { fontSize: 14, fontWeight: '700', color: '#B4612A' },
  layerTabTextOn: { color: '#fff' },
  chooserBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(40,25,15,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chooser: { padding: 20, borderRadius: 22, backgroundColor: '#FFF8EE', gap: 14, alignItems: 'center' },
  chooserTitle: { fontSize: 16, fontWeight: '800', color: '#5A3A22' },
  chooserRow: { flexDirection: 'row', gap: 12 },
  chooserButton: {
    width: 110,
    paddingVertical: 16,
    borderRadius: 18,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#E8964A',
    alignItems: 'center',
    gap: 6,
  },
  chooserPressed: { opacity: 0.7 },
  chooserIcon: { fontSize: 30 },
  chooserLabel: { fontSize: 16, fontWeight: '800', color: '#B4612A' },
  hidden: { opacity: 0 },
  name: { maxWidth: '40%', fontSize: 15, fontWeight: '800', color: '#3B2A22' },
  gauge: { flex: 1 },
  pressed: { opacity: 0.7 },
  foodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#FFF1E2',
    borderWidth: 1,
    borderColor: '#F0D3B4',
  },
  foodDisabled: { backgroundColor: '#F2F2F2', borderColor: '#E6E6E6' },
  foodText: { fontSize: 15, fontWeight: '700', color: '#7A4A1E' },
  foodPrice: { fontSize: 14, fontWeight: '800', color: '#7A4A1E' },
  foodTextDisabled: { color: '#AAA' },
  coin: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E8964A',
    borderWidth: 1.5,
    borderColor: '#B4612A',
  },
  devRow: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 80,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  devButton: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#eee' },
  devButtonOn: { backgroundColor: '#333' },
  devText: { fontSize: 12, color: '#333' },
  devTextOn: { color: '#fff' },
});

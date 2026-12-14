import { Image } from 'expo-image';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeOut,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ECONOMY } from '@/config/economy';
import type { Mood } from '@/features/cat/cat-layers';
import { DailyNote } from '@/features/facts/daily-note';
import type { Behavior } from '@/features/facts/fact-config';
import { FloatUp } from '@/features/cat/float-up';
import { PettableCat } from '@/features/cat/pettable-cat';
import { FoodBowl } from '@/features/food/food-bowl';
import { FEED_TIMING, type Feeding } from '@/features/food/use-feeding';
import { furnitureById, type Furniture, type FurnitureId } from '@/features/furniture/catalog';
import { FurniturePreview } from '@/features/furniture/furniture-preview';
import type { Bubble } from '@/features/talk/use-cat-talk';

import {
  BOWL_SPOT,
  CAT_PERCH_SIZE,
  CAT_SPOT,
  EAT_SPOT,
  fitsSlot,
  NOTE_SPOT,
  itemBox,
  perchPoint,
  ROOM_ASPECT,
  ROOM_IMAGES,
  ROOM_SLOTS,
  SLOT_DRAW_ORDER,
  type Box,
  type SlotId,
} from './room-layout';
import { CAT_WANDER, depthAt, type Gait, pickNext, type Point, restMs } from './cat-wander';
import { CAT_PERCH } from './use-cat-perch';

/** 고양이 그림 안에서 발이 닿는 높이 (그림 위쪽 0 ~ 아래쪽 1) */
const CAT_FEET_Y = 0.92;
/** 타워로 옮겨 앉을 때 뛰어오르는 높이 (방 너비 대비). 걸어갈 때는 이것의 BOB_WALK배 */
const HOP = 0.06;
const BOB_WALK = 0.25;
/** 말풍선 아래쪽이 고양이 그림 아래에서 이만큼(그림 크기 대비) 위에 온다 (귀 바로 위) */
const BUBBLE_ABOVE = 0.9;
/** 고양이가 아주 가까이 와서 머리가 방 위쪽에 닿아도 말풍선은 방 안에 보이게 하는 최소 높이(px) */
const BUBBLE_MIN_TOP = 56;

type Placed = Partial<Record<SlotId, FurnitureId>>;

type Props = {
  width: number;
  placed: Placed;
  cat: { furColor: string; pattern: string };
  mood: Mood;
  /** 고양이가 앉아 있는 타워 슬롯 (바닥이면 null) */
  perch: SlotId | null;
  /** 밥 주기 연출 중이면 그 단계 */
  feeding: Feeding | null;
  /** 고양이 말풍선 */
  bubble: Bubble | null;
  onCatTap: () => void;
  /** 고양이가 뛰거나 골골거리는 등 행동을 할 때 */
  onCatBehavior?: (b: Behavior) => void;
  /** 오늘의 쪽지 (이미 열었으면 null) */
  onNoteOpen: (() => void) | null;
  decorating: boolean;
  /** 가게에서 고른 가구: 맞는 슬롯을 강조하고, 누르면 바로 놓는다 */
  pending: Furniture | null;
  selectedSlot: SlotId | null;
  onSlotPress: (slot: SlotId) => void;
  onRemove: (slot: SlotId) => void;
};

const boxStyle = (b: Box, W: number, H: number) => ({
  position: 'absolute' as const,
  left: b.x * W,
  top: b.y * H,
  width: b.w * W,
  height: b.h * H,
});

/** 방: 배경 → 벽·창가 가구 → 러그 → 바닥 가구 → 밥그릇 → 고양이 (→ 꾸미기 표시) */
export function RoomView({
  width: W,
  placed,
  cat,
  mood,
  perch,
  feeding,
  bubble,
  onCatTap,
  onCatBehavior,
  onNoteOpen,
  decorating,
  pending,
  selectedSlot,
  onSlotPress,
  onRemove,
}: Props) {
  const H = W * ROOM_ASPECT;

  const items = SLOT_DRAW_ORDER.flatMap((slotId) => {
    const item = furnitureById(placed[slotId] ?? '');
    return item ? [{ slotId, item }] : [];
  });

  const bowlW = BOWL_SPOT.w * W;
  const bowlH = bowlW * 0.45;
  const effect = feeding ? ECONOMY.food[feeding.kind] : null;
  const floatText = effect
    ? effect.affection > 0
      ? `+${effect.affection} ♥`
      : `+${effect.fullness} Fullness`
    : '';

  return (
    <View style={[styles.roomClip, { width: W, height: H }]}>
      <RoomBackground W={W} H={H} />

      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {items.map(({ slotId, item }) => (
          <FurniturePreview
            key={slotId}
            item={item}
            style={[boxStyle(itemBox(ROOM_SLOTS[slotId], item), W, H), item.flat && styles.flat]}
          />
        ))}
      </View>

      {onNoteOpen && !decorating && (
        <View
          style={{
            position: 'absolute',
            left: NOTE_SPOT.x * W - (NOTE_SPOT.w * W) / 2,
            top: NOTE_SPOT.y * H - NOTE_SPOT.w * W * 0.75,
          }}>
          <DailyNote width={NOTE_SPOT.w * W} onOpen={onNoteOpen} />
        </View>
      )}

      <RoomCat
        W={W}
        H={H}
        cat={cat}
        mood={mood}
        perch={feeding ? null : perch}
        placed={placed}
        target={feeding && (feeding.phase === 'walk' || feeding.phase === 'eat') ? EAT_SPOT : null}
        eating={feeding?.phase === 'eat'}
        bowl={
          <View
            style={{ position: 'absolute', left: BOWL_SPOT.x * W - bowlW / 2, top: BOWL_SPOT.y * H - bowlH }}
            pointerEvents="none">
            <FoodBowl width={bowlW} kind={feeding?.kind ?? null} phase={feeding?.phase ?? null} />
          </View>
        }
        free={!feeding && !perch && mood !== 'sleepy'}
        bubble={bubble}
        onTap={onCatTap}
        onBehavior={onCatBehavior}
      />


      {feeding?.phase === 'eat' && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <FloatUp
            key={feeding.id}
            x={EAT_SPOT.x * W}
            y={EAT_SPOT.y * H - CAT_SPOT.size * W}
            text={floatText}
            rise={50}
            durationMs={FEED_TIMING.eat}
            style={styles.floatText}
          />
        </View>
      )}

      {decorating && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {SLOT_DRAW_ORDER.map((slotId) => {
            const slot = ROOM_SLOTS[slotId];
            const occupied = !!placed[slotId];
            const fitsPending = pending ? fitsSlot(pending, slot) : false;
            if (pending && !fitsPending) return null;
            const selected = selectedSlot === slotId;
            return (
              <View key={slotId} style={boxStyle(slot, W, H)} pointerEvents="box-none">
                <Pressable
                  onPress={() => onSlotPress(slotId)}
                  accessibilityRole="button"
                  accessibilityLabel={occupied ? `${slot.label}: ${placed[slotId]}` : `Add to ${slot.label}`}
                  style={[
                    StyleSheet.absoluteFill,
                    styles.slot,
                    occupied ? styles.slotOccupied : styles.slotEmpty,
                    (fitsPending || selected) && styles.slotActive,
                  ]}>
                  {(!occupied || fitsPending) && (
                    <View style={styles.plus}>
                      <Text style={styles.plusText}>+</Text>
                    </View>
                  )}
                </Pressable>
                {selected && occupied && !pending && (
                  <Pressable
                    onPress={() => onRemove(slotId)}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
                    <Text style={styles.removeText}>Remove</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function RoomBackground({ W, H }: { W: number; H: number }) {
  if (ROOM_IMAGES.background != null) {
    return <Image source={ROOM_IMAGES.background} style={StyleSheet.absoluteFill} contentFit="fill" />;
  }
  // 임시 배경: 벽, 바닥, 창문
  return (
    <View style={[StyleSheet.absoluteFill, styles.room]}>
      <View style={[styles.wall, { height: H * 0.62 }]} />
      <View style={[styles.floor, { top: H * 0.62 }]} />
      <View style={[styles.window, { left: W * 0.6, top: H * 0.06, width: W * 0.3, height: H * 0.3 }]}>
        <View style={styles.windowBarV} />
        <View style={styles.windowBarH} />
      </View>
      <View style={[styles.sill, { left: W * 0.57, top: H * 0.36, width: W * 0.36, height: H * 0.025 }]} />
    </View>
  );
}

type RoomCatProps = {
  W: number;
  H: number;
  cat: { furColor: string; pattern: string };
  mood: Mood;
  perch: SlotId | null;
  placed: Placed;
  /** 정해진 자리로 보낼 때 (밥 먹으러 갈 때). 없으면 타워 또는 돌아다니는 자리 */
  target: { x: number; y: number } | null;
  eating: boolean;
  /** 밥그릇. 고양이가 그릇보다 뒤(위쪽)에 있으면 고양이 앞에 그린다 */
  bowl: ReactNode;
  /** 돌아다녀도 되는지 (잘 때·밥 먹을 때·타워 위에서는 false) */
  free: boolean;
  bubble: Bubble | null;
  onTap: () => void;
  onBehavior?: (b: Behavior) => void;
};

type Move = { gait: Gait; ms: number; id: number };

function RoomCat({
  W,
  H,
  cat,
  mood,
  perch,
  placed,
  target,
  eating,
  bowl,
  free,
  bubble,
  onTap,
  onBehavior,
}: RoomCatProps) {
  const tower = perch ? furnitureById(placed[perch] ?? '') : undefined;
  const towerSpot = perch && tower ? perchPoint(ROOM_SLOTS[perch], tower) : null;
  /** 바닥에서 지금 가 있는(가는) 자리. 처음엔 가운데에서 주인을 바라본다 */
  const [home, setHome] = useState<Point>({ x: CAT_SPOT.x, y: CAT_SPOT.y });
  const [move, setMove] = useState<Move | null>(null);
  /** 탭·쓰다듬기 뒤 이 시각까지는 그 자리에 머문다 */
  const [holdUntil, setHoldUntil] = useState(0);

  const overridden = target !== null || towerSpot !== null;
  const spot = target ?? towerSpot ?? home;
  const scale = !target && towerSpot ? CAT_PERCH_SIZE / CAT_SPOT.size : 1;

  const fx = useSharedValue(spot.x);
  const fy = useSharedValue(spot.y);
  const s = useSharedValue(scale);
  /** 원근 크기: 가까울수록 크다 (타워 위에서는 1, 크기는 s가 맡는다) */
  const depth = towerSpot && !target ? 1 : depthAt(spot.y);
  const dz = useSharedValue(depth);
  const hop = useSharedValue(0);
  /** 걸을 때 위아래 흔들림 (0~1) */
  const step = useSharedValue(0);
  /** 가는 쪽으로 기울기(도) */
  const lean = useSharedValue(0);

  // 자리가 바뀌면 그리로 간다
  useEffect(() => {
    // 돌아다니기: 걸음걸이에 맞춰 이동
    if (move && !overridden) {
      const g = CAT_WANDER.gaits[move.gait];
      const d = move.ms;
      const dir = Math.sign(spot.x - fx.get()) || 1;
      fx.set(withTiming(spot.x, { duration: d, easing: Easing.inOut(Easing.quad) }));
      fy.set(withTiming(spot.y, { duration: d, easing: Easing.inOut(Easing.quad) }));
      dz.set(withTiming(depth, { duration: d, easing: Easing.inOut(Easing.quad) }));
      const steps = Math.max(1, Math.round(d / g.stepMs));
      if (move.gait === 'hop') {
        const up = CAT_WANDER.gaits.hop.height / HOP;
        hop.set(
          withRepeat(
            withSequence(
              withTiming(up, { duration: g.stepMs / 2, easing: Easing.out(Easing.quad) }),
              withTiming(0, { duration: g.stepMs / 2, easing: Easing.in(Easing.quad) }),
            ),
            steps,
          ),
        );
      } else {
        step.set(
          withRepeat(
            withSequence(withTiming(1, { duration: g.stepMs / 2 }), withTiming(0, { duration: g.stepMs / 2 })),
            steps,
          ),
        );
      }
      lean.set(
        withSequence(
          withTiming(g.leanDeg * dir, { duration: 150 }),
          withTiming(g.leanDeg * dir, { duration: Math.max(0, d - 300) }),
          withTiming(0, { duration: 150 }),
        ),
      );
      const t = setTimeout(() => setMove(null), d);
      return () => clearTimeout(t);
    }

    // 그 밖(타워·밥그릇·제자리): 한 번에 옮겨 간다
    const d = CAT_PERCH.moveMs;
    const ease = Easing.inOut(Easing.cubic);
    const far =
      Math.hypot(spot.x - fx.get(), spot.y - fy.get()) > 0.005 || s.get() !== scale || Math.abs(dz.get() - depth) > 0.01;
    if (!far) return;
    const height = s.get() !== scale ? 1 : BOB_WALK;
    fx.set(withTiming(spot.x, { duration: d, easing: ease }));
    fy.set(withTiming(spot.y, { duration: d, easing: ease }));
    s.set(withTiming(scale, { duration: d, easing: ease }));
    dz.set(withTiming(depth, { duration: d, easing: ease }));
    hop.set(
      withSequence(
        withTiming(height, { duration: d / 2, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: d / 2, easing: Easing.in(Easing.quad) }),
      ),
    );
  }, [spot.x, spot.y, scale, depth, move, overridden, fx, fy, s, dz, hop, step, lean]);

  // 쉬었다가 다음 목적지로
  useEffect(() => {
    if (!free || move || overridden) return;
    const wait = restMs() + Math.max(0, holdUntil - Date.now());
    const t = setTimeout(() => {
      const next = pickNext(home);
      const g = CAT_WANDER.gaits[next.gait];
      const distPx = Math.hypot((next.to.x - home.x) * W, (next.to.y - home.y) * H);
      // 가까울수록 화면에서 크게 움직이므로, 두 자리의 평균 크기만큼 빠르게 보인다
      const avgDepth = (depthAt(next.to.y) + depthAt(home.y)) / 2;
      const ms = Math.max(400, (distPx / (g.speed * W * avgDepth)) * 1000);
      setMove({ gait: next.gait, ms, id: Date.now() });
      if (next.gait === 'run' || next.gait === 'hop') onBehavior?.(next.gait);
      setHome(next.to);
    }, wait);
    return () => clearTimeout(t);
  }, [free, move, overridden, home, holdUntil, W, H, onBehavior]);

  /** 탭하거나 쓰다듬으면 그 자리에 멈춘다 */
  const stopHere = () => {
    setHoldUntil(Date.now() + CAT_WANDER.holdAfterTouchMs);
    if (overridden) return;
    cancelAnimation(fx);
    cancelAnimation(fy);
    cancelAnimation(dz);
    cancelAnimation(step);
    cancelAnimation(lean);
    cancelAnimation(hop);
    hop.set(withTiming(0, { duration: 120 }));
    step.set(withTiming(0, { duration: 120 }));
    lean.set(withTiming(0, { duration: 150 }));
    setMove(null);
    setHome({ x: fx.get(), y: fy.get() });
  };

  const size = CAT_SPOT.size * W;
  const stepPx = move ? CAT_WANDER.gaits[move.gait].stepPx : 0;
  const style = useAnimatedStyle(() => {
    const z = dz.value;
    return {
      transform: [
        { translateX: fx.value * W - size / 2 },
        {
          translateY:
            fy.value * H -
            size * CAT_FEET_Y -
            (hop.value * HOP * W + step.value * stepPx) * z,
        },
        { scale: s.value * z },
        { rotate: `${lean.value}deg` },
      ],
    };
  });
  // 말풍선은 고양이와 같이 커지지 않게 따로 그리고, 귀 위를 따라간다
  const bubbleStyle = useAnimatedStyle(() => {
    const catTop = fy.value * H - size * s.value * dz.value * BUBBLE_ABOVE - hop.value * HOP * W * dz.value;
    return {
      transform: [{ translateX: fx.value * W }, { translateY: Math.max(BUBBLE_MIN_TOP, catTop) }],
    };
  });

  // 고양이 발이 그릇보다 뒤(위쪽)면 그릇을 고양이 앞에 그린다
  const bowlInFront = spot.y < BOWL_SPOT.y;

  return (
    <>
      {!bowlInFront && bowl}
      <Animated.View
        style={[styles.cat, { width: size, height: size, transformOrigin: `50% ${CAT_FEET_Y * 100}%` }, style]}>
        <PettableCat
          furColor={cat.furColor}
          pattern={cat.pattern}
          mood={mood}
          size={size}
          onTap={() => {
            stopHere();
            onTap();
          }}
          onPetStart={() => {
            stopHere();
            onBehavior?.('purr');
          }}
          touchScale={() => s.get() * dz.get()}
          nodding={eating}
        />
      </Animated.View>
      {bowlInFront && bowl}
      {bubble && (
        <Animated.View style={[styles.bubbleAnchor, bubbleStyle]} pointerEvents="none">
          <View style={styles.bubbleSpot}>
            <Animated.View
              key={bubble.id}
              entering={ZoomIn.duration(180)}
              exiting={FadeOut.duration(200)}
              style={styles.bubble}
              accessibilityLiveRegion="polite">
              <Text style={styles.bubbleText}>{bubble.text}</Text>
              <View style={styles.bubbleTail} />
            </Animated.View>
          </View>
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  roomClip: { borderRadius: 16, overflow: 'hidden' },
  room: { borderRadius: 16, overflow: 'hidden', backgroundColor: '#F6E9D7' },
  wall: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: '#F6E9D7' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#D9B48A' },
  window: {
    position: 'absolute',
    backgroundColor: '#CFE8F5',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  windowBarV: { position: 'absolute', width: 4, top: 0, bottom: 0, backgroundColor: '#FFFFFF' },
  windowBarH: { position: 'absolute', height: 4, left: 0, right: 0, backgroundColor: '#FFFFFF' },
  sill: { position: 'absolute', backgroundColor: '#FFFFFF', borderRadius: 3 },
  flat: { borderRadius: 999 },
  cat: { position: 'absolute', left: 0, top: 0 },
  bubbleAnchor: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  bubbleSpot: { position: 'absolute', left: -100, width: 200, bottom: 0, alignItems: 'center' },
  bubble: {
    maxWidth: 200,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#3B2A22',
  },
  bubbleText: { fontSize: 14, fontWeight: '600', color: '#3B2A22', textAlign: 'center' },
  bubbleTail: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    width: 10,
    height: 10,
    backgroundColor: '#fff',
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#3B2A22',
    transform: [{ rotate: '45deg' }],
  },
  floatText: { fontSize: 16, fontWeight: '800', color: '#C0392B' },
  slot: { borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  slotEmpty: {
    borderStyle: 'dashed',
    borderColor: 'rgba(60,40,30,0.45)',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  slotOccupied: { borderColor: 'rgba(60,40,30,0.25)' },
  slotActive: { borderColor: '#E8964A', borderStyle: 'solid', backgroundColor: 'rgba(232,150,74,0.18)' },
  plus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E8964A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: { color: '#fff', fontSize: 22, fontWeight: '800', lineHeight: 24 },
  remove: {
    position: 'absolute',
    top: -14,
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#C0392B',
  },
  removeText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
